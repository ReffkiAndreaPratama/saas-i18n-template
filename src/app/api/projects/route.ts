import { NextResponse } from "next/server";
import { errorResponse, optionalText, readJson, rejectCrossOrigin, requiredText } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { createProject, listProjects, logActivity, type ProjectStatus } from "@/lib/db";

const statuses: ProjectStatus[] = ["planned", "active", "completed", "archived"];

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return errorResponse("unauthorized", 401);
  return NextResponse.json({ projects: listProjects(user.id) });
}

export async function POST(request: Request) {
  const originError = rejectCrossOrigin(request);
  if (originError) return originError;

  const user = await getCurrentUser();
  if (!user) return errorResponse("unauthorized", 401);

  const body = await readJson(request);
  const name = requiredText(body.name, 120);
  const description = optionalText(body.description, 2000);
  const status = body.status === undefined ? "active" : body.status;

  if (!name) return errorResponse("nameRequired");
  if (description === null) return errorResponse("tooLong");
  if (typeof status !== "string" || !statuses.includes(status as ProjectStatus)) {
    return errorResponse("invalidStatus");
  }

  const project = createProject(user.id, {
    name,
    description: description ?? "",
    status: status as ProjectStatus,
  });
  logActivity(user.id, "project.created", `Project created: ${project.name}`);

  return NextResponse.json({ project }, { status: 201 });
}
