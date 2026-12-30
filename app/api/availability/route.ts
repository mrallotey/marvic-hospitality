import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/app/lib/prisma";

const querySchema = z.object({ checkIn:z.string().date(), checkOut:z.string().date() });
export async function GET(req:NextRequest) {
  const parsed=querySchema.safeParse({checkIn:req.nextUrl.searchParams.get("checkIn"),checkOut:req.nextUrl.searchParams.get("checkOut")});
  if(!parsed.success) return NextResponse.json({error:"Provide valid arrival and departure dates."},{status:400});
  const start=new Date(parsed.data.checkIn+"T14:00:00.000Z");
  const end=new Date(parsed.data.checkOut+"T11:00:00.000Z");
  if(end<=start) return NextResponse.json({error:"Departure must be after arrival."},{status:400});
  const now=new Date();
  await prisma.booking.updateMany({where:{status:"PENDING_PAYMENT",holdExpiresAt:{lt:now}},data:{status:"EXPIRED"}});
  const categories=await prisma.roomCategory.findMany({where:{active:true},include:{rooms:{where:{status:"AVAILABLE"},select:{id:true,roomNumber:true,bookings:{where:{checkIn:{lt:end},checkOut:{gt:start},OR:[{status:{in:["CONFIRMED","CHECKED_IN"]}},{status:"PENDING_PAYMENT",holdExpiresAt:{gt:now}}]},select:{id:true}}}}}});
  const available=categories.map(c=>({...c,rooms:c.rooms.filter(r=>r.bookings.length===0).map(({bookings,...room})=>room)})).filter(c=>c.rooms.length>0).map(c=>({id:c.id,name:c.name,description:c.description,nightlyRate:c.nightlyRate.toString(),availableRooms:c.rooms.length}));
  return NextResponse.json({checkIn:parsed.data.checkIn,checkOut:parsed.data.checkOut,categories:available});
}
