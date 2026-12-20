// lambdas/andaaz-start-job.mjs (Node.js 20 ESM)
import { TranscribeClient, StartTranscriptionJobCommand } from "@aws-sdk/client-transcribe";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";

const transcribe = new TranscribeClient({});
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const { TABLE_NAME, BUCKET_NAME, ALLOWED_ORIGIN = "*" } = process.env;

const corsHeaders = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json"
};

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

    const { jobId, s3Key, relativeId } = JSON.parse(event.body || "{}");
    if (!jobId || !s3Key || !relativeId) {
      return {
        statusCode: 400,
        headers: corsHeaders,
        body: JSON.stringify({ error: "jobId, s3Key, and relativeId are required" })
      };
    }

    // Ensure caller can only transcribe their own uploaded prefix
    if (!s3Key.startsWith(`uploads/${sub}/`)) {
      return { statusCode: 403, headers: corsHeaders, body: JSON.stringify({ error: "Forbidden S3 key" }) };
    }

    const transcribeJobName = `andaaz-${jobId}`;
    await transcribe.send(new StartTranscriptionJobCommand({
      TranscriptionJobName: transcribeJobName,
      LanguageCode: "hi-IN",
      Media: { MediaFileUri: `s3://${BUCKET_NAME}/${s3Key}` },
      OutputBucketName: BUCKET_NAME,
      OutputKey: `transcripts/${jobId}.json`
    }));

    const now = new Date().toISOString();
    await ddb.send(new PutCommand({
      TableName: TABLE_NAME,
      Item: {
        PK: `USER#${sub}`,
        SK: `JOB#${jobId}`,
        jobId,
        relativeId,
        s3Key,
        transcribeJobName,
        status: "TRANSCRIBING",
        createdAt: now,
        updatedAt: now
      }
    }));

    return {
      statusCode: 202,
      headers: corsHeaders,
      body: JSON.stringify({ jobId, status: "UPLOADED" })
    };
  } catch (err) {
    console.error("andaaz-start-job error:", err);
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ error: "Failed to start transcription job" })
    };
  }
};
