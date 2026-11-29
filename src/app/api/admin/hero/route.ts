import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-utils";
import { getItems, mergeItem } from "@/lib/db";
import { HERO_NAME } from "@/lib/content";
import { FieldError, asBody, optNullableString, optStringArray } from "@/lib/validate";

const ENTITY_TYPE = "HERO";

/**
 * Accepts the new fields (hook, facts, offHours) and the old `paragraphs`.
 * Only what's sent changes; null or "" clears a field. The photo is set by
 * POST /api/admin/upload with entityType "profile", not here.
 */
function validate(body: unknown): Record<string, unknown> {
  const b = asBody(body);
  const fields: Record<string, unknown> = {
    hook: optNullableString(b, "hook"),
    facts: optNullableString(b, "facts"),
    offHours: optNullableString(b, "offHours"),
    paragraphs: optStringArray(b, "paragraphs"),
  };
  // The photo can only be removed here (photoKey: null); uploads set it.
  if (b.photoKey !== undefined) {
    if (b.photoKey !== null) throw new FieldError("photoKey can only be cleared here; upload a photo instead");
    fields.photoKey = null;
  }
  if (Object.values(fields).every((v) => v === undefined)) throw new FieldError("Nothing to update");
  if (Array.isArray(fields.paragraphs) && fields.paragraphs.length === 0) {
    throw new FieldError("At least one paragraph is required");
  }
  return fields;
}

export async function GET() {
  const guard = await requireAuth();
  if (guard) return guard;

  try {
    const items = await getItems(ENTITY_TYPE);
    // Authenticated + always live: never cached anywhere.
    return NextResponse.json(items.find((i) => i.name === HERO_NAME) ?? items[0] ?? null, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error("GET /api/admin/hero", err);
    return NextResponse.json({ error: "Failed to load hero" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const guard = await requireAuth();
  if (guard) return guard;

  let fields: Record<string, unknown>;
  try {
    fields = validate(await request.json());
  } catch (err) {
    const message = err instanceof FieldError ? err.message : "Invalid JSON";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  try {
    const item = await mergeItem(ENTITY_TYPE, HERO_NAME, fields);
    return NextResponse.json({ ok: true, item });
  } catch (err) {
    console.error("PUT /api/admin/hero", err);
    return NextResponse.json({ error: "Failed to update hero" }, { status: 500 });
  }
}
