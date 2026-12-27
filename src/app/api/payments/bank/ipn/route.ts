import { Prisma } from "@prisma/client";
import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Decimal } from "@prisma/client/runtime/library";
import { prisma } from "@/lib/db";
import { postBalancedEntry } from "@/lib/ledger";

const bankIpnSchema = z.object({
  bankReference: z.string().min(4),
  tenantCode: z.string().min(2),
  studentReference: z.string().min(1),
  amount: z.union([z.number(), z.string()]),
  currency: z.literal("KES"),
  paidAt: z.string(),
  payerName: z.string().optional(),
});

function verifyHmacSignature(payload: string, signatureHeader: string | null, secret: string): boolean {
  if (!signatureHeader) return false;
  const expected = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  const a = Buffer.from(signatureHeader);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-bank-signature");
  const timestamp = Number(req.headers.get("x-bank-timestamp") ?? "0");
  const secret = process.env.BANK_IPN_HMAC_SECRET ?? "";

  if (!timestamp || Math.abs(Date.now() - timestamp) > 5 * 60 * 1000) {
    return NextResponse.json({ status: "REJECTED", reason: "Stale timestamp" }, { status: 401 });
  }

  if (!secret || !verifyHmacSignature(`${timestamp}.${rawBody}`, signature, secret)) {
    return NextResponse.json({ status: "REJECTED", reason: "Invalid signature" }, { status: 401 });
  }

  let jsonBody: unknown;
  try {
    jsonBody = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ status: "REJECTED", reason: "Invalid JSON" }, { status: 400 });
  }

  const parsed = bankIpnSchema.safeParse(jsonBody);
  if (!parsed.success) {
    return NextResponse.json({ status: "REJECTED", reason: "Malformed payload" }, { status: 400 });
  }

  const { bankReference, tenantCode, studentReference, amount } = parsed.data;
  const decimalAmount = new Decimal(String(amount));
  if (decimalAmount.lte(0)) {
    return NextResponse.json({ status: "REJECTED", reason: "Invalid amount" }, { status: 400 });
  }

  const tenant = await prisma.tenant.findUnique({ where: { code: tenantCode.toUpperCase() } });
  if (!tenant) {
    return NextResponse.json({ status: "REJECTED", reason: "Unknown tenant" }, { status: 404 });
  }

  const student = await prisma.student.findUnique({
    where: {
      tenantId_admissionNo: {
        tenantId: tenant.id,
        admissionNo: studentReference.trim().toUpperCase(),
      },
    },
  });

  await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const existing = await tx.paymentIntent.findUnique({
      where: { externalReceipt: `BANK:${bankReference}` },
    });
    if (existing) return;

    await tx.paymentIntent.create({
      data: {
        tenantId: tenant.id,
        studentId: student?.id ?? null,
        channel: "BANK_TRANSFER",
        amountKes: decimalAmount,
        status: student ? "POSTED" : "SUSPENSE",
        externalReceipt: `BANK:${bankReference}`,
        rawPayload: parsed.data,
      },
    });

    const [bankAcct, creditAcct] = await Promise.all([
      tx.ledgerAccount.findUnique({
        where: { tenantId_code: { tenantId: tenant.id, code: "1200-BANK-KES" } },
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

    if (bankAcct && creditAcct) {
      await postBalancedEntry(tx, {
        tenantId: tenant.id,
        reference: `BANK:${bankReference}`,
        description: student
          ? `Bank IPN fee payment for ${student.admissionNo}`
          : `Unallocated Bank IPN deposit (Ref: ${studentReference})`,
        debitAccountId: bankAcct.id,
        creditAccountId: creditAcct.id,
        amount: decimalAmount,
      });
    }
  });

  return NextResponse.json({ status: "ACKNOWLEDGED", bankReference });
}
