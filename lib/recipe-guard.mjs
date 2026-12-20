// Pure recipe normalization, smart question-gating, and Gemini schema helpers.
// Used by server.mjs and unit-tested with node:test.

export const ALLOWED_RELATIVES = {
  dadi: "Dadi",
  nani: "Nani",
  mummy: "Mummy",
  didi: "Didi",
  chachi: "Chachi",
  masi: "Masi",
  bua: "Bua",
};

export const VALID_UNITS = new Set(["g", "ml", "tbsp", "tsp", "pcs", "pinch"]);

export const VAGUE_PHRASE_PATTERNS = [
  "thoda sa",
  "thodi si",
  "thodi",
  "thode",
  "apne hisaab se",
  "apne hisab se",
  "andaaz se",
  "andaaze se",
  "andaze se",
  "swaad anusaar",
  "swaad anusar",
  "swad anusaar",
  "swad anusar",
  "chutki bhar",
  "itna ki",
  "bas dhak jaye",
  "do ungli upar",
  "zarurat ke hisaab se",
  "zarurat anusaar",
  "a little",
  "a bit",
  "some ",
  "as needed",
  "to taste",
  "eyeball",
  "splash of",
  "handful",
  "mutthi bhar",
];

export const GEMINI_MODEL = "gemini-4-hydrogen";

export function sanitizeRelativeId(relativeId) {
  const key = String(relativeId || "").trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(ALLOWED_RELATIVES, key) ? key : "dadi";
}

export function detectVagueSpots(transcript) {
  const spots = [];
  if (!Array.isArray(transcript)) return spots;
  for (const seg of transcript) {
    const text = String(seg?.text || "");
    const lower = text.toLowerCase();
    const startSec = Math.max(0, Math.floor(Number(seg?.startSec) || 0));
    for (const pat of VAGUE_PHRASE_PATTERNS) {
      if (lower.includes(pat)) {
        spots.push({ startSec, phrase: pat.trim(), context: text });
      }
    }
  }
  return spots;
}

export function parseJsonFromModelText(text) {
  const raw = String(text || "").trim();
  if (!raw) throw new Error("Empty response from model");
  const stripped = raw
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    return JSON.parse(stripped);
  } catch {
    const firstBrace = stripped.indexOf("{");
    const lastBrace = stripped.lastIndexOf("}");
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      return JSON.parse(stripped.slice(firstBrace, lastBrace + 1));
    }
    throw new Error("Model output was not valid JSON");
  }
}

export function parseExplicitAmountNumber(statedAmountText, displayUnit) {
  const txt = String(statedAmountText || "").trim().toLowerCase();
  if (!txt) return null;
  const numMatch = txt.match(/(\d+(?:\.\d+)?)\s*(kg|kilo|g|gm|gms|gram|grams|l|litre|liter|ml|cup|cups|katori|tbsp|tablespoon|tablespoons|tsp|teaspoon|teaspoons|pcs|pc|piece|pieces|pinch)?/i);
  if (!numMatch) return null;
  let val = Number(numMatch[1]);
  if (!Number.isFinite(val) || val <= 0) return null;
  const unit = (numMatch[2] || "").toLowerCase();
  if ((unit === "kg" || unit === "kilo") && displayUnit === "g") val *= 1000;
  if ((unit === "l" || unit === "litre" || unit === "liter") && displayUnit === "ml") val *= 1000;
  if ((unit === "cup" || unit === "cups") && displayUnit === "ml") val *= 240;
  if ((unit === "cup" || unit === "cups") && displayUnit === "g") val *= 200;
  if (unit === "katori" && displayUnit === "ml") val *= 150;
  if (unit === "katori" && displayUnit === "g") val *= 150;
  return val;
}

export function shortIngredientLabel(name) {
  return String(name || "ingredient")
    .split(",")[0]
    .split("(")[0]
    .trim()
    .toLowerCase() || "ingredient";
}

