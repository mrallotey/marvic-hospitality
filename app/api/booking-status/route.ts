import {NextRequest,NextResponse} from "next/server";
import {z} from "zod";
import {prisma} from "@/app/lib/prisma";

const schema=z.object({
  bookingCode:z.string().trim().toUpperCase().regex(/^MV-[A-F0-9]{8}$/),
  phone:z.string().trim().min(7).max(30)
});
const digits=(value:string)=>value.replace(/\\D/g,"");

export async function GET(req:NextRequest){
  const parsed=schema.safeParse({
    bookingCode:req.nextUrl.searchParams.get("reference")||"",
    phone:req.nextUrl.searchParams.get("phone")||""
  });
  if(!parsed.success)return NextResponse.json({error:"Enter a valid booking reference and the phone number used for the reservation."},{status:400});
  const booking=await prisma.booking.findUnique({
    where:{bookingCode:parsed.data.bookingCode},
    include:{guest:true,room:{include:{category:true}},payments:{select:{amount:true,status:true,method:true,createdAt:true}}}
  });
  if(!booking||digits(booking.guest.phone)!==digits(parsed.data.phone))
    return NextResponse.json({error:"We couldn't find a booking matching those details. Check the reference and phone number and try again."},{status:404});
  const expired=booking.status==="PENDING_PAYMENT"&&!!booking.holdExpiresAt&&booking.holdExpiresAt<=new Date();
  const status=expired?"EXPIRED":booking.status;
  return NextResponse.json({
    booking:{
      bookingCode:booking.bookingCode,
      status,
      checkIn:booking.checkIn,
      checkOut:booking.checkOut,
      guests:booking.guests,
      roomNumber:booking.room.roomNumber,
      roomCategory:booking.room.category.name,
      totalAmount:booking.totalAmount.toString(),
      currency:"GHS",
      holdExpiresAt:booking.holdExpiresAt,
      payments:booking.payments.map(p=>({amount:p.amount.toString(),status:p.status,method:p.method,createdAt:p.createdAt}))
    }
  },{headers:{"Cache-Control":"no-store, private"}});
}
