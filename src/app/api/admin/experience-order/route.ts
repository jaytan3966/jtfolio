import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-utils";
import { getItems, mergeItem } from "@/lib/db";
import { FieldError, asBody, optStringArray } from "@/lib/validate";

const ENTITY_TYPE = "EXPERIENCE";

/**
 * PUT { names: string[] } sets a manual order (the admin's up/down arrows).
 * PUT { names: [] } clears it, so the site goes back to sorting by date.
 */
export async function PUT(request: Request) {
  const guard = await requireAuth();
  if (guard) return guard;

  let names: string[];
  try {
    const parsed = optStringArray(asBody(await request.json()), "names");
    if (!parsed) throw new FieldError("names is required");
    names = parsed;
  } catch (err) {
    const message = err instanceof FieldError ? err.message : "Invalid JSON";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  try {
    const existing = await getItems(ENTITY_TYPE);
    const known = new Set(existing.map((i) => i.name));
    const unknown = names.filter((n) => !known.has(n));
    if (unknown.length) {
      return NextResponse.json({ error: `Unknown experiences: ${unknown.join(", ")}` }, { status: 400 });
    }
    const position = new Map(names.map((n, i) => [n, i]));
    for (const item of existing) {
      await mergeItem(ENTITY_TYPE, item.name, { order: position.get(item.name) ?? null });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PUT /api/admin/experience-order", err);
    return NextResponse.json({ error: "Failed to save order" }, { status: 500 });
  }
}
