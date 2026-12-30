"use client";
import {useEffect,useState} from "react";

type Booking={
  bookingCode:string;status:string;checkIn:string;checkOut:string;guests:number;
  roomNumber:string;roomCategory:string;totalAmount:string;currency:string;
  holdExpiresAt:string|null;payments:{amount:string;status:string;method:string;createdAt:string}[];
};
const labels:Record<string,string>={
  PENDING_PAYMENT:"Awaiting payment",
  CONFIRMED:"Confirmed",
  CHECKED_IN:"Checked in",
  CHECKED_OUT:"Checked out",
  CANCELLED:"Cancelled",
  EXPIRED:"Room hold expired"
};
const explanations:Record<string,string>={
  PENDING_PAYMENT:"Your reservation request has been received. Please contact the guesthouse for payment instructions. Your room is held temporarily while payment is pending.",
  CONFIRMED:"Your payment has been verified and your reservation is confirmed. We look forward to welcoming you.",
  CHECKED_IN:"Welcome to MARVIC Guesthouse. Your stay is in progress.",
  CHECKED_OUT:"Your stay has been completed. Thank you for choosing MARVIC Guesthouse.",
  CANCELLED:"This reservation has been cancelled. Please contact the guesthouse if you need assistance.",
  EXPIRED:"The temporary room hold has expired. Please contact the guesthouse to check availability before making another payment."
};
export function BookingLookup(){
  const [reference,setReference]=useState("");
  const [phone,setPhone]=useState("");
  const [booking,setBooking]=useState<Booking|null>(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  useEffect(()=>{try{setReference(window.localStorage.getItem("marvic:lastBooking")||"");}catch{}},[]);
  async function lookup(e:React.FormEvent){
    e.preventDefault();setBusy(true);setError("");setBooking(null);
    try{
      const params=new URLSearchParams({reference:reference.trim().toUpperCase(),phone:phone.trim()});
      const response=await fetch("/api/booking-status?"+params.toString(),{cache:"no-store"});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Booking details could not be retrieved.");
      setBooking(data.booking);
    }catch(err){setError(err instanceof Error?err.message:"Booking details could not be retrieved.");}
    finally{setBusy(false);}
  }
  const status=booking?.status||"";
  return <section className="marvic-booking-lookup" id="my-booking">
    <div className="lookup-heading"><p className="eyebrow">ALREADY MADE A RESERVATION?</p><h3>Check your booking.</h3><p>Enter your booking reference and the phone number used when you reserved your room.</p></div>
    <form className="lookup-form" onSubmit={lookup}>
      <label>BOOKING REFERENCE<input value={reference} onChange={e=>setReference(e.target.value.toUpperCase())} placeholder="MV-XXXXXXXX" autoComplete="off" required/></label>
      <label>BOOKING PHONE NUMBER<input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="Phone number used to book" inputMode="tel" autoComplete="tel" required/></label>
      <button type="submit" disabled={busy}>{busy?"Checking…":"Check booking"} <span>↗</span></button>
    </form>
    {error&&<p className="lookup-error" role="alert">{error}</p>}
    {booking&&<div className="lookup-result" aria-live="polite">
      <div className="lookup-result-top"><div><span className="eyebrow">RESERVATION · {booking.bookingCode}</span><h4>Room {booking.roomNumber} · {booking.roomCategory}</h4></div><span className={"lookup-status "+status.toLowerCase()}>{labels[status]||status.replaceAll("_"," ")}</span></div>
      <p className="lookup-explanation">{explanations[status]||"Please contact the guesthouse for an update on your reservation."}</p>
      <div className="lookup-facts"><div><span>ARRIVAL</span><strong>{new Date(booking.checkIn).toLocaleDateString()}</strong></div><div><span>DEPARTURE</span><strong>{new Date(booking.checkOut).toLocaleDateString()}</strong></div><div><span>GUESTS</span><strong>{booking.guests}</strong></div><div><span>BOOKING TOTAL</span><strong>GHS {booking.totalAmount}</strong></div></div>
      <div className="lookup-payment"><span>PAYMENT STATUS</span><strong>{booking.payments.some(p=>p.status==="VERIFIED")?"Payment verified":booking.payments.some(p=>p.status==="PENDING")?"Awaiting verification":"No verified payment recorded"}</strong></div>
      <p className="lookup-contact">Need help? Call 055 272 0044 or WhatsApp 055 272 0255.</p>
    </div>}
  </section>;
}
