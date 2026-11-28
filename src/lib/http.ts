import { NextRequest, NextResponse } from "next/server";
import { COOKIE, userFromToken, type User } from "./auth";
import { GameError } from "./game/types";

export function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function readUser(req: NextRequest): Promise<User | null> {
  return userFromToken(req.cookies.get(COOKIE)?.value);
}

export async function requireUser(req: NextRequest): Promise<User | NextResponse> {
  const user = await readUser(req);
  if (!user) return fail("请先登录", 401);
  return user;
}

export async function requireAdmin(req: NextRequest): Promise<User | NextResponse> {
  const user = await requireUser(req);
  if (!isUser(user)) return user;
  if (!user.isAdmin) return fail("没有管理员权限", 403);
  return user;
}

export function isUser(v: User | NextResponse): v is User {
  return !(v instanceof NextResponse);
}

export async function readJson(req: NextRequest): Promise<Record<string, unknown>> {
  try {
    const body = await req.json();
    if (body && typeof body === "object") return body as Record<string, unknown>;
  } catch {
    /* empty */
  }
  return {};
}

export function asGameError(err: unknown) {
  if (err instanceof GameError) return fail(err.message, 400);
  console.error(err);
  return fail("服务器忙，请稍后再试", 500);
}
