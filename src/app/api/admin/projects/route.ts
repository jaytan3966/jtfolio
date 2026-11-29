import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-utils";
import { getProjects } from "@/lib/content";

/** Every repo (hidden ones too) merged with its overrides, for the admin table. */
export async function GET() {
  const guard = await requireAuth();
  if (guard) return guard;

  try {
    const projects = await getProjects({ includeHidden: true });
    return NextResponse.json(projects, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("GET /api/admin/projects", err);
    return NextResponse.json({ error: "Failed to load projects" }, { status: 500 });
  }
}
