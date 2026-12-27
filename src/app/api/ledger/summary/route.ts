import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

interface AccountSummaryRow {
  code: string;
  name: string;
  type: string;
  lines: Array<{ debit: unknown; credit: unknown }>;
}

interface StudentSummaryRow {
  id: string;
  admissionNo: string;
  fullName: string;
  grade: string;
  invoices: Array<{ amountKes: unknown }>;
  payments: Array<{ amountKes: unknown }>;
}

export async function GET(req: NextRequest) {
  const tenantCode = (req.nextUrl.searchParams.get("tenant") ?? "KHS").toUpperCase();
  const tenant = await prisma.tenant.findUnique({ where: { code: tenantCode } });
  if (!tenant) {
    return NextResponse.json({ error: "Tenant not found" }, { status: 404 });
  }

  const [accounts, payments, students] = (await Promise.all([
    prisma.ledgerAccount.findMany({
      where: { tenantId: tenant.id },
      include: { lines: true },
      orderBy: { code: "asc" },
    }),
    prisma.paymentIntent.findMany({
      where: { tenantId: tenant.id },
      include: { student: true },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
    prisma.student.findMany({
      where: { tenantId: tenant.id },
      include: {
        invoices: true,
        payments: { where: { status: "POSTED" } },
      },
      orderBy: { admissionNo: "asc" },
    }),
  ])) as [AccountSummaryRow[], unknown[], StudentSummaryRow[]];

  const accountBalances = accounts.map((acc) => {
    const debit = acc.lines.reduce((sum, l) => sum + Number(l.debit), 0);
    const credit = acc.lines.reduce((sum, l) => sum + Number(l.credit), 0);
    return {
      code: acc.code,
      name: acc.name,
      type: acc.type,
      debit: debit.toFixed(2),
      credit: credit.toFixed(2),
      net: (debit - credit).toFixed(2),
    };
  });

  const studentBalances = students.map((s) => {
    const billed = s.invoices.reduce((sum, i) => sum + Number(i.amountKes), 0);
    const paid = s.payments.reduce((sum, p) => sum + Number(p.amountKes), 0);
    return {
      id: s.id,
      admissionNo: s.admissionNo,
      fullName: s.fullName,
      grade: s.grade,
      billed: billed.toFixed(2),
      paid: paid.toFixed(2),
      balance: (billed - paid).toFixed(2),
    };
  });

  return NextResponse.json({
    tenant: { id: tenant.id, name: tenant.name, code: tenant.code },
    accountBalances,
    studentBalances,
    payments,
  });
}
