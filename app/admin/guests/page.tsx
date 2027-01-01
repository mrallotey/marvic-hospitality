"use client";
import {AdminSidebar} from "../../components/admin-sidebar";
import {useEffect,useMemo,useState} from "react";
import {AdminTools} from "../../components/admin-tools";
type Payment={amount:string;status:string;method:string};
type Stay={id:string;bookingCode:string;status:string;checkIn:string;checkOut:string;totalAmount:string;guests:number;room:{roomNumber:string;category:{name:string}};payments:Payment[]};
type Guest={id:string;fullName:string;phone:string;email:string|null;createdAt:string;updatedAt:string;_count:{bookings:number};bookings:Stay[]};
const money=(value:number)=>"GHS "+value.toLocaleString("en-GH",{minimumFractionDigits:2,maximumFractionDigits:2});
export default function GuestsPage(){
 const [rows,setRows]=useState<Guest[]>([]);
 const [query,setQuery]=useState("");
 const [selectedId,setSelectedId]=useState("");
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 async function load(){
  setLoading(true);setError("");
  try{const r=await fetch("/api/admin/guests",{cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error||"Guest records could not be loaded.");setRows(d.guests||[]);}
  catch(e){setError(e instanceof Error?e.message:"Guest records could not be loaded.");}
  finally{setLoading(false);}
 }
 useEffect(()=>{load();},[]);
 const filtered=useMemo(()=>{const q=query.trim().toLowerCase();if(!q)return rows;return rows.filter(g=>[g.fullName,g.phone,g.email||"",...g.bookings.map(b=>b.bookingCode)].some(v=>v.toLowerCase().includes(q)));},[rows,query]);
 const selected=rows.find(g=>g.id===selectedId)||null;
 const returning=rows.filter(g=>g._count.bookings>1).length;
 const withEmail=rows.filter(g=>!!g.email).length;
 const totalBookings=rows.reduce((n,g)=>n+g._count.bookings,0);
 return <main className="admin-shell"><AdminSidebar active="guests"/><section className="admin-main">
  <header className="admin-topbar"><div><span className="eyebrow">GUEST RELATIONSHIPS</span><h1>Guest records</h1></div><AdminTools/></header>
  <p className="module-intro">A single guest profile for every stay — contact details, reservation history and front-desk context. Guest records are created and updated through online and walk-in bookings.</p>
  <section className="guest-stat-strip">
   <article className="guest-stat"><span>GUEST PROFILES</span><strong>{rows.length}</strong><small>Recorded guest contacts</small></article>
   <article className="guest-stat"><span>RETURNING GUESTS</span><strong>{returning}</strong><small>More than one reservation</small></article>
   <article className="guest-stat"><span>RESERVATIONS</span><strong>{totalBookings}</strong><small>Across recorded profiles</small></article>
   <article className="guest-stat"><span>EMAIL ON FILE</span><strong>{withEmail}</strong><small>Contact address provided</small></article>
  </section>
  {error&&<p className="module-message">{error}</p>}
  <section className="admin-panel module-panel">
   <div className="panel-heading"><div><span className="eyebrow">GUEST DIRECTORY</span><h3>{filtered.length} guest profiles</h3></div><button type="button" className="secondary-button" onClick={load}>Refresh records</button></div>
   <div className="guest-search"><input aria-label="Search guests" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search by guest name, phone, email or booking reference"/></div>
   <div className="table-wrap"><table className="data-table"><thead><tr><th>GUEST</th><th>PHONE</th><th>EMAIL</th><th>STAYS</th><th>LAST STAY</th><th>PROFILE</th></tr></thead><tbody>
    {filtered.map(g=><tr key={g.id}><td><strong>{g.fullName}</strong><small>Guest since {new Date(g.createdAt).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})}</small></td><td>{g.phone}</td><td>{g.email||"Not provided"}</td><td>{g._count.bookings}</td><td>{g.bookings[0]?<>{new Date(g.bookings[0].checkIn).toLocaleDateString("en-GB")}<small>{g.bookings[0].bookingCode}</small></>:"—"}</td><td><button type="button" className="table-action" onClick={()=>setSelectedId(selectedId===g.id?"":g.id)}>{selectedId===g.id?"Close profile":"View profile"}</button></td></tr>)}
   </tbody></table></div>
   {!loading&&!filtered.length&&<p className="panel-note">{query?"No guest matches that search.":"No guest records have been created yet. New online and walk-in bookings will appear here."}</p>}
   {loading&&<p className="panel-note">Loading guest records…</p>}
  </section>
  {selected&&<section className="admin-panel module-panel guest-profile">
   <div className="panel-heading"><div><span className="eyebrow">GUEST PROFILE</span><h3>{selected.fullName}</h3><p className="panel-note">Guest record · {selected._count.bookings} reservation{selected._count.bookings===1?"":"s"}</p></div><button type="button" className="secondary-button" onClick={()=>setSelectedId("")}>Close</button></div>
   <div className="guest-contact-grid"><div><span>PHONE NUMBER</span><strong>{selected.phone}</strong></div><div><span>EMAIL ADDRESS</span><strong>{selected.email||"Not provided"}</strong></div><div><span>PROFILE CREATED</span><strong>{new Date(selected.createdAt).toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"})}</strong></div></div>
   <div className="panel-heading guest-history-heading"><div><span className="eyebrow">STAY HISTORY</span><h3>Reservations and visits</h3></div></div>
   <div className="table-wrap"><table className="data-table"><thead><tr><th>REFERENCE</th><th>ROOM</th><th>STAY DATES</th><th>GUESTS</th><th>BOOKING TOTAL</th><th>PAYMENT</th><th>STATUS</th></tr></thead><tbody>
    {selected.bookings.map(b=>{const paid=b.payments.filter(p=>p.status==="VERIFIED").reduce((sum,p)=>sum+Number(p.amount),0);return <tr key={b.id}><td><strong>{b.bookingCode}</strong></td><td>Room {b.room.roomNumber}<small>{b.room.category.name}</small></td><td>{new Date(b.checkIn).toLocaleDateString("en-GB")}<small>to {new Date(b.checkOut).toLocaleDateString("en-GB")}</small></td><td>{b.guests}</td><td>{money(Number(b.totalAmount))}</td><td>{money(paid)} paid<small>{b.payments.map(p=>p.method.replaceAll("_"," ")).join(", ")||"No payment recorded"}</small></td><td><span className={"status-pill "+b.status.toLowerCase()}>{b.status.replaceAll("_"," ")}</span></td></tr>;})}
   </tbody></table></div>
   {selected.bookings.length===0&&<p className="panel-note">No reservations are linked to this guest yet.</p>}
  </section>}
  <p className="panel-note guest-data-note">Guest contact information is retained with booking records. Email sending, automated reminders and Gmail account configuration are not enabled in this update.</p>
 </section></main>;
}
