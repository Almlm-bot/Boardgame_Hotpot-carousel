"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { FOODS, POTS, SAUCES } from "@/lib/game/cards";

type Summary = {
  matchId: string | null;
  code: string;
  turn: number;
  endedAt: number;
  winners: string[];
  players: {
    id: string;
    name: string;
    potId: string | null;
    vp: number;
    bustCount: number;
    stomach: number;
    cap: number;
    plates: { defId: string; vp: number; spat: boolean; color: string }[];
    sauces: string[];
  }[];
  events: { turn: number; text: string }[];
};

const LABEL: Record<string, string> = {
  slow: "太慢",
  ok: "刚好",
  fast: "太快",
  few: "太少冲突",
  many: "太凶",
  light: "太轻",
  heavy: "太重",
  weak: "没存在感",
  strong: "太强",
};

export function MatchReport({ id }: { id: string }) {
  const [data, setData] = useState<{
    summary: Summary;
    surveys: { skipped: boolean; answers: { note?: string; heat?: string; grab?: string; bust?: string; cards?: string } | null }[];
    createdAt: string;
  } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ summary: Summary; surveys: { skipped: boolean; answers: { note?: string; heat?: string; grab?: string; bust?: string; cards?: string } | null }[]; createdAt: string }>(
      `/api/matches/${id}`,
    )
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : "失败"));
  }, [id]);

  if (error) return <p className="p-10 text-center text-[#f4e6c8]">{error}</p>;
  if (!data) return <p className="p-10 text-center text-[#f4e6c8]">读取战报…</p>;
  const s = data.summary;
  const ranked = [...s.players].sort((a, b) => b.vp - a.vp);

  return (
    <main className="mx-auto max-w-3xl px-3 py-6 sm:px-4 sm:py-10">
      <header className="cream-text mb-6">
        <p className="text-sm opacity-80">房间 {s.code} · {s.turn} 拍</p>
        <h1 className="display text-3xl text-[#e0b052] sm:text-4xl">对局战报</h1>
        <p className="mt-2">
          大胃王：{ranked.filter((p) => s.winners.includes(p.id)).map((p) => p.name).join("、")}
        </p>
      </header>
      <section className="panel space-y-4 p-5">
        {ranked.map((p, i) => (
          <article key={p.id} className="border-b border-[#7a4a22]/30 pb-3 last:border-0">
            <h2 className="display text-xl">
              {i + 1}. {p.name} · {p.vp} VP · {p.potId ? POTS[p.potId as keyof typeof POTS]?.name : "—"}
            </h2>
            <p className="text-sm">
              撑爆 {p.bustCount} 次 · 胃 {p.stomach}/{p.cap} · 蘸料{" "}
              {p.sauces.map((id) => SAUCES[id]?.name).filter(Boolean).join("、") || "无"}
            </p>
            <ul className="mt-1 text-sm">
              {p.plates.map((pl, idx) => (
                <li key={idx} className={pl.spat ? "line-through opacity-60" : ""}>
                  {FOODS[pl.defId]?.name ?? pl.defId} +{pl.vp}
                  {pl.spat ? "（吐出）" : ""}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </section>
      <section className="panel mt-4 p-5">
        <h2 className="display text-xl">问卷</h2>
        {data.surveys.length === 0 && <p className="text-sm opacity-70">还没有回收。</p>}
        {data.surveys.map((sv, i) => (
          <div key={i} className="mt-2 text-sm">
            {sv.skipped ? (
              "跳过"
            ) : (
              <p>
                火候 {LABEL[sv.answers?.heat ?? ""] ?? sv.answers?.heat} · 抢菜{" "}
                {LABEL[sv.answers?.grab ?? ""] ?? sv.answers?.grab} · 撑爆{" "}
                {LABEL[sv.answers?.bust ?? ""] ?? sv.answers?.bust} · 卡牌{" "}
                {LABEL[sv.answers?.cards ?? ""] ?? sv.answers?.cards}
                {sv.answers?.note ? ` · ${sv.answers.note}` : ""}
              </p>
            )}
          </div>
        ))}
      </section>
      <section className="panel mt-4 max-h-80 overflow-auto p-5 text-sm">
        <h2 className="display text-xl">过程</h2>
        <ol className="mt-2 space-y-1">
          {s.events.map((e, i) => (
            <li key={i}>
              <span className="opacity-50">T{e.turn}</span> {e.text}
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
