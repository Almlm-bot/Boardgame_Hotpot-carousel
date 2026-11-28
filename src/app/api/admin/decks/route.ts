import { NextRequest, NextResponse } from "next/server";
import { fail, isUser, readJson, requireAdmin } from "@/lib/http";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { catalogRows } from "@/lib/game/decks";
import { loadDeckSettings, saveDeckSettings } from "@/lib/settings";

export async function GET(req: NextRequest) {
  const user = await requireAdmin(req);
  if (!isUser(user)) return user;
  const decks = await loadDeckSettings();
  return NextResponse.json({ decks, catalog: catalogRows() });
}

export async function PUT(req: NextRequest) {
  const user = await requireAdmin(req);
  if (!isUser(user)) return user;
  if (!rateLimit(`admin-decks:${user.id}`, 20, 60_000)) return fail("保存太频繁", 429);
  if (!rateLimit(`admin-decks-ip:${clientKey(req)}`, 30, 60_000)) return fail("保存太频繁", 429);
  const body = await readJson(req);
  const decks = await saveDeckSettings(body.decks ?? body, user.id);
  return NextResponse.json({ decks, catalog: catalogRows() });
}
