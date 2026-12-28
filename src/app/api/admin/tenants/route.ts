import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

const createTenantSchema = z.object({
  schoolName: z.string().trim().min(3).max(120),
  schoolCode: z.string().trim().min(2).max(10).regex(/^[A-Za-z0-9]+$/),
  adminName: z.string().trim().min(2).max(100),
  adminEmail: z.string().trim().email(),
  adminPhone: z.string().trim().min(9).max(15).optional().or(z.literal("")),
  adminPassword: z.string().min(8).max(100),
});

export async function GET() {
  const session = await getCurrentSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });
  }

  const tenants = await prisma.tenant.findMany({
    include: { _count: { select: { students: true, users: true } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ tenants });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Only Osongo Tech Super Admin can onboard schools" }, { status: 403 });
  }

  const parsed = createTenantSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid school onboarding details" }, { status: 400 });
  }

  const code = parsed.data.schoolCode.toUpperCase();
  const email = parsed.data.adminEmail.toLowerCase();

  const [existingTenant, existingUser] = await Promise.all([
    prisma.tenant.findUnique({ where: { code } }),
    prisma.user.findUnique({ where: { email } }),
  ]);

  if (existingTenant) {
    return NextResponse.json({ error: `School code ${code} is already registered` }, { status: 409 });
  }
  if (existingUser) {
    return NextResponse.json({ error: `Admin email ${email} is already in use` }, { status: 409 });
  }

  const passwordHash = await bcrypt.hash(parsed.data.adminPassword, 12);
  const phone = parsed.data.adminPhone
    ? parsed.data.adminPhone.replace(/\s+/g, "").replace(/^0/, "254")
    : null;

  const created = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const tenant = await tx.tenant.create({
      data: { name: parsed.data.schoolName, code },
    });

    await tx.ledgerAccount.createMany({
      data: [
        { tenantId: tenant.id, code: "1100-MPESA-CLEARING", name: "M-Pesa PayBill Clearing", type: "ASSET" },
        { tenantId: tenant.id, code: "1200-BANK-KES", name: "Main School Bank Account (KES)", type: "ASSET" },
        { tenantId: tenant.id, code: "1300-STUDENT-AR", name: "Student Fee Receivables", type: "RECEIVABLE" },
        { tenantId: tenant.id, code: "2900-SUSPENSE-UNALLOCATED", name: "Unallocated Fee Suspense", type: "LIABILITY" },
        { tenantId: tenant.id, code: "4000-TUITION-REV", name: "Tuition & Boarding Revenue", type: "REVENUE" },
      ],
    });

    await tx.user.create({
      data: {
        tenantId: tenant.id,
        fullName: parsed.data.adminName,
        email,
        phone,
        passwordHash,
        role: "ADMIN",
      },
    });

    return tenant;
  });

  return NextResponse.json({ ok: true, tenant: created }, { status: 201 });
}
