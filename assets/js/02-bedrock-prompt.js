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
1. Choose the main ingredient as baseIngredientId and give it ratioToBase = 1.0. Define every other ratioToBase as the number of that ingredient's displayUnit per exactly 1 displayUnit of the base ingredient. For example, 200 g onions per 1000 g potatoes means ratioToBase = 0.2 when both use g; 250 ml water per 100 g lentils means 2.5 when water uses ml and lentils use g. Never use a recipe-specific constant or assume a familiar dish's usual proportions.
2. Use quantities and ingredient names supported by the transcript. Do not turn an imprecise phrase into a falsely exact quantity. If a quantity is explicit or can be calculated from explicit amounts, set vague = false and do not ask about it. Ask an ingredient openQuestion only when its amount is genuinely missing or described imprecisely and the ratio cannot be recovered; set vague = true, preserve the exact phrase, and provide a clearly labeled practical suggestedRatio.
3. For salt, spices, and garnishes that do not scale linearly, set scalesLinearly = false.
4. Preserve sensory cues in lookForThis with their step numbers. Do not invent sensory cues or cooking steps absent from the transcript.
5. Keep each speaker's Hinglish line verbatim in steps[].originalQuote with its exact startSec timestamp. Write clear first-timer instructions only from what the transcript supports; omit unsupported details rather than filling gaps with generic recipe knowledge.
6. Set yield.statedInVideo = true only when the speaker explicitly states the final output amount. Otherwise set it to false and ratioToBase to null. Never create an openQuestion for yield; the app must not interrupt the cook to ask about yield.
7. Write steps[].originalQuote and ingredients[].vagueQuote in Roman-script Hinglish only. Transliterate any non-Latin transcript text into Roman letters. Never output Devanagari in any field.`;
