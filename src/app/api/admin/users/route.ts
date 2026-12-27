import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

const createUserSchema = z.object({
  fullName: z.string().min(2).max(100),
  email: z.string().trim().email().max(120),
  phone: z.string().trim().min(9).max(15).optional().or(z.literal("")),
  role: z.enum(["SUPER_ADMIN", "ADMIN", "BURSAR", "ACCOUNTANT", "TEACHER"]),
  password: z.string().min(8).max(100),
});

const ADMIN_ROLES = new Set(["SUPER_ADMIN", "ADMIN"]);

export async function GET() {
  const session = await getCurrentSession();
  if (!session || !ADMIN_ROLES.has(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const users = await prisma.user.findMany({
    where: { tenantId: session.tenantId },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ users });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session || !ADMIN_ROLES.has(session.role)) {
    return NextResponse.json({ error: "Only Admins can add staff users" }, { status: 403 });
  }

  const parsed = createUserSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid user details", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const normalizedEmail = parsed.data.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (existing) {
    return NextResponse.json({ error: "A user with that email already exists" }, { status: 409 });
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const normalizedPhone = parsed.data.phone
    ? parsed.data.phone.replace(/\s+/g, "").replace(/^0/, "254")
    : null;

  const user = await prisma.user.create({
    data: {
      tenantId: session.tenantId,
      fullName: parsed.data.fullName.trim(),
      email: normalizedEmail,
      phone: normalizedPhone,
      role: parsed.data.role,
      passwordHash,
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
    },
  });

  return NextResponse.json({ ok: true, user }, { status: 201 });
}
