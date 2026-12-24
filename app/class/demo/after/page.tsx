import type { Metadata } from "next";
import { AfterClass } from "@/components/after-class";

export const metadata: Metadata = { title: "After class" };

export default function Page() {
  return <AfterClass />;
}
