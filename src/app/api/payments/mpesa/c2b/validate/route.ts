import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function POST(req: NextRequest) {
  const expectedSecret = process.env.MPESA_CALLBACK_SECRET;
  if (expectedSecret && req.nextUrl.searchParams.get("token") !== expectedSecret) {
    return NextResponse.json({ ResultCode: "C2B00016", ResultDesc: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const billRef = String(body?.BillRefNumber ?? "").trim().toUpperCase();
  const [tenantCode, admissionNo] = billRef.split("#");

  if (!tenantCode || !admissionNo) {
    return NextResponse.json({
      ResultCode: "C2B00012",
      ResultDesc: "Invalid Account Reference. Use SCHOOL#ADM",
    });
  }

  const tenant = await prisma.tenant.findUnique({ where: { code: tenantCode } });
  if (!tenant) {
    return NextResponse.json({ ResultCode: "C2B00012", ResultDesc: "Invalid School Code" });
  }

  const student = await prisma.student.findUnique({
    where: { tenantId_admissionNo: { tenantId: tenant.id, admissionNo } },
  });
  if (!student) {
    return NextResponse.json({
      ResultCode: "C2B00012",
      ResultDesc: "Student Admission Number Not Found",
    });
  }

  return NextResponse.json({ ResultCode: "0", ResultDesc: "Accepted" });
}
