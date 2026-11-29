import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-utils";
import { exchangeCode, redirectUriFor, saveRefreshToken } from "@/lib/spotify";

/** Spotify sends the browser back here after you approve access. */
export async function GET(request: Request) {
  const guard = await requireAuth();
  if (guard) return guard;

  const url = new URL(request.url);
  const back = (status: string) => {
    const res = NextResponse.redirect(new URL(`/admin?spotify=${status}#integrations`, url.origin));
    res.cookies.delete({ name: "spotify_oauth_state", path: "/api/admin/spotify" });
    return res;
  };

  const expected = request.headers.get("cookie")?.match(/(?:^|;\s*)spotify_oauth_state=([^;]+)/)?.[1];
  const state = url.searchParams.get("state");
  const code = url.searchParams.get("code");
  if (url.searchParams.get("error")) return back("denied");
  if (!code || !state || !expected || state !== expected) return back("state-mismatch");

  try {
    await saveRefreshToken(await exchangeCode(code, redirectUriFor(request)));
    revalidateTag("spotify");
    return back("connected");
  } catch (err) {
    console.error("Spotify callback", err);
    return back("error");
  }
}
