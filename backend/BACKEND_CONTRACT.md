# Andaaz Se — AWS Backend Contract

This document defines the exact HTTP API, DynamoDB single-table schema, S3 object layout, CORS configuration, and Lambda environment variables required to connect `andaaz-se.html` to a live AWS backend by switching `CONFIG.USE_MOCK = false` and `CONFIG.AUTH_MODE = "cognito"`.

---

## 1. Authentication & Request Headers

- **Authorizer**: Amazon Cognito User Pool JWT authorizer on API Gateway HTTP API (or REST API).
- **Header**: `Authorization: Bearer <Cognito ID Token>`
- **User Isolation**: Every Lambda derives the partition key strictly from the verified JWT claim `sub` (`event.requestContext.authorizer.jwt.claims.sub`). Never trust a user ID sent in the request body.
- **CORS Response Headers** (returned by every Lambda on both success and error responses):
  ```http
  Access-Control-Allow-Origin: <ALLOWED_ORIGIN>
  Access-Control-Allow-Headers: Content-Type, Authorization
  Access-Control-Allow-Methods: GET, POST, PUT, OPTIONS
  ```

---

## 2. API Routes

### `POST /uploads/presign` (`andaaz-presign`)
Generates a 5-minute S3 presigned `PUT` URL so the browser uploads the cooking video directly to S3.

**Request JSON**
```json
{
  "filename": "dadi-gajar-halwa.mp4",
  "contentType": "video/mp4",
  "relativeId": "dadi"
}
```

**Response JSON (`200 OK`)**
```json
{
  "uploadUrl": "https://<bucket>.s3.<region>.amazonaws.com/uploads/<sub>/<jobId>.mp4?X-Amz-Signature=...",
  "s3Key": "uploads/<sub>/<jobId>.mp4",
  "jobId": "job_01J..."
}
```

---

### `POST /jobs` (`andaaz-start-job`)
Creates a `JOB#<jobId>` record in DynamoDB and starts an Amazon Transcribe job (`LanguageCode: "hi-IN"`) writing output to `transcripts/<jobId>.json` in the same bucket.

**Request JSON**
```json
{
  "jobId": "job_01J...",
  "s3Key": "uploads/<sub>/<jobId>.mp4",
  "relativeId": "dadi"
}
```

**Response JSON (`202 Accepted`)**
```json
{
  "jobId": "job_01J...",
  "status": "UPLOADED"
}
```

---

