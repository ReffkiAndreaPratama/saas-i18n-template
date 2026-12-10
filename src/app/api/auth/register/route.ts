import { NextResponse } from "next/server";
import {
  createSession,
  hashPassword,
  isValidEmail,
  normalizeEmail,
  SESSION_COOKIE,
  sessionCookieOptions,
  validateName,
  validatePassword,
} from "@/lib/auth";
import { errorResponse, readJson, rejectCrossOrigin, requiredText, tooManyAttempts } from "@/lib/api";
import { createUser, findUserByEmail, logActivity } from "@/lib/db";
import { checkRateLimit, requestIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const originError = rejectCrossOrigin(request);
  if (originError) return originError;

  const rate = checkRateLimit(`register:${requestIp(request)}`, 5, 60 * 60 * 1000);
  if (!rate.allowed) return tooManyAttempts(rate.retryAfterSeconds);

  const body = await readJson(request);
  const name = requiredText(body.name, 120);
  const rawEmail = requiredText(body.email, 254);
  const password = body.password;
  const passwordConfirm = body.passwordConfirm;

  if (!name || !validateName(name)) return errorResponse("nameRequired");
  if (!rawEmail || !isValidEmail(rawEmail)) return errorResponse("invalidEmail");
  if (typeof password !== "string" || password.length < 8) return errorResponse("passwordShort");
  if (password.length > 128) return errorResponse("passwordLong");
  if (!validatePassword(password)) return errorResponse("passwordShort");
  if (passwordConfirm !== undefined && passwordConfirm !== password) {
    return errorResponse("passwordMismatch");
  }

  const email = normalizeEmail(rawEmail);
  if (findUserByEmail(email)) return errorResponse("emailExists", 409);

  let user;
  try {
    user = createUser({ name, email, passwordHash: hashPassword(password) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.toLowerCase().includes("unique")) return errorResponse("emailExists", 409);
    console.error("Registration failed", error);
    return errorResponse("server", 500);
  }

  const session = createSession(user.id);
  logActivity(user.id, "account.created", "Account created");

  const response = NextResponse.json({ user }, { status: 201 });
  response.cookies.set(SESSION_COOKIE, session.token, sessionCookieOptions());
  return response;
}
