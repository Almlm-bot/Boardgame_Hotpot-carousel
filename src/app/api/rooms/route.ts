import { NextRequest, NextResponse } from "next/server";
import { fail, isUser, readJson, requireUser, asGameError } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { createRoom, listMyRooms } from "@/lib/rooms";
import { publicView } from "@/lib/game/engine";

export async function GET(req: NextRequest) {
  const user = await requireUser(req);
  if (!isUser(user)) return user;
  if (!rateLimit(`rooms-list:${user.id}`, 60, 60_000)) return fail("刷新太频繁", 429);
  const rooms = await listMyRooms(user.id);
  return NextResponse.json({ rooms });
}

export async function POST(req: NextRequest) {
  const user = await requireUser(req);
  if (!isUser(user)) return user;
  if (!rateLimit(`room:${user.id}`, 10, 60_000)) return fail("建房太频繁", 429);
  const body = await readJson(req);
  const password = typeof body.password === "string" ? body.password.trim() : "";
  if (password && (password.length < 1 || password.length > 32)) {
    return fail("房间密码最多 32 位");
  }
  try {
    const state = await createRoom(user.id, user.username, password || undefined);
    return NextResponse.json({ room: publicView(state) });
  } catch (err) {
    return asGameError(err);
  }
}
