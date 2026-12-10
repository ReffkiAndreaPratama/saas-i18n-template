import { NextResponse } from "next/server";
import {
  createPasswordReset,
  isValidEmail,
  normalizeEmail,
  sendPasswordResetEmail,
} from "@/lib/auth";
import { readJson, rejectCrossOrigin, requiredText, tooManyAttempts } from "@/lib/api";
import { findUserByEmail } from "@/lib/db";
import { checkRateLimit, requestIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const originError = rejectCrossOrigin(request);
  if (originError) return originError;

  const body = await readJson(request);
  const rawEmail = requiredText(body.email, 254);
  const requestedLocale = body.locale === "id" || body.locale === "es" ? body.locale : "en";
  const emailKey = rawEmail && isValidEmail(rawEmail) ? normalizeEmail(rawEmail) : "";
  const rate = checkRateLimit(`forgot-password:${requestIp(request)}:${emailKey}`, 5, 60 * 60 * 1000);
  if (!rate.allowed) return tooManyAttempts(rate.retryAfterSeconds);

  if (rawEmail && isValidEmail(rawEmail)) {
    const user = findUserByEmail(normalizeEmail(rawEmail));
    if (user) {
      const token = createPasswordReset(user.id);
      const origin =
        request.headers.get("origin") ?? new URL(request.url).origin;
      const resetUrl = `${origin}/${requestedLocale}/reset-password?token=${encodeURIComponent(token)}`;
      await sendPasswordResetEmail(user.email, user.name, resetUrl);
    }
  }

  // Do not reveal whether an account exists.
  return NextResponse.json({ ok: true });
}
