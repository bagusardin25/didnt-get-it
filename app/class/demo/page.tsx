import type { Metadata } from "next";
import { InClass } from "@/components/in-class";

export const metadata: Metadata = { title: "In class" };

export default function Page() {
  return <InClass />;
}
