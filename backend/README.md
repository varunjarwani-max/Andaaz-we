# Andaaz Se — AWS backend

Four Node.js Lambda handlers plus the IAM policy they need. `BACKEND_CONTRACT.md` is the source of truth for request/response shapes, the DynamoDB single-table schema, the S3 layout and CORS.

**Handlers**

| Handler | Route | Runtime deps |
| :--- | :--- | :--- |
| `lambdas/andaaz-presign.mjs` | `POST /uploads/presign` | `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner` |
| `lambdas/andaaz-start-job.mjs` | `POST /jobs` | `@aws-sdk/client-transcribe`, `@aws-sdk/client-dynamodb`, `@aws-sdk/lib-dynamodb` |
| `lambdas/andaaz-job-status.mjs` | `GET /jobs/{jobId}` | `@aws-sdk/client-transcribe`, `@aws-sdk/client-s3`, `@google/genai`, `@aws-sdk/lib-dynamodb` |
| `lambdas/andaaz-recipes-api.mjs` | `GET /relatives`, `PUT /relatives/{relativeId}`, `GET /relatives/{relativeId}/recipes`, `GET|PUT /recipes/{recipeId}` | `@aws-sdk/client-dynamodb`, `@aws-sdk/lib-dynamodb` |

The AWS SDK v3 packages are bundled with the `nodejs20.x` (and later) Lambda runtimes, so the handlers can be zipped as-is with no build step.

## Deploy order

1. **DynamoDB** — create table `AndaazSe`, on-demand billing, partition key `PK` (String), sort key `SK` (String).
2. **S3** — create a private bucket. Apply the CORS rule from `BACKEND_CONTRACT.md` §4 so the browser can `PUT` directly to the presigned URL. Block public access.
3. **IAM** — create a role for the four functions using `iam-policy.json`, replacing `REPLACE_BUCKET_NAME`, `REPLACE_REGION`, and `REPLACE_ACCOUNT_ID`. AWS managed policy `AWSLambdaBasicExecutionRole` covers the log stream setup alongside it.
4. **Gemini API Key** — configure `GEMINI_API_KEY` (with `gemini-4-hydrogen`, available on Google AI Studio's free tier) in the `andaaz-job-status` Lambda environment (or AWS Secrets Manager). Bundle `@google/genai` with `andaaz-job-status`.
5. **Lambdas** — deploy each file as an ES-module handler (`index.mjs`) with `nodejs20.x`. Environment variables for all four:

   | Variable | Notes |
   | :--- | :--- |
   | `TABLE_NAME` | `AndaazSe` |
   | `BUCKET_NAME` | the upload/transcript bucket |
   | `GEMINI_API_KEY` | Google AI Studio Gemini API key |
   | `GEMINI_MODEL_ID` | e.g. `gemini-4-hydrogen` |
   | `ALLOWED_ORIGIN` | the deployed frontend origin, returned as the CORS header |

   Give `andaaz-job-status` a memory/timeout headroom (Gemini API calls run for seconds). It is polled by the client every 3 seconds.

6. **API Gateway** — create an HTTP API with a Cognito JWT authorizer on the user pool, then attach the routes above to the handlers with proxy integration. Every handler derives the user partition from the verified JWT `sub` claim, never from the request body.
7. **Frontend** — set `USE_MOCK: false` and `AUTH_MODE: "cognito"` in `assets/js/01-config.js` and fill in `API_BASE`, `COGNITO_USER_POOL_ID` and `COGNITO_CLIENT_ID`.

## Keeping the prompt in sync

`assets/js/02-bedrock-prompt.js` holds the shared prompt contract. Keep it aligned with `GEMINI_RECIPE_PROMPT` in `andaaz-job-status.mjs` and `GEMINI_RECIPE_SYSTEM_INSTRUCTION` in `lib/recipe-guard.mjs`.
