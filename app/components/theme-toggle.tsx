"use client";

import { useEffect, useState } from "react";

type Theme = "day" | "night";
function readTheme(): Theme {
  try {
    const cookie = document.cookie.match(/(?:^|; )marvic-theme=(day|night)(?:;|$)/);
    const saved = cookie?.[1] || window.localStorage.getItem("marvic-theme");
    return saved === "night" ? "night" : "day";
  } catch { return "day"; }
}
function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    window.localStorage.setItem("marvic-theme", theme);
    document.cookie = `marvic-theme=${theme}; Path=/; Max-Age=31536000; SameSite=Lax`;
  } catch {}
}

export function ThemeToggle() {
  const [theme,setTheme] = useState<Theme>("day");
  const [signedIn,setSignedIn] = useState(false);
  useEffect(() => {
    let active = true;
    // Apply the last selected theme synchronously before awaiting account preferences.
    const cached = readTheme();
    applyTheme(cached);
    setTheme(cached);
    async function initialise() {
      try {
        const session = await fetch("/api/auth/me",{cache:"no-store"});
        if (session.ok) {
          const prefs = await fetch("/api/user/preferences",{cache:"no-store"});
          if (prefs.ok) {
            const data = await prefs.json();
            const preferred: Theme = data.theme === "night" ? "night" : "day";
            if (active) {
              setSignedIn(true);
              setTheme(preferred);
              applyTheme(preferred);
            }
          }
        }
      } catch {}
    }
    initialise();
    return () => { active = false; };
  },[]);
  async function changeTheme(next: Theme) {
    setTheme(next);
    applyTheme(next);
    if (signedIn) {
      try { await fetch("/api/user/preferences",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({theme:next})}); } catch {}
    }
  }
  return <div className="theme-switch" role="group" aria-label="Choose appearance">
    <button className={theme==="day"?"selected":""} onClick={()=>changeTheme("day")} aria-pressed={theme==="day"}>Daylight</button>
    <button className={theme==="night"?"selected":""} onClick={()=>changeTheme("night")} aria-pressed={theme==="night"}>Night</button>
  </div>;
}
