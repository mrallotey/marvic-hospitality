import {NextResponse} from "next/server";
import {prisma} from "@/app/lib/prisma";

function dateKey(date:Date){return date.toISOString().slice(0,10);}
function nextFreeDate(bookings:{checkIn:Date;checkOut:Date}[],now:Date){
  const sorted=[...bookings].sort((a,b)=>a.checkIn.getTime()-b.checkIn.getTime());
  const candidate=new Date(now);
  candidate.setUTCHours(14,0,0,0);
  if(now.getTime()>candidate.getTime())candidate.setUTCDate(candidate.getUTCDate()+1);
  for(let day=0;day<730;day++){
    const checkout=new Date(candidate);checkout.setUTCDate(checkout.getUTCDate()+1);checkout.setUTCHours(11,0,0,0);
    const conflict=sorted.find(b=>b.checkIn<checkout&&b.checkOut>candidate);
    if(!conflict)return dateKey(candidate);
    candidate.setTime(conflict.checkOut.getTime());
    candidate.setUTCHours(14,0,0,0);
  }
  return null;
}
export async function GET(){
  const now=new Date();
  await prisma.booking.updateMany({where:{status:"PENDING_PAYMENT",holdExpiresAt:{lt:now}},data:{status:"EXPIRED"}});
  const rooms=await prisma.room.findMany({
    where:{category:{active:true}},
    include:{
      category:{select:{id:true,name:true,description:true,nightlyRate:true,bedType:true}},
      bookings:{where:{checkOut:{gt:now},OR:[{status:{in:["CONFIRMED","CHECKED_IN"]}},{status:"PENDING_PAYMENT",OR:[{holdExpiresAt:null},{holdExpiresAt:{gt:now}}]}]},select:{checkIn:true,checkOut:true,status:true}}
    },
    orderBy:{roomNumber:"asc"}
  });
  return NextResponse.json({rooms:rooms.map(room=>{
    const bookings=room.bookings;
    const currentBooking=bookings.some(b=>b.checkIn<=now&&b.checkOut>now);
    const hasBookings=bookings.length>0;
    const operationalStatus=room.status;
    const nextAvailableDate=nextFreeDate(bookings,now);
    const availabilityState=operationalStatus==="MAINTENANCE"||operationalStatus==="OUT_OF_SERVICE"?"OUT_OF_SERVICE":operationalStatus==="CLEANING"?"HOUSEKEEPING":operationalStatus==="OCCUPIED"||currentBooking?"OCCUPIED":hasBookings?"BOOKED":"AVAILABLE";
    return {
      id:room.id,roomNumber:room.roomNumber,description:room.description,imageUrl:room.imageUrl,amenities:room.amenities,
      nightlyRate:(room.nightlyRate??room.category.nightlyRate).toString(),
      status:operationalStatus,availabilityState,nextAvailableDate,
      category:{...room.category,nightlyRate:room.category.nightlyRate.toString()}
    };
  })},{headers:{"Cache-Control":"no-store, max-age=0"}});
}
