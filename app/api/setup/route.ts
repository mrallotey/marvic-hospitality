import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { hash } from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/app/lib/prisma";

const schema = z.object({ setupSecret: z.string().min(1), name: z.string().min(2).max(100), username:z.string().trim().min(3).max(30).regex(/^[a-zA-Z0-9._-]+$/), email: z.string().trim().email().max(254).optional().or(z.literal("")), password: z.string().min(12).max(200) });
function safeEqual(a: string, b: string) {
  const aa = Buffer.from(a); const bb = Buffer.from(b);
  return aa.length === bb.length && timingSafeEqual(aa, bb);
}
export async function POST(req: NextRequest) {
  try {
    const secret = process.env.INITIAL_SETUP_SECRET;
    if (!secret || secret.length < 24) return NextResponse.json({ error: "Initial setup is not enabled." }, { status: 403 });
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success || !safeEqual(parsed.data.setupSecret, secret)) return NextResponse.json({ error: "Setup credentials are invalid." }, { status: 403 });
    const result = await prisma.$transaction(async tx => {
      if (await tx.user.count() > 0) throw new Error("SETUP_ALREADY_COMPLETED");
      return tx.user.create({ data: { name: parsed.data.name, username:parsed.data.username.toLowerCase(), email: parsed.data.email?parsed.data.email.toLowerCase():null, passwordHash: await hash(parsed.data.password, 12), role: "OWNER" } });
    }, { isolationLevel: "Serializable" });
    return NextResponse.json({ ok: true, owner: { name: result.name, username:result.username, email: result.email } }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "SETUP_ALREADY_COMPLETED") return NextResponse.json({ error: "Initial setup has already been completed." }, { status: 409 });
    return NextResponse.json({ error: "Could not complete initial setup." }, { status: 500 });
  }
}
