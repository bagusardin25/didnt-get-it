import { cardSize, linkCard } from "@/lib/card";

export const alt = "Didn't Get It: tap when you're lost, a classmate explains it once for everyone";
export const size = cardSize;
export const contentType = "image/png";

export default function Image() {
  return linkCard({
    top: "For any class",
    title: "Lost in a lecture? You’re not the only one.",
    bottom: "Tap once. Whoever got it explains it for all of you.",
    got: 9,
  });
}
