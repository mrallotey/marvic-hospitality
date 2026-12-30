"use client";

import { useEffect, useState } from "react";

export function ThemeToggle() {
  const [theme, setTheme] = useState<"day" | "night">("day");
  useEffect(() => {
    const saved = window.localStorage.getItem("marvic-theme");
    const initial = saved === "night" ? "night" : "day";
    setTheme(initial);
    document.documentElement.dataset.theme = initial;
  }, []);
  function changeTheme(next: "day" | "night") {
    setTheme(next);
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem("marvic-theme", next);
  }
  return <div className="theme-switch" role="group" aria-label="Choose appearance">
    <button className={theme === "day" ? "selected" : ""} onClick={() => changeTheme("day")} aria-pressed={theme === "day"}>Daylight</button>
    <button className={theme === "night" ? "selected" : ""} onClick={() => changeTheme("night")} aria-pressed={theme === "night"}>Night</button>
  </div>;
}
