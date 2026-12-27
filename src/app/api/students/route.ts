import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

const studentSchema = z.object({
  admissionNo: z.string().trim().min(1).max(20),
  fullName: z.string().trim().min(2).max(100),
  grade: z.string().trim().min(1).max(40),
  guardianTel: z.string().trim().optional().or(z.literal("")),
});

const ALLOWED_ROLES = new Set(["SUPER_ADMIN", "ADMIN", "BURSAR"]);

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session || !ALLOWED_ROLES.has(session.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = studentSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid student details" }, { status: 400 });
  }

  const adm = parsed.data.admissionNo.toUpperCase();
  const exists = await prisma.student.findUnique({
    where: { tenantId_admissionNo: { tenantId: session.tenantId, admissionNo: adm } },
  });
  if (exists) {
    return NextResponse.json({ error: `Admission #${adm} already exists` }, { status: 409 });
  }

  const student = await prisma.student.create({
    data: {
      tenantId: session.tenantId,
      admissionNo: adm,
      fullName: parsed.data.fullName,
      grade: parsed.data.grade,
      guardianTel: parsed.data.guardianTel ? parsed.data.guardianTel.replace(/^0/, "254") : null,
    },
  });

  return NextResponse.json({ ok: true, student }, { status: 201 });
}
