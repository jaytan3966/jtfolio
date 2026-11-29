/**
 * Spotify "now playing". Needs SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in
 * the environment, plus a one-time sign-in from the admin (Integrations →
 * Connect Spotify), which stores a refresh token in the private SETTINGS item.
 * Read-only scopes: the site can see what's playing, nothing else.
 */
import { DeleteCommand, GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { TABLE_NAME, docClient } from "./db";

export type NowPlaying = {
  track: string;
  artist: string;
  albumArt: string | null;
  url: string | null;
  isPlaying: boolean;
};

export const SPOTIFY_SCOPES = "user-read-currently-playing user-read-recently-played";
const SETTINGS_KEY = { entityType: "SETTINGS", name: "spotify" };

/**
 * Must exactly match a Redirect URI registered in the Spotify app.
 * Spotify only allows plain-http redirects on 127.0.0.1, never "localhost".
 */
export function redirectUriFor(request: Request): string {
  if (process.env.SPOTIFY_REDIRECT_URI) return process.env.SPOTIFY_REDIRECT_URI;
  const url = new URL(request.url);
  if (url.hostname === "localhost") url.hostname = "127.0.0.1";
  return `${url.origin}/api/admin/spotify/callback`;
}

export function spotifyConfigured(): boolean {
  return !!process.env.SPOTIFY_CLIENT_ID && !!process.env.SPOTIFY_CLIENT_SECRET;
}

function basicAuth(): string {
  return Buffer.from(`${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`).toString("base64");
}

// Written directly (not through putItem) because this runs inside cached reads,
// where cache invalidation isn't allowed, and SETTINGS is never served publicly.
async function readSettings(): Promise<{ refreshToken?: string; connectedAt?: string } | null> {
  const res = await docClient.send(new GetCommand({ TableName: TABLE_NAME, Key: SETTINGS_KEY }));
  return (res.Item as { refreshToken?: string; connectedAt?: string } | undefined) ?? null;
}

export async function saveRefreshToken(refreshToken: string): Promise<void> {
  await docClient.send(
    new PutCommand({
      TableName: TABLE_NAME,
      Item: { ...SETTINGS_KEY, refreshToken, connectedAt: new Date().toISOString() },
    }),
  );
  cachedAccess = null;
}

export async function disconnectSpotify(): Promise<void> {
  await docClient.send(new DeleteCommand({ TableName: TABLE_NAME, Key: SETTINGS_KEY }));
  cachedAccess = null;
}

export async function spotifyConnectedAt(): Promise<string | null> {
  const s = await readSettings();
  return s?.refreshToken ? (s.connectedAt ?? "unknown") : null;
}

/** Exchanges the one-time authorization code from the sign-in callback. */
export async function exchangeCode(code: string, redirectUri: string): Promise<string> {
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { Authorization: `Basic ${basicAuth()}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: redirectUri }),
  });
  const data = (await res.json()) as { refresh_token?: string; error_description?: string };
  if (!res.ok || !data.refresh_token) throw new Error(data.error_description ?? `Spotify responded ${res.status}`);
  return data.refresh_token;
}

let cachedAccess: { token: string; expiresAt: number } | null = null;

async function accessToken(): Promise<string | null> {
  if (cachedAccess && cachedAccess.expiresAt > Date.now() + 30_000) return cachedAccess.token;
  const settings = await readSettings();
  if (!settings?.refreshToken) return null;
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { Authorization: `Basic ${basicAuth()}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: settings.refreshToken }),
  });
  if (!res.ok) throw new Error(`Spotify token refresh responded ${res.status}`);
  const data = (await res.json()) as { access_token: string; expires_in: number; refresh_token?: string };
  // Spotify sometimes rotates the refresh token; keep the newest one.
  if (data.refresh_token && data.refresh_token !== settings.refreshToken) await saveRefreshToken(data.refresh_token);
  cachedAccess = { token: data.access_token, expiresAt: Date.now() + data.expires_in * 1000 };
  return cachedAccess.token;
}

type SpotifyTrack = {
  name: string;
  artists: { name: string }[];
  album?: { images?: { url: string; width: number }[] };
  external_urls?: { spotify?: string };
};

function toNowPlaying(t: SpotifyTrack, isPlaying: boolean): NowPlaying {
  const images = t.album?.images ?? [];
  const smallest = [...images].sort((a, b) => a.width - b.width).find((i) => i.width >= 64) ?? images[0];
  return {
    track: t.name,
    artist: t.artists.map((a) => a.name).join(", "),
    albumArt: smallest?.url ?? null,
    url: t.external_urls?.spotify ?? null,
    isPlaying,
  };
}

/** What's playing now, else the last track played; null when not set up. */
export async function getNowPlaying(): Promise<NowPlaying | null> {
  if (!spotifyConfigured()) return null;
  const token = await accessToken();
  if (!token) return null;
  const headers = { Authorization: `Bearer ${token}` };

  const now = await fetch("https://api.spotify.com/v1/me/player/currently-playing", { headers });
  if (now.status === 200) {
    const data = (await now.json()) as { is_playing: boolean; item: SpotifyTrack | null; currently_playing_type?: string };
    if (data.item && data.currently_playing_type !== "ad") return toNowPlaying(data.item, data.is_playing);
  } else if (now.status !== 204) {
    throw new Error(`Spotify currently-playing responded ${now.status}`);
  }

  const recent = await fetch("https://api.spotify.com/v1/me/player/recently-played?limit=1", { headers });
  if (!recent.ok) throw new Error(`Spotify recently-played responded ${recent.status}`);
  const r = (await recent.json()) as { items: { track: SpotifyTrack }[] };
  return r.items[0] ? toNowPlaying(r.items[0].track, false) : null;
}
