import type { Metadata } from "next";
import { ClassProvider } from "@/lib/class";
import { linkPreview } from "@/server/preview";

type Props = { children: React.ReactNode; params: Promise<{ code: string }> };

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const found = await linkPreview((await params).code);
  // A class is only for people who have its link.
  const robots = { index: false, follow: false };
  if (!found) return { robots };
  const { name } = found.course;
  const description = "Lost in a lecture? Tap once. Whoever got it explains it for everyone. No names, no account.";
  return {
    title: { default: name, template: `%s · ${name}` },
    description,
    openGraph: { title: name, description, siteName: "Didn't Get It", type: "website" },
    robots,
  };
}

export default async function Layout({ children, params }: Props) {
  const { code } = await params;
  return <ClassProvider code={code}>{children}</ClassProvider>;
}
