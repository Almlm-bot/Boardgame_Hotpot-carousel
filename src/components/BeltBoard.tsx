"use client";

import { useEffect, useRef } from "react";
import { accessCells, BELT_POS, SEAT_LABEL } from "@/lib/game/belt";
import type { PlayerState, Token } from "@/lib/game/types";
import { FoodChip } from "./FoodChip";

function cellAt(index: number, progress: number): [number, number] {
  const [c0, r0] = BELT_POS[index];
  const [c1, r1] = BELT_POS[(index + 1) % BELT_POS.length];
  return [c0 + (c1 - c0) * progress, r0 + (r1 - r0) * progress];
}

export function BeltBoard({
  belt,
  me,
  onTake,
  moving,
  beltAnchorAt,
  beltStepMs,
  serverNow,
}: {
  belt: (Token | null)[];
  me: PlayerState | undefined;
  onTake: (cell: number) => void;
  moving: boolean;
  beltAnchorAt?: number;
  beltStepMs?: number;
  serverNow?: number;
}) {
  const reach = new Set(me ? accessCells(me) : []);
  const chips = useRef(new Map<string, HTMLDivElement>());
  const skew = useRef(0);
  const stamp = `${beltAnchorAt ?? 0}:${serverNow ?? 0}:${belt.map((t) => t?.uid ?? "").join(",")}`;

  function progressNow() {
    if (!moving || !beltAnchorAt || !beltStepMs) return 0;
    const elapsed = Date.now() + skew.current - beltAnchorAt;
    if (elapsed <= 0) return 0;
    return (elapsed % beltStepMs) / beltStepMs;
  }

  function place(index: number, progress: number, el: HTMLDivElement | null) {
    if (!el) return;
    const [c, r] = cellAt(index, progress);
    el.style.left = `${(c / 6) * 100}%`;
    el.style.top = `${(r / 6) * 100}%`;
  }

  useEffect(() => {
    if (serverNow) skew.current = serverNow - Date.now();
    const progress = progressNow();
    belt.forEach((token, index) => {
      if (!token) return;
      place(index, progress, chips.current.get(token.uid) ?? null);
    });
    if (!moving || !beltAnchorAt || !beltStepMs || !serverNow) return;
    let frame = 0;
    const loop = () => {
      const p = progressNow();
      belt.forEach((token, index) => {
        if (!token) return;
        place(index, p, chips.current.get(token.uid) ?? null);
      });
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
    // The frame loop reads the latest belt through this render's closure.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stamp, moving, beltAnchorAt, beltStepMs, serverNow]);

  return (
    <div className="belt-board relative mx-auto w-full max-w-[560px]">
      <div className="rounded-xl p-1 sm:p-2" style={{ background: "linear-gradient(145deg, #2b130c, #5a2e1d)" }}>
        <div className="relative">
          <div
            className="grid aspect-square"
            style={{
              gridTemplateColumns: "repeat(6, minmax(0, 1fr))",
              gridTemplateRows: "repeat(6, minmax(0, 1fr))",
            }}
          >
            {belt.map((_, i) => {
              const [c, r] = BELT_POS[i];
              const mine = reach.has(i);
              return (
                <div
                  key={i}
                  className={`min-h-0 min-w-0 p-0.5 ${mine ? "reach" : ""}`}
                  style={{ gridColumn: c + 1, gridRow: r + 1 }}
                >
                  <div className={`h-full min-h-10 rounded-md ${mine ? "bg-black/20" : "bg-black/10"}`} />
                </div>
              );
            })}
            <div
              className="grid place-items-center px-1 text-center text-[#f4e6c8]"
              style={{ gridColumn: "2 / 6", gridRow: "2 / 6" }}
            >
              <div>
                <div className="display text-base sm:text-2xl">旋转小火锅</div>
                <div className="text-[10px] opacity-80 sm:text-xs">传送带一直顺时针转</div>
                <div className="text-[10px] opacity-80 sm:text-xs">只夹面前格子里的菜</div>
                {me && <div className="mt-1 text-[10px] opacity-70 sm:text-[11px]">你在{SEAT_LABEL[me.seat]}座</div>}
              </div>
            </div>
          </div>
          <div className="pointer-events-none absolute inset-0">
            {belt.map((token, i) => {
              if (!token) return null;
              const mine = reach.has(i);
              const [c, r] = cellAt(i, 0);
              return (
                <div
                  key={token.uid}
                  ref={(el) => {
                    if (el) chips.current.set(token.uid, el);
                    else chips.current.delete(token.uid);
                  }}
                  className="pointer-events-auto absolute p-0.5"
                  style={{
                    left: `${(c / 6) * 100}%`,
                    top: `${(r / 6) * 100}%`,
                    width: `${100 / 6}%`,
                    height: `${100 / 6}%`,
                  }}
                >
                  <FoodChip
                    token={token}
                    compact
                    dim={!mine}
                    onClick={mine ? () => onTake(i) : undefined}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
