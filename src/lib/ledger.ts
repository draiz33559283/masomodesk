import { Prisma } from "@prisma/client";
import { Decimal } from "@prisma/client/runtime/library";
import { prisma } from "./db";

export async function postBalancedEntry(
  tx: Prisma.TransactionClient,
  params: {
    tenantId: string;
    reference: string;
    description: string;
    debitAccountId: string;
    creditAccountId: string;
    amount: Decimal | string | number;
  }
) {
  const amt = new Decimal(params.amount);
  if (amt.lte(0)) {
    throw new Error("Journal entry amount must be strictly positive");
  }

  const existing = await tx.journalEntry.findUnique({
    where: { reference: params.reference },
  });
  if (existing) return existing;

  return tx.journalEntry.create({
    data: {
      tenantId: params.tenantId,
      reference: params.reference,
      description: params.description,
      lines: {
        create: [
          { accountId: params.debitAccountId, debit: amt, credit: new Decimal(0) },
          { accountId: params.creditAccountId, debit: new Decimal(0), credit: amt },
        ],
      },
    },
  });
}

export async function getStudentFeeSummary(tenantId: string, studentId: string) {
  const [invoicedAgg, paidAgg] = await Promise.all([
    prisma.feeInvoice.aggregate({
      where: { tenantId, studentId },
      _sum: { amountKes: true },
    }),
    prisma.paymentIntent.aggregate({
      where: { tenantId, studentId, status: "POSTED" },
      _sum: { amountKes: true },
    }),
  ]);

  const totalBilled = new Decimal(invoicedAgg._sum.amountKes ?? 0);
  const totalPaid = new Decimal(paidAgg._sum.amountKes ?? 0);
  const balance = totalBilled.minus(totalPaid);

  return {
    totalBilled: totalBilled.toFixed(2),
    totalPaid: totalPaid.toFixed(2),
    balance: balance.toFixed(2),
  };
}
