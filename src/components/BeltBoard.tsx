"use client";

import { useEffect, useRef } from "react";
import {
  accessCells,
  beltFraction,
  beltSteps,
  BELT_POS,
  displayPoint,
  rotateCell,
  seenCell,
  turnsToFace,
} from "@/lib/game/belt";
import type { PlayerState, Token } from "@/lib/game/types";
import { FoodChip } from "./FoodChip";

type TakeHandler = (tokenUid: string, cell: number) => void;

function poseAt(
  baseIndex: number,
  anchor: number | undefined,
  step: number | undefined,
  moving: boolean,
  turns: number,
  now: number,
) {
  const steps = moving ? beltSteps(anchor, step, now) : 0;
  const fraction = moving ? beltFraction(anchor, step, now) : 0;
  const logical = (baseIndex + steps) % 20;
  return {
    logical,
    seen: seenCell(logical, fraction),
    point: displayPoint(logical, fraction, turns),
  };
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
  onTake: TakeHandler;
  moving: boolean;
  beltAnchorAt?: number;
  beltStepMs?: number;
  serverNow?: number;
}) {
  const reach = new Set(me ? accessCells(me) : []);
  const turns = turnsToFace(me?.seat ?? 2);
  const chips = useRef(new Map<string, HTMLDivElement>());
  const skew = useRef(0);
  const latest = useRef({
    belt,
    beltAnchorAt,
    beltStepMs,
    moving,
    reach,
    onTake,
    turns,
  });

  useEffect(() => {
    latest.current = { belt, beltAnchorAt, beltStepMs, moving, reach, onTake, turns };
    if (serverNow) skew.current = serverNow - Date.now();
  });

  useEffect(() => {
    let frame = 0;
    const draw = () => {
      const { belt: tokens, reach: zone } = latest.current;
      tokens.forEach((token, index) => {
        if (!token) return;
        const el = chips.current.get(token.uid);
        if (!el) return;
        const { beltAnchorAt: anchor, beltStepMs: step, moving: live, turns: face } = latest.current;
        const { seen, point } = poseAt(index, anchor, step, live, face, Date.now() + skew.current);
        const [c, r] = point;
        el.style.left = `${(c / 6) * 100}%`;
        el.style.top = `${(r / 6) * 100}%`;
        const allowed = zone.has(seen);
        el.style.pointerEvents = allowed ? "auto" : "none";
        el.style.opacity = allowed ? "1" : "0.45";
      });
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

  function takeUid(uid: string, now: number) {
    const { belt: tokens, reach: zone, onTake: take, beltAnchorAt: anchor, beltStepMs: step, moving: live, turns: face } =
      latest.current;
    const base = tokens.findIndex((token) => token?.uid === uid);
    if (base < 0) return;
    const { seen } = poseAt(base, anchor, step, live, face, now);
    if (!zone.has(seen)) return;
    take(uid, seen);
  }

  function takeCell(cell: number, now: number) {
    const { belt: tokens, reach: zone, onTake: take, beltAnchorAt: anchor, beltStepMs: step, moving: live, turns: face } =
      latest.current;
    if (!zone.has(cell)) return;
    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];
      if (!token) continue;
      if (poseAt(i, anchor, step, live, face, now).seen === cell) {
        take(token.uid, cell);
        return;
      }
    }
  }

  return (
    <div className="belt-board relative mx-auto w-full max-w-[640px]">
      <div className="rounded-[28px] p-2 sm:p-3" style={{ background: "radial-gradient(circle at 50% 45%, #6a3018, #2b130c 72%)" }}>
        <div className="relative">
          <div
            className="grid aspect-square"
            style={{
              gridTemplateColumns: "repeat(6, minmax(0, 1fr))",
              gridTemplateRows: "repeat(6, minmax(0, 1fr))",
            }}
          >
            {belt.map((_, i) => {
              const [c, r] = rotateCell(BELT_POS[i][0], BELT_POS[i][1], turns);
              const mine = reach.has(i);
              return (
                <div
                  key={i}
                  className={`min-h-0 min-w-0 p-0.5 ${mine ? "reach" : ""}`}
                  style={{ gridColumn: c + 1, gridRow: r + 1 }}
                >
                  <button
                    type="button"
                    aria-label={mine ? `夹第 ${i} 格` : "传送带"}
                    disabled={!mine}
                    onClick={() => takeCell(i, Date.now() + skew.current)}
                    className={`h-full min-h-10 w-full rounded-md ${mine ? "bg-[#e0b052]/25" : "bg-black/25"}`}
                  />
                </div>
              );
            })}
            <div
              className="grid place-items-center px-2 text-center text-[#f4e6c8]"
              style={{ gridColumn: "2 / 6", gridRow: "2 / 6" }}
            >
              <div>
                <div className="display text-xl sm:text-3xl">旋转小火锅</div>
                <div className="mt-1 text-[11px] opacity-80 sm:text-xs">近侧虚线是你能夹的格子</div>
                <div className="text-[11px] opacity-80 sm:text-xs">点你看见的那盘菜</div>
              </div>
            </div>
          </div>
          <div className="pointer-events-none absolute inset-0">
            {belt.map((token, i) => {
              if (!token) return null;
              const [c, r] = displayPoint(i, 0, turns);
              return (
                <div
                  key={token.uid}
                  ref={(el) => {
                    if (el) chips.current.set(token.uid, el);
                    else chips.current.delete(token.uid);
                  }}
                  className="absolute p-0.5"
                  style={{
                    left: `${(c / 6) * 100}%`,
                    top: `${(r / 6) * 100}%`,
                    width: `${100 / 6}%`,
                    height: `${100 / 6}%`,
                  }}
                >
                  <FoodChip token={token} compact onClick={() => takeUid(token.uid, Date.now() + skew.current)} />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
