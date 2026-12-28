import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const redirectUrl = new URL("/", req.url);
  const res = NextResponse.redirect(redirectUrl, { status: 303 });
  res.cookies.set("masomodesk_session", "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
