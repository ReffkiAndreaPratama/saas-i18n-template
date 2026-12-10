import { NextResponse } from "next/server";
import {
  createSession,
  isValidEmail,
  normalizeEmail,
  SESSION_COOKIE,
  sessionCookieOptions,
  verifyPassword,
} from "@/lib/auth";
import { errorResponse, readJson, rejectCrossOrigin, requiredText, tooManyAttempts } from "@/lib/api";
import { findUserByEmail, logActivity, publicUser } from "@/lib/db";
import { checkRateLimit, clearRateLimit, requestIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const originError = rejectCrossOrigin(request);
  if (originError) return originError;

  const body = await readJson(request);
  const rawEmail = requiredText(body.email, 254);
  const password = body.password;
  const normalizedEmail = rawEmail && isValidEmail(rawEmail) ? normalizeEmail(rawEmail) : "";
  const rateLimitKey = `login:${requestIp(request)}:${normalizedEmail}`;
  const rate = checkRateLimit(rateLimitKey, 10, 15 * 60 * 1000);
  if (!rate.allowed) return tooManyAttempts(rate.retryAfterSeconds);

  if (!rawEmail || !isValidEmail(rawEmail) || typeof password !== "string") {
    return errorResponse("invalidCredentials", 401);
  }

  const user = findUserByEmail(normalizedEmail);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return errorResponse("invalidCredentials", 401);
  }

  clearRateLimit(rateLimitKey);
  const session = createSession(user.id);
  logActivity(user.id, "auth.login", "Signed in");

  const response = NextResponse.json({ user: publicUser(user) });
  response.cookies.set(SESSION_COOKIE, session.token, sessionCookieOptions());
  return response;
}
