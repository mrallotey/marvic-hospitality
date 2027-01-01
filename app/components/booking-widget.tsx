"use client";

import { useEffect, useState } from "react";

const MARVIC_ROOM_PHOTO="https://raw.githubusercontent.com/mrallotey/marvic-hospitality/main/room.png";
type RoomCategory={id:string;name:string;description:string|null;nightlyRate:string;bedType:string|null};
type Room={id:string;roomNumber:string;description:string|null;imageUrl:string|null;amenities:string[];nightlyRate:string;status:string;availabilityState:string;nextAvailableDate:string|null;category:RoomCategory};
export function BookingWidget(){
  const [rooms,setRooms]=useState<Room[]>([]);
  const [availableIds,setAvailableIds]=useState<string[]|null>(null);const [availabilitySearched,setAvailabilitySearched]=useState(false);
  const [checkIn,setCheckIn]=useState("");const [checkOut,setCheckOut]=useState("");const [guests,setGuests]=useState("2");
  const [selectedRoomId,setSelectedRoomId]=useState("");
  const [name,setName]=useState("");const [phone,setPhone]=useState("");const [email,setEmail]=useState("");const [reference,setReference]=useState("");const [paymentMethod,setPaymentMethod]=useState("MOBILE_MONEY");
  const [busy,setBusy]=useState(false);const [notice,setNotice]=useState("");const [bookingCode,setBookingCode]=useState("");const [confirmedRoom,setConfirmedRoom]=useState("");
  useEffect(()=>{let active=true;const loadRooms=()=>fetch("/api/rooms",{cache:"no-store"}).then(r=>r.json()).then(d=>{if(active)setRooms(d.rooms||[]);}).catch(()=>{if(active)setNotice("Room details could not be loaded. Please refresh or contact the guesthouse.");});loadRooms();const timer=window.setInterval(loadRooms,10000);const onFocus=()=>{if(document.visibilityState==="visible")loadRooms();};document.addEventListener("visibilitychange",onFocus);return()=>{active=false;window.clearInterval(timer);document.removeEventListener("visibilitychange",onFocus);};},[]);
  useEffect(()=>{if(!availabilitySearched||!checkIn||!checkOut)return;let active=true;const refresh=()=>fetch(`/api/availability?checkIn=${checkIn}&checkOut=${checkOut}`,{cache:"no-store"}).then(r=>r.json()).then(d=>{if(active&&Array.isArray(d.rooms))setAvailableIds(d.rooms.map((r:Room)=>r.id));}).catch(()=>{});const timer=window.setInterval(refresh,10000);const onFocus=()=>{if(document.visibilityState==="visible")refresh();};document.addEventListener("visibilitychange",onFocus);return()=>{active=false;window.clearInterval(timer);document.removeEventListener("visibilitychange",onFocus);};},[checkIn,checkOut,availabilitySearched]);
  const selectedRoom=rooms.find(r=>r.id===selectedRoomId);
  const stayNights=checkIn&&checkOut?Math.max(0,Math.ceil((new Date(checkOut).getTime()-new Date(checkIn).getTime())/86400000)):0;
  const estimatedTotal=selectedRoom?Number(selectedRoom.nightlyRate)*stayNights:0;
  async function search(){
    setNotice("");setBookingCode("");setConfirmedRoom("");setSelectedRoomId("");setAvailableIds(null);setAvailabilitySearched(false);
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
      setBookingCode(data.bookingCode);setConfirmedRoom(data.roomNumber);try{window.localStorage.setItem("marvic:lastBooking",data.bookingCode);}catch{}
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
      <div className="public-room-grid">
        {rooms.map(room=>{
          const available=availableIds?.includes(room.id)??room.availabilityState==="AVAILABLE";
          const unavailable=availableIds!==null?!available:room.availabilityState!=="AVAILABLE";
          const stateLabel=room.availabilityState==="BOOKED"||room.availabilityState==="OCCUPIED"?"Booked":room.availabilityState==="HOUSEKEEPING"?"Housekeeping":room.availabilityState==="OUT_OF_SERVICE"?"Unavailable":"Available";
          return <article className={selectedRoomId===room.id?"public-room-card selected":"public-room-card"} key={room.id}>
            {<img className="public-room-image" src={MARVIC_ROOM_PHOTO} alt={`MARVIC Guesthouse bedroom · Room ${room.roomNumber}`} loading="lazy"/> /* Same authentic bedroom photo is used for Rooms 1–10 until individual room photos are supplied. */}<div className="public-room-placeholder"><span>MARVIC</span><strong>ROOM {room.roomNumber}</strong><small>PHOTOGRAPH COMING SOON</small></div>}
            <div className="public-room-info"><div className="public-room-top"><span>ROOM {room.roomNumber}</span>{availableIds===null?(room.availabilityState==="AVAILABLE"?<small className="room-available">Available</small>:<small className="room-unavailable">{stateLabel}</small>):available?<small className="room-available">Available</small>:<small className="room-unavailable">{stateLabel}</small>}</div>
              <h4>{room.category.name}</h4><p>{room.description||room.category.description||"Room details and approved photographs will be added by the guesthouse."}</p>
              {unavailable&&room.nextAvailableDate&&room.availabilityState!=="HOUSEKEEPING"&&room.availabilityState!=="OUT_OF_SERVICE"&&<p className="room-next-free">Next available: <strong>{new Date(room.nextAvailableDate+"T12:00:00").toLocaleDateString("en-GH",{day:"numeric",month:"long",year:"numeric"})}</strong></p>}
              {room.availabilityState==="HOUSEKEEPING"&&<p className="room-next-free">Currently being prepared for guests.</p>}
              {room.availabilityState==="OUT_OF_SERVICE"&&<p className="room-next-free">Temporarily unavailable. Please contact the guesthouse.</p>}
              {room.amenities?.length>0&&<div className="room-amenities">{room.amenities.map(a=><span key={a}>{a}</span>)}</div>}
              <div className="public-room-bottom"><strong>GHS {room.nightlyRate}<small> / night</small></strong><button type="button" disabled={availableIds===null||unavailable} onClick={()=>{setSelectedRoomId(room.id);setNotice("");}}> {selectedRoomId===room.id?"Selected":"Select room"} <span>↗</span></button></div>
            </div>
          </article>;
        })}
        {!rooms.length&&<p className="booking-hint">Room listings are being prepared. Please contact MARVIC Guesthouse for assistance.</p>}
      </div>
      {selectedRoom&&<div className="selected-room-form">
        <p className="eyebrow">YOUR SELECTED ROOM</p><h3>Room {selectedRoom.roomNumber} · GHS {selectedRoom.nightlyRate} per night</h3><div className="booking-summary"><span>{checkIn} → {checkOut}</span><span>{stayNights} night{stayNights===1?"":"s"} · {guests} guest{guests==="1"?"":"s"}</span><strong>Estimated total: GHS {estimatedTotal.toFixed(2)}</strong></div>
        <div className="guest-fields"><label>FULL NAME<input value={name} onChange={e=>setName(e.target.value)} placeholder="Your full name" autoComplete="name"/></label><label>PHONE NUMBER<input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="Mobile number" inputMode="tel" autoComplete="tel"/></label><label>EMAIL (OPTIONAL)<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email address" autoComplete="email"/></label><label>PAYMENT METHOD<select value={paymentMethod} onChange={e=>setPaymentMethod(e.target.value)}><option value="MOBILE_MONEY">Mobile Money</option><option value="CASH">Cash at the guesthouse</option></select></label>{paymentMethod==="MOBILE_MONEY"&&<label>MOMO REFERENCE (IF PAID)<input value={reference} onChange={e=>setReference(e.target.value)} placeholder="Payment reference"/></label>}</div>
        <button className="reserve-submit" disabled={busy} onClick={reserve}>{busy?"Submitting…":"Continue with this room"} <span>↗</span></button>
        <p className="booking-hint">Mobile Money requests create a 15-minute room hold. Cash bookings remain pending until front-desk staff receive and record the cash payment.</p>
      </div>}
    </div>
    {notice&&<p className="booking-message" role="status">{notice}</p>}
    {bookingCode&&<p className="booking-code">ROOM {confirmedRoom} · BOOKING REFERENCE <strong>{bookingCode}</strong></p>}
  </section>;
}
