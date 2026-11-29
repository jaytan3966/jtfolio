import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-utils";
import { createItemIfNotExists, getItems } from "@/lib/db";
import {
  FieldError,
  asBody,
  defined,
  optBool,
  optMonth,
  optNullableString,
  optNumber,
  optString,
  optStringArray,
} from "@/lib/validate";

const ENTITY_TYPE = "EXPERIENCE";

function validate(body: unknown) {
  const b = asBody(body);
  const name = optString(b, "name")?.trim();
  if (!name) throw new FieldError("name is required");
  return defined({
    name,
    title: optString(b, "title") ?? "",
    description: optString(b, "description") ?? "",
    skills: optStringArray(b, "skills") ?? [],
    href: optString(b, "href") ?? "",
    company: optNullableString(b, "company") ?? undefined,
    start: optMonth(b, "start") ?? undefined,
    end: optMonth(b, "end") ?? undefined,
    current: optBool(b, "current"),
    published: optBool(b, "published"),
    order: optNumber(b, "order") ?? undefined,
    rank: optNumber(b, "rank") ?? undefined,
  });
}

export async function GET() {
  const guard = await requireAuth();
  if (guard) return guard;

  try {
    const items = await getItems(ENTITY_TYPE);
    // Authenticated + always live: never cached anywhere.
    return NextResponse.json(items, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("GET /api/admin/experiences", err);
    return NextResponse.json({ error: "Failed to load experiences" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const guard = await requireAuth();
  if (guard) return guard;

  let parsed: ReturnType<typeof validate>;
  try {
    parsed = validate(await request.json());
  } catch (err) {
    const message = err instanceof FieldError ? err.message : "Invalid JSON";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  try {
    const created = await createItemIfNotExists({ entityType: ENTITY_TYPE, ...parsed, name: parsed.name! });
    if (!created) {
      return NextResponse.json(
        { error: `An experience named "${parsed.name}" already exists` },
        { status: 409 },
      );
    }
    return NextResponse.json({ ok: true, item: parsed }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/experiences", err);
    return NextResponse.json({ error: "Failed to create experience" }, { status: 500 });
  }
}