export function normalizeAndGuardRecipe(raw, { relativeId = "dadi", sourceName = "", transcriptFallback = [] } = {}) {
  if (!raw || typeof raw !== "object") {
    throw new Error("Recipe object is missing");
  }
  const safeRelId = sanitizeRelativeId(relativeId || raw.relativeId);
  const relName = ALLOWED_RELATIVES[safeRelId];
  const recipeId = `rec_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

  const transcriptRaw = Array.isArray(raw.transcript) && raw.transcript.length > 0
    ? raw.transcript
    : transcriptFallback;

  const transcript = transcriptRaw
    .map((seg) => ({
      startSec: Math.max(0, Math.floor(Number(seg?.startSec) || 0)),
      text: String(seg?.text || "").trim(),
    }))
    .filter((seg) => seg.text.length > 0);

  const rawIngredients = Array.isArray(raw.ingredients) ? raw.ingredients : [];
  const rawBaseId = String(raw.baseIngredientId || rawIngredients[0]?.id || "main_base").trim();
  const baseIdx = Math.max(0, rawIngredients.findIndex((i) => String(i?.id || "").trim() === rawBaseId));
  const baseIngredientId = String(rawIngredients[baseIdx]?.id || rawBaseId || "ing_1").trim();

  const normalizeRatio = (val) => {
    const n = Number(val);
    return Number.isFinite(n) && n > 0 ? Number(n.toFixed(4)) : null;
  };

  let baseAmountInVideo = null;
  const ingredients = rawIngredients.map((ing, idx) => {
    const id = String(ing?.id || `ing_${idx + 1}`).trim() || `ing_${idx + 1}`;
    const name = String(ing?.name || `Ingredient ${idx + 1}`).trim();
    const displayUnit = VALID_UNITS.has(ing?.displayUnit) ? ing.displayUnit : "g";
    const isBase = id === baseIngredientId;
    const scalesLinearly = isBase
      ? true
      : typeof ing?.scalesLinearly === "boolean"
        ? ing.scalesLinearly
        : true;
    const statedAmountText = String(ing?.statedAmountText || "").trim();
    const vagueQuote = String(ing?.vagueQuote || "").trim();
    const modelExplicit = Boolean(ing?.explicitInVideo);
    const hasConcreteStatedAmount = statedAmountText.length > 0 && /\d/.test(statedAmountText);
    const explicitInVideo = isBase
      ? (modelExplicit || hasConcreteStatedAmount)
      : (modelExplicit || (hasConcreteStatedAmount && !ing?.vague));

    if (isBase && hasConcreteStatedAmount) {
      baseAmountInVideo = parseExplicitAmountNumber(statedAmountText, displayUnit);
    }

    // Core smart-question rule:
    // - If the amount was explicitly stated in the video, NEVER mark it vague.
    // - The base ingredient itself is the reference anchor (ratio 1.0), so never ask for its ratio.
    // - Non-linear taste-only items (salt/spices/garnish) are "Taste as you go", never asked as ratios.
    let vague = false;
    if (!isBase && scalesLinearly && !explicitInVideo) {
      vague = Boolean(ing?.vague) || (!hasConcreteStatedAmount && vagueQuote.length > 0);
    }

    const suggestedRatio = isBase
      ? 1.0
      : (normalizeRatio(ing?.suggestedRatio ?? ing?.ratioToBase) ?? 0.05);
    const ratioToBase = isBase
      ? 1.0
      : (normalizeRatio(ing?.ratioToBase) ?? suggestedRatio);

    return {
      id,
      name,
      ratioToBase,
      displayUnit,
      explicitInVideo,
      statedAmountText: explicitInVideo ? statedAmountText : "",
      vague,
      vagueQuote: vague ? vagueQuote : "",
      suggestedRatio,
      scalesLinearly,
      note: String(ing?.note || "").trim(),
    };
  });

  if (!baseAmountInVideo && Number(raw.baseAmountInVideo) > 0) {
    baseAmountInVideo = Number(raw.baseAmountInVideo);
  }

  const ingById = new Map(ingredients.map((i) => [i.id, i]));
  const seenQuestionFields = new Set();
  const openQuestions = [];

  for (const q of Array.isArray(raw.openQuestions) ? raw.openQuestions : []) {
    const field = String(q?.field || "").trim();
    if (!field || field === "yield" || !field.startsWith("ingredient:")) continue;
    const ingId = field.slice("ingredient:".length);
    const ing = ingById.get(ingId);
    if (!ing) continue;
    // Drop questions for base, non-linear, explicitly stated, or non-vague ingredients!
    if (ing.id === baseIngredientId || !ing.scalesLinearly || ing.explicitInVideo || !ing.vague) {
      continue;
    }
    if (seenQuestionFields.has(field)) continue;
    seenQuestionFields.add(field);
    openQuestions.push({
      id: String(q?.id || `q-${ing.id}`),
      question: String(q?.question || `How much ${shortIngredientLabel(ing.name)} did ${relName} use?`).trim(),
      field,
    });
  }

  // Ensure genuinely vague scalable ingredients (without stated amounts) get one concise question.
  for (const ing of ingredients) {
    const field = `ingredient:${ing.id}`;
    if (
      ing.id !== baseIngredientId &&
      ing.scalesLinearly &&
      !ing.explicitInVideo &&
      ing.vague &&
      !seenQuestionFields.has(field)
    ) {
      seenQuestionFields.add(field);
      openQuestions.push({
        id: `q-${ing.id}`,
        question: `How much ${shortIngredientLabel(ing.name)} did ${relName} use?`,
        field,
      });
    }
  }

  const rawYield = raw.yield && typeof raw.yield === "object" ? raw.yield : {};
  const yRatio = Number(rawYield.ratioToBase);
  const statedYield = Boolean(rawYield.statedInVideo && Number.isFinite(yRatio) && yRatio > 0);
  const yieldObj = {
    ratioToBase: statedYield ? Number(yRatio.toFixed(4)) : null,
    unit: String(rawYield.unit || "g").trim() || "g",
    statedInVideo: statedYield,
  };

  const steps = (Array.isArray(raw.steps) ? raw.steps : [])
    .map((st, idx) => ({
      n: Number(st?.n) || idx + 1,
      text: String(st?.text || "").trim(),
      originalQuote: String(st?.originalQuote || "").trim(),
      startSec: Math.max(0, Math.floor(Number(st?.startSec) || 0)),
      timerSeconds: Math.max(0, Math.floor(Number(st?.timerSeconds) || 0)),
      sensoryCue: String(st?.sensoryCue || "").trim(),
    }))
    .filter((st) => st.text.length > 0 || st.originalQuote.length > 0);

  const lookForThis = (Array.isArray(raw.lookForThis) ? raw.lookForThis : [])
    .map((c) => ({
      cue: String(c?.cue || "").trim(),
      atStep: Math.max(1, Number(c?.atStep) || 1),
    }))
    .filter((c) => c.cue.length > 0);

  const scalableNonBase = ingredients.filter((i) => i.id !== baseIngredientId && i.scalesLinearly);
  const detectedCount = scalableNonBase.filter((i) => i.explicitInVideo).length;
  const detectionRatio = scalableNonBase.length > 0 ? detectedCount / scalableNonBase.length : 1;
  const computedConfidence = Math.max(
    0.5,
    Math.min(0.98, Number((0.68 + detectionRatio * 0.28 - openQuestions.length * 0.04).toFixed(2)))
  );

  const dish = String(raw.dish || "").trim() || "Family Dish";
  const rawTitle = String(raw.title || "").trim();
  const title = rawTitle || `${relName}'s ${dish}`;

  return {
    recipe: {
      recipeId,
      relativeId: safeRelId,
      title,
      dish,
      createdAt: new Date().toISOString(),
      sourceS3Key: sourceName ? `local-upload/${sourceName}` : `local-clip/${recipeId}`,
      baseIngredientId,
      baseAmountInVideo: baseAmountInVideo && baseAmountInVideo > 0 ? baseAmountInVideo : null,
      ingredients,
      yield: yieldObj,
      steps,
      lookForThis,
      transcript,
      confidence: computedConfidence,
      openQuestions,
      analyzedBy: "gemini",
      modelId: GEMINI_MODEL,
    },
    behindTheScenes: {
      transcript,
      vagueSpots: detectVagueSpots(transcript),
      modelId: GEMINI_MODEL,
      detectedCount: ingredients.filter((i) => i.explicitInVideo).length,
      vagueCount: openQuestions.length,
    },
  };
}

