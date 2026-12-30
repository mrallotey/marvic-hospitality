import {NextResponse} from "next/server";
import {prisma} from "@/app/lib/prisma";
import {readSession} from "@/app/lib/session";
export async function GET(){const s=await readSession();if(!s||!["OWNER","MANAGER","RECEPTION","ACCOUNTANT","DEVELOPER"].includes(s.role))return NextResponse.json({error:"Unauthorised"},{status:403});const guests=await prisma.guest.findMany({include:{_count:{select:{bookings:true}},bookings:{select:{bookingCode:true,status:true,checkIn:true,checkOut:true,totalAmount:true},orderBy:{createdAt:"desc"},take:5}},orderBy:{createdAt:"desc"},take:300});return NextResponse.json({guests:guests.map(g=>({...g,bookings:g.bookings.map(b=>({...b,totalAmount:b.totalAmount.toString()}))}))});}
