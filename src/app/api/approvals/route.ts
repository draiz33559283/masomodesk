import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { Decimal } from "@prisma/client/runtime/library";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { recordAudit } from "@/lib/audit";
import { postBalancedEntry } from "@/lib/ledger";

const makeSchema = z.object({
  actionType: z.enum(["FEE_WAIVER", "PAYMENT_REVERSAL", "MARK_OVERRIDE", "PAYROLL_DISBURSE"]),
  targetId: z.string().min(1),
  reason: z.string().min(4).max(240),
  amountKes: z.number().positive().optional(),
});

const checkSchema = z.object({
  approvalId: z.string().min(1),
  decision: z.enum(["APPROVED", "REJECTED"]),
});

const CHECKER_ROLES = new Set(["SUPER_ADMIN", "ADMIN", "PRINCIPAL"]);

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [approvals, logs] = await Promise.all([
    prisma.approvalRequest.findMany({
      where: { tenantId: session.tenantId },
      include: {
        maker: { select: { fullName: true, role: true } },
        checker: { select: { fullName: true, role: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
    prisma.auditLog.findMany({
      where: { tenantId: session.tenantId },
      include: { actor: { select: { fullName: true, role: true } } },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
  ]);

  return NextResponse.json({ approvals, logs });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = makeSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid approval request" }, { status: 400 });
  }

  const created = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const item = await tx.approvalRequest.create({
      data: {
        tenantId: session.tenantId,
        makerId: session.userId,
        actionType: parsed.data.actionType,
        targetId: parsed.data.targetId.toUpperCase(),
        reason: parsed.data.reason,
        payload: parsed.data,
      },
    });

    await recordAudit(
      {
        tenantId: session.tenantId,
        actorId: session.userId,
        entity: "ApprovalRequest",
        entityId: item.id,
        action: `MAKER_SUBMIT:${parsed.data.actionType}`,
        newValue: parsed.data,
      },
      tx
    );

    return item;
  });

  return NextResponse.json({ ok: true, approval: created }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session || !CHECKER_ROLES.has(session.role)) {
    return NextResponse.json({ error: "Principal or Admin checker role required" }, { status: 403 });
  }

  const parsed = checkSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid review decision" }, { status: 400 });
  }

  const approval = await prisma.approvalRequest.findUnique({ where: { id: parsed.data.approvalId } });
  if (!approval || approval.tenantId !== session.tenantId || approval.status !== "PENDING") {
    return NextResponse.json({ error: "Pending approval not found" }, { status: 404 });
  }

  if (approval.makerId === session.userId && session.role !== "SUPER_ADMIN") {
    return NextResponse.json(
      { error: "Maker-Checker violation: You cannot approve your own request" },
      { status: 403 }
    );
  }

  await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    await tx.approvalRequest.update({
      where: { id: approval.id },
      data: {
        status: parsed.data.decision,
        checkerId: session.userId,
        reviewedAt: new Date(),
      },
    });

    // Execute Fee Waiver credit note automatically upon approval
    const payload = approval.payload as { amountKes?: number };
    if (parsed.data.decision === "APPROVED" && approval.actionType === "FEE_WAIVER" && payload.amountKes) {
      const student = await tx.student.findUnique({
        where: { tenantId_admissionNo: { tenantId: session.tenantId, admissionNo: approval.targetId } },
      });
      const [revAcct, arAcct] = await Promise.all([
        tx.ledgerAccount.findUnique({ where: { tenantId_code: { tenantId: session.tenantId, code: "4000-TUITION-REV" } } }),
        tx.ledgerAccount.findUnique({ where: { tenantId_code: { tenantId: session.tenantId, code: "1300-STUDENT-AR" } } }),
      ]);

      if (student && revAcct && arAcct) {
        const amt = new Decimal(payload.amountKes);
        await tx.feeInvoice.create({
          data: {
            tenantId: session.tenantId,
            studentId: student.id,
            term: "2026-WAIVER",
            voteHead: "SCHOLARSHIP_WAIVER",
            description: `Approved Waiver: ${approval.reason}`,
            amountKes: amt.negated(),
          },
        });
        await postBalancedEntry(tx, {
          tenantId: session.tenantId,
          reference: `WAIVER:${approval.id}`,
          description: `Approved fee waiver for ${student.admissionNo}: ${approval.reason}`,
          debitAccountId: revAcct.id,
          creditAccountId: arAcct.id,
          amount: amt,
        });
      }
    }

    await recordAudit(
      {
        tenantId: session.tenantId,
        actorId: session.userId,
        entity: "ApprovalRequest",
        entityId: approval.id,
        action: `CHECKER_${parsed.data.decision}`,
        oldValue: { status: "PENDING" },
        newValue: { status: parsed.data.decision, actionType: approval.actionType, targetId: approval.targetId },
      },
      tx
    );
  });

  return NextResponse.json({ ok: true, status: parsed.data.decision });
}
