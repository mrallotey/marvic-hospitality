import {NextRequest,NextResponse} from "next/server";
import {z} from "zod";
import {prisma} from "@/app/lib/prisma";
import {readSession} from "@/app/lib/session";

const allowed=["OWNER","MANAGER","DEVELOPER"];
const categorySchema=z.object({action:z.literal("category"),name:z.string().trim().min(2).max(80),nightlyRate:z.number().min(1).max(100000),description:z.string().max(500).optional(),bedType:z.string().max(80).optional()});
const roomSchema=z.object({action:z.literal("room"),roomNumber:z.string().trim().min(1).max(20),categoryId:z.string().min(1),notes:z.string().max(300).optional()});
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
  if(room.success){const r=await prisma.room.create({data:{roomNumber:room.data.roomNumber,categoryId:room.data.categoryId,notes:room.data.notes}});await prisma.auditEvent.create({data:{userId:session.sub,action:"CREATE",entityType:"ROOM",entityId:r.id}});return NextResponse.json({ok:true,room:r},{status:201});}
  return NextResponse.json({error:"Check the room or category details."},{status:400});
 }catch(e){return NextResponse.json({error:"Could not save the room setup. Check for a duplicate room number or invalid category."},{status:409});}
}
