import { advanceBelt, applyAction, createRoomState, joinState, matchSummary } from "./game/engine";
import type { ClientAction, RoomState } from "./game/types";
import { GameError } from "./game/types";
import { sql } from "./db";
import { hashSecret, randomId, verifySecret } from "./secret";
import { loadDeckSettings } from "./settings";

const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";

function parseState(raw: unknown): RoomState {
  if (typeof raw === "string") return JSON.parse(raw) as RoomState;
  return raw as RoomState;
}

async function uniqueCode(): Promise<string> {
  for (let i = 0; i < 24; i++) {
    let code = "";
    for (let j = 0; j < 4; j++) {
      code += LETTERS[Math.floor(Math.random() * LETTERS.length)];
    }
    const rows = await sql("select 1 from rooms where code = $1", [code]);
    if (rows.length === 0) return code;
  }
  throw new Error("无法生成房间码");
}

export async function createRoom(
  hostId: string,
  hostName: string,
  password: string | undefined,
) {
  const code = await uniqueCode();
  const password_hash = password ? await hashSecret(password) : null;
  const decks = await loadDeckSettings();
  const state = createRoomState(code, hostId, hostName, Boolean(password), decks);
  await sql(
    "insert into rooms (code, host_id, password_hash, version, state) values ($1, $2, $3, 1, $4)",
    [code, hostId, password_hash, JSON.stringify(state)],
  );
  return state;
}

export async function getRoomRow(code: string) {
  const rows = await sql<{
    code: string;
    host_id: string;
    password_hash: string | null;
    version: number;
    state: unknown;
  }>("select code, host_id, password_hash, version, state from rooms where code = $1", [
    code.toUpperCase(),
  ]);
  return rows[0] ?? null;
}

export async function getRoom(code: string): Promise<RoomState | null> {
  const row = await getRoomRow(code);
  if (!row) return null;
  return parseState(row.state);
}

/** Persist clockwise belt steps that came due while the meal is in play. */
export async function syncBelt(code: string): Promise<RoomState | null> {
  const state = await getRoom(code);
  if (!state || state.phase !== "action") return state;
  const now = Date.now();
  const step = state.beltStepMs ?? 1400;
  const due = !state.beltAnchorAt || now - state.beltAnchorAt >= step;
  if (!due) return state;
  return mutate(code, (current) => {
    advanceBelt(current, Date.now());
    return current;
  });
}

export type MyRoom = {
  code: string;
  hasPassword: boolean;
  playerCount: number;
};

export async function listMyRooms(userId: string): Promise<MyRoom[]> {
  const rows = await sql<{
    code: string;
    has_password: boolean;
    player_count: number | string;
  }>(
    `select r.code,
            (r.password_hash is not null) as has_password,
            coalesce(jsonb_array_length(coalesce(r.state->'players', '[]'::jsonb)), 0) as player_count
     from rooms r
     where r.host_id = $1
        or exists (
          select 1
          from jsonb_array_elements(coalesce(r.state->'players', '[]'::jsonb)) as p
          where p->>'id' = $1
        )
     order by r.updated_at desc
     limit 40`,
    [userId],
  );
  return rows.map((row) => ({
    code: row.code,
    hasPassword: Boolean(row.has_password),
    playerCount: Number(row.player_count) || 0,
  }));
}

export async function joinRoom(
  code: string,
  userId: string,
  username: string,
  password: string | undefined,
) {
  const row = await getRoomRow(code);
  if (!row) throw new GameError("房间不存在");
  if (row.password_hash) {
    const already = parseState(row.state).players.some((p) => p.id === userId);
    if (!already) {
      if (!password) throw new GameError("需要房间密码");
      if (!(await verifySecret(password, row.password_hash))) {
        throw new GameError("房间密码不对");
      }
    }
  }
  return mutate(code, (state) => {
    joinState(state, userId, username);
    return state;
  });
}

export async function mutate(
  code: string,
  fn: (state: RoomState) => RoomState,
): Promise<RoomState> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const row = await getRoomRow(code);
    if (!row) throw new GameError("房间不存在");
    const current = parseState(row.state);
    const next = fn(current);
    const shouldArchive = next.phase === "ended" && !next.matchId;
    if (shouldArchive) next.matchId = randomId().slice(0, 12);
    const updated = await sql(
      `update rooms
       set state = $1, version = version + 1, updated_at = now()
       where code = $2 and version = $3
       returning code`,
      [JSON.stringify(next), row.code, row.version],
    );
    if (updated.length) {
      if (shouldArchive && next.matchId) {
        await sql(
          "insert into matches (id, room_code, summary) values ($1, $2, $3) on conflict (id) do nothing",
          [next.matchId, next.code, JSON.stringify(matchSummary(next))],
        );
      }
      return next;
    }
  }
  throw new GameError("桌面正忙，请再试一次");
}

export async function act(
  code: string,
  userId: string,
  action: ClientAction,
): Promise<RoomState> {
  return mutate(code, (state) => applyAction(state, userId, action));
}

function parseJson<T>(raw: unknown): T {
  if (typeof raw === "string") return JSON.parse(raw) as T;
  return raw as T;
}

export async function getMatch(id: string) {
  const rows = await sql<{ id: string; room_code: string; summary: unknown; created_at: string }>(
    "select id, room_code, summary, created_at from matches where id = $1",
    [id],
  );
  const match = rows[0];
  if (!match) return null;
  const surveys = await sql<{
    user_id: string;
    skipped: boolean;
    answers: unknown;
  }>("select user_id, skipped, answers from surveys where match_id = $1", [id]);
  return {
    ...match,
    summary: parseJson<ReturnType<typeof matchSummary>>(match.summary),
    surveys: surveys.map((s) => ({
      user_id: s.user_id,
      skipped: s.skipped,
      answers: parseJson<unknown>(s.answers),
    })),
  };
}

export async function saveSurvey(
  matchId: string,
  userId: string,
  skipped: boolean,
  answers: unknown,
) {
  const match = await getMatch(matchId);
  if (!match) throw new GameError("战报不存在");
  const summary = match.summary as unknown as { players?: { id: string }[] };
  const inMatch = (summary.players ?? []).some((p) => p.id === userId);
  if (!inMatch) throw new GameError("只有本局玩家能填问卷");
  await sql(
    `insert into surveys (id, match_id, user_id, skipped, answers)
     values ($1, $2, $3, $4, $5)
     on conflict (match_id, user_id) do update set skipped = $4, answers = $5`,
    [randomId(), matchId, userId, skipped, JSON.stringify(answers)],
  );
}
