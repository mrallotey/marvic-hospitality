"use client";

import { useState } from "react";
import { ThemeToggle } from "../../components/theme-toggle";

export default function AdminLogin() {
  const [identifier,setIdentifier]=useState(""); const [password,setPassword]=useState(""); const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
  async function submit(e:React.FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const res=await fetch("/api/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({identifier,password})});
      const data=await res.json();
      if(!res.ok) throw new Error(data.error || "Unable to sign in.");
      window.location.href="/admin";
    } catch(err) { setError(err instanceof Error?err.message:"Unable to sign in."); }
    finally { setBusy(false); }
  }
  return <main className="login-shell"><div className="login-top"><a className="brand" href="/"><span className="brand-mark">M</span><span><strong>MARVIC</strong><small>HOSPITALITY</small></span></a><ThemeToggle/></div><section className="login-card"><p className="eyebrow">SECURE WORKSPACE</p><h1>Welcome<br/><em>back.</em></h1><p className="login-copy">Sign in with your authorised staff account to manage guesthouse operations.</p><form onSubmit={submit}><label>USERNAME OR EMAIL<input type="text" autoComplete="username" required value={identifier} onChange={e=>setIdentifier(e.target.value)}/></label><label>PASSWORD<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label>{error&&<p className="login-error" role="alert">{error}</p>}<button disabled={busy}>{busy?"Signing in…":"Sign in"} <span>↗</span></button></form><a className="login-back" href="/">← Back to guest website</a></section></main>;
}
