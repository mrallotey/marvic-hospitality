"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ThemeToggle } from "./components/theme-toggle";
import { BookingWidget } from "./components/booking-widget";
import { GuestAssistant } from "./components/guest-assistant";
import { BookingLookup } from "./components/booking-lookup";
import { BarOrderWidget } from "./components/bar-order-widget";

const welcomeCopy = "A welcoming place to pause, settle in and feel at home. Discover considered comfort at MARVIC Guesthouse.";

function TypewriterIntro() {
  const [visibleCount, setVisibleCount] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisibleCount(welcomeCopy.length);
      return;
    }
    let count = 0;
    const startDelay = window.setTimeout(() => {
      const typing = window.setInterval(() => {
        count += 1;
        setVisibleCount(count);
        if (count >= welcomeCopy.length) window.clearInterval(typing);
      }, 27);
    }, 420);
    return () => window.clearTimeout(startDelay);
  }, []);
  return <p className="hero-intro hero-intro-typewriter" aria-label={welcomeCopy}>
    <span aria-hidden="true">{welcomeCopy.slice(0, visibleCount)}</span>
    {visibleCount < welcomeCopy.length && <span className="typewriter-caret" aria-hidden="true" />}
  </p>;
}


function ScrollMotion() {
  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const targets = document.querySelectorAll(".marvic-motion-reveal");
    if (reduceMotion || !("IntersectionObserver" in window)) {
      targets.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    document.documentElement.classList.add("marvic-motion-ready");
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -7% 0px" });
    targets.forEach((el) => observer.observe(el));

    let frame = 0;
    const updateParallax = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        const y = Math.min(window.scrollY, window.innerHeight);
        const hero = document.querySelector(".marvic-redesign .hero-visual");
        if (hero) (hero as HTMLElement).style.setProperty("--marvic-parallax-y", `${y * 0.105}px`);
        const experience = document.querySelector(".marvic-redesign .experience-image");
        if (experience) {
          const rect = experience.getBoundingClientRect();
          const offset = (rect.top + rect.height / 2 - window.innerHeight / 2) * -0.045;
          (experience as HTMLElement).style.setProperty("--marvic-photo-shift", `${Math.max(-22, Math.min(22, offset))}px`);
        }
        frame = 0;
      });
    };
    window.addEventListener("scroll", updateParallax, { passive: true });
    updateParallax();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", updateParallax);
      if (frame) window.cancelAnimationFrame(frame);
      document.documentElement.classList.remove("marvic-motion-ready");
    };
  }, []);
  return null;
}

