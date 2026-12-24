import { cardSize, linkCard } from "@/lib/card";
import { people } from "@/lib/format";
import { linkPreview } from "@/server/preview";

export const alt = "A spot where people in this class got lost";
export const size = cardSize;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ code: string; id: string }> }) {
  const { code, id } = await params;
  const found = await linkPreview(code, id);
  const moment = found?.moment;
  if (!found || !moment) {
    return linkCard({ top: found?.course.name ?? "", title: "Someone got lost here.", bottom: "Can you explain it?" });
  }
  const explained = moment.explanations.length > 0;
  return linkCard({
    top: found.course.name,
    title: moment.questions[0]?.text ?? "What happened here?",
    bottom: explained
      ? moment.got > 0
        ? `Explained. ${moment.got} of ${moment.count} get it now.`
        : "A classmate explained it."
      : `${people(moment.count)} got lost here. Can you explain it?`,
    count: moment.count,
    got: moment.got,
  });
}
