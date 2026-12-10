import { NextResponse } from "next/server";
import { destroyCurrentSession, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth";
import { rejectCrossOrigin } from "@/lib/api";

export async function POST(request: Request) {
  const originError = rejectCrossOrigin(request);
  if (originError) return originError;

  destroyCurrentSession();
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, "", sessionCookieOptions(0));
  return response;
}
