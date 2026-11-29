import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-utils";
import { deleteItem, getItem, mergeItem } from "@/lib/db";
import {
  FieldError,
  asBody,
  optBool,
  optMonth,
  optNullableString,
  optNumber,
  optString,
  optStringArray,
} from "@/lib/validate";

const ENTITY_TYPE = "EXPERIENCE";

/**
 * Every field is optional: only what the caller sends is changed, so the old
 * edit modal (which doesn't know about dates or drafts) can't erase them.
 * Send null to clear a field.
 */
function validate(body: unknown): Record<string, unknown> {
  const b = asBody(body);
  return {
    title: optString(b, "title"),
    description: optString(b, "description"),
    skills: optStringArray(b, "skills"),
    href: optString(b, "href"),
    company: optNullableString(b, "company"),
    start: optMonth(b, "start"),
    end: optMonth(b, "end"),
    current: optBool(b, "current"),
    published: optBool(b, "published"),
    order: optNumber(b, "order"),
    rank: optNumber(b, "rank"),
  };
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const guard = await requireAuth();
  if (guard) return guard;

  const { name } = await params;
  if (!name) return NextResponse.json({ error: "Missing name" }, { status: 400 });

  let fields: Record<string, unknown>;
  try {
    fields = validate(await request.json());
  } catch (err) {
    const message = err instanceof FieldError ? err.message : "Invalid JSON";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  try {
    if (!(await getItem(ENTITY_TYPE, name))) {
      return NextResponse.json({ error: `No experience named "${name}"` }, { status: 404 });
    }
    const item = await mergeItem(ENTITY_TYPE, name, fields);
    return NextResponse.json({ ok: true, item });
  } catch (err) {
    console.error("PUT /api/admin/experiences/[name]", err);
    return NextResponse.json({ error: "Failed to update experience" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const guard = await requireAuth();
  if (guard) return guard;

  const { name } = await params;
  if (!name) return NextResponse.json({ error: "Missing name" }, { status: 400 });

  try {
    await deleteItem(ENTITY_TYPE, name);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/admin/experiences/[name]", err);
    return NextResponse.json({ error: "Failed to delete experience" }, { status: 500 });
  }
}
