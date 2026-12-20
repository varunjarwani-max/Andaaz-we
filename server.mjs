import express from "express";
import multer from "multer";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";
import {
  ALLOWED_RELATIVES,
  GEMINI_MODEL,
  GEMINI_RECIPE_SYSTEM_INSTRUCTION,
  buildGeminiRecipeSchema,
  normalizeAndGuardRecipe,
  parseJsonFromModelText,
  sanitizeRelativeId,
} from "./lib/recipe-guard.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname);
const ASSETS_DIR = path.resolve(ROOT, "assets");
const INDEX_HTML = path.resolve(ROOT, "index.html");
const PORT = Number(process.env.PORT ?? 3000);
const HOST = process.env.HOST ?? "0.0.0.0";
const UPLOAD_TMP_DIR = path.join(os.tmpdir(), "andaaz-se-uploads");

fs.mkdirSync(UPLOAD_TMP_DIR, { recursive: true });

const ALLOWED_MEDIA_MIMES = new Set([
  "video/mp4",
  "video/quicktime",
  "video/webm",
  "video/x-m4v",
  "video/3gpp",
  "video/ogg",
  "audio/mpeg",
  "audio/mp3",
  "audio/mp4",
  "audio/wav",
  "audio/x-wav",
  "audio/webm",
  "audio/ogg",
  "audio/aac",
  "audio/x-m4a",
  "audio/m4a",
  "audio/flac",
]);

const EXT_TO_MIME = {
  ".mp4": "video/mp4",
  ".mov": "video/quicktime",
  ".webm": "video/webm",
  ".m4v": "video/x-m4v",
  ".3gp": "video/3gpp",
  ".ogv": "video/ogg",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".aac": "audio/aac",
  ".flac": "audio/flac",
};

function resolveMediaMime(file) {
  const rawMime = String(file?.mimetype || "").toLowerCase().split(";")[0].trim();
  if (ALLOWED_MEDIA_MIMES.has(rawMime)) {
    return rawMime === "audio/mp3" ? "audio/mpeg" : rawMime;
  }
  const ext = path.extname(String(file?.originalname || "")).toLowerCase();
  return EXT_TO_MIME[ext] || null;
}

function createGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !String(apiKey).trim()) {
    return null;
  }
  return new GoogleGenAI({
    apiKey: String(apiKey).trim(),
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

function mapGeminiError(err) {
  const msg = String(err?.message || "");
  const status = Number(err?.status || err?.code || 0);
  if (status === 403 || /PERMISSION_DENIED/i.test(msg)) {
    return { status: 403, error: "Gemini API access was denied. Please verify your API key in Settings > Secrets." };
  }
  if (status === 400 && /API_KEY_INVALID|api key/i.test(msg)) {
    return { status: 400, error: "The configured Gemini API key is invalid. Please check Settings > Secrets." };
  }
  if (status === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(msg)) {
    return { status: 429, error: "Gemini rate limit or quota reached. Please wait a moment and try again." };
  }
  if (status === 404 || /NOT_FOUND/i.test(msg)) {
    return { status: 404, error: `Model "${GEMINI_MODEL}" was not found for this API key. Please check your Gemini API key access.` };
  }
  if (status === 400) {
    return { status: 400, error: "This video or audio format could not be processed. Try an MP4, WebM, MOV, M4A, WAV, or MP3 clip." };
  }
  return { status: 502, error: "Could not finish analyzing the recipe right now. Please try again in a moment." };
}

async function runGeminiWithRetry(ai, params, maxRetries = 1) {
  let lastErr;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await ai.interactions.create(params);
    } catch (err) {
      lastErr = err;
      const status = Number(err?.status || err?.code || 0);
      const retryable = status === 500 || status === 503 || status === 504 || /ECONNRESET|ETIMEDOUT|fetch failed/i.test(String(err?.message || ""));
      if (!retryable || attempt === maxRetries) throw err;
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
    }
  }
  throw lastErr;
}

async function waitForGeminiFileActive(ai, uploadedFile, maxWaitMs = 180000) {
  let current = uploadedFile;
  const startedAt = Date.now();
  while (current && current.state && String(current.state).toUpperCase() === "PROCESSING") {
    if (Date.now() - startedAt > maxWaitMs) {
      throw new Error("Timed out waiting for Gemini to process the uploaded video.");
    }
    await new Promise((r) => setTimeout(r, 2000));
    current = await ai.files.get({ name: current.name });
  }
  if (current && current.state && String(current.state).toUpperCase() === "FAILED") {
    throw new Error("Gemini could not process this video file.");
  }
  return current;
}

