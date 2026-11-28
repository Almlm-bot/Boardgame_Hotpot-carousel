import type { PlayerState } from "./types";

export const MIDS: number[][] = [
  [1, 2, 3],
  [6, 7, 8],
  [11, 12, 13],
  [16, 17, 18],
];

export const CORNERS: number[][] = [
  [19, 0],
  [4, 5],
  [9, 10],
  [14, 15],
];

/** 6×6 ring, clockwise from top-left inner. */
export const BELT_POS: [number, number][] = [
  [1, 0],
  [2, 0],
  [3, 0],
  [4, 0],
  [5, 0],
  [5, 1],
  [5, 2],
  [5, 3],
  [5, 4],
  [5, 5],
  [4, 5],
  [3, 5],
  [2, 5],
  [1, 5],
  [0, 5],
  [0, 4],
  [0, 3],
  [0, 2],
  [0, 1],
  [0, 0],
];

export function accessCells(p: PlayerState): number[] {
  const set = new Set<number>();
  for (const c of MIDS[p.seat] ?? []) set.add(c);
  const left = CORNERS[p.seat];
  const right = CORNERS[(p.seat + 1) % 4];
  for (const c of left ?? []) set.add(c);
  for (const c of right ?? []) set.add(c);
  if (p.shunShuiActive) {
    const tip = right?.[1] ?? 0;
    set.add((tip + 1) % 20);
    set.add((tip + 2) % 20);
  }
  if (p.geKongSeat != null) {
    for (const c of MIDS[p.geKongSeat] ?? []) set.add(c);
  }
  return [...set];
}

export const SEAT_LABEL = ["上", "右", "下", "左"];
