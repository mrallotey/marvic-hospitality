import {NextRequest,NextResponse} from "next/server";
import {randomBytes} from "node:crypto";
import {Prisma} from "@prisma/client";
import {z} from "zod";
import {prisma} from "@/app/lib/prisma";

const schema=z.object({
 guestName:z.string().trim().min(2).max(100),guestPhone:z.string().trim().min(7).max(30),
 bookingCode:z.string().trim().max(40).optional(),fulfilment:z.enum(["ROOM_DELIVERY","BAR_COLLECTION"]),
 instructions:z.string().trim().max(300).optional(),paymentMethod:z.enum(["PAY_AT_BAR","PAY_ON_DELIVERY","ROOM_CHARGE"]).default("PAY_ON_DELIVERY"),
 items:z.array(z.object({productId:z.string().min(1),quantity:z.number().positive().max(20)})).min(1).max(20)
});
function phoneKey(v:string){let n=v.replace(/[^0-9]/g,"");if(n.startsWith("233"))n=n.slice(3);if(n.startsWith("0"))n=n.slice(1);return n;}
export async function GET(req:NextRequest){const orderNumber=req.nextUrl.searchParams.get("orderNumber");const phone=req.nextUrl.searchParams.get("phone");if(orderNumber&&phone){const order=await prisma.barOrder.findUnique({where:{orderNumber:orderNumber.toUpperCase()},select:{orderNumber:true,guestPhone:true,status:true,paymentStatus:true,fulfilment:true,roomNumber:true,updatedAt:true}});if(!order||phoneKey(order.guestPhone)!==phoneKey(phone))return NextResponse.json({error:"Order not found. Check the order number and phone number."},{status:404});return NextResponse.json({order:{orderNumber:order.orderNumber,status:order.status,paymentStatus:order.paymentStatus,fulfilment:order.fulfilment,roomNumber:order.roomNumber,updatedAt:order.updatedAt}});}const products=await prisma.barProduct.findMany({where:{active:true,category:{in:["DRINK","PACKAGED"]},stockQty:{gt:0}},orderBy:{name:"asc"},select:{id:true,name:true,category:true,unit:true,sellingPrice:true,stockQty:true}});return NextResponse.json({products:products.map(p=>({...p,sellingPrice:p.sellingPrice.toString(),stockQty:p.stockQty.toString()}))});}
export async function POST(req:NextRequest){
 const p=schema.safeParse(await req.json().catch(()=>null));if(!p.success)return NextResponse.json({error:"Please check your order details."},{status:400});
 try{
  const result=await prisma.$transaction(async tx=>{
   let bookingId:string|null=null;let roomNumber:string|null=null;
   if(p.data.paymentMethod==="ROOM_CHARGE"&&p.data.fulfilment!=="ROOM_DELIVERY")throw new Error("ROOM_CHARGE_REQUIRES_ROOM");
   if(p.data.fulfilment==="ROOM_DELIVERY"){
    if(!p.data.bookingCode)return Promise.reject(new Error("BOOKING_REQUIRED"));
    const booking=await tx.booking.findUnique({where:{bookingCode:p.data.bookingCode.toUpperCase()},include:{guest:true,room:true}});
    if(!booking||!["CONFIRMED","CHECKED_IN"].includes(booking.status)||phoneKey(booking.guest.phone)!==phoneKey(p.data.guestPhone))throw new Error("BOOKING_NOT_VERIFIED");
    bookingId=booking.id;roomNumber=booking.room.roomNumber;
   }
   let subtotal=new Prisma.Decimal(0);const lines=[];
   for(const item of p.data.items){const product=await tx.barProduct.findUnique({where:{id:item.productId}});if(!product||!product.active||product.stockQty.lessThan(item.quantity))throw new Error("ITEM_UNAVAILABLE");const qty=new Prisma.Decimal(item.quantity);const line=product.sellingPrice.mul(qty);subtotal=subtotal.add(line);lines.push({productId:product.id,quantity:qty,unitPrice:product.sellingPrice,lineTotal:line});}
   const orderNumber="MB-"+randomBytes(4).toString("hex").toUpperCase();
   const order=await tx.barOrder.create({data:{orderNumber,guestName:p.data.guestName,guestPhone:p.data.guestPhone,bookingId,roomNumber,fulfilment:p.data.fulfilment,paymentMethod:p.data.paymentMethod,instructions:p.data.instructions||null,subtotal,total:subtotal,items:{create:lines}}});
   return {orderNumber,total:subtotal.toString(),fulfilment:p.data.fulfilment,roomNumber};
  },{isolationLevel:"Serializable"});
  try{const staff=await prisma.user.findMany({where:{active:true,role:{in:["OWNER","MANAGER","BAR","CASHIER","DEVELOPER"]}},select:{id:true}});if(staff.length)await prisma.notification.createMany({data:staff.map(u=>({recipientId:u.id,title:"New online bar order",message:result.orderNumber+" · "+p.data.guestName+" · "+(result.roomNumber?"Room "+result.roomNumber:"Bar collection")+" · GHS "+result.total}))});}catch(notificationError){console.error("Bar order notification delivery failed",notificationError);}
  return NextResponse.json({ok:true,...result,message:"Your order has been sent to the bar. Keep your order number to check with the team."},{status:201});
 }catch(e){const m=e instanceof Error?e.message:"";return NextResponse.json({error:m==="ROOM_CHARGE_REQUIRES_ROOM"?"Room charge is available only for room delivery.":m==="BOOKING_REQUIRED"?"Enter your booking reference for room delivery.":m==="BOOKING_NOT_VERIFIED"?"We could not verify an active reservation with those details. Choose bar collection or check your booking reference and phone number.":m==="ITEM_UNAVAILABLE"?"One of the selected items is no longer available in the requested quantity. Please refresh the menu.":"We could not place your order. Please try again."},{status:409});}
}
