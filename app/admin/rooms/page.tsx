"use client";
import {AdminSidebar} from "../../components/admin-sidebar";
import {useEffect,useState} from "react";
import {ThemeToggle} from "../../components/theme-toggle";
type Category={id:string;name:string;nightlyRate:string;bedType?:string|null;description?:string|null};
type Room={id:string;roomNumber:string;status:string;nightlyRate?:string|null;description?:string|null;imageUrl?:string|null;amenities?:string[];category:Category};
export default function RoomsPage(){
 const [categories,setCategories]=useState<Category[]>([]);const [rooms,setRooms]=useState<Room[]>([]);const [name,setName]=useState("");const [rate,setRate]=useState("200");const [bed,setBed]=useState("");const [room,setRoom]=useState("");const [cat,setCat]=useState("");const [message,setMessage]=useState("");
 async function load(){const r=await fetch("/api/admin/rooms",{cache:"no-store"});if(r.ok){const d=await r.json();setCategories(d.categories);setRooms(d.rooms);}}
 useEffect(()=>{load();},[]);
 async function patch(body:object){const r=await fetch("/api/admin/rooms",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const d=await r.json();setMessage(r.ok?"Room setup updated.":d.error||"Could not update.");if(r.ok)load();}
 async function save(body:object){setMessage("");const r=await fetch("/api/admin/rooms",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const d=await r.json();if(!r.ok){setMessage(d.error||"Could not save.");return;}setMessage("Saved successfully.");await load();}
 return <main className="admin-shell"><AdminSidebar active="rooms"/><section className="admin-main">
  <header className="admin-topbar"><div><span className="eyebrow">PROPERTY CONFIGURATION</span><h1>Rooms & rates</h1></div><ThemeToggle/></header>
  <p className="module-intro">All ten room records are created. Edit each room's public description, photograph URL, amenities and rate category here. Changes appear on the guest booking page.</p>
  <section className="admin-panel module-panel"><div className="panel-heading"><div><span className="eyebrow">PROPERTY INVENTORY</span><h3>{rooms.length} of 10 rooms configured</h3></div><span className="status-pill verified">10 ROOM PLAN</span></div>
   <div className="room-admin-grid">{rooms.map(r=><article className="room-admin-item room-editor" key={r.id}>
    {r.imageUrl?<img className="room-admin-image" src={r.imageUrl} alt={`Room ${r.roomNumber}`}/>:<div className="room-admin-placeholder">ROOM {r.roomNumber}<small>PHOTO NOT ADDED</small></div>}
    <strong>Room {r.roomNumber}</strong><span>{r.category.name}</span><small>GHS {r.nightlyRate||r.category.nightlyRate} per night · {r.status}</small>
    <label>Nightly price (GHS)<input type="number" min="1" step="1" defaultValue={r.nightlyRate||r.category.nightlyRate} onBlur={e=>{if(Number(e.target.value)!==Number(r.nightlyRate||r.category.nightlyRate))patch({action:"updateRoom",id:r.id,nightlyRate:Number(e.target.value)});}}/></label>
    <label>Rate category<select value={r.category.id} onChange={e=>patch({action:"updateRoom",id:r.id,categoryId:e.target.value})}>{categories.map(c=><option key={c.id} value={c.id}>{c.name} · GHS {c.nightlyRate}</option>)}</select></label>
    <label>Public room description<textarea defaultValue={r.description||""} placeholder="Describe the room for guests…" onBlur={e=>{if(e.target.value!==(r.description||""))patch({action:"updateRoom",id:r.id,description:e.target.value});}}/></label>
    <label>Photograph URL<input type="url" defaultValue={r.imageUrl||""} placeholder="https://…" onBlur={e=>{if(e.target.value!==(r.imageUrl||""))patch({action:"updateRoom",id:r.id,imageUrl:e.target.value});}}/></label>
    <label>Amenities (comma separated)<input defaultValue={(r.amenities||[]).join(", ")} placeholder="Wi-Fi, air conditioning…" onBlur={e=>{const a=e.target.value.split(",").map(v=>v.trim()).filter(Boolean);if(a.join("|")!==(r.amenities||[]).join("|"))patch({action:"updateRoom",id:r.id,amenities:a});}}/></label>
    <label>Room status<select value={r.status} onChange={e=>patch({action:"updateRoom",id:r.id,status:e.target.value})}><option value="AVAILABLE">Available</option><option value="OCCUPIED">Occupied</option><option value="CLEANING">Cleaning</option><option value="MAINTENANCE">Maintenance</option><option value="OUT_OF_SERVICE">Out of service</option></select></label>
   </article>)}</div>
  </section>
  <div className="module-forms room-category-forms">
   <form className="module-form" onSubmit={e=>{e.preventDefault();save({action:"category",name,nightlyRate:Number(rate),bedType:bed||undefined});}}>
    <span className="eyebrow">ROOM CATEGORIES</span><h2>Add a category</h2><label>Category name<input value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. New room type" required/></label><label>Nightly rate (GHS)<select value={rate} onChange={e=>setRate(e.target.value)}><option value="200">200</option><option value="250">250</option></select></label><label>Bed type (optional)<input value={bed} onChange={e=>setBed(e.target.value)} placeholder="Add when confirmed"/></label><button className="module-submit">Save category</button>
   </form>
   <form className="module-form" onSubmit={e=>{e.preventDefault();save({action:"room",roomNumber:room,categoryId:cat});}}>
    <span className="eyebrow">PROPERTY INVENTORY</span><h2>Add another room</h2><label>Room number<input value={room} onChange={e=>setRoom(e.target.value)} placeholder="Room number" required/></label><label>Rate category<select value={cat} onChange={e=>setCat(e.target.value)} required><option value="">Select category</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name} · GHS {c.nightlyRate}</option>)}</select></label><button className="module-submit" disabled={!categories.length}>Add room</button>
   </form>
  </div>
  {message&&<p className="module-message" role="status">{message}</p>}
  <section className="admin-panel module-panel"><div className="panel-heading"><div><span className="eyebrow">CATEGORY DEFAULTS</span><h3>Default rates for new rooms</h3><p className="panel-note">Each room has its own editable nightly price above. These category rates are only defaults for rooms added later.</p></div></div><div className="category-rate-list">{categories.map(c=><label key={c.id}>{c.name}<input type="number" min="1" step="1" defaultValue={c.nightlyRate} onBlur={e=>{if(Number(e.target.value)!==Number(c.nightlyRate))patch({action:"updateCategory",id:c.id,nightlyRate:Number(e.target.value)});}}/></label>)}</div></section>
 </section></main>;
}
