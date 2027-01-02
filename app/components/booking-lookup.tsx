"use client";
import {useEffect,useState} from "react";
import {ReceiptPrinter} from "@/components/ui/receipt-printer";

type Booking={
  bookingCode:string;status:string;checkIn:string;checkOut:string;guests:number;
  guestName:string;guestPhone:string;guestEmail:string|null;roomNumber:string;roomCategory:string;
  nightlyRate:string;totalAmount:string;paidAmount:string;paymentMethod:string;paymentReference:string|null;
  paymentVerifiedAt:string|null;currency:string;holdExpiresAt:string|null;
  payments:{amount:string;status:string;method:string;reference:string|null;verifiedAt:string|null;createdAt:string}[];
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
  CONFIRMED:"Your payment has been verified and your reservation is confirmed. Your official booking receipt is ready below.",
  CHECKED_IN:"Welcome to MARVIC Guesthouse. Your stay is in progress.",
  CHECKED_OUT:"Your stay has been completed. Thank you for choosing MARVIC Guesthouse.",
  CANCELLED:"This reservation has been cancelled. Please contact the guesthouse if you need assistance.",
  EXPIRED:"The temporary room hold has expired. Please contact the guesthouse to check availability before making another payment."
};
const dateLabel=(value:string)=>new Date(value).toLocaleDateString("en-GH",{day:"2-digit",month:"short",year:"numeric"});
export function BookingLookup(){
  const [reference,setReference]=useState("");
  const [phone,setPhone]=useState("");
  const [booking,setBooking]=useState<Booking|null>(null);
  const [matches,setMatches]=useState<Booking[]>([]);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  useEffect(()=>{try{setReference(window.localStorage.getItem("marvic:lastBooking")||"");}catch{}},[]);
  async function lookup(e:React.FormEvent){
    e.preventDefault();setBusy(true);setError("");setBooking(null);setMatches([]);
    if(!reference.trim()&&!phone.trim()){setError("Enter your booking reference or contact number.");setBusy(false);return;}
    try{
      const params=new URLSearchParams({reference:reference.trim().toUpperCase(),phone:phone.trim()});
      const response=await fetch("/api/booking-status?"+params.toString(),{cache:"no-store"});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Booking details could not be retrieved.");
      const found:Booking[]=data.bookings|| (data.booking?[data.booking]:[]);
      setMatches(found);
      if(found.length===1)setBooking(found[0]);
    }catch(err){setError(err instanceof Error?err.message:"Booking details could not be retrieved.");}
    finally{setBusy(false);}
  }
  const status=booking?.status||"";
  const paymentVerified=!!booking&&booking.payments.some(p=>p.status==="VERIFIED");
  const receiptEligible=!!booking&&["CONFIRMED","CHECKED_IN","CHECKED_OUT"].includes(status)&&paymentVerified;
  const nights=booking?Math.max(1,Math.round((new Date(booking.checkOut).getTime()-new Date(booking.checkIn).getTime())/86400000)):0;
  return <section className="marvic-booking-lookup" id="my-booking">
    <div className="lookup-heading"><p className="eyebrow">ALREADY MADE A RESERVATION?</p><h3>Check your booking.</h3><p>Search with your booking reference or the contact number used when you reserved your room. You can enter either one.</p></div>
    <form className="lookup-form" onSubmit={lookup}>
      <label>BOOKING REFERENCE<input value={reference} onChange={e=>setReference(e.target.value.toUpperCase())} placeholder="MV-XXXXXXXX" autoComplete="off"/></label>
      <label>BOOKING PHONE NUMBER<input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="Phone number used to book" inputMode="tel" autoComplete="tel"/></label>
      <button type="submit" disabled={busy}>{busy?"Checking…":"Check booking"} <span>↗</span></button>
    </form>
    {error&&<p className="lookup-error" role="alert">{error}</p>}
    {matches.length>1&&<div className="lookup-matches"><p>We found {matches.length} bookings for this number. Select the booking you want to view.</p>{matches.map(item=><button type="button" key={item.bookingCode} onClick={()=>setBooking(item)}>{item.bookingCode} · {item.roomCategory} · {dateLabel(item.checkIn)} – {dateLabel(item.checkOut)} <span>{labels[item.status]||item.status}</span></button>)}</div>}
    {booking&&<div className="lookup-result" aria-live="polite">
      <div className="lookup-result-top"><div><span className="eyebrow">RESERVATION · {booking.bookingCode}</span><h4>{receiptEligible?"Room "+booking.roomNumber+" · ":""}{booking.roomCategory}</h4></div><span className={"lookup-status "+status.toLowerCase()}>{labels[status]||status.replaceAll("_"," ")}</span></div>
      <p className="lookup-explanation">{explanations[status]||"Please contact the guesthouse for an update on your reservation."}</p>
      <div className="lookup-facts"><div><span>ARRIVAL</span><strong>{dateLabel(booking.checkIn)}</strong></div><div><span>DEPARTURE</span><strong>{dateLabel(booking.checkOut)}</strong></div><div><span>GUESTS</span><strong>{booking.guests}</strong></div><div><span>BOOKING TOTAL</span><strong>GHS {booking.totalAmount}</strong></div></div>
      <div className="lookup-payment"><span>PAYMENT STATUS</span><strong>{paymentVerified?"Payment verified":booking.payments.some(p=>p.status==="PENDING")?"Awaiting verification":"No verified payment recorded"}</strong></div>
      <p className="lookup-contact">Need help? Call 055 272 0044 or WhatsApp 055 272 0255.</p>
    </div>}
    {receiptEligible&&booking&&<div className="marvic-confirmed-receipt">
      <div className="marvic-confirmed-receipt-heading"><p className="eyebrow">YOUR RESERVATION IS SECURED</p><h4>Your MARVIC receipt.</h4><p>Your payment has been verified by the guesthouse. Your booking confirmation is ready to print.</p></div>
      <ReceiptPrinter
        store="MARVIC GUESTHOUSE"
        address="Hotel Junction, Gbetsile, Samko, Greater Accra, Ghana"
        date={new Date(booking.paymentVerifiedAt||Date.now()).toLocaleString("en-GH",{dateStyle:"medium",timeStyle:"short"})}
        orderNumber={booking.bookingCode}
        guestName={booking.guestName}
        guestPhone={booking.guestPhone}
        room={`Room ${booking.roomNumber} · ${booking.roomCategory}`}
        checkIn={dateLabel(booking.checkIn)}
        checkOut={dateLabel(booking.checkOut)}
        nights={nights}
        guests={booking.guests}
        nightlyRate={Number(booking.nightlyRate)}
        totalAmount={Number(booking.totalAmount)}
        amountPaid={Number(booking.paidAmount)}
        paymentMethod={booking.paymentMethod}
        paymentReference={booking.paymentReference}
        currency="GHS"
      />
    </div>}
  </section>;
}
