import type { Metadata } from "next";
import localFont from "next/font/local";
import { Analytics } from "@vercel/analytics/react";
import { GoogleAnalytics } from "@next/third-parties/google";
import { NowPlayingProvider } from "./context/NowPlayingContext";
import { PlayerProvider } from "./components/RadioPlayer";
import Station from "./components/Station";
import "./globals.css";

const campton = localFont({
  src: [
    { path: "../../campton/CamptonBook.otf", weight: "400" },
    { path: "../../campton/CamptonMedium.otf", weight: "500" },
    { path: "../../campton/CamptonSemiBold.otf", weight: "600" },
    { path: "../../campton/CamptonBold.otf", weight: "700" },
  ],
  display: "swap",
});
const rehearsal = process.env.NEXT_PUBLIC_REHEARSAL === "true";
const parallel = process.env.NEXT_PUBLIC_PARALLEL === "true";
const testing = rehearsal || parallel;
export const metadata: Metadata = {
  metadataBase: new URL(rehearsal ? "http://localhost:8787" : parallel ? "https://new.radyoklasik.online" : "https://www.radyoklasik.online"),
  title: { default: rehearsal ? "Rehearsal · Radyo Klasik" : "Radyo Klasik", template: "%s · Radyo Klasik" },
  description: "Herkes için klasik müzik! Listen live and explore the Radyo Klasik programme archive.",
  openGraph: { title: "Radyo Klasik", images: ["/radyo-klasik-banner.png"] },
  twitter: { card: "summary_large_image", images: ["/radyo-klasik-banner.png"] },
  ...(testing && { robots: { index: false, follow: false } }),
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={campton.className}>
        <NowPlayingProvider>
          <PlayerProvider>
            <Station rehearsal={rehearsal}>{children}</Station>
          </PlayerProvider>
        </NowPlayingProvider>
        {!testing && <><Analytics /><GoogleAnalytics gaId="G-STXF4TF3YF" /></>}
      </body>
    </html>
  );
}