export function buildGeminiRecipeSchema() {
  return {
    type: "object",
    properties: {
      isCookingContent: {
        type: "boolean",
        description: "True only if the video/audio/transcript actually describes cooking or preparing food or a drink.",
      },
      nonCookingReason: {
        type: "string",
        description: "If isCookingContent is false, short polite explanation of why no recipe could be extracted.",
      },
      title: { type: "string", description: "Friendly title including relative name and actual dish name." },
      dish: { type: "string", description: "Exact dish name derived from the video or transcript." },
      baseIngredientId: { type: "string", description: "id of the primary anchor ingredient." },
      baseAmountInVideo: {
        type: "number",
        description: "Numeric amount of the base ingredient stated in the video (in its displayUnit), or 0 if not stated.",
      },
      transcript: {
        type: "array",
        description: "Chronological timestamped transcript of what the speaker actually said, in Roman-script Hinglish or English.",
        items: {
          type: "object",
          properties: {
            startSec: { type: "integer" },
            text: { type: "string" },
          },
          required: ["startSec", "text"],
        },
      },
      ingredients: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "string" },
            name: { type: "string" },
            ratioToBase: { type: "number" },
            displayUnit: { type: "string", enum: ["g", "ml", "tbsp", "tsp", "pcs", "pinch"] },
            explicitInVideo: {
              type: "boolean",
              description: "TRUE if the speaker stated a concrete numeric or measurable quantity (e.g. '2 tbsp', '500 g', '1 cup', '2 medium onions'). FALSE only if missing or vague.",
            },
            statedAmountText: {
              type: "string",
              description: "Exact phrase for the stated amount from the transcript (e.g. '500 g', '2 tbsp', '1 cup'). Empty string if not stated.",
            },
            vague: {
              type: "boolean",
              description: "TRUE ONLY when scalesLinearly is true AND explicitInVideo is false AND the amount is missing or genuinely vague.",
            },
            vagueQuote: { type: "string" },
            suggestedRatio: { type: "number" },
            scalesLinearly: { type: "boolean" },
            note: { type: "string" },
          },
          required: ["id", "name", "ratioToBase", "displayUnit", "explicitInVideo", "statedAmountText", "vague", "vagueQuote", "suggestedRatio", "scalesLinearly", "note"],
        },
      },
      yield: {
        type: "object",
        properties: {
          ratioToBase: { type: "number" },
          unit: { type: "string" },
          statedInVideo: { type: "boolean" },
        },
        required: ["ratioToBase", "unit", "statedInVideo"],
      },
      steps: {
        type: "array",
        items: {
          type: "object",
          properties: {
            n: { type: "integer" },
            text: { type: "string" },
            originalQuote: { type: "string" },
            startSec: { type: "integer" },
            timerSeconds: { type: "integer" },
            sensoryCue: { type: "string" },
          },
          required: ["n", "text", "originalQuote", "startSec", "timerSeconds", "sensoryCue"],
        },
      },
      lookForThis: {
        type: "array",
        items: {
          type: "object",
          properties: {
            cue: { type: "string" },
            atStep: { type: "integer" },
          },
          required: ["cue", "atStep"],
        },
      },
      openQuestions: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "string" },
            question: { type: "string" },
            field: { type: "string" },
          },
          required: ["id", "question", "field"],
        },
      },
    },
    required: [
      "isCookingContent",
      "title",
      "dish",
      "baseIngredientId",
      "baseAmountInVideo",
      "transcript",
      "ingredients",
      "yield",
      "steps",
      "lookForThis",
      "openQuestions",
    ],
  };
}

