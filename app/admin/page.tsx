"use client";
import {AdminSidebar} from "../components/admin-sidebar";
import {useEffect,useState} from "react";
import {ThemeToggle} from "../components/theme-toggle";
import {NotificationBell} from "../components/notification-bell";

type CalendarEvent={id:string;kind:"ARRIVAL"|"DEPARTURE";date:string;bookingCode:string;guestName:string;roomNumber:string;status:string};
type Overview={configuredRooms:number;expectedRooms:number;arrivalsToday:number;inHouseGuests:number;roomPaymentsToday:string;barSalesToday:string;housekeepingOpen:number;events:CalendarEvent[];localDate:string};
type CurrentUser={name:string;email:string;role:string};
function accraDateTime(){return new Intl.DateTimeFormat("en-GB",{timeZone:"Africa/Accra",hour:"2-digit",hour12:false}).format(new Date());}
function greeting(){const hour=Number(accraDateTime());return hour<12?"Good morning":hour<17?"Good afternoon":"Good evening";}
function dateLabel(value:string){return new Intl.DateTimeFormat("en-GB",{timeZone:"Africa/Accra",weekday:"short",day:"numeric",month:"short"}).format(new Date(value));}
export default function AdminHome(){
 const [data,setData]=useState<Overview|null>(null);
 const [user,setUser]=useState<CurrentUser|null>(null);
 const [today,setToday]=useState("");
 useEffect(()=>{
  const updateClock=()=>setToday(new Intl.DateTimeFormat("en-GB",{timeZone:"Africa/Accra",weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(new Date()));
  updateClock();const timer=window.setInterval(updateClock,60000);
  fetch("/api/auth/me",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(v=>setUser(v?.user||null)).catch(()=>{});
  fetch("/api/admin/overview",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(v=>setData(v)).catch(()=>{});
  return ()=>window.clearInterval(timer);
 },[]);
 const revenue=Number(data?.roomPaymentsToday||0)+Number(data?.barSalesToday||0);
 async function logout(){await fetch("/api/auth/logout",{method:"POST"});window.location.href="/admin/login";}
 return <main className="admin-shell">
  <AdminSidebar active="overview"/>
  <section className="admin-main"><header className="admin-topbar"><div><span className="eyebrow">MARVIC GUESTHOUSE</span><h1>{user?.role==="DEVELOPER"?"Good day Developer":user?.name?"Good day "+user.name.split(" ")[0]:greeting()+"."}</h1><p className="panel-note">{today||"Ghana local date"} · Africa/Accra</p></div><div className="admin-tools"><NotificationBell/><ThemeToggle/><button className="profile-button" onClick={logout}>Sign out ↗</button></div></header>
   <div className="admin-welcome"><div><p className="eyebrow">OPERATIONS OVERVIEW</p><h2>Hospitality,<br/><em>in good order.</em></h2><p>Your live view of the guesthouse, today’s activity and the events coming up next.</p></div><div className="welcome-meta"><span>PROPERTY</span><strong>MARVIC Guesthouse</strong><span>LOCATION</span><strong>Gbetsile, Ghana</strong><span>SIGNED IN AS</span><strong>{user?.name||"Staff member"} · {user?.role||"—"}</strong></div></div>
   <div className="stats-grid"><article className="stat-tile"><span>ROOMS CONFIGURED</span><strong>{data?data.configuredRooms+" / 10":"—"}</strong><small>Actual room numbers entered</small></article><article className="stat-tile"><span>ARRIVALS TODAY</span><strong>{data?data.arrivalsToday:"—"}</strong><small>Confirmed arrivals</small></article><article className="stat-tile"><span>IN-HOUSE BOOKINGS</span><strong>{data?data.inHouseGuests:"—"}</strong><small>Currently checked in</small></article><article className="stat-tile"><span>VERIFIED REVENUE TODAY</span><strong>{data?"GHS "+revenue.toFixed(2):"—"}</strong><small>Room payments + bar sales</small></article></div>
   <div className="admin-columns"><section className="admin-panel"><div className="panel-heading"><div><span className="eyebrow">PROPERTY SETUP</span><h3>Room configuration</h3></div><a href="/admin/rooms">Manage rooms ↗</a></div><div className="setup-progress"><strong>{data?data.configuredRooms:0}<small> / 10</small></strong><span>Rooms configured</span><div><i style={{width:(data?Math.min(100,data.configuredRooms/10*100):0)+"%"}}/></div></div><p className="panel-note">Use the real room numbers and approved room-rate mapping. No room numbers or bed types have been invented.</p></section><section className="admin-panel"><div className="panel-heading"><div><span className="eyebrow">HOUSEKEEPING</span><h3>Open cleaning tasks</h3></div><a href="/admin/housekeeping">View tasks ↗</a></div><div className="empty-state"><span className="empty-mark">M</span><strong>{data?data.housekeepingOpen:"—"} open tasks</strong><p>Room status changes are recorded in the housekeeping workflow.</p></div></section></div>
   <section className="admin-panel" style={{marginTop:24}}><div className="panel-heading"><div><span className="eyebrow">LIVE CALENDAR · NEXT 7 DAYS</span><h3>Upcoming guest events</h3></div><a href="/admin/reservations">Open reservations ↗</a></div>{data?.events?.length?<div style={{display:"grid",gap:0}}>{data.events.map((event,index)=><div key={event.id} style={{display:"grid",gridTemplateColumns:"100px minmax(0,1fr) auto",alignItems:"center",gap:16,padding:"15px 0",borderTop:index===0?"none":"1px solid var(--line, rgba(120,120,120,.18))"}}><div><strong>{dateLabel(event.date)}</strong><small style={{display:"block",opacity:.65}}>{event.kind==="ARRIVAL"?"Check-in":"Check-out"}</small></div><div><strong>{event.guestName}</strong><small style={{display:"block",opacity:.65}}>{event.bookingCode} · Room {event.roomNumber}</small></div><span className={"status-pill "+event.status.toLowerCase()}>{event.status.replaceAll("_"," ")}</span></div>)}</div>:<p className="panel-note" style={{padding:"16px 0"}}>{data?"No confirmed arrivals or departures in the next seven days.":"Loading live calendar…"}</p>}</section>
   <div className="admin-disclaimer">Dates and events use Ghana time (Africa/Accra). Calendar entries are generated from recorded reservations; pending, cancelled and expired bookings are excluded.</div>
  </section>
 </main>;
}
