import {NextRequest,NextResponse} from "next/server";
import {z} from "zod";
import {prisma} from "@/app/lib/prisma";
import {readSession} from "@/app/lib/session";
const view=["OWNER","MANAGER","RECEPTION","HOUSEKEEPING","DEVELOPER"];
async function notifyStaff(title:string,message:string,excludeId?:string){
  try{
    const recipients=await prisma.user.findMany({where:{active:true,...(excludeId?{id:{not:excludeId}}:{})},select:{id:true}});
    if(recipients.length)await prisma.notification.createMany({data:recipients.map(user=>({recipientId:user.id,title,message}))});
  }catch(error){console.error("Housekeeping notification delivery failed",error);}
}
export async function GET(){
  const s=await readSession();if(!s||!view.includes(s.role))return NextResponse.json({error:"Unauthorised"},{status:403});
  const tasks=await prisma.housekeepingTask.findMany({include:{room:true},orderBy:{createdAt:"desc"},take:100});
  const rooms=await prisma.room.findMany({select:{id:true,roomNumber:true,status:true},orderBy:{roomNumber:"asc"}});
  return NextResponse.json({tasks,rooms},{headers:{"Cache-Control":"no-store"}});
}
export async function POST(req:NextRequest){
  const s=await readSession();if(!s||!view.includes(s.role))return NextResponse.json({error:"Unauthorised"},{status:403});
  const p=z.object({roomId:z.string().min(1),assignedTo:z.string().optional(),notes:z.string().max(500).optional()}).safeParse(await req.json().catch(()=>null));
  if(!p.success)return NextResponse.json({error:"Select a room."},{status:400});
  try{
    const room=await prisma.room.findUnique({where:{id:p.data.roomId}});
    if(!room)return NextResponse.json({error:"Room not found."},{status:404});
    if(room.status==="OCCUPIED")return NextResponse.json({error:"An occupied room cannot be assigned a turnover clean."},{status:409});
    const task=await prisma.$transaction(async tx=>{
      const t=await tx.housekeepingTask.create({data:{roomId:p.data.roomId,assignedTo:p.data.assignedTo||s.sub,notes:p.data.notes}});
      await tx.room.update({where:{id:p.data.roomId},data:{status:"CLEANING"}});
      await tx.auditEvent.create({data:{userId:s.sub,action:"CREATE",entityType:"HOUSEKEEPING_TASK",entityId:t.id}});
      return t;
    });
    await notifyStaff("Room moved to housekeeping","Room "+room.roomNumber+" is now being prepared. It has been removed from public room availability.",s.sub);
    return NextResponse.json({ok:true,task},{status:201});
  }catch{return NextResponse.json({error:"Could not create housekeeping task."},{status:409});}
}
export async function PATCH(req:NextRequest){
  const s=await readSession();if(!s||!["OWNER","MANAGER","HOUSEKEEPING","DEVELOPER"].includes(s.role))return NextResponse.json({error:"Unauthorised"},{status:403});
  const p=z.object({taskId:z.string().min(1),status:z.enum(["IN_PROGRESS","COMPLETED"])}).safeParse(await req.json().catch(()=>null));
  if(!p.success)return NextResponse.json({error:"Invalid task update."},{status:400});
  try{
    const existing=await prisma.housekeepingTask.findUnique({where:{id:p.data.taskId},include:{room:true}});
    if(!existing)return NextResponse.json({error:"Task not found."},{status:404});
    await prisma.$transaction(async tx=>{
      await tx.housekeepingTask.update({where:{id:p.data.taskId},data:{status:p.data.status,completedAt:p.data.status==="COMPLETED"?new Date():null}});
      if(p.data.status==="COMPLETED"){
        const now=new Date();
        const active=await tx.booking.count({where:{roomId:existing.roomId,status:"CHECKED_IN",checkIn:{lte:now},checkOut:{gt:now}}});
        if(active>0)throw new Error("ROOM_OCCUPIED");
        await tx.room.update({where:{id:existing.roomId},data:{status:"AVAILABLE"}});
      }
      await tx.auditEvent.create({data:{userId:s.sub,action:p.data.status,entityType:"HOUSEKEEPING_TASK",entityId:existing.id}});
    });
    await notifyStaff(p.data.status==="COMPLETED"?"Room ready after housekeeping":"Housekeeping started", "Room "+existing.room.roomNumber+" · "+p.data.status.replace("_"," ")+ (p.data.status==="COMPLETED"?". The room has been returned to availability, subject to bookings.":"."),s.sub);
    return NextResponse.json({ok:true});
  }catch(e){
    return NextResponse.json({error:e instanceof Error&&e.message==="ROOM_OCCUPIED"?"This room still has an active guest booking.":"Could not update task."},{status:409});
  }
}
