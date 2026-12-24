import type { Metadata } from "next";
import { ExamList } from "@/components/exam-list";

export const metadata: Metadata = { title: "Before the exam" };

export default function Page() {
  return <ExamList />;
}
