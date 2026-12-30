"use client";

import { useEffect, useState } from "react";

export function ThemeToggle() {
  const [theme,setTheme]=useState<"day"|"night">("day");
  const [signedIn,setSignedIn]=useState(false);
  useEffect(()=>{
    let active=true;
    async function initialise(){
      try{
        const session=await fetch("/api/auth/me",{cache:"no-store"});
        if(session.ok){
          const prefs=await fetch("/api/user/preferences",{cache:"no-store"});
          if(prefs.ok){
            const data=await prefs.json();
            if(active){setSignedIn(true);setTheme(data.theme==="night"?"night":"day");document.documentElement.dataset.theme=data.theme==="night"?"night":"day";}
            return;
          }
        }
      }catch{}
      const saved=window.localStorage.getItem("marvic-theme");
      const initial=saved==="night"?"night":"day";
      if(active){setTheme(initial);document.documentElement.dataset.theme=initial;}
    }
    initialise();
    return()=>{active=false;};
  },[]);
  async function changeTheme(next:"day"|"night"){
    setTheme(next);
    document.documentElement.dataset.theme=next;
    if(signedIn){
      try{await fetch("/api/user/preferences",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({theme:next})});}catch{}
    }else window.localStorage.setItem("marvic-theme",next);
  }
  return <div className="theme-switch" role="group" aria-label="Choose appearance">
    <button className={theme==="day"?"selected":""} onClick={()=>changeTheme("day")} aria-pressed={theme==="day"}>Daylight</button>
    <button className={theme==="night"?"selected":""} onClick={()=>changeTheme("night")} aria-pressed={theme==="night"}>Night</button>
  </div>;
}
