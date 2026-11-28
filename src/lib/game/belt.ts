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

/** Six cells on the edge facing this seat, clockwise, including both corners of that edge. */
export const EDGES: number[][] = [
  [19, 0, 1, 2, 3, 4],
  [4, 5, 6, 7, 8, 9],
  [9, 10, 11, 12, 13, 14],
  [14, 15, 16, 17, 18, 19],
];

export function accessCells(p: PlayerState): number[] {
  const set = new Set<number>();
  const edge = EDGES[p.seat] ?? [];
  for (const c of edge) set.add(c);
  if (p.shunShuiActive) {
    const tip = edge[edge.length - 1] ?? 0;
    set.add((tip + 1) % 20);
    set.add((tip + 2) % 20);
  }
  if (p.geKongSeat != null) {
    for (const c of MIDS[p.geKongSeat] ?? []) set.add(c);
  }
  return [...set];
}

export const SEAT_LABEL = ["上", "右", "下", "左"];

/** Quarter-turns clockwise so this seat's edge is the near side of the table. */
export function turnsToFace(seat: number): number {
  return (2 - seat + 4) % 4;
}

export function rotateCell(c: number, r: number, turns: number): [number, number] {
  let col = c;
  let row = r;
  const n = ((turns % 4) + 4) % 4;
  for (let i = 0; i < n; i++) {
    const nextCol = 5 - row;
    const nextRow = col;
    col = nextCol;
    row = nextRow;
  }
  return [col, row];
}

export function beltSteps(anchor: number | undefined, step: number | undefined, now: number): number {
  if (!anchor || !step) return 0;
  const elapsed = now - anchor;
  if (elapsed <= 0) return 0;
  return Math.floor(elapsed / step);
}

export function beltFraction(anchor: number | undefined, step: number | undefined, now: number): number {
  if (!anchor || !step) return 0;
  const elapsed = now - anchor;
  if (elapsed <= 0) return 0;
  return (elapsed % step) / step;
}

/** Cell a tile is drawn on: the cell it has mostly entered. */
export function seenCell(index: number, fraction: number): number {
  const base = ((index % 20) + 20) % 20;
  if (fraction >= 0.5) return (base + 1) % 20;
  return base;
}

export function displayPoint(index: number, fraction: number, turns: number): [number, number] {
  const [c0, r0] = rotateCell(...BELT_POS[index % 20], turns);
  const [c1, r1] = rotateCell(...BELT_POS[(index + 1) % 20], turns);
  return [c0 + (c1 - c0) * fraction, r0 + (r1 - r0) * fraction];
}
