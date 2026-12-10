import { NextResponse } from "next/server";
import { errorResponse, readJson, rejectCrossOrigin, requiredText } from "@/lib/api";
import { getCurrentUser, isValidEmail, normalizeEmail } from "@/lib/auth";
import { findUserByEmail, logActivity, updateUserProfile } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return errorResponse("unauthorized", 401);
  return NextResponse.json({ user });
}

export async function PUT(request: Request) {
  const originError = rejectCrossOrigin(request);
  if (originError) return originError;

  const user = await getCurrentUser();
  if (!user) return errorResponse("unauthorized", 401);

  const body = await readJson(request);
  const name = requiredText(body.name, 120);
  const rawEmail = requiredText(body.email, 254);

  if (!name || !validateNameSafe(name)) return errorResponse("nameRequired");
  if (!rawEmail || !isValidEmail(rawEmail)) return errorResponse("invalidEmail");

  const email = normalizeEmail(rawEmail);
  const existing = findUserByEmail(email);
  if (existing && existing.id !== user.id) return errorResponse("emailExists", 409);

  let updated;
  try {
    updated = updateUserProfile(user.id, { name, email });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.toLowerCase().includes("unique")) return errorResponse("emailExists", 409);
    console.error("Profile update failed", error);
    return errorResponse("server", 500);
  }

  if (!updated) return errorResponse("notFound", 404);
  logActivity(user.id, "settings.profile", "Profile updated");
  return NextResponse.json({ user: updated });
}

function validateNameSafe(name: string) {
  return name.trim().length > 0 && name.trim().length <= 120;
}
