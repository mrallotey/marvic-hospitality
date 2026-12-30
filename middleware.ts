import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const secret = new TextEncoder().encode(process.env.SESSION_SECRET || "");
export async function middleware(req: NextRequest) {
  if (req.nextUrl.pathname === "/admin/login" || req.nextUrl.pathname === "/admin/setup") return NextResponse.next();
  const token = req.cookies.get("marvic_session")?.value;
  if (token && process.env.SESSION_SECRET) {
    try { await jwtVerify(token, secret); return NextResponse.next(); } catch {}
  }
  return NextResponse.redirect(new URL("/admin/login", req.url));
}
export const config = { matcher: ["/admin/:path*"], runtime: "nodejs" };
