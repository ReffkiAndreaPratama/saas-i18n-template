import { beforeEach, afterEach, describe, expect, it } from "vitest";
import { isSameOrigin } from "../src/lib/api";
import { checkRateLimit, clearRateLimit, requestIp } from "../src/lib/rate-limit";
import * as db from "../src/lib/db";

describe("same-origin protection", () => {
  const previousAppUrl = process.env.NEXT_PUBLIC_APP_URL;

  afterEach(() => {
    if (previousAppUrl === undefined) delete process.env.NEXT_PUBLIC_APP_URL;
    else process.env.NEXT_PUBLIC_APP_URL = previousAppUrl;
  });

  function request(origin?: string, referer?: string, url = "http://localhost:3000/api/projects") {
    const headers = new Headers();
    if (origin !== undefined) headers.set("origin", origin);
    if (referer !== undefined) headers.set("referer", referer);
    return new Request(url, { method: "POST", headers });
  }

  it("allows same-origin and non-browser requests", () => {
    expect(isSameOrigin(request("http://localhost:3000"))).toBe(true);
    expect(isSameOrigin(request(undefined, "http://localhost:3000/en/dashboard"))).toBe(true);
    expect(isSameOrigin(request())).toBe(true);
  });

  it("rejects cross-origin, null, and malformed sources", () => {
    expect(isSameOrigin(request("https://evil.example"))).toBe(false);
    expect(isSameOrigin(request("null"))).toBe(false);
    expect(isSameOrigin(request("not a URL"))).toBe(false);
    expect(isSameOrigin(request(undefined, "https://evil.example/form"))).toBe(false);
  });

  it("accepts the configured public application origin", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://app.example.com";
    expect(isSameOrigin(request("https://app.example.com"))).toBe(true);
    expect(isSameOrigin(request("https://app.example.com.evil.test"))).toBe(false);
  });
});

describe("persistent rate limiting", () => {
  beforeEach(() => {
    db.closeDbForTests();
    process.env.DATABASE_PATH = ":memory:";
  });

  it("allows N attempts, blocks excess attempts, and reports retry time", () => {
    expect(checkRateLimit("login:test", 2, 60_000)).toMatchObject({ allowed: true, remaining: 1 });
    expect(checkRateLimit("login:test", 2, 60_000)).toMatchObject({ allowed: true, remaining: 0 });
    const blocked = checkRateLimit("login:test", 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    expect(db.getDb().prepare("SELECT key FROM rate_limits").all()).toHaveLength(1);
  });

  it("stores a digest rather than the raw key", () => {
    checkRateLimit("person@example.com", 1, 60_000);
    const row = db.getDb().prepare("SELECT key FROM rate_limits").get() as { key: string };
    expect(row.key).toHaveLength(64);
    expect(row.key).not.toContain("person@example.com");
  });

  it("resets an expired window and can clear a key", () => {
    checkRateLimit("reset-me", 1, 60_000);
    db.getDb().prepare("UPDATE rate_limits SET reset_at = ?").run(Date.now() - 1);
    expect(checkRateLimit("reset-me", 1, 60_000).allowed).toBe(true);
    clearRateLimit("reset-me");
    expect(checkRateLimit("reset-me", 1, 60_000).remaining).toBe(0);
  });

  it("extracts client IP only from supplied proxy headers", () => {
    const headers = new Headers({ "x-forwarded-for": "203.0.113.1, 10.0.0.1" });
    expect(requestIp(new Request("http://localhost", { headers }))).toBe("203.0.113.1");
    expect(requestIp(new Request("http://localhost"))).toBe("unknown");
  });
});
