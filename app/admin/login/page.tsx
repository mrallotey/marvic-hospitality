"use client";

import { useState } from "react";
import { ThemeToggle } from "../../components/theme-toggle";

export default function AdminLogin() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to sign in.");
      window.location.href = "/admin";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="marvic-login">
      <section className="marvic-login-visual" aria-label="MARVIC Guesthouse">
        <a className="marvic-login-brand" href="/" aria-label="MARVIC Guesthouse home">
          <span className="marvic-login-monogram">M</span>
          <span><strong>MARVIC</strong><small>GUESTHOUSE · GHANA</small></span>
        </a>
        <div className="marvic-login-visual-copy">
          <span className="marvic-login-kicker">THE MARVIC EXPERIENCE</span>
          <h1>Every detail.<br /><em>In good hands.</em></h1>
          <p>A considered space to look after every stay, every guest and every detail in between.</p>
        </div>
        <span className="marvic-login-image-caption">MARVIC GUESTHOUSE <i /> PRIVATE STAFF WORKSPACE</span>
      </section>

      <section className="marvic-login-panel">
        <div className="marvic-login-panel-top">
          <a className="marvic-login-mobile-brand" href="/"><span className="marvic-login-monogram">M</span><strong>MARVIC</strong></a>
          <ThemeToggle />
        </div>

        <div className="marvic-login-content">
          <span className="marvic-login-kicker">STAFF ACCESS <i /></span>
          <h2>Welcome<br /><em>back.</em></h2>
          <p className="marvic-login-intro">Sign in to continue to your workspace.</p>

          <form onSubmit={submit} className="marvic-login-form">
            <label htmlFor="marvic-identifier">USERNAME OR EMAIL</label>
            <input
              id="marvic-identifier"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
              value={identifier}
              onChange={e => setIdentifier(e.target.value)}
              placeholder="Enter your username or email"
            />

            <div className="marvic-login-password-label">
              <label htmlFor="marvic-password">PASSWORD</label>
            </div>
            <div className="marvic-login-password-field">
              <input
                id="marvic-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter your password"
              />
              <button type="button" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? "Hide password" : "Show password"}>
                {showPassword ? "HIDE" : "SHOW"}
              </button>
            </div>

            {error && <p className="marvic-login-error" role="alert">{error}</p>}
            <button className="marvic-login-submit" type="submit" disabled={busy}>
              <span>{busy ? "Signing you in…" : "Enter workspace"}</span>
              <span aria-hidden="true">↗</span>
            </button>
          </form>

          <div className="marvic-login-foot">
            <a href="/">← Return to the guest website</a>
            <span><i /> AUTHORISED PERSONNEL ONLY</span>
          </div>
        </div>
        <div className="marvic-login-bottomline"><span>MARVIC HOSPITALITY</span><span>PRIVATE &amp; SECURE</span></div>
      </section>
    </main>
  );
}
