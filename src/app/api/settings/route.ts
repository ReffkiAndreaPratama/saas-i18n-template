import { NextResponse } from "next/server";
import { errorResponse, readJson, rejectCrossOrigin } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { getSettings, logActivity, updateSettings, type UserSettings } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return errorResponse("unauthorized", 401);
  return NextResponse.json({ settings: getSettings(user.id) });
}

export async function PUT(request: Request) {
  const originError = rejectCrossOrigin(request);
  if (originError) return originError;

  const user = await getCurrentUser();
  if (!user) return errorResponse("unauthorized", 401);

  const body = await readJson(request);
  const patch: {
    locale?: UserSettings["locale"];
    theme?: UserSettings["theme"];
    notifications?: boolean;
  } = {};

  if (body.locale !== undefined) {
    if (body.locale !== "en" && body.locale !== "id" && body.locale !== "es") {
      return errorResponse("invalid");
    }
    patch.locale = body.locale;
  }
  if (body.theme !== undefined) {
    if (body.theme !== "system" && body.theme !== "light" && body.theme !== "dark") {
      return errorResponse("invalid");
    }
    patch.theme = body.theme;
  }
  if (body.notifications !== undefined) {
    if (typeof body.notifications !== "boolean") return errorResponse("invalid");
    patch.notifications = body.notifications;
  }

  const settings = updateSettings(user.id, patch);
  logActivity(user.id, "settings.updated", "Settings updated");
  return NextResponse.json({ settings });
}
