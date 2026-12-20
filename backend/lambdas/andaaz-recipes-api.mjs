// lambdas/andaaz-recipes-api.mjs (Node.js 20 ESM)
// Handles:
//   GET  /relatives
//   PUT  /relatives/{relativeId}
//   GET  /relatives/{relativeId}/recipes
//   GET  /recipes/{recipeId}
//   PUT  /recipes/{recipeId}
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, QueryCommand, PutCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const { TABLE_NAME, ALLOWED_ORIGIN = "*" } = process.env;

const corsHeaders = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
  "Content-Type": "application/json"
};

const DEFAULT_RELATIVES = ["dadi", "nani", "mummy", "didi", "chachi", "masi", "bua"];

function stripKeys(item) {
  if (!item) return null;
  const { PK, SK, ...rest } = item;
  return rest;
}

export const handler = async (event) => {
  const method = event.requestContext?.http?.method || event.httpMethod;
  const routeKey = event.routeKey || `${method} ${event.resource || event.rawPath}`;

  if (method === "OPTIONS") {
    return { statusCode: 204, headers: corsHeaders, body: "" };
  }

  try {
    const sub = event.requestContext?.authorizer?.jwt?.claims?.sub
      || event.requestContext?.authorizer?.claims?.sub;
    if (!sub) {
      return { statusCode: 401, headers: corsHeaders, body: JSON.stringify({ error: "Unauthorized" }) };
    }
    const pk = `USER#${sub}`;

    // GET /relatives
    if (method === "GET" && routeKey.includes("/relatives") && !event.pathParameters?.relativeId) {
      const res = await ddb.send(new QueryCommand({
        TableName: TABLE_NAME,
        KeyConditionExpression: "PK = :pk AND begins_with(SK, :prefix)",
        ExpressionAttributeValues: { ":pk": pk, ":prefix": "REL#" }
      }));
      const byId = Object.fromEntries((res.Items || []).map(i => [i.relativeId, stripKeys(i)]));
      const list = DEFAULT_RELATIVES.map(id => byId[id] || {
        relativeId: id,
        name: id.charAt(0).toUpperCase() + id.slice(1),
        quote: "",
        photo: "",
        recipeCount: 0
      });
      return { statusCode: 200, headers: corsHeaders, body: JSON.stringify(list) };
    }

    // PUT /relatives/{relativeId}
    if (method === "PUT" && event.pathParameters?.relativeId && !routeKey.includes("/recipes")) {
      const relativeId = event.pathParameters.relativeId;
      const body = JSON.parse(event.body || "{}");
      const now = new Date().toISOString();
      const res = await ddb.send(new UpdateCommand({
        TableName: TABLE_NAME,
        Key: { PK: pk, SK: `REL#${relativeId}` },
        UpdateExpression: "SET relativeId = :rid, #n = :name, quote = :q, photo = :p, recipeCount = if_not_exists(recipeCount, :z), updatedAt = :u",
        ExpressionAttributeNames: { "#n": "name" },
        ExpressionAttributeValues: {
          ":rid": relativeId,
          ":name": body.name || (relativeId.charAt(0).toUpperCase() + relativeId.slice(1)),
          ":q": String(body.quote || ""),
          ":p": String(body.photo || ""),
          ":z": 0,
          ":u": now
        },
        ReturnValues: "ALL_NEW"
      }));
      return { statusCode: 200, headers: corsHeaders, body: JSON.stringify(stripKeys(res.Attributes)) };
    }

    // GET /relatives/{relativeId}/recipes
    if (method === "GET" && event.pathParameters?.relativeId && routeKey.includes("/recipes")) {
      const relativeId = event.pathParameters.relativeId;
      const res = await ddb.send(new QueryCommand({
        TableName: TABLE_NAME,
        KeyConditionExpression: "PK = :pk AND begins_with(SK, :prefix)",
        ExpressionAttributeValues: { ":pk": pk, ":prefix": `RECIPE#${relativeId}#` }
      }));
      return {
        statusCode: 200,
        headers: corsHeaders,
        body: JSON.stringify((res.Items || []).map(stripKeys))
      };
    }

    // GET /recipes/{recipeId}
    if (method === "GET" && event.pathParameters?.recipeId) {
      const recipeId = event.pathParameters.recipeId;
      const res = await ddb.send(new QueryCommand({
        TableName: TABLE_NAME,
        KeyConditionExpression: "PK = :pk AND begins_with(SK, :prefix)",
        FilterExpression: "recipeId = :rid",
        ExpressionAttributeValues: { ":pk": pk, ":prefix": "RECIPE#", ":rid": recipeId }
      }));
      const item = res.Items?.[0];
      if (!item) {
        return { statusCode: 404, headers: corsHeaders, body: JSON.stringify({ error: "Recipe not found" }) };
      }
      return { statusCode: 200, headers: corsHeaders, body: JSON.stringify(stripKeys(item)) };
    }

    // PUT /recipes/{recipeId}
    if (method === "PUT" && event.pathParameters?.recipeId) {
      const recipeId = event.pathParameters.recipeId;
      const body = JSON.parse(event.body || "{}");
      if (!body.relativeId) {
        return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ error: "relativeId is required" }) };
      }
      const item = {
        ...body,
        recipeId,
        updatedAt: new Date().toISOString()
      };
      await ddb.send(new PutCommand({
        TableName: TABLE_NAME,
        Item: {
          PK: pk,
          SK: `RECIPE#${body.relativeId}#${recipeId}`,
          ...item
        }
      }));
      return { statusCode: 200, headers: corsHeaders, body: JSON.stringify(item) };
    }

    return { statusCode: 404, headers: corsHeaders, body: JSON.stringify({ error: "Route not found" }) };
  } catch (err) {
    console.error("andaaz-recipes-api error:", err);
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ error: "Internal server error" })
    };
  }
};
