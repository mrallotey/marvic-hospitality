import {NextRequest,NextResponse} from "next/server";
import {z} from "zod";
import {prisma} from "@/app/lib/prisma";

const schema=z.object({
  bookingCode:z.string().trim().toUpperCase().optional().or(z.literal("")),
  phone:z.string().trim().min(7).max(30).optional().or(z.literal(""))
}).refine(v=>!!v.bookingCode||!!v.phone,{message:"Enter a booking reference or phone number."});
const digits=(value:string)=>{
  let normalized=value.replace(/\D/g,"");
  if(normalized.startsWith("233")) normalized=normalized.slice(3);
  if(normalized.startsWith("0")) normalized=normalized.slice(1);
  return normalized;
};
const include={guest:true,room:{include:{category:true}},payments:{select:{amount:true,status:true,method:true,reference:true,verifiedAt:true,createdAt:true}}} as const;
function serialize(booking:any){
  const expired=booking.status==="PENDING_PAYMENT"&&!!booking.holdExpiresAt&&booking.holdExpiresAt<=new Date();
  const verifiedPayments=booking.payments.filter((p:any)=>p.status==="VERIFIED");
  const paidAmount=verifiedPayments.reduce((sum:number,p:any)=>sum+p.amount.toNumber(),0);
  const latestVerifiedPayment=[...verifiedPayments].sort((a:any,b:any)=>(b.verifiedAt?.getTime()??b.createdAt.getTime())-(a.verifiedAt?.getTime()??a.createdAt.getTime()))[0]??null;
  return {
    bookingCode:booking.bookingCode,status:expired?"EXPIRED":booking.status,
    checkIn:booking.checkIn,checkOut:booking.checkOut,guests:booking.guests,
    guestName:booking.guest.fullName,guestPhone:booking.guest.phone,guestEmail:booking.guest.email,
    roomCategory:booking.room.category.name,
    ...(booking.status==="CONFIRMED"||booking.status==="CHECKED_IN"||booking.status==="CHECKED_OUT")&&verifiedPayments.length?{roomNumber:booking.room.roomNumber}:{},
    nightlyRate:booking.nightlyRate.toString(),totalAmount:booking.totalAmount.toString(),
    paidAmount:paidAmount.toFixed(2),paymentReference:latestVerifiedPayment?.reference??null,
    paymentMethod:latestVerifiedPayment?.method??"Mobile Money",paymentVerifiedAt:latestVerifiedPayment?.verifiedAt??null,
    currency:"GHS",holdExpiresAt:booking.holdExpiresAt,
    payments:booking.payments.map((p:any)=>({amount:p.amount.toString(),status:p.status,method:p.method,reference:p.reference,verifiedAt:p.verifiedAt,createdAt:p.createdAt}))
  };
}
export async function GET(req:NextRequest){
  const parsed=schema.safeParse({
    bookingCode:req.nextUrl.searchParams.get("reference")?.trim().toUpperCase()||"",
    phone:req.nextUrl.searchParams.get("phone")?.trim()||""
  });
  if(!parsed.success)return NextResponse.json({error:"Enter a booking reference or phone number."},{status:400});
  const {bookingCode,phone}=parsed.data;
  if(bookingCode){
    if(!/^MV-[A-F0-9]{8}$/.test(bookingCode))return NextResponse.json({error:"Enter a valid booking reference."},{status:400});
    const booking=await prisma.booking.findUnique({where:{bookingCode},include});
    if(!booking)return NextResponse.json({error:"No booking was found with that reference."},{status:404});
    if(phone&&digits(booking.guest.phone)!==digits(phone))return NextResponse.json({error:"The phone number does not match this booking."},{status:404});
    return NextResponse.json({booking:serialize(booking),bookings:[serialize(booking)]},{headers:{"Cache-Control":"no-store, private"}});
  }
  const normalized=digits(phone||"");
  if(normalized.length<7)return NextResponse.json({error:"Enter a valid contact number."},{status:400});
  const variants=[normalized,"0"+normalized,"233"+normalized,"+233"+normalized];
  const guests=await prisma.guest.findMany({where:{OR:variants.map(value=>({phone:{contains:value}}))},select:{id:true}});
  if(!guests.length)return NextResponse.json({error:"No bookings were found for that contact number."},{status:404});
  const found=await prisma.booking.findMany({where:{guestId:{in:guests.map(g=>g.id)}},include,orderBy:{createdAt:"desc"},take:20});
  if(!found.length)return NextResponse.json({error:"No bookings were found for that contact number."},{status:404});
  const bookings=found.map(serialize);
  return NextResponse.json({bookings,booking:bookings.length===1?bookings[0]:null},{headers:{"Cache-Control":"no-store, private"}});
}
