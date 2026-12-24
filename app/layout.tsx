import type { Metadata, Viewport } from "next";
import { Mansalva, Schibsted_Grotesk } from "next/font/google";
import { Offline } from "@/components/offline";
import "./globals.css";

const schibsted = Schibsted_Grotesk({ variable: "--font-schibsted", subsets: ["latin"] });
const mansalva = Mansalva({ variable: "--font-mansalva", subsets: ["latin", "greek"], weight: "400" });

export const metadata: Metadata = {
  title: { default: "Didn't Get It", template: "%s · Didn't Get It" },
  description: "Tap when you're lost. A classmate who got it explains it once, for everyone who didn't.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${schibsted.variable} ${mansalva.variable} antialiased`}>
      <body className="min-h-dvh">
        {children}
        <Offline />
      </body>
    </html>
  );
}
