import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/db";

const confirmResetSchema = z.object({
  identifier: z.string().trim().min(3),
  code: z.string().trim().length(6),
  newPassword: z.string().min(8).max(100),
});

export async function POST(req: NextRequest) {
  const parsed = confirmResetSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid OTP or password (min 8 characters)" }, { status: 400 });
  }

  const { identifier, code, newPassword } = parsed.data;
  const cleanId = identifier.toLowerCase();
  const cleanPhone = identifier.replace(/\s+/g, "").replace(/^0/, "254");

  const user = await prisma.user.findFirst({
    where: {
      isActive: true,
      OR: [{ email: cleanId }, { phone: cleanPhone }],
    },
  });

  if (!user) {
    return NextResponse.json({ error: "Invalid or expired reset code" }, { status: 400 });
  }

  const codeHash = crypto.createHash("sha256").update(code).digest("hex");
  const otpRecord = await prisma.passwordResetOtp.findFirst({
    where: {
      userId: user.id,
      codeHash,
      usedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!otpRecord) {
    return NextResponse.json({ error: "Invalid or expired reset code" }, { status: 400 });
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    }),
    prisma.passwordResetOtp.update({
      where: { id: otpRecord.id },
      data: { usedAt: new Date() },
    }),
  ]);

  return NextResponse.json({ ok: true, message: "Password updated! You can now log in." });
}
