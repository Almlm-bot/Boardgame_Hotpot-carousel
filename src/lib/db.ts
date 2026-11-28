import { readdir, readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import { hashSecret, randomId } from "./secret";

const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";
let pool: pg.Pool | undefined;
let local: Promise<PGlite> | undefined;
let seeded = false;

type QueryFn = <T>(text: string, params?: unknown[]) => Promise<T[]>;

export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  if (databaseUrl !== "") {
    pool ??= new pg.Pool({ connectionString: databaseUrl, max: 5 });
    const run: QueryFn = async <R,>(q: string, p: unknown[] = []) =>
      (await pool!.query(q, p)).rows as R[];
    await ensureSeed(run);
    return run<T>(text, params);
  }
  local ??= startLocal().catch((error: unknown) => {
    local = undefined;
    seeded = false;
    throw error;
  });
  const db = await local;
  return (await db.query<T>(text, params)).rows;
}

async function startLocal(): Promise<PGlite> {
  const db = new PGlite();
  const files = (await readdir("migrations").catch(() => []))
    .filter((f) => f.endsWith(".sql"))
    .sort();
  for (const file of files) {
    await db.exec(await readFile(`migrations/${file}`, "utf8"));
  }
  const run: QueryFn = async <R,>(q: string, p: unknown[] = []) =>
    (await db.query<R>(q, p)).rows;
  await ensureSeed(run);
  return db;
}

async function ensureSeed(run: QueryFn) {
  if (seeded) return;
  seeded = true;
  try {
    await seedAdmin(run);
  } catch (error) {
    seeded = false;
    throw error;
  }
}

async function seedAdmin(run: QueryFn) {
  const password = process.env.ADMIN_PASSWORD?.trim() ?? "";
  if (password.length < 6 || password.length > 64) return;
  const hash = await hashSecret(password);
  const existing = await run<{ id: string }>(
    "select id from users where username = $1",
    ["admin"],
  );
  if (existing[0]) {
    await run("update users set password_hash = $1, is_admin = true where username = $2", [
      hash,
      "admin",
    ]);
    return;
  }
  await run(
    "insert into users (id, username, password_hash, is_admin) values ($1, $2, $3, true)",
    [randomId(), "admin", hash],
  );
}
