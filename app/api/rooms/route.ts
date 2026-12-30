import {NextResponse} from "next/server";
import {prisma} from "@/app/lib/prisma";

export async function GET(){
  const rooms=await prisma.room.findMany({
    where:{category:{active:true}},
    include:{category:{select:{id:true,name:true,description:true,nightlyRate:true,bedType:true}}},
    orderBy:{roomNumber:"asc"}
  });
  return NextResponse.json({rooms:rooms.map(room=>({
    id:room.id,
    roomNumber:room.roomNumber,
    description:room.description,
    imageUrl:room.imageUrl,
    amenities:room.amenities,
    nightlyRate:(room.nightlyRate??room.category.nightlyRate).toString(),
    category:{...room.category,nightlyRate:room.category.nightlyRate.toString()}
  }))},{headers:{"Cache-Control":"no-store"}});
}
