import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/app/lib/prisma";

const querySchema = z.object({ checkIn:z.iso.date(), checkOut:z.iso.date() });
export async function GET(req:NextRequest) {
  const parsed=querySchema.safeParse({checkIn:req.nextUrl.searchParams.get("checkIn"),checkOut:req.nextUrl.searchParams.get("checkOut")});
  if(!parsed.success) return NextResponse.json({error:"Provide valid arrival and departure dates."},{status:400});
  const start=new Date(parsed.data.checkIn+"T14:00:00.000Z");
  const end=new Date(parsed.data.checkOut+"T11:00:00.000Z");
  if(end<=start) return NextResponse.json({error:"Departure must be after arrival."},{status:400});
  const now=new Date();
  await prisma.booking.updateMany({where:{status:"PENDING_PAYMENT",holdExpiresAt:{lt:now}},data:{status:"EXPIRED"}});
  const rooms=await prisma.room.findMany({
    where:{category:{active:true},status:{notIn:["MAINTENANCE","OUT_OF_SERVICE","CLEANING"]}},
    include:{
      category:{select:{id:true,name:true,description:true,nightlyRate:true,bedType:true}},
      bookings:{where:{
        checkIn:{lt:end},checkOut:{gt:start},
        OR:[{status:{in:["CONFIRMED","CHECKED_IN"]}},{status:"PENDING_PAYMENT",OR:[{holdExpiresAt:null},{holdExpiresAt:{gt:now}}]}]
      },select:{id:true}}
    },
    orderBy:{roomNumber:"asc"}
  });
  const availableRooms=rooms.filter(room=>room.bookings.length===0).map(({bookings,...room})=>({
    id:room.id,roomNumber:room.roomNumber,description:room.description,imageUrl:room.imageUrl,amenities:room.amenities,nightlyRate:(room.nightlyRate??room.category.nightlyRate).toString(),
    category:{...room.category,nightlyRate:room.category.nightlyRate.toString()}
  }));
  return NextResponse.json({checkIn:parsed.data.checkIn,checkOut:parsed.data.checkOut,rooms:availableRooms},{headers:{"Cache-Control":"no-store"}});
}
