import { NextResponse } from "next/server";
import { getTelemetry } from "@/lib/telemetry";
import { publicCacheControl } from "@/lib/http-cache";

// Always computed per request; the individual sources are cached in lib/telemetry.
export const dynamic = "force-dynamic";

/** Polled by the live strip every 60s. Short CDN cache so a traffic spike is one origin hit. */
export async function GET() {
  const data = await getTelemetry();
  return NextResponse.json(data, {
    headers: { "Cache-Control": publicCacheControl({ maxAge: 15, sMaxAge: 30, swr: 60 }) },
  });
}
