import type { Metadata, Viewport } from "next";
import { Mansalva, Schibsted_Grotesk } from "next/font/google";
import { Offline } from "@/components/offline";
import "./globals.css";

const schibsted = Schibsted_Grotesk({ variable: "--font-schibsted", subsets: ["latin"] });
const mansalva = Mansalva({ variable: "--font-mansalva", subsets: ["latin", "greek"], weight: "400" });

const site = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const title = "Didn't Get It";
const description = "Tap when you're lost. A classmate who got it explains it once, for everyone who didn't.";

export const metadata: Metadata = {
  metadataBase: new URL(site ? `https://${site}` : "http://localhost:3210"),
  title: { default: title, template: `%s · ${title}` },
  description,
  openGraph: { title, description, siteName: title, type: "website" },
  twitter: { card: "summary_large_image" },
  appleWebApp: { title, statusBarStyle: "black" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#16211c",
};

/** Runs before the first paint, so a phone with classes sees them at once. */
const returning = `try{if(JSON.parse(localStorage.getItem("didnt-get-it:classes")||"[]").length)document.documentElement.setAttribute("data-returning","")}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${schibsted.variable} ${mansalva.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: returning }} />
      </head>
      <body className="min-h-dvh">
        {children}
        <Offline />
      </body>
    </html>
  );
}
