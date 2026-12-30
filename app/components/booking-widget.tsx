"use client";

import { useState } from "react";

type Category={id:string;name:string;description:string|null;nightlyRate:string;availableRooms:number};
export function BookingWidget(){
  const [checkIn,setCheckIn]=useState("");const [checkOut,setCheckOut]=useState("");const [guests,setGuests]=useState("2");
  const [categories,setCategories]=useState<Category[]>([]);const [category,setCategory]=useState("");const [searched,setSearched]=useState(false);
  const [name,setName]=useState("");const [phone,setPhone]=useState("");const [email,setEmail]=useState("");const [reference,setReference]=useState("");
  const [busy,setBusy]=useState(false);const [notice,setNotice]=useState("");const [bookingCode,setBookingCode]=useState("");
  async function search(){
    setNotice("");setBookingCode("");setSearched(true);setCategories([]);setCategory("");
    if(!checkIn||!checkOut||new Date(checkOut)<=new Date(checkIn)){setNotice("Choose a valid arrival and departure date.");return;}
    try{const res=await fetch(`/api/availability?checkIn=${checkIn}&checkOut=${checkOut}`,{cache:"no-store"});const data=await res.json();if(!res.ok)throw new Error(data.error||"Could not check availability.");setCategories(data.categories||[]);if(!data.categories?.length)setNotice("No bookable room categories are configured yet. Please contact the guesthouse to enquire.");}
    catch(e){setNotice(e instanceof Error?e.message:"Availability could not be checked.");}
  }
  async function reserve(){
    if(!category||!name.trim()||!phone.trim()){setNotice("Enter your name and phone number, then choose a room category.");return;}
    setBusy(true);setNotice("");
    try{const res=await fetch("/api/reservations",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({fullName:name,phone,email,roomCategoryId:category,checkIn,checkOut,guests:Number(guests),momoReference:reference})});const data=await res.json();if(!res.ok)throw new Error(data.error||"Reservation request failed.");setBookingCode(data.bookingCode);setNotice(data.message+" Your booking code is "+data.bookingCode+". Amount due: GHS "+data.totalAmount+".");}
    catch(e){setNotice(e instanceof Error?e.message:"Reservation request failed.");}
    finally{setBusy(false);}
  }
  return <section className="booking-wrap" id="reserve">
    <div className="booking-heading"><span>MAKE IT YOURS</span><strong>Find your stay</strong></div>
    <div className="booking-fields">
      <label>ARRIVAL<input type="date" value={checkIn} min={new Date().toISOString().slice(0,10)} onChange={e=>setCheckIn(e.target.value)}/></label>
      <label>DEPARTURE<input type="date" value={checkOut} min={checkIn||new Date().toISOString().slice(0,10)} onChange={e=>setCheckOut(e.target.value)}/></label>
      <label>GUESTS<select value={guests} onChange={e=>setGuests(e.target.value)}><option value="1">1 guest</option><option value="2">2 guests</option><option value="3">3 guests</option><option value="4">4 guests</option></select></label>
      <button onClick={search}>Check availability <span>↗</span></button>
    </div>
    {searched&&categories.length>0&&<div className="booking-details">
      <p className="eyebrow">AVAILABLE ROOM CATEGORIES</p>
      <div className="category-options">{categories.map(c=><button type="button" key={c.id} className={category===c.id?"category-option chosen":"category-option"} onClick={()=>setCategory(c.id)}><span>{c.name}</span><strong>GHS {c.nightlyRate}<small> / night</small></strong><small>{c.availableRooms} available</small></button>)}</div>
      <div className="guest-fields"><label>FULL NAME<input value={name} onChange={e=>setName(e.target.value)} placeholder="Your full name"/></label><label>PHONE NUMBER<input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="Mobile number" inputMode="tel"/></label><label>EMAIL (OPTIONAL)<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email address"/></label><label>MOMO REFERENCE (IF PAID)<input value={reference} onChange={e=>setReference(e.target.value)} placeholder="Payment reference"/></label></div>
      <button className="reserve-submit" disabled={busy} onClick={reserve}>{busy?"Submitting…":"Request reservation"} <span>↗</span></button>
      <p className="booking-hint">A room is held temporarily while the guesthouse verifies payment. Your reservation is not confirmed until staff approve the payment.</p>
    </div>}
    {notice&&<p className="booking-message" role="status">{notice}</p>}
    {bookingCode&&<p className="booking-code">YOUR BOOKING REFERENCE <strong>{bookingCode}</strong></p>}
  </section>;
}
