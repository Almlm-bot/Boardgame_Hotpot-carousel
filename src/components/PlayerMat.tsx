import { COLOR_HEX, FOODS, POTS, SAUCES, SKILLS } from "@/lib/game/cards";
import type { PlayerState, PotId } from "@/lib/game/types";
import { FoodChip } from "./FoodChip";

export function PlayerMat({
  player,
  mine,
  selected,
  onCell,
  onSkill,
  onTomato,
  onTomyum,
}: {
  player: PlayerState;
  mine: boolean;
  selected?: Set<string>;
  onCell?: (playerId: string, cell: number) => void;
  onSkill?: (id: string) => void;
  onTomato?: (cell: number) => void;
  onTomyum?: (cell: number, delta: 1 | -1) => void;
}) {
  const pot = player.potId ? POTS[player.potId] : null;
  const pct = Math.min(100, (player.stomach / Math.max(1, player.cap)) * 100);
  return (
    <section
      className="panel relative min-w-0 overflow-hidden p-3"
      style={{ borderColor: pot?.accent ?? "#7a4a22" }}
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <div>
          <div className="display text-lg">{pot?.name ?? "未选锅"}</div>
          <div className="text-xs opacity-80">
            {player.name}
            {player.skipTurns > 0 ? " · 撑爆跳过" : ""}
            {player.ready ? " · 已结束本拍" : ""}
          </div>
        </div>
        <div className="text-right">
          <div className="display text-2xl text-[#8b1e12]">{player.vp} VP</div>
          <div className="text-[11px] opacity-70">胃 {player.stomach}/{player.cap}</div>
        </div>
      </div>

      <p className="mb-2 text-[11px] leading-snug text-[#5a2e1d]/80">{pot?.passive}</p>

      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] gap-2 sm:gap-3">
        <div className="grid min-w-0 grid-cols-3 gap-1 sm:gap-1.5">
          {player.cells.map((cell, i) => {
            const key = `${player.id}:${i}`;
            const hot = selected?.has(key);
            return (
              <div key={i} className={`rounded-md p-0.5 ${hot ? "ring-2 ring-[#c23b2a]" : "bg-black/5"}`}>
                <FoodChip
                  token={cell?.token}
                  heat={cell?.heat}
                  compact
                  onClick={cell && onCell ? () => onCell(player.id, i) : undefined}
                />
                {mine && cell && player.potId === "tomyum" && (
                  <div className="mt-0.5 flex justify-center gap-1">
                    <button type="button" className="text-[10px]" onClick={() => onTomyum?.(i, -1)}>
                      −火
                    </button>
                    <button type="button" className="text-[10px]" onClick={() => onTomyum?.(i, 1)}>
                      +火
                    </button>
                  </div>
                )}
                {mine && cell && player.potId === "tomato" && player.tomatoEnergy > 0 && (
                  <button type="button" className="mt-0.5 w-full text-[10px]" onClick={() => onTomato?.(i)}>
                    减饱腹
                  </button>
                )}
              </div>
            );
          })}
        </div>
        <div className="flex w-8 flex-col items-center">
          <div className="text-[10px] font-bold text-[#8b1e12]">BUST</div>
          <div className="relative h-28 w-4 overflow-hidden rounded-full border border-[#8b1e12] bg-[#f7d2c4]">
            <div
              className="absolute bottom-0 w-full bg-gradient-to-t from-[#8b1e12] to-[#e07a3a]"
              style={{ height: `${pct}%` }}
            />
          </div>
          <div className="mt-1 text-[10px]">{player.cap}</div>
        </div>
      </div>

      {player.potId === "tomato" && (
        <div className="mt-2 text-xs">番茄能量：{"●".repeat(player.tomatoEnergy)}{"○".repeat(3 - player.tomatoEnergy)}</div>
      )}

      <div className="mt-2 grid grid-cols-2 gap-2">
        {([0, 1] as const).map((i) => {
          const id = player.sauces[i];
          const s = id ? SAUCES[id] : null;
          return (
            <div key={i} className="min-h-12 rounded border border-dashed border-[#7a4a22]/50 bg-white/40 p-1.5 text-[11px]">
              <div className="font-semibold">{s?.name ?? "蘸料槽"}</div>
              <div className="line-clamp-2 opacity-70 max-md:hidden">{s?.text ?? "空"}</div>
            </div>
          );
        })}
      </div>

      <div className="mt-2 flex gap-1">
        {([0, 1, 2] as const).map((i) => {
          const id = player.skills[i];
          const s = id ? SKILLS[id] : null;
          return (
            <button
              type="button"
              key={i}
              disabled={!mine || !s}
              onClick={() => s && onSkill?.(s.id)}
              className="min-h-12 min-w-0 flex-1 rounded bg-[#3b2416] px-1 py-1 text-left text-[11px] text-[#f4e6c8] disabled:opacity-60 sm:min-h-16 sm:px-1.5"
            >
              <div className="font-semibold leading-tight">{s?.name ?? "技能"}</div>
              <div className="hidden opacity-80 md:block">{s?.text ?? "空"}</div>
            </button>
          );
        })}
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-1 text-[11px]">
          <div className="font-semibold">专属提示（对你有 buff）</div>
          <div className="opacity-80">
            {player.privateHints.map((id) => FOODS[id]?.name).filter(Boolean).join("、") || "选锅后显示"}
          </div>
        </div>
        <div className="flex gap-1">
          {(["red", "blue", "green", "yellow", "white"] as const).map((c) => (
            <span
              key={c}
              title={c}
              className="h-5 w-5 rounded-full border border-black/20"
              style={{
                background: COLOR_HEX[c],
                opacity: player.plates.some((p) => p.color === c && !p.spat) ? 1 : 0.25,
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

export function PotPicker({ onPick }: { onPick: (id: PotId) => void }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {(Object.values(POTS) as (typeof POTS)[PotId][]).map((pot) => (
        <button
          type="button"
          key={pot.id}
          onClick={() => onPick(pot.id)}
          className="panel min-h-11 p-4 text-left transition hover:-translate-y-0.5"
          style={{ borderColor: pot.accent }}
        >
          <div className="display text-xl">{pot.name}</div>
          <div className="text-sm opacity-80">胃上限 {pot.cap}</div>
          <p className="mt-2 text-xs leading-relaxed">{pot.passive}</p>
        </button>
      ))}
    </div>
  );
}
