hy

# Andaaz Se

Turn a family cooking video into a written, scalable recipe — keeping the exact Hinglish lines your dadi, nani and mummy actually said.

The frontend is served alongside an Express server (`server.mjs`) that uses the Gemini API (`gemini-4-hydrogen` via `GEMINI_API_KEY`) to listen to uploaded videos, transcribe audio, and extract recipes. For AWS deployment, the backend pipeline uses S3 upload → Amazon Transcribe → Gemini API → DynamoDB, behind API Gateway.

---

## Project layout

```
index.html                     page markup only (header, sidebar, main stage, modals)
assets/
  css/styles.css               design tokens, base styling, loading animations, PDF card frame
  js/
    00-tailwind-config.js      Tailwind Play CDN theme (cream / saffron / marigold / cocoa + fonts)
    01-config.js               AWS wiring: CONFIG flags, API base, Cognito pool, auth token
    02-bedrock-prompt.js       Recipe JSON extraction prompt contract for Gemini API
    03-recipe-normalizer.js    normalizeRecipe() + scaleRecipe() — ratio math, nothing else
    04-mock-extraction.js      offline engine: sample transcripts, vague-phrase patterns, mockExtract()
    05-family-data.js          relative metadata, SVG avatars, seeded demo accounts
    06-state-and-api.js        AppState, localStorage persistence, callApi()/api() client
    07-utilities.js            escaping, time formatting, toasts, timer bookkeeping
    08-view-shell.js           sidebar, behind-the-scenes panel, architecture modal
    09-view-relative.js        View A — relative page: quote, photo upload, recipe grid
    10-view-add-recipe.js      View B — add a recipe: record, upload, sample
    11-view-loading.js         View C — Dadi loading screen
    12-view-recipe.js          Views D/E — recipe page: video jump, scaler, inline questions
    13-pdf-card.js             live client-side recipe card preview + jsPDF download
    14-app-bootstrap.js        master render and global navigation wiring
backend/
  BACKEND_CONTRACT.md          HTTP API, DynamoDB single-table schema, S3 layout, env vars
  iam-policy.json              least-privilege execution role policy (has REPLACE_ placeholders)
  lambdas/                     the four Node.js Lambda handlers
scripts/dev-server.mjs         zero-dependency static server used for the local preview
```

## Where to edit what

| I want to change… | Edit this |
| :--- | :--- |
| Page structure, buttons, modal shells | `index.html` |
| Colours, fonts, spacing tokens, animations | `assets/css/styles.css` and `assets/js/00-tailwind-config.js` |
| API endpoint, Cognito pool, mock/live switch | `assets/js/01-config.js` |
| What the AI is asked to produce | `assets/js/02-bedrock-prompt.js` |
| How quantities scale (the ratio math) | `assets/js/03-recipe-normalizer.js` |
| The offline demo recipes and transcripts | `assets/js/04-mock-extraction.js`, `assets/js/05-family-data.js` |
| Screen layout for one screen only | the matching `assets/js/0N-view-*.js` file |

## Running it locally

```bash
npm run dev      # http://localhost:3000
```

Any static file server works — there are no dependencies and no build step.

## Switching from mock mode to the real backend

1. Deploy the AWS resources (see `backend/README.md`).
2. Open `assets/js/01-config.js` and set:
   - `USE_MOCK: false`
   - `AUTH_MODE: "cognito"`
   - `API_BASE` → your API Gateway invoke URL
   - `COGNITO_USER_POOL_ID` / `COGNITO_CLIENT_ID`
3. Store the signed-in Cognito ID token under the `andaaz_cognito_id_token` localStorage key (that is what `CONFIG.getAuthToken()` reads), or replace that function with your real sign-in flow.

## Notes on how this was split

The original single-file build (a 2,672-line HTML file) was split into the files above. All application code was moved **verbatim** — nothing was rewritten, and the original indentation, comments, prompts and template strings are unchanged, so the rendered result is identical.

The numbered scripts are classic scripts, not modules: they share one global scope, which is why each `assets/js/0N-*.js` file must keep its position in `index.html`. Declarations were checked at split time, so no top-level name is declared twice.
