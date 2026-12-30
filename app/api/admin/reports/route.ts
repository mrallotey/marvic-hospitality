import {NextRequest,NextResponse} from "next/server";
import {prisma} from "@/app/lib/prisma";
import {readSession} from "@/app/lib/session";
export async function GET(req:NextRequest){
 const s=await readSession();if(!s||!["OWNER","MANAGER","ACCOUNTANT","DEVELOPER"].includes(s.role))return NextResponse.json({error:"Unauthorised"},{status:403});
 const fromParam=req.nextUrl.searchParams.get("from");const toParam=req.nextUrl.searchParams.get("to");
 const from=fromParam?new Date(fromParam+"T00:00:00.000Z"):new Date(Date.UTC(new Date().getUTCFullYear(),new Date().getUTCMonth(),1));
 const to=toParam?new Date(toParam+"T23:59:59.999Z"):new Date();
 if(Number.isNaN(from.getTime())||Number.isNaN(to.getTime())||to<from)return NextResponse.json({error:"Invalid reporting period."},{status:400});
 const [verified,pending,bar,bookings,expenses]=await Promise.all([
  prisma.payment.aggregate({where:{status:"VERIFIED",createdAt:{gte:from,lte:to}},_sum:{amount:true},_count:true}),
  prisma.payment.aggregate({where:{status:"PENDING",createdAt:{gte:from,lte:to}},_sum:{amount:true},_count:true}),
  prisma.barSale.aggregate({where:{createdAt:{gte:from,lte:to}},_sum:{total:true},_count:true}),
  prisma.booking.groupBy({by:["status"],where:{createdAt:{gte:from,lte:to}},_count:{_all:true}}),
  prisma.expense.aggregate({where:{status:"APPROVED",createdAt:{gte:from,lte:to}},_sum:{amount:true},_count:true})
 ]);
 return NextResponse.json({period:{from:from.toISOString(),to:to.toISOString()},roomPaymentsGhs:verified._sum.amount?.toString()||"0",verifiedPaymentCount:verified._count,pendingPaymentsGhs:pending._sum.amount?.toString()||"0",pendingPaymentCount:pending._count,barSalesGhs:bar._sum.total?.toString()||"0",barSaleCount:bar._count,approvedExpensesGhs:expenses._sum.amount?.toString()||"0",approvedExpenseCount:expenses._count,bookings:bookings.map(b=>({status:b.status,count:b._count._all}))});
}