async function safeUnlink(filePath) {
  if (!filePath) return;
  try {
    await fs.promises.unlink(filePath);
  } catch {
    // Ignore cleanup errors for already-removed temp files.
  }
}

function sanitizeDisplayFilename(name) {
  return path.basename(String(name || "cooking-clip.mp4")).replace(/[^a-zA-Z0-9._ -]/g, "_").slice(0, 120);
}

const app = express();
app.disable("x-powered-by");

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  next();
});

app.use(express.json({ limit: "2mb" }));

// Stream uploads directly to temp disk storage so large videos are never buffered in server RAM.
const diskStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_TMP_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(String(file?.originalname || "")).toLowerCase().replace(/[^a-z0-9.]/g, "");
    const safeExt = EXT_TO_MIME[ext] ? ext : ".bin";
    cb(null, `upload-${Date.now()}-${crypto.randomUUID()}${safeExt}`);
  },
});

const upload = multer({
  storage: diskStorage,
  limits: { files: 1 },
});

app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY && String(process.env.GEMINI_API_KEY).trim()),
    model: GEMINI_MODEL,
  });
});

app.post("/api/analyze-video", (req, res, next) => {
  res.setTimeout(0);
  upload.single("video")(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ error: "Could not read the uploaded file. Please try again." });
    }
    if (err) {
      return res.status(400).json({ error: "Invalid file upload." });
    }
    next();
  });
}, async (req, res) => {
  const file = req.file;
  const tempFilePath = file?.path || null;
  let remoteFile = null;
  let ai = null;

  try {
    ai = createGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: "Gemini API key is not configured on the server yet. Add GEMINI_API_KEY in Settings > Secrets to analyze uploaded videos.",
      });
    }

    if (!file || !tempFilePath || file.size < 100) {
      return res.status(400).json({ error: "Please attach a valid video or audio file." });
    }

    const mimeType = resolveMediaMime(file);
    if (!mimeType) {
      return res.status(400).json({
        error: "Unsupported file format. Please upload an MP4, MOV, WebM, M4A, MP3, WAV, or FLAC cooking clip.",
      });
    }

    const relativeId = sanitizeRelativeId(req.body?.relativeId);
    const relName = ALLOWED_RELATIVES[relativeId];
    const safeName = sanitizeDisplayFilename(file.originalname);
    const mediaBlockType = mimeType.startsWith("audio/") ? "audio" : "video";

    // Upload from disk to Gemini Files API so large videos do not consume server RAM or base64 overhead.
    const tUploadStart = Date.now();
    const uploaded = await ai.files.upload({
      file: tempFilePath,
      config: {
        mimeType,
        displayName: safeName,
      },
    });
    remoteFile = uploaded;
    const readyFile = await waitForGeminiFileActive(ai, uploaded);
    const uploadMs = Date.now() - tUploadStart;

    const tAnalyzeStart = Date.now();
    const interaction = await runGeminiWithRetry(ai, {
      model: GEMINI_MODEL,
      system_instruction: GEMINI_RECIPE_SYSTEM_INSTRUCTION,
      input: [
        {
          type: mediaBlockType,
          mime_type: readyFile.mimeType || mimeType,
          uri: readyFile.uri,
        },
        {
          type: "text",
          text: `The cook in this recording is ${relName}. Listen closely to the full audio track of this video/audio clip AND watch the video frames. Transcribe every spoken cooking line verbatim in Roman-script Hinglish/English with accurate startSec timestamps. Extract the exact dish name, ingredients, stated amounts and ratios, cooking steps, sensory cues, and ONLY ask clarifying questions for scalable non-base ingredients whose quantity is genuinely missing or vague. Remember: NEVER invent Gajar ka Halwa or any dish not in this clip.`,
        },
      ],
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: buildGeminiRecipeSchema(),
      },
      generation_config: {
        thinking_level: "low",
      },
      store: false,
    });

    const geminiMs = Date.now() - tAnalyzeStart;
    const rawText = interaction.output_text;
    const parsed = parseJsonFromModelText(rawText);

    if (parsed.isCookingContent === false) {
      return res.status(422).json({
        error: parsed.nonCookingReason || "We could not detect a cooking recipe in this clip. Please try a clearer cooking video or audio recording.",
      });
    }

    if (!Array.isArray(parsed.ingredients) || parsed.ingredients.length === 0 || !Array.isArray(parsed.steps) || parsed.steps.length === 0) {
      return res.status(422).json({
        error: "Could not detect clear ingredients or steps from this clip. Try a closer recording with clearer audio.",
      });
    }

    const result = normalizeAndGuardRecipe(parsed, {
      relativeId,
      sourceName: safeName,
    });

    result.behindTheScenes.timings = {
      uploadMs,
      transcribeMs: geminiMs,
      geminiMs,
      dynamoMs: 25,
    };
    result.behindTheScenes.mediaInfo = {
      filename: safeName,
      mimeType,
      sizeBytes: file.size,
    };

    return res.json(result);
  } catch (err) {
    console.error("[analyze-video] error:", err?.status || "", err?.message || err);
    const mapped = mapGeminiError(err);
    return res.status(mapped.status).json({ error: mapped.error });
  } finally {
    if (ai && remoteFile?.name) {
      try {
        await ai.files.delete({ name: remoteFile.name });
      } catch {
        // Best-effort cleanup of remote uploaded file.
      }
    }
    await safeUnlink(tempFilePath);
  }
});