### `GET /jobs/{jobId}` (`andaaz-job-status`)
Polled by the client every 3 seconds. Checks Amazon Transcribe status. When Transcribe completes and no recipe is saved yet, reads `transcripts/<jobId>.json` from S3, calls Amazon Bedrock (`ConverseCommand`) with `BEDROCK_RECIPE_PROMPT`, saves the recipe to DynamoDB (and increments the relative's `recipeCount`), updates the job to `DONE`, and returns the full result.

**Response JSON (`200 OK`)**
```json
{
  "status": "UPLOADED | TRANSCRIBING | EXTRACTING | DONE | FAILED",
  "recipe": {
    "recipeId": "rec_01J...",
    "relativeId": "dadi",
    "title": "Dadi's Winter Gajar ka Halwa",
    "dish": "Gajar ka Halwa",
    "createdAt": "2026-12-20T00:10:00.000Z",
    "sourceS3Key": "uploads/<sub>/<jobId>.mp4",
    "baseIngredientId": "carrots",
    "ingredients": [
      {
        "id": "carrots",
        "name": "Red winter carrots, medium-grated",
        "ratioToBase": 1.0,
        "displayUnit": "g",
        "vague": false,
        "vagueQuote": "",
        "suggestedRatio": 1.0,
        "scalesLinearly": true,
        "note": "Medium-grated, not too fine"
      }
    ],
    "yield": { "ratioToBase": null, "unit": "g", "statedInVideo": false },
    "steps": [
      {
        "n": 1,
        "text": "Grate the carrots on the medium side of a box grater.",
        "originalQuote": "Pehle gajar ko achhe se kaddukas kar lo, bahut baarik nahi.",
        "startSec": 12,
        "timerSeconds": 300,
        "sensoryCue": "Distinct medium shreds"
      }
    ],
    "lookForThis": [
      { "cue": "Carrots turn deep ruby-orange and raw smell disappears", "atStep": 3 }
    ],
    "confidence": 0.74,
    "openQuestions": [
      { "id": "q-yield", "question": "About how much did this make?", "field": "yield" }
    ]
  },
  "behindTheScenes": {
    "transcript": [
      { "startSec": 12, "text": "Pehle gajar ko achhe se kaddukas kar lo, bahut baarik nahi." }
    ],
    "vagueSpots": [
      { "startSec": 45, "phrase": "thoda sa", "context": "Ghee garam karo, thoda sa..." }
    ],
    "modelId": "anthropic.claude-3-5-sonnet-20241022-v2:0",
    "timings": { "transcribeMs": 2840, "bedrockMs": 1410, "dynamoMs": 95 }
  }
}
```

---

### `GET /relatives` (`andaaz-recipes-api`)
Returns all 7 relatives (`dadi`, `nani`, `mummy`, `didi`, `chachi`, `masi`, `bua`) with saved quotes, photos, and recipe counts for the signed-in user.

**Response JSON (`200 OK`)**
```json
[
  {
    "relativeId": "dadi",
    "name": "Dadi",
    "quote": "Haath ka swaad naap-tol se nahi, pyaar aur sabr se aata hai.",
    "photo": "data:image/jpeg;base64,...",
    "recipeCount": 3
  }
]
```

---

### `PUT /relatives/{relativeId}` (`andaaz-recipes-api`)
Updates a relative's profile quote and/or photo (data URL or S3 image reference).

**Request JSON**
```json
{
  "quote": "Ghee ki kanjoosi mat karna.",
  "photo": "data:image/jpeg;base64,..."
}
```

**Response JSON (`200 OK`)**
Returns the updated relative object.

---

### `GET /relatives/{relativeId}/recipes` (`andaaz-recipes-api`)
Lists all saved recipes for the given relative under `PK = USER#<sub>` with `begins_with(SK, "RECIPE#<relativeId>#")`.

**Response JSON (`200 OK`)**
Array of Recipe JSON objects (Section 6 schema).

---

### `GET /recipes/{recipeId}` (`andaaz-recipes-api`)
Fetches a single recipe owned by `USER#<sub>`.

**Response JSON (`200 OK`)**
Single Recipe JSON object (Section 6 schema).

---

### `PUT /recipes/{recipeId}` (`andaaz-recipes-api`)
Persists live edits to a recipe (for example, answered `yield.ratioToBase`, resolved vague ingredient ratios, updated `openQuestions`, and recalculated `confidence`).

**Request JSON**
Full Recipe JSON object matching the Section 6 schema.

**Response JSON (`200 OK`)**
The saved Recipe JSON object.

---

## 3. DynamoDB Single-Table Schema (`AndaazSe`)

- **Table Name**: `AndaazSe` (On-Demand billing mode)
- **Primary Key**:
  - `PK` (String): `USER#<cognito_sub>`
  - `SK` (String):
    - `REL#<relativeId>` — Relative profile (`name`, `quote`, `photo`, `recipeCount`, `updatedAt`)
    - `RECIPE#<relativeId>#<recipeId>` — Full recipe document (Section 6 schema)
    - `JOB#<jobId>` — Pipeline job record (`jobId`, `relativeId`, `s3Key`, `status`, `transcribeJobName`, `recipeId`, `behindTheScenes`, `createdAt`, `updatedAt`)

Every query and mutation is strictly scoped by `PK = USER#<sub>`, ensuring complete multi-tenant account isolation.

---

## 4. S3 Bucket Layout & CORS

**Bucket Prefixes**
- `uploads/{sub}/{jobId}.{ext}` — Raw video/audio uploaded directly from the browser via presigned `PUT`.
- `transcripts/{jobId}.json` — Output written by Amazon Transcribe and read by `andaaz-job-status`.

**Required S3 Bucket CORS Rule**
```json
[
  {
    "AllowedHeaders": ["*"],
    "AllowedMethods": ["PUT", "GET", "HEAD"],
    "AllowedOrigins": ["https://your-amplify-app.amplifyapp.com", "http://localhost:3000"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3000
  }
]
```

---

## 5. Lambda Environment Variables

| Variable | Description | Example |
| :--- | :--- | :--- |
| `TABLE_NAME` | DynamoDB single-table name | `AndaazSe` |
| `BUCKET_NAME` | S3 bucket for uploads and transcripts | `andaaz-se-media-prod` |
| `BEDROCK_MODEL_ID` | Amazon Bedrock model ID for Converse API | `anthropic.claude-3-5-sonnet-20241022-v2:0` |
| `BEDROCK_REGION` | AWS region where Bedrock model is enabled | `us-east-1` |
| `ALLOWED_ORIGIN` | Frontend origin for CORS header | `https://main.d12345.amplifyapp.com` |
