import { NextRequest,NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/app/lib/prisma";
import { readSession } from "@/app/lib/session";

export async function GET() {
  const session=await readSession();
  if(!session) return NextResponse.json({error:"Unauthorised"},{status:401});
  const user=await prisma.user.findUnique({where:{id:session.sub},select:{themePreference:true}});
  return NextResponse.json({theme:user?.themePreference==="night"?"night":"day"});
}
export async function PATCH(req:NextRequest) {
  const session=await readSession();
  if(!session) return NextResponse.json({error:"Unauthorised"},{status:401});
  const parsed=z.object({theme:z.enum(["day","night"])}).safeParse(await req.json().catch(()=>null));
  if(!parsed.success) return NextResponse.json({error:"Invalid theme."},{status:400});
  await prisma.user.update({where:{id:session.sub},data:{themePreference:parsed.data.theme}});
  return NextResponse.json({ok:true,theme:parsed.data.theme});
}
