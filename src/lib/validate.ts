/**
 * Small field validators for admin request bodies.
 * Each returns the clean value, `undefined` when the field was omitted,
 * `null` when the caller explicitly cleared it, or throws a FieldError.
 */
import { MONTH_PATTERN } from "./content";

export class FieldError extends Error {}

export function asBody(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new FieldError("Invalid body");
  return body as Record<string, unknown>;
}

export function optString(b: Record<string, unknown>, key: string): string | undefined {
  const v = b[key];
  if (v === undefined) return undefined;
  if (typeof v !== "string") throw new FieldError(`${key} must be a string`);
  return v;
}

/** Strings that can also be cleared with null or an empty string. */
export function optNullableString(b: Record<string, unknown>, key: string): string | null | undefined {
  const v = b[key];
  if (v === undefined) return undefined;
  if (v === null) return null;
  if (typeof v !== "string") throw new FieldError(`${key} must be a string or null`);
  return v.trim() ? v.trim() : null;
}

/** http(s) URLs; null or "" clears. */
export function optUrl(b: Record<string, unknown>, key: string): string | null | undefined {
  const v = optNullableString(b, key);
  if (v === undefined || v === null) return v;
  try {
    const u = new URL(v);
    if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error();
    return u.toString();
  } catch {
    throw new FieldError(`${key} must be an http(s) URL`);
  }
}

export function optMonth(b: Record<string, unknown>, key: string): string | null | undefined {
  const v = b[key];
  if (v === undefined) return undefined;
  if (v === null || v === "") return null;
  if (typeof v !== "string" || !MONTH_PATTERN.test(v)) throw new FieldError(`${key} must be YYYY-MM`);
  return v;
}

export function optBool(b: Record<string, unknown>, key: string): boolean | undefined {
  const v = b[key];
  if (v === undefined) return undefined;
  if (typeof v !== "boolean") throw new FieldError(`${key} must be true or false`);
  return v;
}

export function optNumber(b: Record<string, unknown>, key: string): number | null | undefined {
  const v = b[key];
  if (v === undefined) return undefined;
  if (v === null) return null;
  if (typeof v !== "number" || !Number.isFinite(v)) throw new FieldError(`${key} must be a number`);
  return v;
}

export function optStringArray(b: Record<string, unknown>, key: string): string[] | undefined {
  const v = b[key];
  if (v === undefined) return undefined;
  if (!Array.isArray(v) || !v.every((s) => typeof s === "string")) {
    throw new FieldError(`${key} must be an array of strings`);
  }
  return (v as string[]).map((s) => s.trim()).filter(Boolean);
}

/** Drops undefined values so only fields the caller sent are written. */
export function defined<T extends Record<string, unknown>>(obj: T): Partial<T> {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as Partial<T>;
}
