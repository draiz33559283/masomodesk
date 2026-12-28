import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { Decimal } from "@prisma/client/runtime/library";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { recordAudit } from "@/lib/audit";

const rateSchema = z.object({
  code: z.enum(["SHIF", "HOUSING_LEVY", "NSSF_TIER1", "PAYE_BASE"]),
  label: z.string().min(2).max(80),
  employeeRate: z.number().min(0).max(1),
  employerRate: z.number().min(0).max(1),
  flatAmountKes: z.number().min(0).default(0),
  effectiveFrom: z.string().min(8),
});

const ADMIN_ROLES = new Set(["SUPER_ADMIN", "ADMIN", "BURSAR"]);

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let rates = await prisma.statutoryRate.findMany({
    where: { tenantId: session.tenantId, effectiveTo: null },
    orderBy: { code: "asc" },
  });

  if (rates.length === 0) {
    await prisma.statutoryRate.createMany({
      data: [
        {
          tenantId: session.tenantId,
          code: "SHIF",
          label: "Social Health Insurance Fund (SHIF)",
          employeeRate: new Decimal("0.0275"),
          employerRate: new Decimal("0.0000"),
          effectiveFrom: new Date("2024-10-01"),
        },
        {
          tenantId: session.tenantId,
          code: "HOUSING_LEVY",
          label: "Affordable Housing Levy (1.5% + 1.5%)",
          employeeRate: new Decimal("0.0150"),
          employerRate: new Decimal("0.0150"),
          effectiveFrom: new Date("2024-03-19"),
        },
        {
          tenantId: session.tenantId,
          code: "NSSF_TIER1",
          label: "NSSF Statutory Contribution",
          employeeRate: new Decimal("0.0600"),
          employerRate: new Decimal("0.0600"),
          flatAmountKes: new Decimal("2160.00"),
          effectiveFrom: new Date("2025-02-01"),
        },
      ],
    });
    rates = await prisma.statutoryRate.findMany({
      where: { tenantId: session.tenantId, effectiveTo: null },
      orderBy: { code: "asc" },
    });
  }

  return NextResponse.json({ rates });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session || !ADMIN_ROLES.has(session.role)) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const parsed = rateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid statutory rate payload" }, { status: 400 });
  }

  const { code, label, employeeRate, employerRate, flatAmountKes, effectiveFrom } = parsed.data;
  const effDate = new Date(effectiveFrom);

  const created = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const previous = await tx.statutoryRate.findFirst({
      where: { tenantId: session.tenantId, code, effectiveTo: null },
    });

    if (previous) {
      await tx.statutoryRate.update({
        where: { id: previous.id },
        data: { effectiveTo: effDate },
      });
    }

    const next = await tx.statutoryRate.create({
      data: {
        tenantId: session.tenantId,
        code,
        label,
        employeeRate: new Decimal(employeeRate),
        employerRate: new Decimal(employerRate),
        flatAmountKes: new Decimal(flatAmountKes),
        effectiveFrom: effDate,
      },
    });

    await recordAudit(
      {
        tenantId: session.tenantId,
        actorId: session.userId,
        entity: "StatutoryRate",
        entityId: next.id,
        action: "UPDATE_RATE",
        oldValue: previous
          ? { employeeRate: String(previous.employeeRate), employerRate: String(previous.employerRate) }
          : undefined,
        newValue: { code, employeeRate, employerRate, effectiveFrom },
      },
      tx
    );

    return next;
  });

  return NextResponse.json({ ok: true, rate: created }, { status: 201 });
}

