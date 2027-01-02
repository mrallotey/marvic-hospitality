"use client";

import { useEffect, useState } from "react";

type RoomCategory={id:string;name:string;description:string|null;nightlyRate:string;bedType:string|null};
type Room={id:string;description:string|null;imageUrl:string|null;amenities:string[];nightlyRate:string;status:string;availabilityState:string;nextAvailableDate:string|null;category:RoomCategory};
export function BookingWidget(){
  const [rooms,setRooms]=useState<Room[]>([]);
  const [availableIds,setAvailableIds]=useState<string[]|null>(null);const [availabilitySearched,setAvailabilitySearched]=useState(false);
  const [checkIn,setCheckIn]=useState("");const [checkOut,setCheckOut]=useState("");const [guests,setGuests]=useState("2");
  const [selectedRoomId,setSelectedRoomId]=useState("");
  const [name,setName]=useState("");const [phone,setPhone]=useState("");const [email,setEmail]=useState("");const [reference,setReference]=useState("");const [paymentMethod,setPaymentMethod]=useState("MOBILE_MONEY");
  const [busy,setBusy]=useState(false);const [notice,setNotice]=useState("");const [bookingCode,setBookingCode]=useState("");
  useEffect(()=>{let active=true;const loadRooms=()=>fetch("/api/rooms",{cache:"no-store"}).then(r=>r.json()).then(d=>{if(active)setRooms(d.rooms||[]);}).catch(()=>{if(active)setNotice("Room details could not be loaded. Please refresh or contact the guesthouse.");});loadRooms();const timer=window.setInterval(loadRooms,10000);const onFocus=()=>{if(document.visibilityState==="visible")loadRooms();};document.addEventListener("visibilitychange",onFocus);return()=>{active=false;window.clearInterval(timer);document.removeEventListener("visibilitychange",onFocus);};},[]);
  useEffect(()=>{if(!availabilitySearched||!checkIn||!checkOut)return;let active=true;const refresh=()=>fetch(`/api/availability?checkIn=${checkIn}&checkOut=${checkOut}`,{cache:"no-store"}).then(r=>r.json()).then(d=>{if(active&&Array.isArray(d.rooms))setAvailableIds(d.rooms.map((r:Room)=>r.id));}).catch(()=>{});const timer=window.setInterval(refresh,10000);const onFocus=()=>{if(document.visibilityState==="visible")refresh();};document.addEventListener("visibilitychange",onFocus);return()=>{active=false;window.clearInterval(timer);document.removeEventListener("visibilitychange",onFocus);};},[checkIn,checkOut,availabilitySearched]);
  const selectedRoom=rooms.find(r=>r.id===selectedRoomId);
  const categories=Array.from(rooms.reduce((map,room)=>{const current=map.get(room.category.id)||{category:room.category,rooms:[] as Room[]};current.rooms.push(room);map.set(room.category.id,current);return map;},new Map<string,{category:RoomCategory;rooms:Room[]}>()).values());
  const stayNights=checkIn&&checkOut?Math.max(0,Math.ceil((new Date(checkOut).getTime()-new Date(checkIn).getTime())/86400000)):0;
  const estimatedTotal=selectedRoom?Number(selectedRoom.nightlyRate)*stayNights:0;
  async function search(){
    setNotice("");setBookingCode("");setSelectedRoomId("");setAvailableIds(null);setAvailabilitySearched(false);
    if(!checkIn||!checkOut||new Date(checkOut)<=new Date(checkIn)){setNotice("Choose a valid arrival and departure date.");return;}
    try{
      const res=await fetch(`/api/availability?checkIn=${checkIn}&checkOut=${checkOut}`,{cache:"no-store"});
      const data=await res.json();if(!res.ok)throw new Error(data.error||"Could not check availability.");
      const available:Room[]=data.rooms||[];setAvailableIds(available.map(r=>r.id));setAvailabilitySearched(true);
      if(!available.length)setNotice("There are no rooms available for those dates. Please choose different dates or contact the guesthouse.");
    }catch(e){setNotice(e instanceof Error?e.message:"Availability could not be checked.");}
  }
  async function reserve(){
    if(!selectedRoomId||!name.trim()||!phone.trim()){setNotice("Enter your full name and phone number to continue.");return;}
    setBusy(true);setNotice("");
    try{
      const res=await fetch("/api/reservations",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({fullName:name,phone,email,roomId:selectedRoomId,checkIn,checkOut,guests:Number(guests),paymentMethod,momoReference:reference})});
      const data=await res.json();if(!res.ok)throw new Error(data.error||"Reservation request failed.");
      setBookingCode(data.bookingCode);try{window.localStorage.setItem("marvic:lastBooking",data.bookingCode);}catch{}
      setAvailableIds(current=>current?.filter(id=>id!==selectedRoomId)??current);
      setNotice(data.message+" Booking reference: "+data.bookingCode+". Amount due: GHS "+data.totalAmount+".");
      setSelectedRoomId("");
    }catch(e){setNotice(e instanceof Error?e.message:"Reservation request failed.");}
    finally{setBusy(false);}
  }
  return <section className="booking-wrap" id="reserve">
    <div className="booking-heading"><span>MAKE IT YOURS</span><strong>Find your stay</strong></div>
    <div className="booking-fields">
      <label>ARRIVAL<input type="date" value={checkIn} min={new Date().toISOString().slice(0,10)} onChange={e=>{setCheckIn(e.target.value);setAvailableIds(null);setSelectedRoomId("");}}/></label>
      <label>DEPARTURE<input type="date" value={checkOut} min={checkIn||new Date().toISOString().slice(0,10)} onChange={e=>{setCheckOut(e.target.value);setAvailableIds(null);setSelectedRoomId("");}}/></label>
      <label>GUESTS<select value={guests} onChange={e=>setGuests(e.target.value)}><option value="1">1 guest</option><option value="2">2 guests</option><option value="3">3 guests</option><option value="4">4 guests</option></select></label>
      <button onClick={search}>Check availability <span>↗</span></button>
    </div>
    <div className="booking-details room-catalogue">
      <div className="room-catalogue-heading"><div><p className="eyebrow">THE MARVIC ROOMS</p><h3>Choose your room</h3></div><span>{rooms.length} rooms</span></div>
      <div className="public-room-grid public-room-list">
        {categories.map(({category,rooms:categoryRooms})=>{
          const availableRooms=availableIds===null?[]:categoryRooms.filter(room=>availableIds.includes(room.id));
          const availableCount=availableRooms.length;
          const rate=categoryRooms[0]?.nightlyRate||category.nightlyRate;
          const selected=!!selectedRoom&&selectedRoom.category.id===category.id;
          return <article className={selected?"public-room-card public-room-row selected":"public-room-card public-room-row"} key={category.id}>
            <div className="public-room-info">
              <div className="public-room-top"><span>{category.name}</span><small className={availableIds===null?"room-unavailable":availableCount>0?"room-available":"room-unavailable"}>{availableIds===null?"Check dates for availability":availableCount>0?availableCount+" available":"Unavailable for these dates"}</small></div>
              {category.description&&<p>{category.description}</p>}
              {category.bedType&&<p className="room-next-free">{category.bedType}</p>}
            </div>
            <div className="public-room-bottom"><strong>GHS {rate}<small> / night</small></strong><button type="button" disabled={availableIds===null||availableCount===0} onClick={()=>{setSelectedRoomId(availableRooms[0].id);setNotice("");}}> {selected?"Selected":"Choose room type"} <span>↗</span></button></div>
          </article>;
        })}
        {!categories.length&&<p className="booking-hint">Room availability is being prepared. Please contact MARVIC Guesthouse for assistance.</p>}
      </div>
      {selectedRoom&&<div className="selected-room-form">
        <p className="eyebrow">YOUR SELECTED ROOM TYPE</p><h3>{selectedRoom.category.name} · GHS {selectedRoom.nightlyRate} per night</h3><div className="booking-summary"><span>{checkIn} → {checkOut}</span><span>{stayNights} night{stayNights===1?"":"s"} · {guests} guest{guests==="1"?"":"s"}</span><strong>Estimated total: GHS {estimatedTotal.toFixed(2)}</strong></div>
        <div className="guest-fields"><label>FULL NAME<input value={name} onChange={e=>setName(e.target.value)} placeholder="Your full name" autoComplete="name"/></label><label>PHONE NUMBER<input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="Mobile number" inputMode="tel" autoComplete="tel"/></label><label>EMAIL (OPTIONAL)<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email address" autoComplete="email"/></label><label>PAYMENT METHOD<select value={paymentMethod} onChange={e=>setPaymentMethod(e.target.value)}><option value="MOBILE_MONEY">Mobile Money</option><option value="CASH">Cash at the guesthouse</option></select></label>{paymentMethod==="MOBILE_MONEY"&&<label>MOMO REFERENCE (IF PAID)<input value={reference} onChange={e=>setReference(e.target.value)} placeholder="Payment reference"/></label>}</div>
        <button className="reserve-submit" disabled={busy} onClick={reserve}>{busy?"Submitting…":"Continue with this room"} <span>↗</span></button>
        <p className="booking-hint">Mobile Money requests create a 15-minute room hold. Cash bookings remain pending until front-desk staff receive and record the cash payment.</p>
      </div>}
    </div>
    {notice&&<p className="booking-message" role="status">{notice}</p>}
    {bookingCode&&<p className="booking-code">BOOKING REFERENCE <strong>{bookingCode}</strong></p>}
  </section>;
}
