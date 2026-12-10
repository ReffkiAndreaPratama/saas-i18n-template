import { NextResponse } from "next/server";
import { errorResponse, readJson, rejectCrossOrigin, tooManyAttempts } from "@/lib/api";
import {
  createSession,
  getCurrentUser,
  hashPassword,
  SESSION_COOKIE,
  sessionCookieOptions,
  validatePassword,
  verifyPassword,
} from "@/lib/auth";
import { deleteUserSessions, findUserById, logActivity, updateUserPassword } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const originError = rejectCrossOrigin(request);
  if (originError) return originError;

  const user = await getCurrentUser();
  if (!user) return errorResponse("unauthorized", 401);

  const rate = checkRateLimit(`password-change:${user.id}`, 5, 15 * 60 * 1000);
  if (!rate.allowed) return tooManyAttempts(rate.retryAfterSeconds);

  const body = await readJson(request);
  const currentPassword = body.currentPassword;
  const newPassword = body.newPassword;
  const passwordConfirm = body.passwordConfirm;

  if (typeof currentPassword !== "string") return errorResponse("invalidCredentials", 400);
  if (typeof newPassword !== "string" || newPassword.length < 8 || !validatePassword(newPassword)) {
    return errorResponse("passwordShort");
  }
  if (newPassword.length > 128) return errorResponse("passwordLong");
  if (passwordConfirm !== undefined && passwordConfirm !== newPassword) {
    return errorResponse("passwordMismatch");
  }

  const fullUser = findUserById(user.id);
  if (!fullUser || !verifyPassword(currentPassword, fullUser.password_hash)) {
    return errorResponse("invalidCredentials", 401);
  }

  updateUserPassword(user.id, hashPassword(newPassword));
  deleteUserSessions(user.id);
  const session = createSession(user.id);
  logActivity(user.id, "auth.password_changed", "Password changed");

  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, session.token, sessionCookieOptions());
  return response;
}
