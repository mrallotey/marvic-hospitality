import {NextRequest,NextResponse} from "next/server";
import {z} from "zod";
import {prisma} from "@/app/lib/prisma";

const schema=z.object({
  bookingCode:z.string().trim().toUpperCase().regex(/^MV-[A-F0-9]{8}$/),
  phone:z.string().trim().min(7).max(30)
});
const digits=(value:string)=>{
  let normalized=value.replace(/\D/g,"");
  // Treat Ghana local (0XXXXXXXXX) and international (+233XXXXXXXXX) formats as equivalent.
  if(normalized.startsWith("233")) normalized=normalized.slice(3);
  if(normalized.startsWith("0")) normalized=normalized.slice(1);
  return normalized;
};

export async function GET(req:NextRequest){
  const parsed=schema.safeParse({
    bookingCode:req.nextUrl.searchParams.get("reference")||"",
    phone:req.nextUrl.searchParams.get("phone")||""
  });
  if(!parsed.success)return NextResponse.json({error:"Enter a valid booking reference and the phone number used for the reservation."},{status:400});
  const booking=await prisma.booking.findUnique({
    where:{bookingCode:parsed.data.bookingCode},
    include:{guest:true,room:{include:{category:true}},payments:{select:{amount:true,status:true,method:true,reference:true,verifiedAt:true,createdAt:true}}}
  });
  if(!booking||digits(booking.guest.phone)!==digits(parsed.data.phone))
    return NextResponse.json({error:"We couldn't find a booking matching those details. Check the reference and phone number and try again."},{status:404});
  const expired=booking.status==="PENDING_PAYMENT"&&!!booking.holdExpiresAt&&booking.holdExpiresAt<=new Date();
  const status=expired?"EXPIRED":booking.status;
  const verifiedPayments=booking.payments.filter(p=>p.status==="VERIFIED");
  const paidAmount=verifiedPayments.reduce((sum,p)=>sum+p.amount.toNumber(),0);
  const latestVerifiedPayment=[...verifiedPayments].sort((a,b)=>(b.verifiedAt?.getTime()??b.createdAt.getTime())-(a.verifiedAt?.getTime()??a.createdAt.getTime()))[0]??null;
  return NextResponse.json({
    booking:{
      bookingCode:booking.bookingCode,
      status,
      checkIn:booking.checkIn,
      checkOut:booking.checkOut,
      guests:booking.guests,
      guestName:booking.guest.fullName,
      guestPhone:booking.guest.phone,
      guestEmail:booking.guest.email,
      roomNumber:booking.room.roomNumber,
      roomCategory:booking.room.category.name,
      nightlyRate:booking.nightlyRate.toString(),
      totalAmount:booking.totalAmount.toString(),
      paidAmount:paidAmount.toFixed(2),
      paymentReference:latestVerifiedPayment?.reference??null,
      paymentMethod:latestVerifiedPayment?.method??"Mobile Money",
      paymentVerifiedAt:latestVerifiedPayment?.verifiedAt??null,
      currency:"GHS",
      holdExpiresAt:booking.holdExpiresAt,
      payments:booking.payments.map(p=>({amount:p.amount.toString(),status:p.status,method:p.method,reference:p.reference,verifiedAt:p.verifiedAt,createdAt:p.createdAt}))
    }
  },{headers:{"Cache-Control":"no-store, private"}});
}
