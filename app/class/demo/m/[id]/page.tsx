import type { Metadata } from "next";
import { OneMoment } from "@/components/one-moment";

export const metadata: Metadata = { title: "One moment" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OneMoment key={id} id={id} />;
}
