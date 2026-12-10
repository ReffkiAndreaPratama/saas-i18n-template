import { describe, expect, it } from "vitest";
import {
  hashPassword,
  hashToken,
  isValidEmail,
  normalizeEmail,
  validatePassword,
  verifyPassword,
} from "../src/lib/auth";

describe("authentication helpers", () => {
  it("hashes and verifies passwords without storing plaintext", () => {
    const password = "correct horse battery staple";
    const hash = hashPassword(password);
    expect(hash).not.toContain(password);
    expect(verifyPassword(password, hash)).toBe(true);
    expect(verifyPassword("wrong password", hash)).toBe(false);
  });

  it("normalizes email and validates passwords and addresses", () => {
    expect(normalizeEmail("  Person@Example.COM ")).toBe("person@example.com");
    expect(isValidEmail("person@example.com")).toBe(true);
    expect(isValidEmail("not-an-email")).toBe(false);
    expect(validatePassword("1234567")).toBe(false);
    expect(validatePassword("12345678")).toBe(true);
    expect(validatePassword("x".repeat(129))).toBe(false);
  });

  it("hashes reset/session tokens deterministically without exposing raw tokens", () => {
    const token = "a-secret-random-token";
    expect(hashToken(token)).toHaveLength(64);
    expect(hashToken(token)).not.toContain(token);
    expect(hashToken(token)).toBe(hashToken(token));
  });
});
