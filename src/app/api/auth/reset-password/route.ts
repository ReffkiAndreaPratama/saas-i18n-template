import { NextResponse } from "next/server";
import { hashPassword, hashToken, validatePassword } from "@/lib/auth";
import { errorResponse, readJson, rejectCrossOrigin, tooManyAttempts } from "@/lib/api";
import { checkRateLimit, requestIp } from "@/lib/rate-limit";
import {
  consumePasswordReset,
  deleteUserSessions,
  invalidateUserPasswordResets,
  logActivity,
  updateUserPassword,
} from "@/lib/db";

export async function POST(request: Request) {
  const originError = rejectCrossOrigin(request);
  if (originError) return originError;

  const rate = checkRateLimit(`reset-password:${requestIp(request)}`, 10, 15 * 60 * 1000);
  if (!rate.allowed) return tooManyAttempts(rate.retryAfterSeconds);

  const body = await readJson(request);
  const token = typeof body.token === "string" ? body.token : "";
  const password = body.password;
  const passwordConfirm = body.passwordConfirm;

  if (!token) return errorResponse("invalidToken", 400);
  if (typeof password !== "string" || password.length < 8 || !validatePassword(password)) {
    return errorResponse("passwordShort");
  }
  if (password.length > 128) return errorResponse("passwordLong");
  if (passwordConfirm !== undefined && passwordConfirm !== password) {
    return errorResponse("passwordMismatch");
  }

  const user = consumePasswordReset(hashToken(token));
  if (!user) return errorResponse("invalidToken", 400);

  updateUserPassword(user.id, hashPassword(password));
  deleteUserSessions(user.id);
  invalidateUserPasswordResets(user.id);
  logActivity(user.id, "auth.password_reset", "Password reset");

  return NextResponse.json({ ok: true });
}
