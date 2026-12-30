import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const secret = new TextEncoder().encode(process.env.SESSION_SECRET || "");
export type SessionUser = { sub: string; name: string; email: string; role: string };

export async function createSession(user: SessionUser) {
  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) throw new Error("SESSION_SECRET must contain at least 32 characters");
  return new SignJWT({ name: user.name, email: user.email, role: user.role })
    .setProtectedHeader({ alg: "HS256" }).setSubject(user.sub).setIssuedAt().setExpirationTime("8h").sign(secret);
}
export async function readSession() {
  const token = (await cookies()).get("marvic_session")?.value;
  if (!token || !process.env.SESSION_SECRET) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload as SessionUser;
  } catch { return null; }
}
