// lambdas/andaaz-presign.mjs (Node.js 20 ESM)
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "node:crypto";

const s3 = new S3Client({});
const { BUCKET_NAME, ALLOWED_ORIGIN = "*" } = process.env;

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

    const body = JSON.parse(event.body || "{}");
    const filename = String(body.filename || "recipe.mp4");
    const contentType = String(body.contentType || "video/mp4");
    const ext = (filename.split(".").pop() || "mp4").replace(/[^a-zA-Z0-9]/g, "").toLowerCase() || "mp4";

    const jobId = `job_${randomUUID().replace(/-/g, "").slice(0, 16)}`;
    const s3Key = `uploads/${sub}/${jobId}.${ext}`;

    const command = new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: s3Key,
      ContentType: contentType
    });

    const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 300 });

    return {
      statusCode: 200,
      headers: corsHeaders,
      body: JSON.stringify({ uploadUrl, s3Key, jobId })
    };
  } catch (err) {
    console.error("andaaz-presign error:", err);
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ error: "Could not create upload URL" })
    };
  }
};
