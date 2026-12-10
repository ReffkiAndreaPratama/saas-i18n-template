import { NextResponse } from "next/server";

export function errorResponse(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}

export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const source = origin || referer;
  if (!source) return true; // Non-browser clients do not always send Origin/Referer.
  if (origin === "null") return false;

  try {
    const sourceOrigin = new URL(source).origin;
    const requestOrigin = new URL(request.url).origin;
    const allowedOrigins = new Set([requestOrigin]);
    const configuredOrigin = process.env.NEXT_PUBLIC_APP_URL;
    if (configuredOrigin) allowedOrigins.add(new URL(configuredOrigin).origin);
    return allowedOrigins.has(sourceOrigin);
  } catch {
    return false;
  }
}

export function rejectCrossOrigin(request: Request): NextResponse | null {
  return isSameOrigin(request) ? null : errorResponse("forbiddenOrigin", 403);
}

export function tooManyAttempts(retryAfterSeconds: number) {
  const response = errorResponse("tooManyAttempts", 429);
  response.headers.set("Retry-After", String(Math.max(1, retryAfterSeconds)));
  return response;
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const value = await request.json();
    return value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

export function optionalText(value: unknown, maxLength: number): string | null {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string" || value.trim().length > maxLength) return null;
  return value.trim();
}

export function requiredText(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLength) return null;
  return trimmed;
}
