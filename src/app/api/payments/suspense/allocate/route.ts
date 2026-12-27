import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { postBalancedEntry } from "@/lib/ledger";

const allocateSchema = z.object({
  paymentId: z.string().min(1),
  tenantCode: z.string().min(2),
  admissionNo: z.string().min(1),
});

const ALLOWED_ROLES = new Set(["BURSAR", "ADMIN", "SUPER_ADMIN"]);

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session || !ALLOWED_ROLES.has(session.role)) {
    return NextResponse.json({ error: "Unauthorized: Bursar or Admin login required" }, { status: 401 });
  }

  const parsed = allocateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { paymentId, tenantCode, admissionNo } = parsed.data;
  if (tenantCode.toUpperCase() !== session.tenantCode) {
    return NextResponse.json({ error: "Cross-tenant access forbidden" }, { status: 403 });
  }

  const student = await prisma.student.findUnique({
    where: {
      tenantId_admissionNo: {
        tenantId: session.tenantId,
        admissionNo: admissionNo.trim().toUpperCase(),
      },
    },
  });
  if (!student) return NextResponse.json({ error: "Student not found" }, { status: 404 });

  const payment = await prisma.paymentIntent.findUnique({ where: { id: paymentId } });
  if (!payment || payment.tenantId !== session.tenantId || payment.status !== "SUSPENSE") {
    return NextResponse.json({ error: "Suspense payment not eligible" }, { status: 400 });
  }

  await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    await tx.paymentIntent.update({
      where: { id: payment.id },
      data: { studentId: student.id, status: "POSTED" },
    });

    const [suspenseAcct, arAcct] = await Promise.all([
      tx.ledgerAccount.findUnique({
        where: { tenantId_code: { tenantId: session.tenantId, code: "2900-SUSPENSE-UNALLOCATED" } },
      }),
      tx.ledgerAccount.findUnique({
        where: { tenantId_code: { tenantId: session.tenantId, code: "1300-STUDENT-AR" } },
      }),
    ]);

    if (suspenseAcct && arAcct) {
      await postBalancedEntry(tx, {
        tenantId: session.tenantId,
        reference: `ALLOC:${payment.id}`,
        description: `Allocated suspense receipt ${payment.externalReceipt ?? payment.id} to ${student.admissionNo} by ${session.email}`,
        debitAccountId: suspenseAcct.id,
        creditAccountId: arAcct.id,
        amount: payment.amountKes,
      });
    }
  });

  return NextResponse.json({ status: "ALLOCATED", paymentId: payment.id, admissionNo: student.admissionNo });
}
