import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, DM_Sans } from "next/font/google";
import "./globals.css";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display-src" });
const body = DM_Sans({ subsets: ["latin"], variable: "--font-body-src" });

export const metadata: Metadata = {
  title: { default: "SharedScreens | Our Movie, Show & Anime Ledger", template: "%s | SharedScreens" },
  description: "Two people, two ratings. Our private ledger of movies, TV shows and anime we watched and want to watch.",
};
export const viewport: Viewport = { themeColor: "#1a1330" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
