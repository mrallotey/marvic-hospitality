import { NextRequest,NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/app/lib/prisma";

const schema=z.object({
  fullName:z.string().trim().min(2).max(120),
  phone:z.string().trim().min(7).max(30),
  email:z.string().trim().email().max(254).optional().or(z.literal("")),
  roomId:z.string().min(1),
  checkIn:z.iso.date(),
  checkOut:z.iso.date(),
  guests:z.number().int().min(1).max(8),
  paymentMethod:z.enum(["MOBILE_MONEY","CASH"]).default("MOBILE_MONEY"),
  momoReference:z.string().trim().max(100).optional()
});
export async function POST(req:NextRequest) {
  const parsed=schema.safeParse(await req.json().catch(()=>null));
  if(!parsed.success) return NextResponse.json({error:"Please check the booking details and try again."},{status:400});
  const input=parsed.data;
  const checkIn=new Date(input.checkIn+"T14:00:00.000Z");
  const checkOut=new Date(input.checkOut+"T11:00:00.000Z");
  const now=new Date();
  const today=new Date(now);today.setUTCHours(0,0,0,0);
  if(checkIn<today||checkOut<=checkIn) return NextResponse.json({error:"Please choose valid arrival and departure dates."},{status:400});
  try {
    const booking=await prisma.$transaction(async tx=>{
      const room=await tx.room.findUnique({
        where:{id:input.roomId},
        include:{category:true,bookings:{where:{
          checkIn:{lt:checkOut},checkOut:{gt:checkIn},
          OR:[{status:{in:["CONFIRMED","CHECKED_IN"]}},{status:"PENDING_PAYMENT",OR:[{holdExpiresAt:null},{holdExpiresAt:{gt:now}}]}]
        },select:{id:true}}}
      });
      if(!room||!room.category.active||["MAINTENANCE","OUT_OF_SERVICE","CLEANING"].includes(room.status)) throw new Error("ROOM_UNAVAILABLE");
      if(room.bookings.length) throw new Error("ROOM_ALREADY_BOOKED");
      const nights=Math.ceil((checkOut.getTime()-checkIn.getTime())/86400000);
      const nightlyRate=room.nightlyRate??room.category.nightlyRate;
      const total=nightlyRate.mul(nights);
      const existingGuest=await tx.guest.findFirst({where:{phone:input.phone}});
      const guest=existingGuest
        ? await tx.guest.update({where:{id:existingGuest.id},data:{fullName:input.fullName,email:input.email||existingGuest.email}})
        : await tx.guest.create({data:{fullName:input.fullName,phone:input.phone,email:input.email||null}});
      const code="MV-"+randomBytes(4).toString("hex").toUpperCase();
      const created=await tx.booking.create({data:{
        bookingCode:code,guestId:guest.id,roomId:room.id,checkIn,checkOut,guests:input.guests,
        nightlyRate,totalAmount:total,status:"PENDING_PAYMENT",
        holdExpiresAt:input.paymentMethod==="CASH"?null:new Date(Date.now()+15*60*1000)
      }});
      await tx.payment.create({data:{bookingId:created.id,amount:total,method:input.paymentMethod,reference:input.paymentMethod==="MOBILE_MONEY"?(input.momoReference||null):"PAY ON ARRIVAL",status:"PENDING"}});
      return {bookingCode:code,roomNumber:room.roomNumber,roomName:room.category.name,nightlyRate:nightlyRate.toString(),totalAmount:total.toString(),currency:"GHS",holdExpiresAt:created.holdExpiresAt};
    },{isolationLevel:"Serializable"});
    try{const recipients=await prisma.user.findMany({where:{active:true},select:{id:true}});if(recipients.length)await prisma.notification.createMany({data:recipients.map(user=>({recipientId:user.id,title:"New booking request",message:booking.bookingCode+" · "+booking.roomName+" / Room "+booking.roomNumber+" · "+input.fullName+" · Payment awaiting verification"}))});}catch(notificationError){console.error("Booking notification delivery failed",notificationError);}
    return NextResponse.json({ok:true,bookingCode:booking.bookingCode,roomName:booking.roomName,nightlyRate:booking.nightlyRate,totalAmount:booking.totalAmount,currency:booking.currency,holdExpiresAt:booking.holdExpiresAt,message:input.paymentMethod==="CASH"?"Your room request is recorded. Please pay cash at the guesthouse; staff will confirm the reservation after receiving payment.":"Your selected room is temporarily held for 15 minutes. The guesthouse must verify the Mobile Money payment before confirming your reservation."},{status:201});
  } catch(error) {
    if(error instanceof Error&&(error.message==="ROOM_UNAVAILABLE"||error.message==="ROOM_ALREADY_BOOKED"))
      return NextResponse.json({error:"That room is no longer available for those dates. Please check availability and select another room."},{status:409});
    if(typeof error==="object"&&error!==null&&"code" in error&&(error as {code?:string}).code==="P2034")
      return NextResponse.json({error:"Another reservation was made at the same time. Please check availability again."},{status:409});
    return NextResponse.json({error:"We could not complete the reservation request. Please contact the guesthouse."},{status:500});
  }
}
