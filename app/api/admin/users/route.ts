import {NextRequest,NextResponse} from "next/server";
import {hash} from "bcryptjs";
import {z} from "zod";
import {prisma} from "@/app/lib/prisma";
import {readSession} from "@/app/lib/session";
const canManage=["OWNER","DEVELOPER"];
const roles=["OWNER","MANAGER","RECEPTION","CASHIER","BAR","HOUSEKEEPING","ACCOUNTANT","DEVELOPER"] as const;
const createSchema=z.object({name:z.string().trim().min(2).max(100),username:z.string().trim().min(3).max(30).regex(/^[a-zA-Z0-9._-]+$/),email:z.string().trim().email().max(254).optional().or(z.literal("")),password:z.string().min(12).max(200),role:z.enum(roles),permissions:z.record(z.string(),z.boolean()).optional()});
export async function GET(){
 const session=await readSession();if(!session||!canManage.includes(session.role))return NextResponse.json({error:"Unauthorised"},{status:403});
 const users=await prisma.user.findMany({select:{id:true,name:true,username:true,email:true,role:true,active:true,themePreference:true,permissions:true,createdAt:true},orderBy:{createdAt:"desc"}});
 return NextResponse.json({users});
}
export async function POST(req:NextRequest){
 const session=await readSession();if(!session||!canManage.includes(session.role))return NextResponse.json({error:"Unauthorised"},{status:403});
 const parsed=createSchema.safeParse(await req.json().catch(()=>null));if(parsed.success&&parsed.data.role==="OWNER"&&session.role!=="DEVELOPER")return NextResponse.json({error:"Only the developer can create an additional owner account."},{status:403});if(!parsed.success)return NextResponse.json({error:"Enter a name, username, optional valid email and a password of at least 12 characters."},{status:400});
 try{
  const user=await prisma.user.create({data:{name:parsed.data.name,username:parsed.data.username.toLowerCase(),email:parsed.data.email?parsed.data.email.toLowerCase():null,passwordHash:await hash(parsed.data.password,12),role:parsed.data.role,permissions:parsed.data.permissions||{view:true,add:false,edit:false,delete:false,export:false,manageUsers:false}}});
  await prisma.auditEvent.create({data:{userId:session.sub,action:"CREATE",entityType:"USER",entityId:user.id}});
  return NextResponse.json({ok:true,user:{id:user.id,name:user.name,username:user.username,email:user.email,role:user.role,active:user.active}},{status:201});
 }catch{return NextResponse.json({error:"That username or email may already be registered."},{status:409});}
}
export async function PATCH(req:NextRequest){
 const session=await readSession();if(!session||!canManage.includes(session.role))return NextResponse.json({error:"Unauthorised"},{status:403});
 const parsed=z.object({userId:z.string().min(1),active:z.boolean().optional(),role:z.enum(roles).optional(),permissions:z.record(z.string(),z.boolean()).optional()}).refine(v=>v.active!==undefined||v.role!==undefined||v.permissions!==undefined).safeParse(await req.json().catch(()=>null));
 if(!parsed.success)return NextResponse.json({error:"Invalid staff update."},{status:400});
 const target=await prisma.user.findUnique({where:{id:parsed.data.userId}});
 if(!target)return NextResponse.json({error:"Staff account not found."},{status:404});
 if(target.role==="OWNER"&&session.role!=="DEVELOPER")return NextResponse.json({error:"The owner account is protected."},{status:403});
 if(parsed.data.role==="OWNER"&&session.role!=="DEVELOPER")return NextResponse.json({error:"Only the developer can assign owner-level access."},{status:403});
 const user=await prisma.user.update({where:{id:target.id},data:{active:parsed.data.active,role:parsed.data.role,permissions:parsed.data.permissions}});
 await prisma.auditEvent.create({data:{userId:session.sub,action:"UPDATE",entityType:"USER",entityId:user.id}});
 return NextResponse.json({ok:true});
}
