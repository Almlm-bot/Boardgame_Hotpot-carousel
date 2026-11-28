import { COLOR_HEX, FOOD_SHORT, FOODS } from "@/lib/game/cards";
import type { Token } from "@/lib/game/types";

export function FoodChip({
  token,
  heat,
  compact,
  onClick,
  dim,
}: {
  token: Token | null | undefined;
  heat?: number;
  compact?: boolean;
  onClick?: () => void;
  dim?: boolean;
}) {
  if (!token) {
    return (
      <div
        className={`grid h-full min-h-10 place-items-center rounded-md bg-black/10 text-[10px] text-black/30 ${compact ? "" : "h-14"}`}
      >
        空
      </div>
    );
  }
  const def = FOODS[token.defId];
  const bg = COLOR_HEX[def?.color ?? "white"];
  const dark = def?.color === "white";
  const full = def?.name ?? token.defId;
  const short = FOOD_SHORT[token.defId] ?? full;
  return (
    <button
      type="button"
      title={full}
      onClick={onClick}
      disabled={!onClick}
      className={`food-chip w-full ${compact ? "px-1 py-0.5" : "px-2 py-1.5"} text-left ${dim ? "opacity-50" : ""}`}
      style={{ background: bg, color: dark ? "#3b2416" : "#fffaf0" }}
    >
      <div className={`chip-name font-semibold leading-tight ${compact ? "text-[10px] sm:text-[11px]" : "text-xs"}`}>
        <span className="sm:hidden">{short}</span>
        <span className="hidden sm:inline">{full}</span>
      </div>
      <div className={`chip-stat opacity-90 ${compact ? "text-[9px] leading-none" : "text-[10px]"}`}>
        <span className="sm:hidden">
          {heat != null ? `火${heat}` : `步${def?.steps}`} {def?.vp}分
        </span>
        <span className="hidden sm:inline">
          {heat != null ? `火${heat}` : `步${def?.steps}`} · 胃{def?.satiety} · {def?.vp}分
        </span>
      </div>
    </button>
  );
}
