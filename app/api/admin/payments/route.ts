import {NextRequest,NextResponse} from "next/server";
import {z} from "zod";
import {prisma} from "@/app/lib/prisma";
import {readSession} from "@/app/lib/session";
const roles=["OWNER","MANAGER","ACCOUNTANT","DEVELOPER"];
export async function GET(){
 const session=await readSession();if(!session||!roles.includes(session.role))return NextResponse.json({error:"Unauthorised"},{status:403});
 const payments=await prisma.payment.findMany({include:{booking:{include:{guest:true,room:{include:{category:true}}}}},orderBy:{createdAt:"desc"},take:100});
 return NextResponse.json({payments:payments.map(p=>({...p,amount:p.amount.toString(),booking:{...p.booking,totalAmount:p.booking.totalAmount.toString(),nightlyRate:p.booking.nightlyRate.toString(),guest:p.booking.guest,room:p.booking.room}}))});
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
   await tx.notification.create({data:{recipientId:payment.booking.guestId,title:"Payment review completed",message:"Your payment for booking "+payment.bookingId+" was "+parsed.data.decision.toLowerCase()+"."}});
   return {ok:true};
  });
  return NextResponse.json(result);
 }catch(e){const msg=e instanceof Error?e.message:"";const error=msg==="NOT_FOUND"?"Payment not found.":msg==="ALREADY_REVIEWED"?"This payment has already been reviewed.":msg==="UNDERPAID"?"The recorded payment is below the full booking amount.":"Could not update payment.";return NextResponse.json({error},{status:msg==="NOT_FOUND"?404:409});}
}
