import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MARVIC Guesthouse | A More Considered Stay",
  description: "Discover a welcoming stay at MARVIC Guesthouse in Gbetsile, Ghana.",
  applicationName: "MARVIC Hospitality",
  referrer: "strict-origin-when-cross-origin"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning><body>{children}</body></html>;
}
