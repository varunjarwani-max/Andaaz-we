// lambdas/andaaz-job-status.mjs (Node.js 20 ESM)
import { TranscribeClient, GetTranscriptionJobCommand } from "@aws-sdk/client-transcribe";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { BedrockRuntimeClient, ConverseCommand } from "@aws-sdk/client-bedrock-runtime";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, PutCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { randomUUID } from "node:crypto";

const {
  TABLE_NAME,
  BUCKET_NAME,
  BEDROCK_MODEL_ID = "anthropic.claude-3-5-sonnet-20241022-v2:0",
  BEDROCK_REGION = process.env.AWS_REGION || "us-east-1",
  ALLOWED_ORIGIN = "*"
} = process.env;

const transcribe = new TranscribeClient({});
const s3 = new S3Client({});
const bedrock = new BedrockRuntimeClient({ region: BEDROCK_REGION });
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));

const corsHeaders = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Content-Type": "application/json"
};

const BEDROCK_RECIPE_PROMPT = `You are a culinary archivist converting an Indian family cooking video transcript (Hindi/Hinglish/English) into a structured JSON recipe.
Output ONLY valid JSON matching this exact schema — no markdown fences, no commentary:
{recipeId, relativeId, title, dish, createdAt, sourceS3Key, baseIngredientId, ingredients:[{id, name, ratioToBase, displayUnit, vague, vagueQuote, suggestedRatio, scalesLinearly, note}], yield:{ratioToBase, unit, statedInVideo}, steps:[{n, text, originalQuote, startSec, timerSeconds, sensoryCue}], lookForThis:[{cue, atStep}], confidence, openQuestions:[{id, question, field}]}
Rules:
1. Choose the main ingredient as baseIngredientId and give it ratioToBase = 1.0. Define every other ratioToBase as the number of that ingredient's displayUnit per exactly 1 displayUnit of the base ingredient. Calculate from transcript amounts; never assume familiar-dish proportions or insert a recipe-specific constant.
2. Use only ingredients and quantities supported by the transcript. If a quantity is explicit or calculable from explicit amounts, mark it not vague and do not ask about it. Ask an ingredient question only when an amount is genuinely missing or imprecise and the ratio cannot be recovered; preserve the exact phrase and mark suggestedRatio as an estimate.
3. Set scalesLinearly = false for salt, spices, and garnishes that do not scale linearly.
4. Preserve supported sensory cues with atStep. Do not invent cues, ingredients, or cooking steps; omit unsupported details instead of filling gaps with generic recipe knowledge.
5. Keep each original Hinglish quote verbatim in originalQuote with its exact startSec.
6. Set yield.statedInVideo = true only if explicitly stated; otherwise set yield.ratioToBase = null and statedInVideo = false. Never add an openQuestion for yield.
7. Output Roman-script Hinglish in originalQuote and vagueQuote; transliterate non-Latin transcript text. Never output Devanagari.`;

function buildTimestampedSegments(transcribeJson) {
  const items = transcribeJson?.results?.items || [];
  const segments = [];
  let current = { startSec: 0, words: [] };
  for (const item of items) {
    const content = item.alternatives?.[0]?.content || "";
    if (item.type === "pronunciation") {
      if (current.words.length === 0) current.startSec = Math.floor(parseFloat(item.start_time || "0"));
      current.words.push(content);
    } else if (item.type === "punctuation") {
      if (current.words.length > 0) current.words[current.words.length - 1] += content;
      if (/[.!?।]/.test(content)) {
        segments.push({ startSec: current.startSec, text: current.words.join(" ") });
        current = { startSec: 0, words: [] };
      }
    }
  }
  if (current.words.length > 0) {
    segments.push({ startSec: current.startSec, text: current.words.join(" ") });
  }
  return segments;
}

