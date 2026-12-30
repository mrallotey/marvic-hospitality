import {NextResponse} from "next/server";
import {prisma} from "@/app/lib/prisma";
import {readSession} from "@/app/lib/session";

export async function GET(){
 const session=await readSession();
 if(!session)return NextResponse.json({error:"Unauthorised"},{status:401});
 // Ghana uses UTC year-round, so the local calendar day aligns with UTC midnight.
 const now=new Date();
 const start=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate()));
 const end=new Date(start.getTime()+24*60*60*1000-1);
 const horizon=new Date(start.getTime()+7*24*60*60*1000);
 const [rooms,arrivals,inHouse,roomPayments,barSales,cleaning,bookings]=await Promise.all([
  prisma.room.count(),
  prisma.booking.count({where:{checkIn:{gte:start,lte:end},status:{in:["CONFIRMED","CHECKED_IN"]}}}),
  prisma.booking.count({where:{status:"CHECKED_IN"}}),
  prisma.payment.aggregate({where:{status:"VERIFIED",verifiedAt:{gte:start,lte:end}},_sum:{amount:true}}),
  prisma.barSale.aggregate({where:{createdAt:{gte:start,lte:end}},_sum:{total:true}}),
  prisma.housekeepingTask.count({where:{status:{in:["PENDING","IN_PROGRESS"]}}}),
  prisma.booking.findMany({where:{status:{in:["CONFIRMED","CHECKED_IN"]},OR:[{checkIn:{gte:start,lt:horizon}},{checkOut:{gte:start,lt:horizon}}]},include:{guest:{select:{fullName:true}},room:{select:{roomNumber:true}}},orderBy:[{checkIn:"asc"},{checkOut:"asc"}],take:100})
 ]);
 const events=bookings.flatMap(b=>{
  const items=[];
  if(b.checkIn>=start&&b.checkIn<horizon)items.push({id:b.id+"-arrival",kind:"ARRIVAL" as const,date:b.checkIn.toISOString(),bookingCode:b.bookingCode,guestName:b.guest.fullName,roomNumber:b.room.roomNumber,status:b.status});
  if(b.checkOut>=start&&b.checkOut<horizon)items.push({id:b.id+"-departure",kind:"DEPARTURE" as const,date:b.checkOut.toISOString(),bookingCode:b.bookingCode,guestName:b.guest.fullName,roomNumber:b.room.roomNumber,status:b.status});
  return items;
 }).sort((a,b)=>new Date(a.date).getTime()-new Date(b.date).getTime());
 return NextResponse.json({configuredRooms:rooms,expectedRooms:10,arrivalsToday:arrivals,inHouseGuests:inHouse,roomPaymentsToday:roomPayments._sum.amount?.toString()||"0",barSalesToday:barSales._sum.total?.toString()||"0",housekeepingOpen:cleaning,events,localDate:start.toISOString()});
}
