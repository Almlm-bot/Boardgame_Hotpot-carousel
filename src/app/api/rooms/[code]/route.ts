import { NextRequest, NextResponse } from "next/server";
import { publicView } from "@/lib/game/engine";
import { asGameError, fail, isUser, readJson, requireUser } from "@/lib/http";
import { joinRoom, syncBelt } from "@/lib/rooms";

type Ctx = { params: Promise<{ code: string }> };

export async function GET(req: NextRequest, ctx: Ctx) {
  const user = await requireUser(req);
  if (!isUser(user)) return user;
  const { code } = await ctx.params;
  const state = await syncBelt(code);
  if (!state) return fail("房间不存在", 404);
  if (!state.players.some((p) => p.id === user.id)) {
    return fail(state.hasPassword ? "需要房间密码" : "请先加入房间", 403);
  }
  return NextResponse.json({ room: publicView(state) });
}

export async function POST(req: NextRequest, ctx: Ctx) {
  const user = await requireUser(req);
  if (!isUser(user)) return user;
  const { code } = await ctx.params;
  const body = await readJson(req);
  const password = typeof body.password === "string" ? body.password : undefined;
  try {
    const state = await joinRoom(code, user.id, user.username, password);
    return NextResponse.json({ room: publicView(state) });
  } catch (err) {
    return asGameError(err);
  }
}
