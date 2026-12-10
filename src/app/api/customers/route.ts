import { NextResponse } from "next/server";
import { errorResponse, optionalText, readJson, rejectCrossOrigin, requiredText } from "@/lib/api";
import { isValidEmail } from "@/lib/auth";
import { createCustomer, listCustomers, logActivity } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return errorResponse("unauthorized", 401);
  return NextResponse.json({ customers: listCustomers(user.id) });
}

export async function POST(request: Request) {
  const originError = rejectCrossOrigin(request);
  if (originError) return originError;

  const user = await getCurrentUser();
  if (!user) return errorResponse("unauthorized", 401);

  const body = await readJson(request);
  const name = requiredText(body.name, 120);
  const email = optionalText(body.email, 254);
  const company = optionalText(body.company, 120);
  const phone = optionalText(body.phone, 60);

  if (!name) return errorResponse("nameRequired");
  if (email === null || company === null || phone === null) return errorResponse("tooLong");
  if (email && !isValidEmail(email)) return errorResponse("invalidEmail");

  const customer = createCustomer(user.id, {
    name,
    email: email ?? "",
    company: company ?? "",
    phone: phone ?? "",
  });
  logActivity(user.id, "customer.created", `Customer added: ${customer.name}`);
  return NextResponse.json({ customer }, { status: 201 });
}
