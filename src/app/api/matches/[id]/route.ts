import { NextRequest, NextResponse } from "next/server";
import { fail } from "@/lib/http";
import { getMatch } from "@/lib/rooms";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  if (!/^[a-f0-9]{12,32}$/i.test(id)) return fail("战报不存在", 404);
  const match = await getMatch(id);
  if (!match) return fail("战报不存在", 404);
  return NextResponse.json({
    id: match.id,
    roomCode: match.room_code,
    createdAt: match.created_at,
    summary: match.summary,
    surveys: match.surveys.map((s) => ({ skipped: s.skipped, answers: s.answers })),
  });
}
