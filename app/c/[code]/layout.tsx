import { ClassProvider } from "@/lib/class";

export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return <ClassProvider code={code}>{children}</ClassProvider>;
}
