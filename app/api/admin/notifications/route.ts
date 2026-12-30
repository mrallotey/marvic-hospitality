import {NextRequest,NextResponse} from "next/server";
import {prisma} from "@/app/lib/prisma";
import {readSession} from "@/app/lib/session";

export async function GET(){
 const session=await readSession();
 if(!session)return NextResponse.json({error:"Unauthorised"},{status:401});
 const [notifications,unreadCount]=await Promise.all([
  prisma.notification.findMany({where:{recipientId:session.sub},orderBy:{createdAt:"desc"},take:30}),
  prisma.notification.count({where:{recipientId:session.sub,readAt:null}})
 ]);
 return NextResponse.json({notifications,unreadCount});
}
export async function PATCH(req:NextRequest){
 const session=await readSession();
 if(!session)return NextResponse.json({error:"Unauthorised"},{status:401});
 const body=await req.json().catch(()=>null);
 if(body?.markAllRead===true){
  await prisma.notification.updateMany({where:{recipientId:session.sub,readAt:null},data:{readAt:new Date()}});
  return NextResponse.json({ok:true});
 }
 if(typeof body?.id!=="string")return NextResponse.json({error:"Notification id is required."},{status:400});
 await prisma.notification.updateMany({where:{id:body.id,recipientId:session.sub,readAt:null},data:{readAt:new Date()}});
 return NextResponse.json({ok:true});
}
