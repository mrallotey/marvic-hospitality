import type { Metadata } from "next";
import "./globals.css";
import "./mobile.css";

export const metadata: Metadata = {
  title: "MARVIC Guesthouse | A More Considered Stay",
  description: "Discover a welcoming stay at MARVIC Guesthouse in Gbetsile, Ghana.",
  applicationName: "MARVIC Hospitality",
  referrer: "strict-origin-when-cross-origin"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:`(function(){try{var m=document.cookie.match(/(?:^|; )marvic-theme=(day|night)(?:;|$)/);var t=m?m[1]:localStorage.getItem("marvic-theme");document.documentElement.dataset.theme=t==="night"?"night":"day";}catch(e){document.documentElement.dataset.theme="day";}})();`}} /></head><body>{children}</body></html>;
}
