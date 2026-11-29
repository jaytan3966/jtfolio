import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-utils";
import { deleteItem, getItem, mergeItem } from "@/lib/db";
import { FieldError, asBody, optBool, optNumber, optString, optStringArray } from "@/lib/validate";

const ENTITY_TYPE = "COURSES";

/** All fields optional; only what's sent changes (see experiences/[name]). */
function validate(body: unknown): Record<string, unknown> {
  const b = asBody(body);
  return {
    courseTitle: optString(b, "courseTitle"),
    description: optString(b, "description"),
    lessons: optStringArray(b, "lessons"),
    href: optString(b, "href"),
    rigor: optNumber(b, "rigor"),
    published: optBool(b, "published"),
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
      return NextResponse.json({ error: `No course named "${name}"` }, { status: 404 });
    }
    const item = await mergeItem(ENTITY_TYPE, name, fields);
    return NextResponse.json({ ok: true, item });
  } catch (err) {
    console.error("PUT /api/admin/courses/[name]", err);
    return NextResponse.json({ error: "Failed to update course" }, { status: 500 });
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
    console.error("DELETE /api/admin/courses/[name]", err);
    return NextResponse.json({ error: "Failed to delete course" }, { status: 500 });
  }
}
