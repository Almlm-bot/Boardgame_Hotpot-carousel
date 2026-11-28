"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { FOODS, POTS } from "@/lib/game/cards";
import type { ClientAction, PotId, RoomState } from "@/lib/game/types";
import { BeltBoard } from "./BeltBoard";
import { PlayerMat, PotPicker } from "./PlayerMat";
import { SurveyModal } from "./SurveyModal";

type RoomView = RoomState & { deckCount: number; serverNow?: number };

async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value);
  } catch {
    const el = document.createElement("textarea");
    el.value = value;
    el.setAttribute("readonly", "");
    el.style.position = "fixed";
    el.style.left = "-9999px";
    document.body.appendChild(el);
    el.select();
    document.execCommand("copy");
    el.remove();
  }
}

export function GameTable({ code }: { code: string }) {
  const [room, setRoom] = useState<RoomView | null>(null);
  const [meId, setMeId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [joinPassword, setJoinPassword] = useState("");
  const [needPassword, setNeedPassword] = useState(false);
  const [skillMode, setSkillMode] = useState<string | null>(null);
  const [targets, setTargets] = useState<{ playerId: string; cell: number }[]>([]);
  const [copied, setCopied] = useState("");
  const [codeCopied, setCodeCopied] = useState(false);

  const refresh = useCallback(async () => {
    const d = await api<{ room: RoomView }>(`/api/rooms/${code}`);
    setRoom(d.room);
  }, [code]);

  useEffect(() => {
    api<{ user: { id: string } | null }>("/api/auth/me").then((d) => {
      if (!d.user) {
        window.location.href = "/";
        return;
      }
      setMeId(d.user.id);
    });
  }, []);

  useEffect(() => {
    if (!meId) return;
    let stop = false;
    async function enter() {
      try {
        await api(`/api/rooms/${code}`, { method: "POST", body: JSON.stringify({}) });
        await refresh();
      } catch (err) {
        const msg = err instanceof Error ? err.message : "";
        if (msg.includes("密码")) setNeedPassword(true);
        else setError(msg);
      }
    }
    enter();
    const t = setInterval(() => {
      if (!stop) refresh().catch(() => undefined);
    }, 500);
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, [meId, code, refresh]);

  async function act(action: ClientAction) {
    setError("");
    try {
      const d = await api<{ room: RoomView }>(`/api/rooms/${code}/action`, {
        method: "POST",
        body: JSON.stringify(action),
      });
      setRoom(d.room);
      setSkillMode(null);
      setTargets([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "失败");
    }
  }

  async function joinWithPassword(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api(`/api/rooms/${code}`, {
        method: "POST",
        body: JSON.stringify({ password: joinPassword }),
      });
      setNeedPassword(false);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "失败");
    }
  }

  const me = room?.players.find((p) => p.id === meId);
  const selected = useMemo(() => {
    const s = new Set<string>();
    for (const t of targets) s.add(`${t.playerId}:${t.cell}`);
    return s;
  }, [targets]);

  function onCell(playerId: string, cell: number) {
    if (skillMode === "cuishu" || skillMode === "kongwen") {
      setTargets((prev) => {
        const key = `${playerId}:${cell}`;
        const exists = prev.some((t) => `${t.playerId}:${t.cell}` === key);
        if (exists) return prev.filter((t) => `${t.playerId}:${t.cell}` !== key);
        const next = [...prev, { playerId, cell }];
        return next.slice(-2);
      });
      return;
    }
    if (playerId === meId) {
      const food = me?.cells[cell];
      if (food?.heat === 0) act({ type: "eat", cell });
    }
  }

  function onSkill(id: string) {
    if (id === "cuishu" || id === "kongwen") {
      setSkillMode(id);
      setTargets([]);
      return;
    }
    if (id === "gekong") {
      setSkillMode("gekong");
      return;
    }
    act({ type: "skill", skillId: id });
  }

  function confirmSkill() {
    if (!skillMode) return;
    act({ type: "skill", skillId: skillMode, targets });
  }

  if (needPassword) {
    return (
      <main className="mx-auto max-w-md px-3 py-10 sm:px-4 sm:py-16">
        <form onSubmit={joinWithPassword} className="panel">
          <h1 className="display text-2xl">房间 {code} 需要密码</h1>
          <input
            className="mt-4 w-full rounded border border-[#7a4a22] px-3 py-2"
            value={joinPassword}
            onChange={(e) => setJoinPassword(e.target.value)}
            autoComplete="current-password"
          />
          {error && <p className="mt-2 text-sm text-[#8b1e12]">{error}</p>}
          <button className="btn-chili mt-4 w-full">加入</button>
        </form>
      </main>
    );
  }

  if (!room || !meId) {
    return <p className="p-10 text-center text-[#f4e6c8]">正在上桌…</p>;
  }

  const share = room.matchId ? `${window.location.origin}/match/${room.matchId}` : "";
  const phase = room.phase;
  const hostId = room.hostId;
  const playerCount = room.players.length;

  function actionButtons() {
    return (
      <>
        {phase === "lobby" && meId === hostId && (
          <button type="button" onClick={() => act({ type: "start" })} className="btn-gold">
            开局（{playerCount} 人）
          </button>
        )}
        {phase === "action" && me && !me.ready && (
          <button
            type="button"
            onClick={() => act({ type: "ready" })}
            className="rounded bg-[#3d6b3a] px-4 py-2 font-semibold text-white"
          >
            结束本拍
          </button>
        )}
        {phase === "action" && meId === hostId && (
          <button type="button" onClick={() => act({ type: "forceReady" })} className="cream-text rounded bg-black/30 px-3 py-2 text-sm">
            催拍
          </button>
        )}
        <a href="/" className="cream-text grid place-items-center rounded bg-black/30 px-3 py-2 text-sm">
          回大厅
        </a>
      </>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-3 py-4 pb-24 text-[#2a140c] md:pb-4">
      <header className="cream-text mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <div className="room-code display text-5xl tracking-[0.35em]">{room.code}</div>
            <button
              type="button"
              className="cream-text rounded bg-black/30 px-3 py-2 text-sm"
              onClick={() => {
                copyText(room.code).then(() => setCodeCopied(true));
              }}
            >
              {codeCopied ? "已复制" : "复制房间码"}
            </button>
          </div>
          <div className="text-xs opacity-80">
            {room.hasPassword ? "有密码 · " : ""}
            {room.phase === "lobby" && "等待开局"}
            {room.phase === "pot_select" && "同时选锅"}
            {room.phase === "action" && `第 ${room.turn} 拍`}
            {room.phase === "ended" && "终局"}
            {room.phase !== "lobby" && ` · 牌库 ${room.deckCount}（保留 ≥12）`}
          </div>
        </div>
        <div className="hidden flex-wrap gap-2 md:flex">{actionButtons()}</div>
      </header>

      {error && (
        <div className="mb-3 rounded bg-[#f4e6c8] px-3 py-2 text-sm text-[#8b1e12]">{error}</div>
      )}

      {room.phase === "lobby" && (
        <section className="panel p-5">
          <h2 className="display text-2xl">座位</h2>
          <ul className="mt-3 space-y-1">
            {room.players.map((p) => (
              <li key={p.id}>
                {p.name}
                {p.id === room.hostId ? "（房主）" : ""}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm opacity-70">2–4 人即可开局。可以重连同一账号。</p>
        </section>
      )}

      {room.phase === "pot_select" && (
        <section className="panel p-5">
          <h2 className="display text-2xl">同时选锅（可重复）</h2>
          {me?.potId ? (
            <p className="mt-3">你选了 {POTS[me.potId].name}，等其他人…</p>
          ) : (
            <div className="mt-4">
              <PotPicker onPick={(potId: PotId) => act({ type: "selectPot", potId })} />
            </div>
          )}
        </section>
      )}

      {(room.phase === "action" || room.phase === "ended") && (
        <div className="hotpot-table space-y-3">
          <div className="flex flex-wrap justify-center gap-2">
            {room.players
              .filter((p) => p.id !== meId)
              .map((p) => {
                const pot = p.potId ? POTS[p.potId] : null;
                const fullness = Math.min(100, Math.round((p.stomach / Math.max(1, p.cap)) * 100));
                return (
                  <div key={p.id} className="rival-plate">
                    <div className="text-xs opacity-70">{p.name}</div>
                    <div className="font-semibold">{pot?.name ?? "未选锅"}</div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#e7c9a4]">
                      <div className="h-full bg-[#c23b2a]" style={{ width: `${fullness}%` }} />
                    </div>
                    <div className="mt-1 flex justify-between text-xs">
                      <span>饱腹 {p.stomach}/{p.cap}</span>
                      <span className="font-semibold text-[#8b1e12]">{p.vp} VP</span>
                    </div>
                    {skillMode === "gekong" && (
                      <button
                        type="button"
                        className="mt-2 w-full rounded bg-[#8b1e12] px-2 py-1 text-xs text-[#f4e6c8]"
                        onClick={() => act({ type: "skill", skillId: "gekong", opponentId: p.id })}
                      >
                        隔空对准
                      </button>
                    )}
                    {skillMode === "kongwen" && (
                      <div className="mt-2 grid grid-cols-3 gap-1">
                        {p.cells.map((cell, i) => (
                          <button
                            key={i}
                            type="button"
                            className="rounded bg-white/80 px-1 py-1 text-[10px]"
                            onClick={() => onCell(p.id, i)}
                          >
                            {cell ? FOODS[cell.token.defId]?.name.slice(0, 2) : "空"}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
          <BeltBoard
            belt={room.belt}
            me={me}
            moving={room.phase === "action"}
            beltAnchorAt={room.beltAnchorAt}
            beltStepMs={room.beltStepMs}
            serverNow={room.serverNow}
            onTake={(tokenUid, cell) => act({ type: "take", cell, tokenUid })}
          />
          {me && (
            <PlayerMat
              player={me}
              mine
              selected={selected}
              onCell={onCell}
              onSkill={onSkill}
              onTomato={(cell) => act({ type: "tomato", cell })}
              onTomyum={(cell, delta) => act({ type: "tomyum", cell, delta })}
            />
          )}
          <div className="space-y-3">
            {skillMode && (
              <div className="panel text-sm">
                {skillMode === "cuishu" && "猛火催熟：点己锅 1–2 份，再确认。"}
                {skillMode === "kongwen" && "加汤控温：点任意锅 1–2 份，再确认。"}
                {skillMode === "gekong" && "隔空夹菜：点对面的人。"}
                {targets.length > 0 && skillMode !== "gekong" && (
                  <button type="button" className="mt-2 mr-2 min-h-11 rounded bg-[#8b1e12] px-3 py-2 text-[#f4e6c8] sm:mt-0" onClick={confirmSkill}>
                    确认打出
                  </button>
                )}
                <button type="button" className="mt-2 min-h-11 text-xs underline sm:mt-0" onClick={() => { setSkillMode(null); setTargets([]); }}>
                  取消
                </button>
              </div>
            )}
            {me?.pendingCombo && (
              <div className="panel p-3">
                同色连击！摸一张：
                <button className="mt-2 mr-2 min-h-11 rounded bg-[#8b1e12] px-3 py-2 text-[#f4e6c8]" onClick={() => act({ type: "combo", kind: "skill" })}>
                  技能
                </button>
                <button className="mt-2 min-h-11 rounded bg-[#7a4a22] px-3 py-2 text-[#f4e6c8]" onClick={() => act({ type: "combo", kind: "sauce" })}>
                  蘸料
                </button>
              </div>
            )}
            {me?.pendingPill && (
              <div className="panel p-3">
                即将撑爆（{FOODS[me.cells[me.pendingPill.cell]?.token.defId ?? ""]?.name}）。
                <button className="mt-2 mr-2 min-h-11 rounded bg-[#3d6b3a] px-3 py-2 text-white" onClick={() => act({ type: "eat", cell: me.pendingPill!.cell, usePill: true })}>
                  用消食片再吃
                </button>
                <button className="mt-2 min-h-11 rounded bg-[#8b1e12] px-3 py-2 text-[#f4e6c8]" onClick={() => act({ type: "eat", cell: me.pendingPill!.cell, force: true })}>
                  硬吃撑爆
                </button>
              </div>
            )}
            <ol className="panel max-h-28 overflow-auto p-3 text-xs">
              {[...room.events].reverse().slice(0, 12).map((e, i) => (
                <li key={`${e.at}-${i}`}>
                  <span className="opacity-50">T{e.turn}</span> {e.text}
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}

      {room.phase === "ended" && room.matchId && (
        <p className="cream-text mt-3 text-center">
          战报：<a className="underline" href={`/match/${room.matchId}`}>{`/match/${room.matchId}`}</a>
        </p>
      )}
      {room.phase === "ended" && room.matchId && me && (
        <SurveyModal
          matchId={room.matchId}
          shareUrl={share}
          winners={room.players.filter((p) => room.winners.includes(p.id))}
          onCopied={() => setCopied("已复制战报链接")}
        />
      )}
      {copied && <p className="mt-2 text-center text-[#e0b052]">{copied}</p>}
      <div className="sticky-actions">{actionButtons()}</div>
    </main>
  );
}
