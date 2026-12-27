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
  const stk = body?.Body?.stkCallback;
  if (!stk?.CheckoutRequestID) {
    return NextResponse.json({ ResultCode: 0, ResultDesc: "Ignored" });
  }

  const intent = await prisma.paymentIntent.findUnique({
    where: { checkoutRequestId: stk.CheckoutRequestID },
  });
  if (!intent) {
    return NextResponse.json({ ResultCode: 0, ResultDesc: "Unknown CheckoutRequestID" });
  }

  if (stk.ResultCode !== 0) {
    await prisma.paymentIntent.update({
      where: { id: intent.id },
      data: { status: "FAILED", rawPayload: body },
    });
    return NextResponse.json({ ResultCode: 0, ResultDesc: "Recorded failure" });
  }

  const items: Array<{ Name: string; Value?: string | number }> =
    stk.CallbackMetadata?.Item ?? [];
  const receipt = String(items.find((i) => i.Name === "MpesaReceiptNumber")?.Value ?? "").trim();
  const paidAmt = new Decimal(
    String(items.find((i) => i.Name === "Amount")?.Value ?? intent.amountKes)
  );

  await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    await tx.paymentIntent.update({
      where: { id: intent.id },
      data: {
        status: "POSTED",
        amountKes: paidAmt,
        externalReceipt: receipt || intent.externalReceipt,
        rawPayload: body,
      },
    });

    const [clearing, receivable] = await Promise.all([
      tx.ledgerAccount.findUnique({
        where: { tenantId_code: { tenantId: intent.tenantId, code: "1100-MPESA-CLEARING" } },
      }),
      tx.ledgerAccount.findUnique({
        where: { tenantId_code: { tenantId: intent.tenantId, code: "1300-STUDENT-AR" } },
      }),
    ]);

    if (clearing && receivable && receipt) {
      await postBalancedEntry(tx, {
        tenantId: intent.tenantId,
        reference: `MPESA:${receipt}`,
        description: `STK fee payment for student ${intent.studentId ?? "SUSPENSE"}`,
        debitAccountId: clearing.id,
        creditAccountId: receivable.id,
        amount: paidAmt,
      });
    }
  });

  return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
}
