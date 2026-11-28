import { sql } from "./db";
import { defaultDeckCounts, normalizeDeckCounts } from "./game/decks";
import type { DeckCounts } from "./game/types";

export async function loadDeckSettings(): Promise<DeckCounts> {
  const rows = await sql<{ decks: unknown }>(
    "select decks from game_settings where id = $1",
    ["default"],
  );
  if (!rows[0]) return defaultDeckCounts();
  return normalizeDeckCounts(rows[0].decks);
}

export async function saveDeckSettings(
  raw: unknown,
  userId: string,
): Promise<DeckCounts> {
  const decks = normalizeDeckCounts(raw);
  await sql(
    `insert into game_settings (id, decks, updated_at, updated_by)
     values ($1, $2::jsonb, now(), $3)
     on conflict (id) do update
       set decks = excluded.decks,
           updated_at = now(),
           updated_by = excluded.updated_by`,
    ["default", JSON.stringify(decks), userId],
  );
  return decks;
}
