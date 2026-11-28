import { COLOR_HEX, FOODS } from "@/lib/game/cards";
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
      <div className={`grid place-items-center rounded-md bg-black/10 text-[10px] text-black/30 ${compact ? "h-10" : "h-14"}`}>
        空
      </div>
    );
  }
  const def = FOODS[token.defId];
  const bg = COLOR_HEX[def?.color ?? "white"];
  const dark = def?.color === "white";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={`food-chip w-full ${compact ? "px-1.5 py-1" : "px-2 py-1.5"} text-left ${dim ? "opacity-50" : ""}`}
      style={{ background: bg, color: dark ? "#3b2416" : "#fffaf0" }}
    >
      <div className={`font-semibold leading-tight ${compact ? "text-[10px]" : "text-xs"}`}>
        {def?.name ?? token.defId}
      </div>
      <div className={`opacity-90 ${compact ? "text-[9px]" : "text-[10px]"}`}>
        {heat != null ? `火${heat}` : `步${def?.steps}`} · 胃{def?.satiety} · {def?.vp}分
      </div>
    </button>
  );
}
