import { NextResponse } from "next/server";
import { readSession } from "@/app/lib/session";
export async function GET() {
  const session=await readSession();
  if(!session) return NextResponse.json({user:null},{status:401});
  return NextResponse.json({user:{id:session.sub,name:session.name,email:session.email,role:session.role}});
}
