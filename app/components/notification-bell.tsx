"use client";
import {useCallback,useEffect,useState} from "react";
type Notice={id:string;title:string;message:string;readAt:string|null;createdAt:string};
export function NotificationBell(){
 const [items,setItems]=useState<Notice[]>([]);
 const [unread,setUnread]=useState(0);
 const [open,setOpen]=useState(false);
 const [busy,setBusy]=useState(false);
 const load=useCallback(async()=>{try{const r=await fetch("/api/admin/notifications",{cache:"no-store"});if(!r.ok)return;const d=await r.json();setItems(d.notifications||[]);setUnread(d.unreadCount||0);}catch{}},[]);
 useEffect(()=>{load();const timer=window.setInterval(load,20000);return()=>window.clearInterval(timer);},[load]);
 async function markRead(id:string){await fetch("/api/admin/notifications",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id})});await load();}
 async function markAll(){setBusy(true);await fetch("/api/admin/notifications",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({markAllRead:true})});await load();setBusy(false);}
 return <div style={{position:"relative"}}>
  <button type="button" aria-label={unread?unread+" unread notifications":"Notifications"} onClick={()=>setOpen(v=>!v)} style={{position:"relative",width:42,height:42,display:"grid",placeItems:"center",border:"1px solid var(--line)",borderRadius:999,background:"var(--surface)",color:"var(--text)",cursor:"pointer"}}>
   <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg>
   {unread>0&&<span style={{position:"absolute",right:-3,top:-3,minWidth:18,height:18,padding:"0 4px",borderRadius:20,display:"grid",placeItems:"center",background:"var(--marvic-maroon,#8a2630)",color:"#fff",fontSize:9,fontWeight:700}}>{unread>99?"99+":unread}</span>}
  </button>
  {open&&<div style={{position:"absolute",right:0,top:50,width:"min(360px,calc(100vw - 34px))",maxHeight:440,overflowY:"auto",zIndex:100,background:"var(--surface)",color:"var(--text)",border:"1px solid var(--line)",boxShadow:"0 18px 48px rgba(0,0,0,.18)",borderRadius:12,padding:16}}>
   <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,paddingBottom:12,borderBottom:"1px solid var(--line)"}}><div><strong style={{fontSize:14}}>Notifications</strong><small style={{display:"block",color:"var(--muted)",marginTop:3}}>{unread} unread · property activity</small></div><button type="button" disabled={!unread||busy} onClick={markAll} style={{border:0,background:"transparent",color:"var(--accent-dark)",fontSize:10,cursor:"pointer"}}>Mark all read</button></div>
   {items.length?items.map(item=><button key={item.id} type="button" onClick={()=>{if(!item.readAt)void markRead(item.id);window.location.href=item.title.toLowerCase().includes("bar order")?"/admin/bar/orders":"/admin/reservations";}} style={{width:"100%",display:"block",textAlign:"left",padding:"13px 2px",border:0,borderBottom:"1px solid var(--line)",background:item.readAt?"transparent":"color-mix(in srgb, var(--accent) 8%, transparent)",color:"var(--text)",cursor:"pointer"}}>
    <span style={{display:"flex",alignItems:"center",gap:8,fontSize:12,fontWeight:700}}>{!item.readAt&&<i style={{width:6,height:6,borderRadius:8,background:"var(--marvic-maroon,#8a2630)"}}/>}{item.title}</span>
    <span style={{display:"block",fontSize:11,lineHeight:1.5,color:"var(--muted)",marginTop:5}}>{item.message}</span>
    <span style={{display:"block",fontSize:9,color:"var(--muted)",marginTop:6}}>{new Intl.DateTimeFormat("en-GB",{timeZone:"Africa/Accra",dateStyle:"medium",timeStyle:"short"}).format(new Date(item.createdAt))}</span>
   </button>):<p style={{fontSize:12,color:"var(--muted)",padding:"15px 0"}}>No notifications yet.</p>}
   <a href="/admin" style={{display:"block",paddingTop:13,fontSize:11,color:"var(--accent-dark)"}}>Open property workspace ↗</a>
  </div>}
 </div>;
}
