import { cardSize, linkCard } from "@/lib/card";
import { linkPreview } from "@/server/preview";

export const alt = "Tap when you're lost, a classmate explains it once for everyone";
export const size = cardSize;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  const found = await linkPreview((await params).code);
  return linkCard({
    top: "Your class is on",
    title: found?.course.name ?? "Lost in a lecture? You’re not the only one.",
    bottom: "Lost? Tap once. Whoever got it explains it for all of you.",
    got: 9,
  });
}
