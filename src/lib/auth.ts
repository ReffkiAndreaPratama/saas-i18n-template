import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import {
  deleteSession,
  findSessionUser,
  insertPasswordReset,
  insertSession,
  type SafeUser,
} from "./db";

export const SESSION_COOKIE = "saas_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
export const PASSWORD_RESET_MAX_AGE_MS = 60 * 60 * 1000;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && email.length <= 254;
}

export function validatePassword(password: unknown): password is string {
  return typeof password === "string" && password.length >= 8 && password.length <= 128;
}

export function validateName(name: unknown): name is string {
  return typeof name === "string" && name.trim().length >= 1 && name.trim().length <= 120;
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const derived = scryptSync(password, salt, 64);
  return `scrypt$${salt.toString("base64")}$${derived.toString("base64")}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  try {
    const [algorithm, saltBase64, hashBase64] = storedHash.split("$");
    if (algorithm !== "scrypt" || !saltBase64 || !hashBase64) return false;

    const salt = Buffer.from(saltBase64, "base64");
    const expected = Buffer.from(hashBase64, "base64");
    const actual = scryptSync(password, salt, expected.length);
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function createSession(userId: string): { token: string; expiresAt: number } {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = Date.now() + SESSION_MAX_AGE_SECONDS * 1000;
  insertSession({ tokenHash: hashToken(token), userId, expiresAt });
  return { token, expiresAt };
}

export function sessionCookieOptions(maxAge = SESSION_MAX_AGE_SECONDS) {
  const override = process.env.SESSION_COOKIE_SECURE;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  const secure =
    override === "true"
      ? true
      : override === "false"
        ? false
        : appUrl
          ? appUrl.startsWith("https://")
          : process.env.NODE_ENV === "production";

  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure,
    path: "/",
    maxAge,
  };
}

export async function getCurrentUser(): Promise<SafeUser | null> {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return findSessionUser(hashToken(token));
}

export function destroyCurrentSession(): void {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (token) deleteSession(hashToken(token));
}

export function createPasswordReset(userId: string): string {
  const token = randomBytes(32).toString("base64url");
  insertPasswordReset({
    tokenHash: hashToken(token),
    userId,
    expiresAt: Date.now() + PASSWORD_RESET_MAX_AGE_MS,
  });
  return token;
}

export async function sendPasswordResetEmail(
  to: string,
  name: string,
  resetUrl: string,
): Promise<void> {
  const subject = "Reset your password";
  const text = `Hi ${name},\n\nOpen this link to reset your password (valid for 1 hour):\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`;
  const webhookUrl = process.env.PASSWORD_RESET_WEBHOOK_URL;

  if (webhookUrl) {
    try {
      await fetch(webhookUrl, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ to, subject, text }),
      });
    } catch (error) {
      console.error("Password reset email webhook failed", error);
    }
    return;
  }

  if (process.env.NODE_ENV !== "production") {
    console.info(`Password reset URL for ${to}: ${resetUrl}`);
  }
}

export type { SafeUser };
