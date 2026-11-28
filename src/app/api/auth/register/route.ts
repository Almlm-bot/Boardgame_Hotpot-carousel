import { NextRequest, NextResponse } from "next/server";
import { COOKIE, cookieOptions, createSession, createUser, validPassword, validUsername } from "@/lib/auth";
import { fail, readJson } from "@/lib/http";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  if (!rateLimit(`reg:${clientKey(req)}`, 8, 60_000)) return fail("注册太频繁", 429);
  const body = await readJson(req);
  const username = String(body.username ?? "").trim();
  const password = String(body.password ?? "");
  if (!validUsername(username)) return fail("用户名需 2–16 字，中文/字母/数字/下划线");
  if (!validPassword(password)) return fail("密码需 6–64 位");
  try {
    const user = await createUser(username, password);
    const token = await createSession(user.id);
    const res = NextResponse.json({ user });
    res.cookies.set(COOKIE, token, cookieOptions());
    return res;
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("unique") || msg.includes("UNIQUE")) return fail("这个用户名已经有人用了");
    console.error(err);
    return fail("注册失败", 500);
  }
}
