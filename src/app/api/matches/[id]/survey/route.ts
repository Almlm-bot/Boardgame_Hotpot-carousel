import { NextRequest, NextResponse } from "next/server";
import { asGameError, fail, isUser, readJson, requireUser } from "@/lib/http";
import { saveSurvey } from "@/lib/rooms";

type Ctx = { params: Promise<{ id: string }> };

const RATINGS = new Set(["slow", "ok", "fast", "light", "heavy", "weak", "strong", "few", "many"]);

export async function POST(req: NextRequest, ctx: Ctx) {
  const user = await requireUser(req);
  if (!isUser(user)) return user;
  const { id } = await ctx.params;
  if (!/^[a-f0-9]{12,32}$/i.test(id)) return fail("战报不存在", 404);
  const body = await readJson(req);
  const skipped = Boolean(body.skip);
  const note = String(body.note ?? "").slice(0, 800);
  const heat = String(body.heat ?? "");
  const grab = String(body.grab ?? "");
  const bust = String(body.bust ?? "");
  const cards = String(body.cards ?? "");
  if (!skipped) {
    for (const v of [heat, grab, bust, cards]) {
      if (v && !RATINGS.has(v) && v !== "") return fail("问卷选项无效");
    }
  }
  try {
    await saveSurvey(
      id,
      user.id,
      skipped,
      skipped ? null : { note, heat, grab, bust, cards },
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    return asGameError(err);
  }
}
