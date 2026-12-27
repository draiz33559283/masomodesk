import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { Decimal } from "@prisma/client/runtime/library";
import { prisma } from "@/lib/db";
import { postBalancedEntry } from "@/lib/ledger";

export async function POST(req: NextRequest) {
  const expectedSecret = process.env.MPESA_CALLBACK_SECRET;
  if (expectedSecret && req.nextUrl.searchParams.get("token") !== expectedSecret) {
    return NextResponse.json({ ResultCode: 1, ResultDesc: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const transId = String(body?.TransID ?? "").trim();
  const amount = new Decimal(String(body?.TransAmount ?? "0"));
  const billRef = String(body?.BillRefNumber ?? "").trim().toUpperCase();

  if (!transId || amount.lte(0)) {
    return NextResponse.json({ ResultCode: 0, ResultDesc: "Ignored" });
  }

  const [tenantCode, admissionNo] = billRef.split("#");
  const tenant = tenantCode
    ? await prisma.tenant.findUnique({ where: { code: tenantCode } })
    : null;

  if (!tenant) {
    console.error("Unmatched tenant on C2B deposit", { transId, billRef, amount: amount.toString() });
    return NextResponse.json({ ResultCode: 0, ResultDesc: "Logged for manual review" });
  }

  const student = admissionNo
    ? await prisma.student.findUnique({
        where: { tenantId_admissionNo: { tenantId: tenant.id, admissionNo } },
      })
    : null;

  await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const existing = await tx.paymentIntent.findUnique({ where: { externalReceipt: transId } });
    if (existing) return;

    await tx.paymentIntent.create({
      data: {
        tenantId: tenant.id,
        studentId: student?.id ?? null,
        channel: "MPESA_C2B",
        amountKes: amount,
        status: student ? "POSTED" : "SUSPENSE",
        externalReceipt: transId,
        rawPayload: body,
      },
    });

    const [clearing, creditAcct] = await Promise.all([
      tx.ledgerAccount.findUnique({
        where: { tenantId_code: { tenantId: tenant.id, code: "1100-MPESA-CLEARING" } },
      }),
      tx.ledgerAccount.findUnique({
        where: {
          tenantId_code: {
            tenantId: tenant.id,
            code: student ? "1300-STUDENT-AR" : "2900-SUSPENSE-UNALLOCATED",
          },
        },
      }),
    ]);

    if (clearing && creditAcct) {
      await postBalancedEntry(tx, {
        tenantId: tenant.id,
        reference: `MPESA:${transId}`,
        description: student
          ? `C2B fee payment for ${student.admissionNo}`
          : `Unallocated C2B deposit (Ref: ${billRef})`,
        debitAccountId: clearing.id,
        creditAccountId: creditAcct.id,
        amount,
      });
    }
  });

  return NextResponse.json({ ResultCode: 0, ResultDesc: "Success" });
}