export default function Home() {
  return <main id="top" className="site-shell marvic-redesign">
    <ScrollMotion/>
    <div className="scroll-progress" aria-hidden="true"/>
    <header className="site-header">
      <a className="brand" href="/" aria-label="MARVIC Guesthouse home"><span className="brand-mark">M</span><span><strong>MARVIC</strong><small>GUESTHOUSE · GHANA</small></span></a>
      <nav className="main-nav"><a href="#stay">The stay</a><a href="#rooms">Rooms & rates</a><a href="#bar-order">Bar menu</a><a href="#location">Contact</a></nav>
      <div className="header-actions"><ThemeToggle/><a className="nav-book" href="#reserve">Book your stay <span>↗</span></a></div>
    </header>

    <section className="hero cinematic-hero">
      <div className="hero-copy">
        <p className="eyebrow"><span/> GBETSILE · GREATER ACCRA</p>
        <h1>Make room<br/>for <em>something</em><br/>better.</h1>
        <TypewriterIntro/>
        <div className="hero-links"><a className="primary-link" href="#reserve">Find your room <span>↗</span></a><a className="text-link" href="#stay">Discover MARVIC <span>↓</span></a></div>
        <div className="hero-note"><span className="note-line"/><span>A WARMER WAY TO STAY</span></div>
      </div>
      <div className="hero-visual" role="img" aria-label="MARVIC Guesthouse bedroom"><Image src="https://raw.githubusercontent.com/mrallotey/marvic-hospitality/main/room.png" alt="" fill priority sizes="(max-width: 680px) 100vw, 52vw" quality={72} style={{objectFit:"cover",objectPosition:"center"}}/>
        <div className="visual-shade"/><div className="visual-caption"><span>MARVIC GUESTHOUSE · GHANA</span><strong>Arrive. Unwind. Feel at home.</strong></div>
        <div className="visual-stamp">YOUR PLACE<br/>TO PAUSE</div>
      </div>
      <div className="hero-index">01 <span>—</span> 03</div>
    </section>

    <section className="marvic-proof-strip" aria-label="Guesthouse highlights">
      <div className="marvic-proof-track" aria-hidden="true"><div className="marvic-proof-group"><div><strong>10</strong><span>INDIVIDUAL ROOMS</span></div><i/><div><strong>2</strong><span>SIMPLE NIGHTLY RATES</span></div><i/><div><strong>Gbetsile</strong><span>GREATER ACCRA, GHANA</span></div></div><div className="marvic-proof-group"><div><strong>10</strong><span>INDIVIDUAL ROOMS</span></div><i/><div><strong>2</strong><span>SIMPLE NIGHTLY RATES</span></div><i/><div><strong>Gbetsile</strong><span>GREATER ACCRA, GHANA</span></div></div></div>
      <span className="sr-only">10 individual rooms. 2 simple nightly rates. Gbetsile, Greater Accra, Ghana.</span>
    </section>

    <section className="intro-section marvic-intro marvic-motion-reveal" id="stay">
      <div><p className="eyebrow">A PLACE TO FEEL AT EASE</p><h2>More than a room.<br/><em>A welcome.</em></h2></div>
      <div className="intro-text"><p>Whether your journey brings you to Gbetsile for work, family or a little time away, MARVIC Guesthouse offers a comfortable place to settle in and make the most of your stay.</p><a href="#rooms" className="under-link">Explore the rooms <span>↗</span></a></div>
    </section>

    <section className="marvic-choice-section" id="rooms">
      <div className="marvic-section-heading marvic-motion-reveal"><div><p className="eyebrow">A ROOM FOR YOUR STAY</p><h2>Choose the room.<br/><em>Make it yours.</em></h2></div><p>See which rooms are free for your dates, compare the nightly rates and request your stay in a few simple steps.</p></div>
      <div className="marvic-rate-cards">
        <article className="marvic-rate-card marvic-motion-reveal"><span>STANDARD ROOM RATE</span><strong>GHS 200</strong><small>PER ROOM · PER NIGHT</small><a href="#reserve">Explore availability <b>↗</b></a></article>
        <article className="marvic-rate-card featured marvic-motion-reveal"><span>SPACIOUS ROOM RATE</span><strong>GHS 250</strong><small>PER ROOM · PER NIGHT</small><a href="#reserve">Explore availability <b>↗</b></a></article>
      </div>
      <div className="marvic-booking-intro marvic-motion-reveal"><div><p className="eyebrow">YOUR STAY STARTS HERE</p><h3>Check dates.<br/><em>Select your room.</em></h3></div><p>Choose your dates to see live room availability. No need to browse individual room numbers or photographs — choose a room category and send your reservation request. Room allocation is handled privately by the guesthouse.</p></div>
      <BookingWidget/>
      <BookingLookup/>
    </section>

    <section className="marvic-experience" aria-label="The MARVIC experience">
      <div className="experience-gallery marvic-motion-reveal">
        <figure className="experience-bedroom"><Image src="https://raw.githubusercontent.com/mrallotey/marvic-hospitality/main/room.png" alt="Bedroom at MARVIC Guesthouse" fill sizes="(max-width: 760px) 50vw, 48vw" quality={68} priority fetchPriority="high" style={{objectFit:"cover"}}/><figcaption>YOUR ROOM · MARVIC GUESTHOUSE</figcaption></figure>
        <figure className="experience-bathroom"><Image src="https://raw.githubusercontent.com/mrallotey/marvic-hospitality/main/marvic%20bathrom.png" alt="Bathroom at MARVIC Guesthouse" fill sizes="(max-width: 760px) 50vw, 38vw" quality={68} priority fetchPriority="high" style={{objectFit:"cover"}}/><figcaption>THE DETAILS · PRIVATE BATHROOM</figcaption></figure>
      </div>
      <div className="experience-copy marvic-motion-reveal"><p className="eyebrow">THOUGHTFUL COMFORT</p><h2>Settle in.<br/><em>Slow down.</em></h2><p>A closer look at the spaces waiting for you at MARVIC — a comfortable bedroom and a private bathroom, presented just as they are.</p><a className="under-link" href="#reserve">Make a reservation enquiry <span>↗</span></a></div>
    </section>

    <BarOrderWidget/>

    <section className="marvic-contact" id="location">
      <div className="contact-lead marvic-motion-reveal"><p className="eyebrow">COME FIND US</p><h2>Your next stop<br/>is <em>MARVIC.</em></h2><p>Find us at Hotel Junction, Gbetsile, Samko, Greater Accra. Call, email or message us on WhatsApp for room enquiries and directions.</p><a className="primary-link" href="https://www.google.com/maps/search/?api=1&query=MARVIC+Guesthouse+Gbetsile+Ghana" target="_blank" rel="noreferrer">Get directions <span>↗</span></a></div>
      <div className="contact-details">
        <article className="marvic-motion-reveal"><span>01 / LOCATION</span><strong>MARVIC Guesthouse</strong><p>Hotel Junction, Gbetsile, Samko<br/>Greater Accra, Ghana</p><a href="https://www.google.com/maps/search/?api=1&query=MARVIC+Guesthouse+Hotel+Junction+Gbetsile+Ghana" target="_blank" rel="noreferrer">📍 Open map ↗</a></article>
        <article className="marvic-motion-reveal"><span>02 / CALL THE GUESTHOUSE</span><strong>Speak with our team</strong><p><a href="tel:+233552720044">📞 055 272 0044</a><br/><a href="tel:+233552720255">📞 055 272 0255</a></p><a href="mailto:marvicguesthouse@gmail.com">✉️ marvicguesthouse@gmail.com ↗</a></article>
        <article className="marvic-motion-reveal"><span>03 / WHATSAPP RESERVATIONS</span><strong>Message us directly</strong><p>Send an enquiry or ask about room availability on WhatsApp.</p><a href="https://wa.me/233552720255?text=Hello%20MARVIC%20Guesthouse%2C%20I%27d%20like%20to%20enquire%20about%20a%20room." target="_blank" rel="noreferrer">🟢 WhatsApp 055 272 0255 ↗</a></article>
      </div>
    </section>

    <section className="marvic-final-cta marvic-motion-reveal"><div><p className="eyebrow">WE LOOK FORWARD TO WELCOMING YOU</p><h2>Ready to feel<br/><em>at home?</em></h2></div><a className="primary-link" href="#reserve">Reserve your room <span>↗</span></a></section>

    <footer className="site-footer marvic-footer">
      <div className="footer-brand marvic-motion-reveal"><a className="brand" href="/"><span className="brand-mark">M</span><span><strong>MARVIC</strong><small>GUESTHOUSE · GHANA</small></span></a><p>A welcoming place to pause, settle in and feel at home.</p></div>
      <div className="footer-column marvic-motion-reveal"><span>EXPLORE</span><a href="#stay">The stay</a><a href="#rooms">Rooms & rates</a><a href="#reserve">Make a reservation</a></div>
      <div className="footer-column"><span>VISIT</span><p>Hotel Junction, Gbetsile<br/>Samko, Greater Accra, Ghana</p><a href="https://www.google.com/maps/search/?api=1&query=MARVIC+Guesthouse+Hotel+Junction+Gbetsile+Ghana" target="_blank" rel="noreferrer">📍 Get directions ↗</a></div>
      <div className="footer-column"><span>CONTACT & SOCIAL</span><a href="tel:+233552720044">📞 055 272 0044</a><a href="tel:+233552720255">📞 055 272 0255</a><a href="mailto:marvicguesthouse@gmail.com">✉️ Email MARVIC</a><a href="https://wa.me/233552720255?text=Hello%20MARVIC%20Guesthouse%2C%20I%27d%20like%20to%20enquire%20about%20a%20room." target="_blank" rel="noreferrer">🟢 WhatsApp us</a><a href="#reserve">🛏️ Book your stay ↗</a></div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} MARVIC Guesthouse. All rights reserved.</span><a href="#top" onClick={e=>{e.preventDefault();window.scrollTo({top:0,behavior:"smooth"});}}>Back to top ↑</a></div>
    </footer>
    <GuestAssistant/>
  </main>;
}
