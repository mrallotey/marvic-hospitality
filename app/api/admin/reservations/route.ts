import {NextRequest,NextResponse} from "next/server";
import {randomBytes} from "node:crypto";
import {z} from "zod";
import {prisma} from "@/app/lib/prisma";
import {readSession} from "@/app/lib/session";
const viewRoles=["OWNER","MANAGER","RECEPTION","CASHIER","ACCOUNTANT","DEVELOPER"];
const editRoles=["OWNER","MANAGER","RECEPTION","CASHIER","DEVELOPER"];
const walkInSchema=z.object({
 fullName:z.string().trim().min(2).max(120),phone:z.string().trim().min(7).max(30),
 email:z.string().trim().email().max(254).optional().or(z.literal("")),
 roomId:z.string().min(1),checkIn:z.iso.date(),checkOut:z.iso.date(),
 guests:z.number().int().min(1).max(8),cashReceived:z.number().min(0).max(100000).default(0),
 notes:z.string().trim().max(500).optional()
});
export async function GET(){const s=await readSession();if(!s||!viewRoles.includes(s.role))return NextResponse.json({error:"Unauthorised"},{status:403});const rows=await prisma.booking.findMany({include:{guest:true,room:{include:{category:true}},payments:true},orderBy:{createdAt:"desc"},take:200});return NextResponse.json({reservations:rows.map(b=>({...b,totalAmount:b.totalAmount.toString(),nightlyRate:b.nightlyRate.toString(),payments:b.payments.map(p=>({...p,amount:p.amount.toString()}))}))});}
export async function POST(req:NextRequest){
 const s=await readSession();if(!s||!editRoles.includes(s.role))return NextResponse.json({error:"Unauthorised"},{status:403});
 const p=walkInSchema.safeParse(await req.json().catch(()=>null));if(!p.success)return NextResponse.json({error:"Check the walk-in guest and stay details."},{status:400});
 const input=p.data;const checkIn=new Date(input.checkIn+"T14:00:00.000Z");const checkOut=new Date(input.checkOut+"T11:00:00.000Z");const now=new Date();const today=new Date(now);today.setUTCHours(0,0,0,0);
 if(checkIn<today||checkOut<=checkIn)return NextResponse.json({error:"Arrival must be today or later, and departure must be after arrival."},{status:400});
 try{
  const booking=await prisma.$transaction(async tx=>{
   const room=await tx.room.findUnique({where:{id:input.roomId},include:{category:true,bookings:{where:{checkIn:{lt:checkOut},checkOut:{gt:checkIn},OR:[{status:{in:["CONFIRMED","CHECKED_IN"]}},{status:"PENDING_PAYMENT",OR:[{holdExpiresAt:null},{holdExpiresAt:{gt:now}}]}]},select:{id:true}}}});
   if(!room||!room.category.active||["MAINTENANCE","OUT_OF_SERVICE","CLEANING"].includes(room.status))throw new Error("ROOM_UNAVAILABLE");
   if(room.bookings.length)throw new Error("ROOM_ALREADY_BOOKED");
   const nights=Math.ceil((checkOut.getTime()-checkIn.getTime())/86400000);const nightlyRate=room.nightlyRate??room.category.nightlyRate;const total=nightlyRate.mul(nights);
   if(input.cashReceived>total.toNumber())throw new Error("OVERPAYMENT");
   const existing=await tx.guest.findFirst({where:{phone:input.phone}});
   const guest=existing?await tx.guest.update({where:{id:existing.id},data:{fullName:input.fullName,email:input.email||existing.email}}):await tx.guest.create({data:{fullName:input.fullName,phone:input.phone,email:input.email||null}});
   const code="MV-"+randomBytes(4).toString("hex").toUpperCase();const fullyPaid=total.lessThanOrEqualTo(input.cashReceived);
   const created=await tx.booking.create({data:{bookingCode:code,guestId:guest.id,roomId:room.id,checkIn,checkOut,guests:input.guests,nightlyRate,totalAmount:total,status:fullyPaid?"CONFIRMED":"PENDING_PAYMENT",holdExpiresAt:null,notes:input.notes||"Walk-in booking recorded by front desk"}});
   if(input.cashReceived>0)await tx.payment.create({data:{bookingId:created.id,amount:input.cashReceived,method:"CASH",reference:"CASH-"+code,status:"VERIFIED",verifiedById:s.sub,verifiedAt:new Date()}});
   await tx.auditEvent.create({data:{userId:s.sub,action:"WALK_IN_BOOKING",entityType:"BOOKING",entityId:created.id,details:{bookingCode:code,paymentMethod:"CASH",cashReceived:input.cashReceived}}});
   const recipients=await tx.user.findMany({where:{active:true,id:{not:s.sub}},select:{id:true}});
   if(recipients.length)await tx.notification.createMany({data:recipients.map(user=>({recipientId:user.id,title:"Walk-in booking created",message:code+" · Room "+room.roomNumber+" · "+input.fullName+" · "+(fullyPaid?"Paid in cash":"Balance due")}))});
   return {id:created.id,bookingCode:code,status:created.status,roomNumber:room.roomNumber,roomName:room.category.name,guestName:guest.fullName,totalAmount:total.toString(),cashReceived:input.cashReceived.toFixed(2),balanceDue:total.minus(input.cashReceived).toString(),checkIn:created.checkIn,checkOut:created.checkOut};
  },{isolationLevel:"Serializable"});
  return NextResponse.json({ok:true,booking,message:booking.status==="CONFIRMED"?"Walk-in booking created and paid in full.":"Walk-in booking saved. The unpaid balance remains due."},{status:201});
 }catch(e){const m=e instanceof Error?e.message:"";if(m==="ROOM_UNAVAILABLE"||m==="ROOM_ALREADY_BOOKED")return NextResponse.json({error:"That room is unavailable for those dates. Choose another room or dates."},{status:409});if(m==="OVERPAYMENT")return NextResponse.json({error:"Cash received cannot exceed the booking total."},{status:400});if(typeof e==="object"&&e!==null&&"code" in e&&(e as {code?:string}).code==="P2034")return NextResponse.json({error:"Another booking was made at the same time. Refresh availability and try again."},{status:409});return NextResponse.json({error:"Could not create the walk-in booking."},{status:500});}
}
export async function PATCH(req:NextRequest){const s=await readSession();if(!s||!editRoles.includes(s.role))return NextResponse.json({error:"Unauthorised"},{status:403});const p=z.object({bookingId:z.string().min(1),status:z.enum(["CONFIRMED","CHECKED_IN","CHECKED_OUT","CANCELLED"])}).safeParse(await req.json().catch(()=>null));if(!p.success)return NextResponse.json({error:"Invalid reservation update."},{status:400});try{await prisma.$transaction(async tx=>{const b=await tx.booking.findUnique({where:{id:p.data.bookingId}});if(!b)throw new Error("NOT_FOUND");if(p.data.status==="CONFIRMED"){const paid=await tx.payment.aggregate({where:{bookingId:b.id,status:"VERIFIED"},_sum:{amount:true}});if(!paid._sum.amount||paid._sum.amount.lessThan(b.totalAmount))throw new Error("PAYMENT_REQUIRED");}await tx.booking.update({where:{id:b.id},data:{status:p.data.status,holdExpiresAt:null}});if(p.data.status==="CHECKED_IN")await tx.room.update({where:{id:b.roomId},data:{status:"OCCUPIED"}});if(p.data.status==="CHECKED_OUT"){await tx.room.update({where:{id:b.roomId},data:{status:"CLEANING"}});await tx.housekeepingTask.create({data:{roomId:b.roomId,notes:"Turnover clean after checkout"}});}await tx.auditEvent.create({data:{userId:s.sub,action:p.data.status,entityType:"BOOKING",entityId:b.id}});const recipients=await tx.user.findMany({where:{active:true,id:{not:s.sub}},select:{id:true}});if(recipients.length)await tx.notification.createMany({data:recipients.map(user=>({recipientId:user.id,title:"Booking status updated",message:b.bookingCode+" · "+p.data.status.replaceAll("_"," ")}))});});return NextResponse.json({ok:true});}catch(e){const m=e instanceof Error?e.message:"";return NextResponse.json({error:m==="NOT_FOUND"?"Reservation not found.":m==="PAYMENT_REQUIRED"?"Full payment must be verified before confirming this reservation.":"Could not update reservation."},{status:m==="NOT_FOUND"?404:409});}}
