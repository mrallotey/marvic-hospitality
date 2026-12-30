import {NextRequest,NextResponse} from "next/server";
import {z} from "zod";
import {prisma} from "@/app/lib/prisma";
import {readSession} from "@/app/lib/session";

const allowed=["OWNER","MANAGER","RECEPTION","CASHIER","DEVELOPER"];
const categorySchema=z.object({action:z.literal("category"),name:z.string().trim().min(2).max(80),nightlyRate:z.number().min(1).max(100000),description:z.string().max(500).optional(),bedType:z.string().max(80).optional()});
const roomSchema=z.object({action:z.literal("room"),roomNumber:z.string().trim().min(1).max(20),categoryId:z.string().min(1),nightlyRate:z.number().min(1).max(100000).optional(),notes:z.string().max(300).optional(),description:z.string().max(1000).optional(),imageUrl:z.string().url().max(2000).optional().or(z.literal("")),amenities:z.array(z.string().max(60)).max(20).optional()});
export async function GET(){
 const session=await readSession();if(!session||!allowed.includes(session.role))return NextResponse.json({error:"Unauthorised"},{status:403});
 const [categories,rooms]=await Promise.all([prisma.roomCategory.findMany({orderBy:{nightlyRate:"asc"}}),prisma.room.findMany({include:{category:true},orderBy:{roomNumber:"asc"}})]);
 return NextResponse.json({categories:categories.map(c=>({...c,nightlyRate:c.nightlyRate.toString()})),rooms});
}
export async function POST(req:NextRequest){
 const session=await readSession();if(!session||!allowed.includes(session.role))return NextResponse.json({error:"Unauthorised"},{status:403});
 const body=await req.json().catch(()=>null);const category=categorySchema.safeParse(body);const room=roomSchema.safeParse(body);
 try{
  if(category.success){const c=await prisma.roomCategory.create({data:{name:category.data.name,nightlyRate:category.data.nightlyRate,description:category.data.description,bedType:category.data.bedType}});await prisma.auditEvent.create({data:{userId:session.sub,action:"CREATE",entityType:"ROOM_CATEGORY",entityId:c.id}});return NextResponse.json({ok:true,category:c},{status:201});}
  if(room.success){const r=await prisma.room.create({data:{roomNumber:room.data.roomNumber,categoryId:room.data.categoryId,nightlyRate:room.data.nightlyRate,notes:room.data.notes,description:room.data.description,imageUrl:room.data.imageUrl||null,amenities:room.data.amenities||[]}});await prisma.auditEvent.create({data:{userId:session.sub,action:"CREATE",entityType:"ROOM",entityId:r.id}});return NextResponse.json({ok:true,room:r},{status:201});}
  return NextResponse.json({error:"Check the room or category details."},{status:400});
 }catch(e){return NextResponse.json({error:"Could not save the room setup. Check for a duplicate room number or invalid category."},{status:409});}
}

const updateCategorySchema=z.object({action:z.literal("updateCategory"),id:z.string().min(1),name:z.string().trim().min(2).max(80).optional(),nightlyRate:z.number().min(1).max(100000).optional(),description:z.string().max(500).optional(),bedType:z.string().max(80).optional(),active:z.boolean().optional()});
const updateRoomSchema=z.object({action:z.literal("updateRoom"),id:z.string().min(1),roomNumber:z.string().trim().min(1).max(20).optional(),categoryId:z.string().min(1).optional(),nightlyRate:z.number().min(1).max(100000).nullable().optional(),status:z.enum(["AVAILABLE","OCCUPIED","CLEANING","MAINTENANCE","OUT_OF_SERVICE"]).optional(),notes:z.string().max(300).optional(),description:z.string().max(1000).optional(),imageUrl:z.string().url().max(2000).optional().or(z.literal("")),amenities:z.array(z.string().max(60)).max(20).optional()});
export async function PATCH(req:NextRequest){
 const session=await readSession();if(!session||!allowed.includes(session.role))return NextResponse.json({error:"Unauthorised"},{status:403});
 const body=await req.json().catch(()=>null);const category=updateCategorySchema.safeParse(body);const room=updateRoomSchema.safeParse(body);
 try{
  if(category.success){const {id,action,...data}=category.data;await prisma.roomCategory.update({where:{id},data});await prisma.auditEvent.create({data:{userId:session.sub,action:"UPDATE",entityType:"ROOM_CATEGORY",entityId:id}});return NextResponse.json({ok:true});}
  if(room.success){const {id,action,...raw}=room.data;const data={...raw,...(raw.imageUrl!==undefined?{imageUrl:raw.imageUrl||null}:{})};if(data.status==="AVAILABLE"){const now=new Date();const occupied=await prisma.booking.count({where:{roomId:id,status:{in:["CONFIRMED","CHECKED_IN"]},checkIn:{lte:now},checkOut:{gt:now}}});if(occupied>0)return NextResponse.json({error:"This room has an active guest booking and cannot be marked available."},{status:409});}await prisma.room.update({where:{id},data});await prisma.auditEvent.create({data:{userId:session.sub,action:"UPDATE",entityType:"ROOM",entityId:id}});return NextResponse.json({ok:true});}
  return NextResponse.json({error:"Invalid room update."},{status:400});
 }catch{return NextResponse.json({error:"Could not update the room setup."},{status:409});}
}
