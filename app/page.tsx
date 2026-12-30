"use client";

import { useState } from "react";
import { ThemeToggle } from "./components/theme-toggle";

export default function Home() {
  const [arrival, setArrival] = useState("");
  const [departure, setDeparture] = useState("");
  const [guests, setGuests] = useState("2");
  const [message, setMessage] = useState("");
  function searchAvailability() {
    if (!arrival || !departure) {
      setMessage("Choose your arrival and departure dates to continue.");
      return;
    }
    if (new Date(departure) <= new Date(arrival)) {
      setMessage("Departure must be after arrival.");
      return;
    }
    setMessage("Online reservations are being prepared. Please contact the guesthouse to confirm current availability.");
  }
  return <main className="site-shell">
    <header className="site-header">
      <a className="brand" href="/" aria-label="MARVIC Guesthouse home"><span className="brand-mark">M</span><span><strong>MARVIC</strong><small>GUESTHOUSE · GHANA</small></span></a>
      <nav className="main-nav"><a href="#stay">The stay</a><a href="#experience">Experience</a><a href="#location">Find us</a></nav>
      <div className="header-actions"><ThemeToggle /><a className="nav-book" href="#reserve">Reserve a room <span>↗</span></a></div>
    </header>

    <section className="hero">
      <div className="hero-copy">
        <p className="eyebrow"><span></span> GBETSILE · GREATER ACCRA</p>
        <h1>A quieter kind<br/>of <em>escape.</em></h1>
        <p className="hero-intro">A welcoming place to pause, settle in and feel at home. Discover considered comfort at MARVIC Guesthouse.</p>
        <div className="hero-links"><a className="primary-link" href="#reserve">Plan your stay <span>↗</span></a><a className="text-link" href="#stay">Explore the guesthouse <span>↓</span></a></div>
        <div className="hero-note"><span className="note-line"></span><span>YOUR STAY, MADE SIMPLE</span></div>
      </div>
      <div className="hero-visual" role="img" aria-label="Warm, understated guesthouse interior photography placeholder">
        <div className="visual-shade"></div><div className="visual-caption"><span>01 / THE MARVIC EXPERIENCE</span><strong>Rest well. Feel welcome.</strong></div>
        <div className="visual-stamp">A PLACE<br/>TO UNWIND</div>
      </div>
      <div className="hero-index">01 <span>—</span> 03</div>
    </section>

    <section className="booking-wrap" id="reserve">
      <div className="booking-heading"><span>MAKE IT YOURS</span><strong>Find your stay</strong></div>
      <div className="booking-fields">
        <label>ARRIVAL<input type="date" value={arrival} min={new Date().toISOString().slice(0,10)} onChange={e=>setArrival(e.target.value)}/></label>
        <label>DEPARTURE<input type="date" value={departure} min={arrival || new Date().toISOString().slice(0,10)} onChange={e=>setDeparture(e.target.value)}/></label>
        <label>GUESTS<select value={guests} onChange={e=>setGuests(e.target.value)}><option value="1">1 guest</option><option value="2">2 guests</option><option value="3">3 guests</option><option value="4">4 guests</option></select></label>
        <button onClick={searchAvailability}>Check availability <span>↗</span></button>
      </div>
      {message && <p className="booking-message" role="status">{message}</p>}
    </section>

    <section className="intro-section" id="stay">
      <div><p className="eyebrow">A WELCOME THAT FEELS PERSONAL</p><h2>Come as you are.<br/><em>Settle in.</em></h2></div>
      <div className="intro-text"><p>Whether you are travelling for work, visiting family or simply taking time away, MARVIC Guesthouse offers a comfortable base in Gbetsile.</p><a href="#experience" className="under-link">Discover the experience <span>↗</span></a></div>
    </section>

    <section className="stay-section" id="experience">
      <div className="stay-image image-one"><span>THE ROOMS</span></div>
      <div className="stay-image image-two"><span>THE DETAILS</span></div>
      <div className="stay-copy"><p className="eyebrow">THOUGHTFUL COMFORT</p><h2>Room to<br/><em>recharge.</em></h2><p>Ten rooms. A warm welcome. The essentials for a stay that feels easy.</p><a className="under-link" href="#reserve">Enquire about a room <span>↗</span></a></div>
    </section>

    <section className="rate-section">
      <div><p className="eyebrow">A SIMPLE WAY TO STAY</p><h2>Comfort, with<br/><em>clarity.</em></h2></div>
      <div className="rate-list"><div><span>ROOM RATE</span><strong>GHS 200 <small>/ night</small></strong></div><div><span>ROOM RATE</span><strong>GHS 250 <small>/ night</small></strong></div><p>Room categories and bed details will be confirmed with the guesthouse before live reservations are enabled.</p></div>
    </section>

    <section className="location-section" id="location"><div><p className="eyebrow">YOUR NEXT STOP</p><h2>Find your way<br/><em>to MARVIC.</em></h2><p>Gbetsile, Samko, Greater Accra, Ghana</p></div><a className="primary-link" href="https://www.google.com/maps/search/?api=1&query=MARVIC+Guesthouse+Gbetsile+Ghana" target="_blank" rel="noreferrer">Get directions <span>↗</span></a></section>
    <footer className="site-footer"><a className="brand" href="/"><span className="brand-mark">M</span><span><strong>MARVIC</strong><small>GUESTHOUSE · GHANA</small></span></a><span>Gbetsile, Greater Accra</span><span>© {new Date().getFullYear()} MARVIC Guesthouse</span></footer>
  </main>;
}
