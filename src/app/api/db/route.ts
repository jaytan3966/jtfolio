import { NextResponse } from "next/server";
import { getItemsCached } from "@/lib/db";
import { cachedJson } from "@/lib/http-cache";

/**
 * Public, read-only content. Only these partitions are exposed: anything else
 * in the table (e.g. SETTINGS, which holds integration tokens) stays private.
 */
const PUBLIC_TYPES = new Set(["HERO", "EXPERIENCE", "COURSES", "PROJECT"]);

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const entityType = searchParams.get("type");

    if (!entityType || !PUBLIC_TYPES.has(entityType)) {
      return NextResponse.json(
        { error: `type must be one of ${[...PUBLIC_TYPES].join(", ")}` },
        { status: 400 },
      );
    }

    // Drafts are only visible in the admin.
    const items = (await getItemsCached(entityType)).filter((i) => i.published !== false);
    return cachedJson(request, items);
  } catch (error) {
    console.error("API route error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
