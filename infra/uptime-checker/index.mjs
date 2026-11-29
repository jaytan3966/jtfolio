/**
 * Uptime checker for jaydentan.vercel.app, run by AWS Lambda every 5 minutes.
 *
 * A check passes when the homepage returns 2xx within 10 seconds AND the HTML
 * contains EXPECT_TEXT, so an error page served with 200 still counts as down.
 * Each check adds to a per-day tally in the JTFolio table:
 *   { entityType: "UPTIME", name: "YYYY-MM-DD", checks, ok, totalMs, lastCheckAt, lastOk, lastStatus, lastMs }
 *
 * Env: SITE_URL, TABLE_NAME (default JTFolio), EXPECT_TEXT (default "Jayden Tan"),
 *      DRY_RUN=1 prints the write instead of performing it.
 */
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, UpdateCommand } from "@aws-sdk/lib-dynamodb";

const SITE_URL = process.env.SITE_URL ?? "https://jaydentan.vercel.app";
const TABLE_NAME = process.env.TABLE_NAME ?? "JTFolio";
const EXPECT_TEXT = process.env.EXPECT_TEXT ?? "Jayden Tan";
const TIMEOUT_MS = 10_000;

const doc = DynamoDBDocumentClient.from(new DynamoDBClient({}));

export async function check(url = SITE_URL) {
  const start = Date.now();
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { "User-Agent": "jtfolio-uptime-checker" },
      cache: "no-store",
    });
    const body = await res.text();
    const ms = Date.now() - start;
    const ok = res.ok && body.includes(EXPECT_TEXT);
    return { ok, ms, status: res.ok && !ok ? "unexpected-content" : String(res.status) };
  } catch (err) {
    return { ok: false, ms: Date.now() - start, status: err?.name === "TimeoutError" ? "timeout" : "network-error" };
  }
}

export function buildUpdate(result, now = new Date()) {
  return {
    TableName: TABLE_NAME,
    Key: { entityType: "UPTIME", name: now.toISOString().slice(0, 10) },
    UpdateExpression:
      "ADD #checks :one, #ok :ok, #totalMs :ms SET #lastCheckAt = :at, #lastOk = :lastOk, #lastStatus = :status, #lastMs = :ms",
    ExpressionAttributeNames: {
      "#checks": "checks",
      "#ok": "ok",
      "#totalMs": "totalMs",
      "#lastCheckAt": "lastCheckAt",
      "#lastOk": "lastOk",
      "#lastStatus": "lastStatus",
      "#lastMs": "lastMs",
    },
    ExpressionAttributeValues: {
      ":one": 1,
      ":ok": result.ok ? 1 : 0,
      ":ms": result.ms,
      ":at": now.toISOString(),
      ":lastOk": result.ok,
      ":status": result.status,
    },
  };
}

export async function handler() {
  const result = await check();
  const update = buildUpdate(result);
  if (process.env.DRY_RUN) {
    console.log(JSON.stringify({ dryRun: true, result, update }, null, 2));
    return result;
  }
  await doc.send(new UpdateCommand(update));
  console.log(JSON.stringify(result));
  return result;
}
