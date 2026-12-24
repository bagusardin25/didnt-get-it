import { ClassProvider } from "@/lib/class";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ClassProvider>{children}</ClassProvider>;
}
