import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-utils";
import { disconnectSpotify } from "@/lib/spotify";

/** Forgets the stored Spotify token; Now playing goes back to "Not connected yet". */
export async function DELETE() {
  const guard = await requireAuth();
  if (guard) return guard;
  try {
    await disconnectSpotify();
    revalidateTag("spotify");
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/admin/spotify", err);
    return NextResponse.json({ error: "Failed to disconnect Spotify" }, { status: 500 });
  }
}
