"use client";

import { ThemeToggle } from "../components/theme-toggle";

const stats = [{label:"ROOMS",value:"10",detail:"Guesthouse inventory"},{label:"ARRIVALS TODAY",value:"—",detail:"Live data not connected"},{label:"IN-HOUSE GUESTS",value:"—",detail:"Live data not connected"},{label:"REVENUE TODAY",value:"—",detail:"Live data not connected"}];
const rooms = Array.from({length:10},(_,i)=>String(i+1).padStart(2,"0"));

export default function AdminHome() {
  return <main className="admin-shell">
    <aside className="admin-sidebar"><a className="brand admin-brand" href="/"><span className="brand-mark">M</span><span><strong>MARVIC</strong><small>HOSPITALITY</small></span></a><p className="side-label">WORKSPACE</p><a className="side-link active" href="/admin">Overview</a><a className="side-link" href="/admin/reservations">Reservations</a><a className="side-link" href="/admin/rooms">Rooms & housekeeping</a><a className="side-link" href="/admin/guests">Guests</a><a className="side-link" href="/admin/payments">Payments</a><p className="side-label">OPERATIONS</p><a className="side-link" href="/admin/bar">Bar point of sale</a><a className="side-link" href="/admin/inventory">Bar inventory</a><a className="side-link" href="/admin/staff">Staff & access</a><a className="side-link" href="/admin/reports">Reports</a><div className="sidebar-bottom"><span className="status-dot"></span><span>System workspace</span><a href="/">View guest website ↗</a></div></aside>
    <section className="admin-main"><header className="admin-topbar"><div><span className="eyebrow">MARVIC GUESTHOUSE</span><h1>Good day.</h1></div><div className="admin-tools"><ThemeToggle /><button className="profile-button">Workspace access <span>⌄</span></button></div></header>
      <div className="admin-welcome"><div><p className="eyebrow">OPERATIONS OVERVIEW</p><h2>Hospitality,<br/><em>in good order.</em></h2><p>Your operational workspace will show live reservations, room status and verified financial activity here.</p></div><div className="welcome-meta"><span>PROPERTY</span><strong>MARVIC Guesthouse</strong><span>LOCATION</span><strong>Gbetsile, Ghana</strong></div></div>
      <div className="stats-grid">{stats.map(s=><article className="stat-tile" key={s.label}><span>{s.label}</span><strong>{s.value}</strong><small>{s.detail}</small></article>)}</div>
      <div className="admin-columns"><section className="admin-panel"><div className="panel-heading"><div><span className="eyebrow">ROOM INVENTORY</span><h3>Room overview</h3></div><a href="/admin/rooms">Manage rooms ↗</a></div><div className="room-grid">{rooms.map(r=><div className="room-chip" key={r}><span>ROOM</span><strong>{r}</strong><small>Setup pending</small></div>)}</div><p className="panel-note">Room categories, bed types and room-to-rate assignments remain editable pending confirmation.</p></section><section className="admin-panel"><div className="panel-heading"><div><span className="eyebrow">TODAY</span><h3>Front desk activity</h3></div></div><div className="empty-state"><span className="empty-mark">M</span><strong>No live activity yet</strong><p>Guest records and transactions will appear after the owner authorises the production setup.</p></div></section></div>
      <div className="admin-disclaimer">Demonstration workspace · No guest, booking or payment records are loaded.</div>
    </section>
  </main>;
}
