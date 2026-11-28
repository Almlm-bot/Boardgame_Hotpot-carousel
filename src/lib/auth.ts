import { cookies } from "next/headers";
import { sql } from "./db";
import { hashSecret, randomId, randomToken, verifySecret } from "./secret";

const COOKIE = "hotpot_sid";
const MONTH = 60 * 60 * 24 * 30;

export type User = { id: string; username: string };

export function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: MONTH,
    secure: process.env.NODE_ENV === "production",
  };
}

export { COOKIE };

export async function createUser(username: string, password: string): Promise<User> {
  const id = randomId();
  const password_hash = await hashSecret(password);
  await sql(
    "insert into users (id, username, password_hash) values ($1, $2, $3)",
    [id, username, password_hash],
  );
  return { id, username };
}

export async function loginUser(username: string, password: string): Promise<User | null> {
  const rows = await sql<{ id: string; username: string; password_hash: string }>(
    "select id, username, password_hash from users where username = $1",
    [username],
  );
  const row = rows[0];
  if (!row) return null;
  if (!(await verifySecret(password, row.password_hash))) return null;
  return { id: row.id, username: row.username };
}

export async function createSession(userId: string): Promise<string> {
  const token = randomToken(24);
  const expires = new Date(Date.now() + MONTH * 1000).toISOString();
  await sql("insert into sessions (token, user_id, expires_at) values ($1, $2, $3)", [
    token,
    userId,
    expires,
  ]);
  return token;
}

export async function destroySession(token: string) {
  await sql("delete from sessions where token = $1", [token]);
}

export async function userFromToken(token: string | undefined): Promise<User | null> {
  if (!token) return null;
  const rows = await sql<{ id: string; username: string }>(
    `select u.id, u.username
     from sessions s
     join users u on u.id = s.user_id
     where s.token = $1 and s.expires_at > now()`,
    [token],
  );
  return rows[0] ?? null;
}

export async function currentUser(): Promise<User | null> {
  const jar = await cookies();
  return userFromToken(jar.get(COOKIE)?.value);
}

export function validUsername(name: string): boolean {
  return /^[\u4e00-\u9fa5a-zA-Z0-9_]{2,16}$/.test(name);
}

export function validPassword(pw: string): boolean {
  return pw.length >= 6 && pw.length <= 64;
}