export const handler = async (event) => {
  if (event.requestContext?.http?.method === "OPTIONS" || event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers: corsHeaders, body: "" };
  }

  try {
    const sub = event.requestContext?.authorizer?.jwt?.claims?.sub
      || event.requestContext?.authorizer?.claims?.sub;
    if (!sub) {
      return { statusCode: 401, headers: corsHeaders, body: JSON.stringify({ error: "Unauthorized" }) };
    }

    const jobId = event.pathParameters?.jobId;
    if (!jobId) {
      return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ error: "Missing jobId" }) };
    }

    const jobRes = await ddb.send(new GetCommand({
      TableName: TABLE_NAME,
      Key: { PK: `USER#${sub}`, SK: `JOB#${jobId}` }
    }));
    const job = jobRes.Item;
    if (!job) {
      return { statusCode: 404, headers: corsHeaders, body: JSON.stringify({ error: "Job not found" }) };
    }

    // If already DONE, return cached recipe
    if (job.status === "DONE" && job.recipeId) {
      const recRes = await ddb.send(new GetCommand({
        TableName: TABLE_NAME,
        Key: { PK: `USER#${sub}`, SK: `RECIPE#${job.relativeId}#${job.recipeId}` }
      }));
      return {
        statusCode: 200,
        headers: corsHeaders,
        body: JSON.stringify({
          status: "DONE",
          recipe: recRes.Item || null,
          behindTheScenes: job.behindTheScenes || null
        })
      };
    }

    // Check Transcribe status
    const tRes = await transcribe.send(new GetTranscriptionJobCommand({
      TranscriptionJobName: job.transcribeJobName
    }));
    const tStatus = tRes.TranscriptionJob?.TranscriptionJobStatus;

    if (tStatus === "IN_PROGRESS" || tStatus === "QUEUED") {
      return {
        statusCode: 200,
        headers: corsHeaders,
        body: JSON.stringify({ status: "TRANSCRIBING", recipe: null, behindTheScenes: null })
      };
    }

    if (tStatus === "FAILED") {
      await ddb.send(new UpdateCommand({
        TableName: TABLE_NAME,
        Key: { PK: `USER#${sub}`, SK: `JOB#${jobId}` },
        UpdateExpression: "SET #s = :s, updatedAt = :u",
        ExpressionAttributeNames: { "#s": "status" },
        ExpressionAttributeValues: { ":s": "FAILED", ":u": new Date().toISOString() }
      }));
      return {
        statusCode: 200,
        headers: corsHeaders,
        body: JSON.stringify({ status: "FAILED", recipe: null, behindTheScenes: null })
      };
    }

    // Transcribe COMPLETED -> Read transcript JSON from S3
    const s3Obj = await s3.send(new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: `transcripts/${jobId}.json`
    }));
    const rawTranscript = await s3Obj.Body.transformToString();
    const transcriptJson = JSON.parse(rawTranscript);
    const segments = buildTimestampedSegments(transcriptJson);

    // Call Amazon Bedrock Converse API
    const tBedrockStart = Date.now();
    const userPrompt = `Relative ID: ${job.relativeId}\nSource S3 Key: ${job.s3Key}\nTimestamped Transcript:\n${segments.map(s => `[${s.startSec}s] ${s.text}`).join("\n")}`;

    const converseRes = await bedrock.send(new ConverseCommand({
      modelId: BEDROCK_MODEL_ID,
      system: [{ text: BEDROCK_RECIPE_PROMPT }],
      messages: [{ role: "user", content: [{ text: userPrompt }] }],
      inferenceConfig: { maxTokens: 2400, temperature: 0.1 }
    }));
    const bedrockMs = Date.now() - tBedrockStart;

    const rawText = converseRes.output?.message?.content?.[0]?.text || "{}";
    const cleaned = rawText.replace(/^```json\s*|\s*```$/g, "").trim();
    const recipe = JSON.parse(cleaned);

    const recipeId = recipe.recipeId || `rec_${randomUUID().replace(/-/g, "").slice(0, 12)}`;
    const now = new Date().toISOString();
    const finalRecipe = {
      ...recipe,
      recipeId,
      relativeId: job.relativeId,
      sourceS3Key: job.s3Key,
      createdAt: now
    };

    const tDdbStart = Date.now();
    await ddb.send(new PutCommand({
      TableName: TABLE_NAME,
      Item: {
        PK: `USER#${sub}`,
        SK: `RECIPE#${job.relativeId}#${recipeId}`,
        ...finalRecipe
      }
    }));

    // Increment relative recipeCount
    await ddb.send(new UpdateCommand({
      TableName: TABLE_NAME,
      Key: { PK: `USER#${sub}`, SK: `REL#${job.relativeId}` },
      UpdateExpression: "SET recipeCount = if_not_exists(recipeCount, :zero) + :one, relativeId = :rid, updatedAt = :u",
      ExpressionAttributeValues: { ":zero": 0, ":one": 1, ":rid": job.relativeId, ":u": now }
    }));

    const behindTheScenes = {
      transcript: segments,
      vagueSpots: (finalRecipe.ingredients || [])
        .filter(i => i.vague && i.vagueQuote)
        .map(i => ({ phrase: i.vagueQuote, ingredientId: i.id })),
      modelId: BEDROCK_MODEL_ID,
      timings: { bedrockMs, dynamoMs: Date.now() - tDdbStart }
    };

    await ddb.send(new UpdateCommand({
      TableName: TABLE_NAME,
      Key: { PK: `USER#${sub}`, SK: `JOB#${jobId}` },
      UpdateExpression: "SET #s = :s, recipeId = :rid, behindTheScenes = :bts, updatedAt = :u",
      ExpressionAttributeNames: { "#s": "status" },
      ExpressionAttributeValues: { ":s": "DONE", ":rid": recipeId, ":bts": behindTheScenes, ":u": now }
    }));

    return {
      statusCode: 200,
      headers: corsHeaders,
      body: JSON.stringify({ status: "DONE", recipe: finalRecipe, behindTheScenes })
    };
  } catch (err) {
    console.error("andaaz-job-status error:", err);
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ error: "Failed to check job status" })
    };
  }
};
