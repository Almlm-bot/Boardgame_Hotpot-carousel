import { GameTable } from "@/components/GameTable";

export default async function Page({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return <GameTable code={code.toUpperCase()} />;
}
