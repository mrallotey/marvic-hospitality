import { NextRequest, NextResponse } from "next/server";
import { compare } from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/app/lib/prisma";
import { createSession } from "@/app/lib/session";

const schema = z.object({ identifier: z.string().trim().min(2).max(254), password: z.string().min(1).max(200) });
export async function POST(req: NextRequest) {
  try {
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: "Enter your username or email and password." }, { status: 400 });
    const identifier = parsed.data.identifier.trim().toLowerCase();
    const user = await prisma.user.findFirst({ where: { OR: [{ username: identifier }, { email: identifier }] } });
    if (!user || !user.active || !(await compare(parsed.data.password, user.passwordHash))) {
      return NextResponse.json({ error: "The username/email or password is incorrect." }, { status: 401 });
    }
    const token = await createSession({ sub: user.id, name: user.name, email: user.email, role: user.role });
    const response = NextResponse.json({ ok: true, user: { name: user.name, role: user.role } });
    response.cookies.set("marvic_session", token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 8 });
    return response;
  } catch {
    return NextResponse.json({ error: "Sign-in is temporarily unavailable." }, { status: 500 });
  }
}
