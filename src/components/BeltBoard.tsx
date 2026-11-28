import { accessCells, BELT_POS, SEAT_LABEL } from "@/lib/game/belt";
import type { PlayerState, Token } from "@/lib/game/types";
import { FoodChip } from "./FoodChip";

export function BeltBoard({
  belt,
  me,
  onTake,
}: {
  belt: (Token | null)[];
  me: PlayerState | undefined;
  onTake: (cell: number) => void;
}) {
  const reach = new Set(me ? accessCells(me) : []);
  return (
    <div className="belt-board relative mx-auto w-full max-w-[560px]">
      <div
        className="grid aspect-square gap-0.5 rounded-xl p-1 sm:gap-1 sm:p-2"
        style={{
          gridTemplateColumns: "repeat(6, minmax(0, 1fr))",
          gridTemplateRows: "repeat(6, minmax(0, 1fr))",
          background: "linear-gradient(145deg, #2b130c, #5a2e1d)",
        }}
      >
        {belt.map((token, i) => {
          const [c, r] = BELT_POS[i];
          const mine = reach.has(i);
          return (
            <div
              key={i}
              className={`min-h-0 min-w-0 ${mine ? "reach" : ""}`}
              style={{ gridColumn: c + 1, gridRow: r + 1 }}
            >
              <FoodChip
                token={token}
                compact
                dim={!mine}
                onClick={mine && token ? () => onTake(i) : undefined}
              />
            </div>
          );
        })}
        <div
          className="grid place-items-center px-1 text-center text-[#f4e6c8]"
          style={{ gridColumn: "2 / 6", gridRow: "2 / 6" }}
        >
          <div>
            <div className="display text-base sm:text-2xl">旋转小火锅</div>
            <div className="text-[10px] opacity-80 sm:text-xs">中间 3 格 + 两侧转角可夹</div>
            {me && <div className="mt-1 text-[10px] opacity-70 sm:text-[11px]">你在{SEAT_LABEL[me.seat]}座</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
