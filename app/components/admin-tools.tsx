"use client";
import {useState} from "react";
import {NotificationBell} from "./notification-bell";
import {ThemeToggle} from "./theme-toggle";
export function AdminTools(){const [busy,setBusy]=useState(false);async function logout(){if(busy)return;setBusy(true);try{await fetch("/api/auth/logout",{method:"POST"});}finally{window.location.href="/admin/login";}}return <div className="admin-tools"><NotificationBell/><ThemeToggle/><button className="profile-button" onClick={logout} disabled={busy}>{busy?"Signing out…":"Sign out ↗"}</button></div>;}
