import type { Metadata } from "next";
import { NewClass } from "@/components/new-class";

export const metadata: Metadata = { title: "Start a class" };

export default function Page() {
  return <NewClass />;
}
