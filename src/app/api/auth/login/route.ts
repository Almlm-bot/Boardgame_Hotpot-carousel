import { NextRequest, NextResponse } from "next/server";
import { COOKIE, cookieOptions, createSession, loginUser, validPassword, validUsername } from "@/lib/auth";
import { fail, readJson } from "@/lib/http";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  if (!rateLimit(`login:${clientKey(req)}`, 12, 60_000)) return fail("登录太频繁", 429);
  const body = await readJson(req);
  const username = String(body.username ?? "").trim();
  const password = String(body.password ?? "");
  if (!validUsername(username) || !validPassword(password)) return fail("用户名或密码不对");
  const user = await loginUser(username, password);
  if (!user) return fail("用户名或密码不对", 401);
  const token = await createSession(user.id);
  const res = NextResponse.json({ user });
  res.cookies.set(COOKIE, token, cookieOptions());
  return res;
}
