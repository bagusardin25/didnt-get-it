import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Didn't Get It",
    short_name: "Didn't Get It",
    description: "Tap when you're lost. A classmate who got it explains it once, for everyone who didn't.",
    start_url: "/",
    display: "standalone",
    background_color: "#16211c",
    theme_color: "#16211c",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
