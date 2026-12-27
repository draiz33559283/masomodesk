import { NextRequest, NextResponse } from "next/server";
import { Decimal } from "@prisma/client/runtime/library";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

const invoiceSchema = z.object({
  admissionNo: z.string().trim().min(1),
  term: z.string().trim().min(2).max(30),
  description: z.string().trim().min(2).max(120),
  amountKes: z.number().positive().max(1000000),
});

const ALLOWED_ROLES = new Set(["SUPER_ADMIN", "ADMIN", "BURSAR"]);

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session || !ALLOWED_ROLES.has(session.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = invoiceSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid invoice details" }, { status: 400 });
  }

  const student = await prisma.student.findUnique({
    where: {
      tenantId_admissionNo: {
        tenantId: session.tenantId,
        admissionNo: parsed.data.admissionNo.toUpperCase(),
      },
    },
  });
  if (!student) {
    return NextResponse.json({ error: "Student admission number not found" }, { status: 404 });
  }

  const invoice = await prisma.feeInvoice.create({
    data: {
      tenantId: session.tenantId,
      studentId: student.id,
      term: parsed.data.term.toUpperCase(),
      description: parsed.data.description,
      amountKes: new Decimal(parsed.data.amountKes),
    },
  });

  return NextResponse.json({ ok: true, invoice }, { status: 201 });
}
