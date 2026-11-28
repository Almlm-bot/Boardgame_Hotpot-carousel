"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import type { PlayerState } from "@/lib/game/types";

export function SurveyModal({
  matchId,
  shareUrl,
  winners,
  onCopied,
}: {
  matchId: string;
  shareUrl: string;
  winners: PlayerState[];
  onCopied: () => void;
}) {
  const [done, setDone] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [note, setNote] = useState("");
  const [heat, setHeat] = useState("ok");
  const [grab, setGrab] = useState("ok");
  const [bust, setBust] = useState("ok");
  const [cards, setCards] = useState("ok");
  const [error, setError] = useState("");
  if (hidden) return null;

  async function submit(skip: boolean) {
    try {
      await api(`/api/matches/${matchId}/survey`, {
        method: "POST",
        body: JSON.stringify({ skip, note, heat, grab, bust, cards }),
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "失败");
    }
  }

  return (
    <div className="fixed inset-0 z-30 grid place-items-end bg-black/50 p-3 sm:place-items-center sm:p-4">
      <div className="panel max-h-[90dvh] w-full max-w-lg overflow-y-auto">
        <h2 className="display text-2xl sm:text-3xl">大胃王：{winners.map((w) => w.name).join("、")}</h2>
        <p className="mt-2 break-all text-sm">
          战报链接：
          <a className="ml-1 underline" href={shareUrl}>
            {shareUrl}
          </a>
        </p>
        <button
          type="button"
          className="mt-2 text-sm underline"
          onClick={() => {
            navigator.clipboard.writeText(shareUrl).then(onCopied).catch(() => undefined);
          }}
        >
          复制链接
        </button>
        {done ? (
          <p className="mt-4">谢谢。可随时打开战报回看。</p>
        ) : (
          <form
            className="mt-4 space-y-3 text-sm"
            onSubmit={(e) => {
              e.preventDefault();
              submit(false);
            }}
          >
            <p className="font-semibold">终局问卷（可跳过）——这局哪里可以改进？</p>
            <label className="block">
              火候倒数节奏
              <select className="mt-1 w-full rounded border px-2 py-2 sm:ml-2 sm:mt-0 sm:w-auto" value={heat} onChange={(e) => setHeat(e.target.value)}>
                <option value="slow">太慢</option>
                <option value="ok">刚好</option>
                <option value="fast">太快</option>
              </select>
            </label>
            <label className="block">
              传送带抢菜
              <select className="mt-1 w-full rounded border px-2 py-2 sm:ml-2 sm:mt-0 sm:w-auto" value={grab} onChange={(e) => setGrab(e.target.value)}>
                <option value="few">太少冲突</option>
                <option value="ok">刚好</option>
                <option value="many">太凶</option>
              </select>
            </label>
            <label className="block">
              撑爆惩罚
              <select className="mt-1 w-full rounded border px-2 py-2 sm:ml-2 sm:mt-0 sm:w-auto" value={bust} onChange={(e) => setBust(e.target.value)}>
                <option value="light">太轻</option>
                <option value="ok">刚好</option>
                <option value="heavy">太重</option>
              </select>
            </label>
            <label className="block">
              技能 / 蘸料
              <select className="mt-1 w-full rounded border px-2 py-2 sm:ml-2 sm:mt-0 sm:w-auto" value={cards} onChange={(e) => setCards(e.target.value)}>
                <option value="weak">没存在感</option>
                <option value="ok">刚好</option>
                <option value="strong">太强</option>
              </select>
            </label>
            <textarea
              className="w-full rounded border border-[#7a4a22] p-2"
              rows={3}
              placeholder="还可以写具体卡点、看不懂的规则、想加的东西"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            {error && <p className="text-[#8b1e12]">{error}</p>}
            <div className="flex gap-2">
              <button className="rounded bg-[#8b1e12] px-4 py-2 text-[#f4e6c8]">提交</button>
              <button type="button" className="rounded px-4 py-2 underline" onClick={() => submit(true)}>
                跳过
              </button>
            </div>
          </form>
        )}
        <button type="button" className="mt-4 text-sm underline" onClick={() => setHidden(true)}>
          先回桌子
        </button>
      </div>
    </div>
  );
}
