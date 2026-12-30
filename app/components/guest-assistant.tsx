"use client";

import { useState } from "react";

type Message={from:"guest"|"marvic";text:string};
const whatsapp="https://wa.me/233552720255?text=Hello%20MARVIC%20Guesthouse%2C%20I%27d%20like%20some%20help%20with%20a%20room.";

function answerFor(question:string){
  const q=question.toLowerCase();
  if(/price|cost|rate|how much|200|250/.test(q)) return "Our Standard single-bed rooms are GHS 200 per night. Our Premium double-bed rooms are GHS 250 per night. You can view all 10 rooms on the Rooms & Rates section.";
  if(/single|one bed|standard/.test(q)) return "Our Standard rooms have a single bed and cost GHS 200 per night. There are five rooms in this category.";
  if(/double|two bed|premium/.test(q)) return "Our Premium rooms have a double bed and cost GHS 250 per night. There are five rooms in this category.";
  if(/available|availability|vacan|book|reserve|reservation|date/.test(q)) return "I can take you to the booking area. Choose your arrival and departure dates, tap Check availability, then select an available room. Staff will follow up to verify payment and confirm your reservation.";
  if(/where|location|address|direction|find you|map/.test(q)) return "MARVIC Guesthouse is at Hotel Junction, Gbetsile, Samko, Greater Accra, Ghana. Use the Get directions link in the Contact section for a map.";
  if(/phone|call|contact|whatsapp|number|email|message/.test(q)) return "You can call 055 272 0044 or 055 272 0255, email marvicguesthouse@gmail.com, or message us on WhatsApp at 055 272 0255.";
  if(/payment|momo|mobile money|pay/.test(q)) return "After you submit a reservation request, the guesthouse team will provide or confirm the payment instructions. A booking is confirmed only after staff verify payment.";
  if(/hello|hi|hey|good morning|good afternoon|good evening/.test(q)) return "Hello and welcome! I can help with room prices, bed types, directions and how to request a reservation. What would you like to know?";
  return "I can help with room prices, single or double beds, directions, payment questions and how to request a booking. For anything else, message our team on WhatsApp.";
}

export function GuestAssistant(){
  const [open,setOpen]=useState(false);
  const [draft,setDraft]=useState("");
  const [messages,setMessages]=useState<Message[]>([{from:"marvic",text:"Welcome to MARVIC Guesthouse. I can help you find a room, check prices or get in touch with our team. What can I help you with?"}]);
  function send(value=draft){
    const clean=value.trim();if(!clean)return;
    setMessages(current=>[...current,{from:"guest",text:clean},{from:"marvic",text:answerFor(clean)}]);
    setDraft("");
  }
  return <div className="marvic-assistant">
    {open&&<section className="marvic-chat-panel" aria-label="MARVIC guest assistant">
      <header className="marvic-chat-head">
        <span className="marvic-chat-mark">M</span>
        <div><strong>MARVIC Guest Assistant</strong><small>Help with your stay</small></div>
        <button type="button" aria-label="Close chat" onClick={()=>setOpen(false)}>×</button>
      </header>
      <div className="marvic-chat-messages" aria-live="polite">
        {messages.map((message,index)=><div key={index} className={message.from==="guest"?"marvic-chat-message guest":"marvic-chat-message assistant"}>{message.text}</div>)}
      </div>
      <div className="marvic-chat-shortcuts">
        <button type="button" onClick={()=>send("What are your room prices?")}>Room prices</button>
        <button type="button" onClick={()=>{setOpen(false);document.getElementById("reserve")?.scrollIntoView({behavior:"smooth"});}}>Check availability</button>
        <a href={whatsapp} target="_blank" rel="noreferrer">WhatsApp us ↗</a>
      </div>
      <form className="marvic-chat-compose" onSubmit={event=>{event.preventDefault();send();}}>
        <input value={draft} onChange={event=>setDraft(event.target.value)} placeholder="Ask us something…" aria-label="Type your question"/>
        <button type="submit" disabled={!draft.trim()} aria-label="Send message">↗</button>
      </form>
      <p className="marvic-chat-note">For confirmed bookings, our team will verify your request and payment.</p>
    </section>}
    <button type="button" className="marvic-chat-launch" aria-expanded={open} onClick={()=>setOpen(value=>!value)}>
      <span className="marvic-chat-launch-icon">{open?"×":"✳"}</span><span>{open?"Close":"Need help?"}</span>
    </button>
  </div>;
}
