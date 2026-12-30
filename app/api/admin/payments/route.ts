import {NextRequest,NextResponse} from "next/server";
import {Prisma} from "@prisma/client";
import {z} from "zod";
import {prisma} from "@/app/lib/prisma";
import {readSession} from "@/app/lib/session";
const roles=["OWNER","MANAGER","RECEPTION","CASHIER","ACCOUNTANT","DEVELOPER"];
export async function GET(){
 const session=await readSession();if(!session||!roles.includes(session.role))return NextResponse.json({error:"Unauthorised"},{status:403});
 const payments=await prisma.payment.findMany({include:{booking:{include:{guest:true,room:{include:{category:true}}}}},orderBy:{createdAt:"desc"},take:100});
 return NextResponse.json({payments:payments.map(p=>({...p,amount:p.amount.toString(),booking:{...p.booking,totalAmount:p.booking.totalAmount.toString(),nightlyRate:p.booking.nightlyRate.toString(),guest:p.booking.guest,room:p.booking.room}}))});
}
export async function POST(req:NextRequest){
 const session=await readSession();if(!session||!roles.includes(session.role))return NextResponse.json({error:"Unauthorised"},{status:403});
 const parsed=z.object({bookingId:z.string().min(1),amount:z.number().positive().max(100000)}).safeParse(await req.json().catch(()=>null));
 if(!parsed.success)return NextResponse.json({error:"Enter a valid cash amount."},{status:400});
 try{
  const result=await prisma.$transaction(async tx=>{
   const booking=await tx.booking.findUnique({where:{id:parsed.data.bookingId}});
   if(!booking||["CANCELLED","EXPIRED","CHECKED_OUT"].includes(booking.status))throw new Error("BOOKING_UNAVAILABLE");
   const paid=await tx.payment.aggregate({where:{bookingId:booking.id,status:"VERIFIED"},_sum:{amount:true}});
   const alreadyPaid=paid._sum.amount??new Prisma.Decimal(0);const due=booking.totalAmount.minus(alreadyPaid);
   if(due.lessThanOrEqualTo(0))throw new Error("PAID");
   if(new Prisma.Decimal(parsed.data.amount).greaterThan(due))throw new Error("OVERPAYMENT");
   await tx.payment.create({data:{bookingId:booking.id,amount:parsed.data.amount,method:"CASH",reference:"CASH-"+booking.bookingCode+"-"+Date.now(),status:"VERIFIED",verifiedById:session.sub,verifiedAt:new Date()}});
   const newPaid=alreadyPaid.plus(parsed.data.amount);const fullyPaid=newPaid.greaterThanOrEqualTo(booking.totalAmount);
   if(fullyPaid)await tx.booking.update({where:{id:booking.id},data:{status:"CONFIRMED",holdExpiresAt:null}});
   await tx.auditEvent.create({data:{userId:session.sub,action:"CASH_PAYMENT_RECEIVED",entityType:"BOOKING",entityId:booking.id,details:{amount:parsed.data.amount,fullyPaid}}});
   const recipients=await tx.user.findMany({where:{active:true,id:{not:session.sub}},select:{id:true}});
   if(recipients.length)await tx.notification.createMany({data:recipients.map(user=>({recipientId:user.id,title:"Cash payment received",message:booking.bookingCode+" · GHS "+parsed.data.amount.toFixed(2)+" received"+(fullyPaid?" · Paid in full":" · Balance GHS "+booking.totalAmount.minus(newPaid).toString())}))});
   return {ok:true,paidAmount:newPaid.toString(),balanceDue:booking.totalAmount.minus(newPaid).toString(),fullyPaid};
  });
  return NextResponse.json(result);
 }catch(e){const m=e instanceof Error?e.message:"";const error=m==="BOOKING_UNAVAILABLE"?"This booking cannot receive payments.":m==="PAID"?"This booking is already paid in full.":m==="OVERPAYMENT"?"Cash received cannot exceed the outstanding balance.":"Could not record the cash payment.";return NextResponse.json({error},{status:m==="BOOKING_UNAVAILABLE"?404:409});}
}
export async function PATCH(req:NextRequest){
 const session=await readSession();if(!session||!roles.includes(session.role))return NextResponse.json({error:"Unauthorised"},{status:403});
 const parsed=z.object({paymentId:z.string().min(1),decision:z.enum(["VERIFIED","REJECTED"])}).safeParse(await req.json().catch(()=>null));
 if(!parsed.success)return NextResponse.json({error:"Invalid payment decision."},{status:400});
 try{
  const result=await prisma.$transaction(async tx=>{
   const payment=await tx.payment.findUnique({where:{id:parsed.data.paymentId},include:{booking:true}});
   if(!payment)throw new Error("NOT_FOUND");
   if(payment.status!=="PENDING")throw new Error("ALREADY_REVIEWED");
   if(parsed.data.decision==="VERIFIED"&&payment.amount.lessThan(payment.booking.totalAmount))throw new Error("UNDERPAID");
   await tx.payment.update({where:{id:payment.id},data:{status:parsed.data.decision,verifiedById:session.sub,verifiedAt:new Date()}});
   if(parsed.data.decision==="VERIFIED")await tx.booking.update({where:{id:payment.bookingId},data:{status:"CONFIRMED",holdExpiresAt:null}});
   if(parsed.data.decision==="REJECTED")await tx.booking.update({where:{id:payment.bookingId},data:{status:"CANCELLED",holdExpiresAt:null}});
   await tx.auditEvent.create({data:{userId:session.sub,action:parsed.data.decision,entityType:"PAYMENT",entityId:payment.id}});
   return {ok:true};
  });
  return NextResponse.json(result);
 }catch(e){const msg=e instanceof Error?e.message:"";const error=msg==="NOT_FOUND"?"Payment not found.":msg==="ALREADY_REVIEWED"?"This payment has already been reviewed.":msg==="UNDERPAID"?"The recorded payment is below the full booking amount.":"Could not update payment.";return NextResponse.json({error},{status:msg==="NOT_FOUND"?404:409});}
}
