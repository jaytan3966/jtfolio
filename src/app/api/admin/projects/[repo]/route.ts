import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-utils";
import { deleteItem, mergeItem } from "@/lib/db";
import { PROJECT_STATUSES } from "@/lib/content";
import { FieldError, asBody, optBool, optNullableString, optNumber, optUrl } from "@/lib/validate";

/**
 * Per-repo overrides stored as PROJECT items keyed by repo name.
 * Only what's sent changes; null clears a field back to GitHub's value.
 */
const ENTITY_TYPE = "PROJECT";

function validate(body: unknown): Record<string, unknown> {
  const b = asBody(body);
  const status = b.status;
  if (status !== undefined && status !== null && status !== "auto" && !PROJECT_STATUSES.includes(status as never)) {
    throw new FieldError(`status must be one of auto, ${PROJECT_STATUSES.join(", ")}`);
  }
  return {
    show: optBool(b, "show"),
    pinned: optBool(b, "pinned"),
    displayName: optNullableString(b, "displayName"),
    description: optNullableString(b, "description"),
    // Replaces the GIF taken from the repo's GitHub homepage field.
    gifUrl: optUrl(b, "gifUrl"),
    liveUrl: optUrl(b, "liveUrl"),
    // "auto" is stored as "no override".
    status: status === "auto" ? null : (status as string | null | undefined),
    order: optNumber(b, "order"),
  };
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ repo: string }> },
) {
  const guard = await requireAuth();
  if (guard) return guard;

  const { repo } = await params;
  if (!repo) return NextResponse.json({ error: "Missing repo" }, { status: 400 });

  let fields: Record<string, unknown>;
  try {
    fields = validate(await request.json());
  } catch (err) {
    const message = err instanceof FieldError ? err.message : "Invalid JSON";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  try {
    const item = await mergeItem(ENTITY_TYPE, repo, fields);
    return NextResponse.json({ ok: true, item });
  } catch (err) {
    console.error("PUT /api/admin/projects/[repo]", err);
    return NextResponse.json({ error: "Failed to save project settings" }, { status: 500 });
  }
}

/** Removes every override for the repo, so it shows exactly as GitHub has it. */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ repo: string }> },
) {
  const guard = await requireAuth();
  if (guard) return guard;

  const { repo } = await params;
  if (!repo) return NextResponse.json({ error: "Missing repo" }, { status: 400 });

  try {
    await deleteItem(ENTITY_TYPE, repo);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/admin/projects/[repo]", err);
    return NextResponse.json({ error: "Failed to reset project settings" }, { status: 500 });
  }
}
