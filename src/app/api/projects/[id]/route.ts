import { NextResponse } from "next/server";
import { errorResponse, optionalText, readJson, rejectCrossOrigin, requiredText } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import {
  deleteProject,
  findProject,
  logActivity,
  updateProject,
  type ProjectStatus,
} from "@/lib/db";

const statuses: ProjectStatus[] = ["planned", "active", "completed", "archived"];

export async function GET(
  _request: Request,
  { params }: { params: { id: string } },
) {
  const user = await getCurrentUser();
  if (!user) return errorResponse("unauthorized", 401);

  const project = findProject(user.id, params.id);
  if (!project) return errorResponse("notFound", 404);
  return NextResponse.json({ project });
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } },
) {
  const originError = rejectCrossOrigin(request);
  if (originError) return originError;

  const user = await getCurrentUser();
  if (!user) return errorResponse("unauthorized", 401);
  if (!findProject(user.id, params.id)) return errorResponse("notFound", 404);

  const body = await readJson(request);
  const patch: { name?: string; description?: string; status?: ProjectStatus } = {};

  if (body.name !== undefined) {
    const name = requiredText(body.name, 120);
    if (!name) return errorResponse("nameRequired");
    patch.name = name;
  }
  if (body.description !== undefined) {
    const description = optionalText(body.description, 2000);
    if (description === null) return errorResponse("tooLong");
    patch.description = description ?? "";
  }
  if (body.status !== undefined) {
    if (typeof body.status !== "string" || !statuses.includes(body.status as ProjectStatus)) {
      return errorResponse("invalidStatus");
    }
    patch.status = body.status as ProjectStatus;
  }

  const project = updateProject(user.id, params.id, patch);
  if (!project) return errorResponse("notFound", 404);
  logActivity(user.id, "project.updated", `Project updated: ${project.name}`);
  return NextResponse.json({ project });
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } },
) {
  const originError = rejectCrossOrigin(request);
  if (originError) return originError;

  const user = await getCurrentUser();
  if (!user) return errorResponse("unauthorized", 401);

  const current = findProject(user.id, params.id);
  if (!current) return errorResponse("notFound", 404);

  deleteProject(user.id, params.id);
  logActivity(user.id, "project.deleted", `Project deleted: ${current.name}`);
  return NextResponse.json({ ok: true });
}
