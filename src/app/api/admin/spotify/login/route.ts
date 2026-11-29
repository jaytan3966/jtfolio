import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-utils";
import { SPOTIFY_SCOPES, redirectUriFor, spotifyConfigured } from "@/lib/spotify";

/** Starts the one-time Spotify sign-in. Admin only (middleware + requireAuth). */
export async function GET(request: Request) {
  const guard = await requireAuth();
  if (guard) return guard;
  if (!spotifyConfigured()) {
    return NextResponse.json({ error: "Set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET first" }, { status: 400 });
  }

  const state = crypto.randomUUID();
  const authorize = new URL("https://accounts.spotify.com/authorize");
  authorize.search = new URLSearchParams({
    response_type: "code",
    client_id: process.env.SPOTIFY_CLIENT_ID!,
    scope: SPOTIFY_SCOPES,
    redirect_uri: redirectUriFor(request),
    state,
  }).toString();

  const res = NextResponse.redirect(authorize);
  // Checked in the callback so nobody else can complete a sign-in for this site.
  res.cookies.set("spotify_oauth_state", state, {
    httpOnly: true,
    secure: new URL(request.url).protocol === "https:",
    sameSite: "lax",
    path: "/api/admin/spotify",
    maxAge: 600,
  });
  return res;
}
