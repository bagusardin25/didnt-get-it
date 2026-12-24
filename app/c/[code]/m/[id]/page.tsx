import type { Metadata } from "next";
import { OneMoment } from "@/components/one-moment";
import { people } from "@/lib/format";
import { linkPreview } from "@/server/preview";

type Props = { params: Promise<{ code: string; id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code, id } = await params;
  const found = await linkPreview(code, id);
  const moment = found?.moment;
  if (!found || !moment) return { title: "One moment" };
  const title = moment.questions[0]?.text ?? "What happened here?";
  const description = moment.explanations.length
    ? `Explained by a classmate. ${moment.got} of ${moment.count} in ${found.course.name} get it now.`
    : `${people(moment.count)} in ${found.course.name} got lost here. Can you explain it? No names, no account.`;
  return { title, description, openGraph: { title, description, siteName: "Didn't Get It", type: "article" } };
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  return <OneMoment key={id} id={id} />;
}
