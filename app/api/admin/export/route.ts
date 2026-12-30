import {NextResponse} from "next/server";
import {prisma} from "@/app/lib/prisma";
import {readSession} from "@/app/lib/session";
export async function GET(){const s=await readSession();if(!s||!["OWNER","DEVELOPER"].includes(s.role))return NextResponse.json({error:"Only the owner or developer can export property data."},{status:403});const [users,categories,rooms,guests,bookings,payments,barProducts,barSales,stockMovements,expenses,auditEvents]=await Promise.all([
 prisma.user.findMany({select:{id:true,name:true,email:true,role:true,active:true,themePreference:true,permissions:true,createdAt:true}}),
 prisma.roomCategory.findMany(),prisma.room.findMany(),prisma.guest.findMany(),prisma.booking.findMany(),prisma.payment.findMany(),prisma.barProduct.findMany(),prisma.barSale.findMany({include:{items:true}}),prisma.stockMovement.findMany(),prisma.expense.findMany(),prisma.auditEvent.findMany()
]);const payload={property:"MARVIC Guesthouse",exportedAt:new Date().toISOString(),users,roomCategories:categories,rooms,guests,bookings,payments,barProducts,barSales,stockMovements,expenses,auditEvents};return new NextResponse(JSON.stringify(payload,null,2),{headers:{"Content-Type":"application/json; charset=utf-8","Content-Disposition":"attachment; filename=marvic-property-export.json","Cache-Control":"no-store"}});}
