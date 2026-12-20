/* Andaaz Se — frontend script 02 of 14: Amazon Bedrock recipe-extraction prompt
   Classic script: shares one global scope with the other numbered scripts,
   so the load order in index.html matters. */

    /* =========================================================================
       2. AMAZON BEDROCK SYSTEM PROMPT (Single source of truth for real backend)
       ========================================================================= */

    const BEDROCK_RECIPE_PROMPT = `You are a culinary archivist converting an Indian family cooking video transcript (Hindi/Hinglish/English) into a structured JSON recipe.
Output ONLY valid JSON matching this exact schema — no markdown fences, no commentary:
{
  "recipeId": "string",
  "relativeId": "string",
  "title": "string",
  "dish": "string",
  "createdAt": "ISO-8601 string",
  "sourceS3Key": "string",
  "baseIngredientId": "string (id of the main anchor ingredient, e.g. carrots or toor_dal)",
  "ingredients": [
    {
      "id": "string",
      "name": "string",
      "ratioToBase": number,
      "displayUnit": "g | ml | tbsp | tsp | pcs | pinch",
      "vague": boolean,
      "vagueQuote": "string (exact phrase from transcript if vague, else empty string)",
      "suggestedRatio": number,
      "scalesLinearly": boolean,
      "note": "string"
    }
  ],
  "yield": { "ratioToBase": number | null, "unit": "g | ml | bowls | pcs", "statedInVideo": boolean },
  "steps": [
    { "n": number, "text": "string (clear first-timer instruction)", "originalQuote": "string (verbatim Hinglish quote)", "startSec": number, "timerSeconds": number, "sensoryCue": "string" }
  ],
  "lookForThis": [ { "cue": "string (verbatim sensory cue)", "atStep": number } ],
  "confidence": number (0 to 1),
  "openQuestions": [ { "id": "string", "question": "string", "field": "yield | ingredient:<id>" } ]
}
Rules:
1. Choose the single main ingredient as baseIngredientId with ratioToBase = 1.0 and express every other ingredient's ratioToBase in THAT ingredient's own displayUnit per 1 unit of baseIngredient.displayUnit. Example: if baseIngredient is carrots in "g" (1000 g) and the recipe uses 4 tbsp ghee, then for displayUnit "tbsp" ratioToBase MUST be 0.004 (4 / 1000), NOT 0.06. Prefer "g" for solids and "ml" for liquids whenever possible; only use "tbsp", "tsp", or "pcs" when ratioToBase is exact in that unit per 1 base unit.
2. For salt, whole/ground spices, and garnishes that do not scale linearly, set scalesLinearly = false.
3. For any quantity described by feel ("thoda sa", "apne hisaab se", "andaaz se", "itna ki"), set vague = true, keep vagueQuote verbatim, provide a realistic suggestedRatio, and add one openQuestion with field "ingredient:<id>".
4. Preserve every sensory cue verbatim in lookForThis with its step number.
5. Keep each speaker's original Hinglish line verbatim in steps[].originalQuote with its exact startSec timestamp.
6. Set yield.statedInVideo = true ONLY if the speaker explicitly states the final output amount; otherwise set yield.statedInVideo = false, yield.ratioToBase = null, and add one openQuestion {"id":"q-yield","question":"About how much did this make?","field":"yield"}.
7. Never invent steps, ingredients, or facts not grounded in the transcript.
8. Write steps[].originalQuote and ingredients[].vagueQuote in Roman-script Hinglish only. If the transcript contains Devanagari (or any other non-Latin script), transliterate it into Roman letters (e.g. "थोड़ा सा" -> "thoda sa"). Never output Devanagari in any field.`;
