import {
  ALL_PRIVATE_IDS,
  FOODS,
  PUBLIC_IDS,
  SAUCE_IDS,
  SAUCES,
  SKILL_IDS,
  SKILLS,
} from "./cards";
import type { DeckCounts } from "./types";

const MAX_COPIES = 12;

export function clampCopies(n: unknown): number {
  const v = typeof n === "number" ? n : Number(n);
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(MAX_COPIES, Math.floor(v)));
}

export function defaultDeckCounts(): DeckCounts {
  const foods: Record<string, number> = {};
  for (const id of PUBLIC_IDS) foods[id] = 3;
  for (const id of ALL_PRIVATE_IDS) foods[id] = 1;
  const sauces: Record<string, number> = {};
  for (const id of SAUCE_IDS) sauces[id] = 2;
  const skills: Record<string, number> = {};
  for (const id of SKILL_IDS) skills[id] = 2;
  return { foods, sauces, skills };
}

function overlay(
  keys: readonly string[],
  fallback: Record<string, number>,
  incoming: Record<string, unknown> | undefined,
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const id of keys) {
    if (incoming && Object.prototype.hasOwnProperty.call(incoming, id)) {
      out[id] = clampCopies(incoming[id]);
    } else {
      out[id] = clampCopies(fallback[id] ?? 0);
    }
  }
  return out;
}

export function normalizeDeckCounts(input: unknown): DeckCounts {
  const base = defaultDeckCounts();
  const raw =
    input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  const foodsIn =
    raw.foods && typeof raw.foods === "object"
      ? (raw.foods as Record<string, unknown>)
      : undefined;
  const saucesIn =
    raw.sauces && typeof raw.sauces === "object"
      ? (raw.sauces as Record<string, unknown>)
      : undefined;
  const skillsIn =
    raw.skills && typeof raw.skills === "object"
      ? (raw.skills as Record<string, unknown>)
      : undefined;
  return {
    foods: overlay([...PUBLIC_IDS, ...ALL_PRIVATE_IDS], base.foods, foodsIn),
    sauces: overlay(SAUCE_IDS, base.sauces, saucesIn),
    skills: overlay(SKILL_IDS, base.skills, skillsIn),
  };
}

export function copiesFromCounts(counts: Record<string, number>): string[] {
  const out: string[] = [];
  for (const [id, n] of Object.entries(counts)) {
    const copies = clampCopies(n);
    for (let i = 0; i < copies; i++) out.push(id);
  }
  return out;
}

export type CatalogRow = {
  id: string;
  name: string;
  group: string;
  kind: "food" | "sauce" | "skill";
};

export function catalogRows(): CatalogRow[] {
  const foodGroup: Record<string, string> = {
    red: "公牌 · 红肉",
    blue: "公牌 · 海鲜",
    green: "公牌 · 蔬菜",
    yellow: "公牌 · 豆制品",
    white: "私房菜（第 1 拍后洗入）",
  };
  const foods: CatalogRow[] = [...PUBLIC_IDS, ...ALL_PRIVATE_IDS].map((id) => ({
    id,
    name: FOODS[id]?.name ?? id,
    group: foodGroup[FOODS[id]?.color ?? "white"] ?? "食材",
    kind: "food",
  }));
  const sauces: CatalogRow[] = SAUCE_IDS.map((id) => ({
    id,
    name: SAUCES[id]?.name ?? id,
    group: "蘸料",
    kind: "sauce" as const,
  }));
  const skills: CatalogRow[] = SKILL_IDS.map((id) => ({
    id,
    name: SKILLS[id]?.name ?? id,
    group: "技能",
    kind: "skill" as const,
  }));
  return [...foods, ...sauces, ...skills];
}
