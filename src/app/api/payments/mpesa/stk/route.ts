import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Decimal } from "@prisma/client/runtime/library";
import { prisma } from "@/lib/db";
import { initiateStkPush } from "@/lib/mpesa";

const stkRequestSchema = z.object({
  tenantCode: z.string().min(2).max(10),
  admissionNo: z.string().min(1).max(20),
  phone: z.string().min(9).max(15),
  amountKes: z.number().int().min(1).max(250000),
});

export async function POST(req: NextRequest) {
  try {
    const parsed = stkRequestSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid payment payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { tenantCode, admissionNo, phone, amountKes } = parsed.data;

    const tenant = await prisma.tenant.findUnique({
      where: { code: tenantCode.trim().toUpperCase() },
    });
    if (!tenant) {
      return NextResponse.json({ error: "School code not found" }, { status: 404 });
    }

    const student = await prisma.student.findUnique({
      where: {
        tenantId_admissionNo: {
          tenantId: tenant.id,
          admissionNo: admissionNo.trim().toUpperCase(),
        },
      },
    });
    if (!student) {
      return NextResponse.json({ error: "Student admission number not found" }, { status: 404 });
    }

    const stk = await initiateStkPush({
      phone,
      amountKes,
      accountReference: `${tenant.code}#${student.admissionNo}`,
      transactionDesc: "SchoolFees",
    });

    const intent = await prisma.paymentIntent.create({
      data: {
        tenantId: tenant.id,
        studentId: student.id,
        channel: "MPESA_STK",
        amountKes: new Decimal(amountKes),
        status: "PENDING",
        checkoutRequestId: stk.CheckoutRequestID,
      },
    });

    return NextResponse.json({
      paymentId: intent.id,
      checkoutRequestId: stk.CheckoutRequestID,
      customerMessage: stk.CustomerMessage,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "STK Push failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
