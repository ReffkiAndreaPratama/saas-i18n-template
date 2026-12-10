import { NextResponse } from "next/server";
import { errorResponse, optionalText, readJson, rejectCrossOrigin, requiredText } from "@/lib/api";
import { getCurrentUser, isValidEmail } from "@/lib/auth";
import {
  deleteCustomer,
  findCustomer,
  logActivity,
  updateCustomer,
} from "@/lib/db";

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } },
) {
  const originError = rejectCrossOrigin(request);
  if (originError) return originError;

  const user = await getCurrentUser();
  if (!user) return errorResponse("unauthorized", 401);
  if (!findCustomer(user.id, params.id)) return errorResponse("notFound", 404);

  const body = await readJson(request);
  const patch: { name?: string; email?: string; company?: string; phone?: string } = {};

  if (body.name !== undefined) {
    const name = requiredText(body.name, 120);
    if (!name) return errorResponse("nameRequired");
    patch.name = name;
  }
  if (body.email !== undefined) {
    const email = optionalText(body.email, 254);
    if (email === null) return errorResponse("tooLong");
    if (email && !isValidEmail(email)) return errorResponse("invalidEmail");
    patch.email = email ?? "";
  }
  if (body.company !== undefined) {
    const company = optionalText(body.company, 120);
    if (company === null) return errorResponse("tooLong");
    patch.company = company ?? "";
  }
  if (body.phone !== undefined) {
    const phone = optionalText(body.phone, 60);
    if (phone === null) return errorResponse("tooLong");
    patch.phone = phone ?? "";
  }

  const customer = updateCustomer(user.id, params.id, patch);
  if (!customer) return errorResponse("notFound", 404);
  logActivity(user.id, "customer.updated", `Customer updated: ${customer.name}`);
  return NextResponse.json({ customer });
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } },
) {
  const originError = rejectCrossOrigin(request);
  if (originError) return originError;

  const user = await getCurrentUser();
  if (!user) return errorResponse("unauthorized", 401);

  const current = findCustomer(user.id, params.id);
  if (!current) return errorResponse("notFound", 404);

  deleteCustomer(user.id, params.id);
  logActivity(user.id, "customer.deleted", `Customer removed: ${current.name}`);
  return NextResponse.json({ ok: true });
}