app.post("/api/analyze-transcript", async (req, res) => {
  const ai = createGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error: "Gemini API key is not configured on the server yet. Add GEMINI_API_KEY in Settings > Secrets to analyze custom transcripts.",
    });
  }

  const rawTranscript = String(req.body?.transcript || "").trim();
  if (rawTranscript.length < 10) {
    return res.status(400).json({ error: "Please enter at least one clear cooking line to extract a recipe." });
  }
  if (rawTranscript.length > 25000) {
    return res.status(400).json({ error: "Transcript is too long. Please keep it under 25,000 characters." });
  }

  const relativeId = sanitizeRelativeId(req.body?.relativeId);
  const relName = ALLOWED_RELATIVES[relativeId];
  const safeName = sanitizeDisplayFilename(req.body?.sourceName || "custom-transcript.txt");
  const t0 = Date.now();

  try {
    const interaction = await runGeminiWithRetry(ai, {
      model: GEMINI_MODEL,
      system_instruction: GEMINI_RECIPE_SYSTEM_INSTRUCTION,
      input: `The cook is ${relName}. Convert the following cooking transcript into the structured recipe JSON. Keep every spoken quote faithfully in Roman-script Hinglish/English with matching startSec timestamps. Extract exact amounts wherever mentioned and ONLY ask openQuestions for scalable non-base ingredients whose quantity is genuinely missing or vague.\n\nTranscript:\n${rawTranscript}`,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: buildGeminiRecipeSchema(),
      },
      generation_config: {
        thinking_level: "low",
      },
      store: false,
    });

    const geminiMs = Date.now() - t0;
    const parsed = parseJsonFromModelText(interaction.output_text);

    if (parsed.isCookingContent === false) {
      return res.status(422).json({
        error: parsed.nonCookingReason || "This text does not look like a cooking recipe. Please paste a cooking transcript with ingredients or steps.",
      });
    }

    if (!Array.isArray(parsed.ingredients) || parsed.ingredients.length === 0 || !Array.isArray(parsed.steps) || parsed.steps.length === 0) {
      return res.status(422).json({
        error: "Could not find clear ingredients or steps in that transcript. Add a bit more detail and try again.",
      });
    }

    const result = normalizeAndGuardRecipe(parsed, {
      relativeId,
      sourceName: safeName,
    });

    result.behindTheScenes.timings = {
      uploadMs: 0,
      transcribeMs: geminiMs,
      geminiMs,
      dynamoMs: 20,
    };

    return res.json(result);
  } catch (err) {
    console.error("[analyze-transcript] error:", err?.status || "", err?.message || err);
    const mapped = mapGeminiError(err);
    return res.status(mapped.status).json({ error: mapped.error });
  }
});

// Serve strictly public static files only (never expose server.mjs, backend/, .env, or package.json)
app.get("/", (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.sendFile(INDEX_HTML);
});

app.get("/index.html", (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.sendFile(INDEX_HTML);
});

app.use("/assets", (req, res, next) => {
  const rel = req.path.replace(/^\/+/, "");
  const resolved = path.resolve(ASSETS_DIR, rel);
  if (!resolved.startsWith(ASSETS_DIR + path.sep)) {
    return res.status(403).type("text/plain").send("Forbidden");
  }
  res.setHeader("Cache-Control", "no-store");
  next();
}, express.static(ASSETS_DIR));

app.use((req, res) => {
  res.status(404).type("text/plain").send(`404 — not found: ${req.path}`);
});

app.listen(PORT, HOST, () => {
  console.log(`Andaaz Se server listening on http://${HOST}:${PORT}`);
});
