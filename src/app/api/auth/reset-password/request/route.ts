import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { sendOtpNotification } from "@/lib/notifications";

const requestResetSchema = z.object({
  identifier: z.string().trim().min(3),
  channel: z.enum(["EMAIL", "SMS"]),
});

export async function POST(req: NextRequest) {
  const parsed = requestResetSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid email or phone number" }, { status: 400 });
  }

  const { identifier, channel } = parsed.data;
  const cleanId = identifier.toLowerCase();
  const cleanPhone = identifier.replace(/\s+/g, "").replace(/^0/, "254");

  const user = await prisma.user.findFirst({
    where: {
      isActive: true,
      OR: [{ email: cleanId }, { phone: cleanPhone }],
    },
  });

  if (!user) {
    return NextResponse.json({
      ok: true,
      message: `If an account matches, a 6-digit reset OTP has been sent via ${channel}.`,
    });
  }

  const destination = channel === "SMS" ? user.phone : user.email;
  if (!destination) {
    return NextResponse.json(
      { error: "No phone number is registered on this account. Try Email OTP." },
      { status: 400 }
    );
  }

  const code = String(crypto.randomInt(100000, 999999));
  const codeHash = crypto.createHash("sha256").update(code).digest("hex");

  await prisma.passwordResetOtp.create({
    data: {
      userId: user.id,
      channel,
      destination,
      codeHash,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    },
  });

  await sendOtpNotification({
    channel,
    destination,
    code,
    fullName: user.fullName,
  });

  return NextResponse.json({
    ok: true,
    message: `A 6-digit reset OTP has been sent via ${channel}.`,
  });
}
