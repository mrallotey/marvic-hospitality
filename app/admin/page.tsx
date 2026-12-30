"use client";
import {AdminSidebar} from "../components/admin-sidebar";

import {useEffect,useState} from "react";
import {ThemeToggle} from "../components/theme-toggle";

type Overview={configuredRooms:number;expectedRooms:number;arrivalsToday:number;inHouseGuests:number;roomPaymentsToday:string;barSalesToday:string;housekeepingOpen:number};
export default function AdminHome(){
 const [data,setData]=useState<Overview|null>(null);
 useEffect(()=>{fetch("/api/admin/overview",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(v=>setData(v)).catch(()=>{});},[]);
 const revenue=Number(data?.roomPaymentsToday||0)+Number(data?.barSalesToday||0);
 async function logout(){await fetch("/api/auth/logout",{method:"POST"});window.location.href="/admin/login";}
 return <main className="admin-shell">
  <AdminSidebar active="overview"/>
  <section className="admin-main"><header className="admin-topbar"><div><span className="eyebrow">MARVIC GUESTHOUSE</span><h1>Good day.</h1></div><div className="admin-tools"><ThemeToggle/><button className="profile-button" onClick={logout}>Sign out ↗</button></div></header>
   <div className="admin-welcome"><div><p className="eyebrow">OPERATIONS OVERVIEW</p><h2>Hospitality,<br/><em>in good order.</em></h2><p>One clear view of the guesthouse, its rooms and the day’s verified activity.</p></div><div className="welcome-meta"><span>PROPERTY</span><strong>MARVIC Guesthouse</strong><span>LOCATION</span><strong>Gbetsile, Ghana</strong></div></div>
   <div className="stats-grid"><article className="stat-tile"><span>ROOMS CONFIGURED</span><strong>{data?data.configuredRooms+" / 10":"—"}</strong><small>Actual room numbers entered</small></article><article className="stat-tile"><span>ARRIVALS TODAY</span><strong>{data?data.arrivalsToday:"—"}</strong><small>Confirmed arrivals</small></article><article className="stat-tile"><span>IN-HOUSE BOOKINGS</span><strong>{data?data.inHouseGuests:"—"}</strong><small>Currently checked in</small></article><article className="stat-tile"><span>VERIFIED REVENUE TODAY</span><strong>{data?"GHS "+revenue.toFixed(2):"—"}</strong><small>Room payments + bar sales</small></article></div>
   <div className="admin-columns"><section className="admin-panel"><div className="panel-heading"><div><span className="eyebrow">PROPERTY SETUP</span><h3>Room configuration</h3></div><a href="/admin/rooms">Manage rooms ↗</a></div><div className="setup-progress"><strong>{data?data.configuredRooms:0}<small> / 10</small></strong><span>Rooms configured</span><div><i style={{width:(data?Math.min(100,data.configuredRooms/10*100):0)+"%"}}/></div></div><p className="panel-note">Use the real room numbers and approved room-rate mapping. No room numbers or bed types have been invented.</p></section><section className="admin-panel"><div className="panel-heading"><div><span className="eyebrow">HOUSEKEEPING</span><h3>Open cleaning tasks</h3></div><a href="/admin/housekeeping">View tasks ↗</a></div><div className="empty-state"><span className="empty-mark">M</span><strong>{data?data.housekeepingOpen:"—"} open tasks</strong><p>Room status changes are recorded in the housekeeping workflow.</p></div></section></div>
   <div className="admin-disclaimer">Live figures come from recorded transactions. Empty values mean no operational records have been entered yet.</div>
  </section>
 </main>;
}