export const GEMINI_RECIPE_SYSTEM_INSTRUCTION = `You are a culinary archivist converting a family cooking video, audio clip, or transcript (Hindi, Hinglish, regional Indian languages, or English) into a structured, scalable JSON recipe.

CRITICAL RULES:
1. Extract ONLY the actual dish and content present in the input. NEVER invent or substitute Gajar ka Halwa, Dal Tadka, or any other dish that is not in the video/audio/transcript.
2. If the media/text does NOT contain cooking or recipe instructions (e.g. blank audio, unrelated clip, random text), set isCookingContent = false and provide a brief polite nonCookingReason.
3. Listen carefully to the entire audio track of the video/audio clip (including quiet kitchen speech, Hindi/Hinglish/regional code-switching, and spoken numbers) and transcribe every spoken cooking line verbatim into transcript[] with accurate chronological startSec timestamps (in seconds). Write all transcript lines, originalQuote, and vagueQuote in Roman-script Hinglish or English — NEVER output Devanagari or other non-Latin scripts.
4. Also pay attention to visible on-screen text, measuring spoons, bowls, labels, and actions in the video to identify ingredients and stated amounts accurately.
5. Choose the main ingredient as baseIngredientId and give it ratioToBase = 1.0. If the speaker states its numeric amount (e.g. 500 g, 1 kg, 2 cups, 4 pieces), set baseAmountInVideo to that amount converted into its displayUnit (e.g. 1 kg -> 1000 g, 2 cups milk -> 480 ml).
6. Define every other ingredient's ratioToBase as the number of that ingredient's displayUnit per exactly 1 displayUnit of the base ingredient. Use realistic conversions when needed (1 cup liquid ≈ 240 ml, 1 katori ≈ 150 g/ml, 1 tbsp ≈ 15 ml or 12 g, 1 tsp ≈ 5 ml or 4 g).
7. CRITICAL — EXPLICIT VS VAGUE AMOUNTS (DO NOT OVER-ASK!):
   - If the speaker ALREADY states a numeric or measurable amount (e.g., "500 gram paneer", "2 tablespoon oil", "1 cup water", "3 medium tomatoes", "ek katori dahi", "4 laung", "1 inch adrak"), set explicitInVideo = true, put the exact phrase in statedAmountText, set vague = false, and DO NOT add an openQuestion for it!
   - If an ingredient is salt, spices, fresh coriander, lemon squeeze, or garnish adjusted to taste, set scalesLinearly = false, vague = false, and DO NOT add an openQuestion for it!
   - The baseIngredientId itself is the anchor — NEVER add an openQuestion for baseIngredientId!
   - Set vague = true and add an openQuestion ONLY when a scalable non-base ingredient's quantity is genuinely missing OR phrased vaguely ("thoda sa", "apne hisaab se", "andaaz se", "itna ki", "as needed") and cannot be recovered from the video/transcript. Keep openQuestions minimal and genuinely helpful!
   - NEVER create an openQuestion for yield.
8. Set yield.statedInVideo = true ONLY if the speaker explicitly says how much the recipe makes (e.g. "makes 4 plates", "ye 500g banega"). Otherwise set statedInVideo = false and ratioToBase = 0.
9. Preserve every helpful visual, texture, sound, or aroma cue in lookForThis[] linked to its step number, and in steps[].sensoryCue.
10. Write crisp, warm, clear first-timer instructions in steps[].text while preserving the speaker's verbatim Roman-script line in steps[].originalQuote with its matching startSec timestamp. Set realistic timerSeconds (0 if no wait/cook time applies).`;
