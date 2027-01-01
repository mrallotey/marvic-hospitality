import {NextResponse} from "next/server";
import {prisma} from "@/app/lib/prisma";
import {readSession} from "@/app/lib/session";
export async function GET(){
 const s=await readSession();
 if(!s||!["OWNER","MANAGER","RECEPTION","ACCOUNTANT","DEVELOPER"].includes(s.role))return NextResponse.json({error:"Unauthorised"},{status:403});
 const guests=await prisma.guest.findMany({
  include:{
   _count:{select:{bookings:true}},
   bookings:{
    select:{
     id:true,bookingCode:true,status:true,checkIn:true,checkOut:true,totalAmount:true,guests:true,
     room:{select:{roomNumber:true,category:{select:{name:true}}}},
     payments:{select:{amount:true,status:true,method:true}}
    },
    orderBy:{createdAt:"desc"},take:30
   }
  },
  orderBy:{updatedAt:"desc"},take:500
 });
 return NextResponse.json({guests:guests.map(g=>({
  ...g,
  bookings:g.bookings.map(b=>({...b,totalAmount:b.totalAmount.toString(),payments:b.payments.map(p=>({...p,amount:p.amount.toString()}))}))
 }))});
}
