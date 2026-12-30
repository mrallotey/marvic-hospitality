import {NextResponse} from "next/server";
import {prisma} from "@/app/lib/prisma";
import {readSession} from "@/app/lib/session";
export async function GET(){const s=await readSession();if(!s)return NextResponse.json({error:"Unauthorised"},{status:401});const now=new Date();const start=new Date(now);start.setUTCHours(0,0,0,0);const end=new Date(now);end.setUTCHours(23,59,59,999);const [rooms,arrivals,inHouse,roomPayments,barSales,cleaning]=await Promise.all([
 prisma.room.count(),prisma.booking.count({where:{checkIn:{gte:start,lte:end},status:{in:["CONFIRMED","CHECKED_IN"]}}}),prisma.booking.count({where:{status:"CHECKED_IN"}}),prisma.payment.aggregate({where:{status:"VERIFIED",verifiedAt:{gte:start,lte:end}},_sum:{amount:true}}),prisma.barSale.aggregate({where:{createdAt:{gte:start,lte:end}},_sum:{total:true}}),prisma.housekeepingTask.count({where:{status:{in:["PENDING","IN_PROGRESS"]}}})
]);return NextResponse.json({configuredRooms:rooms,expectedRooms:10,arrivalsToday:arrivals,inHouseGuests:inHouse,roomPaymentsToday:roomPayments._sum.amount?.toString()||"0",barSalesToday:barSales._sum.total?.toString()||"0",housekeepingOpen:cleaning});}
