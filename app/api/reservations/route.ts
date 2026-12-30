import { NextRequest,NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/app/lib/prisma";

const schema=z.object({
  fullName:z.string().trim().min(2).max(120),
  phone:z.string().trim().min(7).max(30),
  email:z.string().trim().email().max(254).optional().or(z.literal("")),
  roomCategoryId:z.string().min(1),
  checkIn:z.string().date(),
  checkOut:z.string().date(),
  guests:z.number().int().min(1).max(8),
  momoReference:z.string().trim().max(100).optional()
});
export async function POST(req:NextRequest) {
  const parsed=schema.safeParse(await req.json().catch(()=>null));
  if(!parsed.success) return NextResponse.json({error:"Please check the booking details and try again."},{status:400});
  const input=parsed.data;
  const checkIn=new Date(input.checkIn+"T14:00:00.000Z");
  const checkOut=new Date(input.checkOut+"T11:00:00.000Z");
  const now=new Date();
  if(checkIn<new Date(Date.now()-86400000)||checkOut<=checkIn) return NextResponse.json({error:"Please choose valid future stay dates."},{status:400});
  try {
    const booking=await prisma.$transaction(async tx=>{
      const category=await tx.roomCategory.findUnique({where:{id:input.roomCategoryId}});
      if(!category||!category.active) throw new Error("CATEGORY_UNAVAILABLE");
      const rooms=await tx.room.findMany({where:{categoryId:category.id,status:"AVAILABLE"},include:{bookings:{where:{checkIn:{lt:checkOut},checkOut:{gt:checkIn},OR:[{status:{in:["CONFIRMED","CHECKED_IN"]}},{status:"PENDING_PAYMENT",holdExpiresAt:{gt:now}}]},select:{id:true}}},orderBy:{roomNumber:"asc"}});
      const room=rooms.find(r=>r.bookings.length===0);
      if(!room) throw new Error("NO_AVAILABILITY");
      const nights=Math.ceil((checkOut.getTime()-checkIn.getTime())/86400000);
      const total=category.nightlyRate.mul(nights);
      const existingGuest=await tx.guest.findFirst({where:{phone:input.phone}});
      const guest=existingGuest?await tx.guest.update({where:{id:existingGuest.id},data:{fullName:input.fullName,email:input.email||existingGuest.email}}):await tx.guest.create({data:{fullName:input.fullName,phone:input.phone,email:input.email||null}});
      const code="MV-"+randomBytes(4).toString("hex").toUpperCase();
      const created=await tx.booking.create({data:{bookingCode:code,guestId:guest.id,roomId:room.id,checkIn,checkOut,guests:input.guests,nightlyRate:category.nightlyRate,totalAmount:total,status:"PENDING_PAYMENT",holdExpiresAt:new Date(Date.now()+15*60*1000)}});
      await tx.payment.create({data:{bookingId:created.id,amount:total,method:"MOBILE_MONEY",reference:input.momoReference||null,status:"PENDING"}});
      return {bookingCode:code,totalAmount:total.toString(),currency:"GHS",holdExpiresAt:created.holdExpiresAt};
    },{isolationLevel:"Serializable"});
    return NextResponse.json({ok:true,...booking,message:"Your room is temporarily held. The guesthouse must verify the Mobile Money payment before confirming your reservation."},{status:201});
  } catch(error) {
    if(error instanceof Error&&(error.message==="NO_AVAILABILITY"||error.message==="CATEGORY_UNAVAILABLE")) return NextResponse.json({error:"That room category is no longer available for the selected dates. Please search again."},{status:409});
    return NextResponse.json({error:"We could not complete the reservation request. Please contact the guesthouse."},{status:500});
  }
}
