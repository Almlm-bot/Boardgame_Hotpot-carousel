import { MatchReport } from "@/components/MatchReport";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <MatchReport id={id} />;
}
