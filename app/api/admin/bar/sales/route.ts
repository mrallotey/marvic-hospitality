import {NextRequest,NextResponse} from "next/server";
import {randomBytes} from "node:crypto";
import {Prisma} from "@prisma/client";
import {z} from "zod";
import {prisma} from "@/app/lib/prisma";
import {readSession} from "@/app/lib/session";
const schema=z.object({items:z.array(z.object({productId:z.string().min(1),quantity:z.number().positive().max(1000)})).min(1).max(50),paymentMethod:z.enum(["CASH","MOBILE_MONEY"])});
export async function POST(req:NextRequest){
 const s=await readSession();if(!s||!["OWNER","MANAGER","BAR","CASHIER","DEVELOPER"].includes(s.role))return NextResponse.json({error:"Unauthorised"},{status:403});
 const p=schema.safeParse(await req.json().catch(()=>null));if(!p.success)return NextResponse.json({error:"Check the sale items and quantities."},{status:400});
 try{
  const sale=await prisma.$transaction(async tx=>{
   const shift=await tx.cashierShift.findFirst({where:{userId:s.sub,status:"OPEN"}});
   if(!shift)throw new Error("SHIFT_REQUIRED");
   let subtotal=new Prisma.Decimal(0);const lines=[];
   for(const item of p.data.items){
    const product=await tx.barProduct.findUnique({where:{id:item.productId}});
    if(!product||!product.active)throw new Error("PRODUCT_UNAVAILABLE");
    const quantity=new Prisma.Decimal(item.quantity);
    if(product.stockQty.lessThan(quantity))throw new Error("INSUFFICIENT_STOCK:"+product.name);
    const lineTotal=product.sellingPrice.mul(quantity);subtotal=subtotal.add(lineTotal);
    await tx.barProduct.update({where:{id:product.id},data:{stockQty:{decrement:quantity}}});
    lines.push({productId:product.id,quantity,unitPrice:product.sellingPrice,lineTotal});
   }
   const receipt="MB-"+Date.now().toString(36).toUpperCase()+"-"+randomBytes(2).toString("hex").toUpperCase();
   const created=await tx.barSale.create({data:{receiptNumber:receipt,cashierId:s.sub,shiftId:shift.id,subtotal,total:subtotal,paymentMethod:p.data.paymentMethod,items:{create:lines}}});
   for(const line of lines)await tx.stockMovement.create({data:{productId:line.productId,movement:"SALE",quantity:line.quantity.neg(),referenceId:created.id,createdBy:s.sub}});
   await tx.auditEvent.create({data:{userId:s.sub,action:"CREATE",entityType:"BAR_SALE",entityId:created.id}});
   return {receiptNumber:receipt,total:subtotal.toString(),currency:"GHS",items:lines.length};
  },{isolationLevel:"Serializable"});
  return NextResponse.json({ok:true,...sale},{status:201});
 }catch(e){const m=e instanceof Error?e.message:"";return NextResponse.json({error:m==="SHIFT_REQUIRED"?"Open a cashier shift before completing a sale.":m==="PRODUCT_UNAVAILABLE"?"A selected product is unavailable.":m.startsWith("INSUFFICIENT_STOCK:")?m.replace("INSUFFICIENT_STOCK:","Insufficient stock for "):"The sale could not be completed. Refresh stock and try again."},{status:409});}
}
