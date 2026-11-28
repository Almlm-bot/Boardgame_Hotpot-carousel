import { NextRequest, NextResponse } from "next/server";
import { publicView } from "@/lib/game/engine";
import type { ClientAction } from "@/lib/game/types";
import { asGameError, fail, isUser, readJson, requireUser } from "@/lib/http";
import { act } from "@/lib/rooms";

type Ctx = { params: Promise<{ code: string }> };

const TYPES = new Set([
  "start",
  "selectPot",
  "take",
  "eat",
  "skill",
  "tomato",
  "tomyum",
  "combo",
  "ready",
  "forceReady",
]);

export async function POST(req: NextRequest, ctx: Ctx) {
  const user = await requireUser(req);
  if (!isUser(user)) return user;
  const { code } = await ctx.params;
  const body = await readJson(req);
  const type = String(body.type ?? "");
  if (!TYPES.has(type)) return fail("未知操作");
  try {
    const state = await act(code, user.id, body as unknown as ClientAction);
    return NextResponse.json({ room: publicView(state) });
  } catch (err) {
    return asGameError(err);
  }
}
