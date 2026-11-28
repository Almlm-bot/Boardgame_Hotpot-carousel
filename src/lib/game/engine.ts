import { randomBytes, randomInt } from "node:crypto";
import {
  ALL_PRIVATE_IDS,
  FOODS,
  POTS,
  PRIVATE_BY_POT,
  PUBLIC_IDS,
} from "./cards";
import { copiesFromCounts, defaultDeckCounts } from "./decks";
import { accessCells, beltFraction, seenCell } from "./belt";
import type {
  ClientAction,
  Color,
  DeckCounts,
  PlayerState,
  PotCell,
  RoomState,
  Token,
} from "./types";
import { GameError } from "./types";

export { accessCells } from "./belt";

function uid(): string {
  return randomBytes(8).toString("hex");
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function log(state: RoomState, text: string) {
  state.events.push({ at: Date.now(), turn: state.turn, text });
  if (state.events.length > 240) state.events.splice(0, state.events.length - 240);
}

function player(state: RoomState, id: string): PlayerState {
  const p = state.players.find((x) => x.id === id);
  if (!p) throw new GameError("你不在这桌");
  return p;
}

function emptyPlayer(id: string, name: string, seat: number): PlayerState {
  return {
    id,
    name,
    seat,
    potId: null,
    cells: Array.from({ length: 9 }, () => null),
    stomach: 0,
    cap: 15,
    vp: 0,
    sauces: [],
    skills: [],
    privateHints: [],
    plates: [],
    tomatoEnergy: 0,
    skipTurns: 0,
    mushroomFirstBustUsed: false,
    extraEatNext: false,
    extraEatThisTurn: 1,
    ready: false,
    tookThisTurn: false,
    ateThisTurn: 0,
    skillUsedThisTurn: false,
    tomyumUsedThisTurn: false,
    kuaiKuaiActive: false,
    shunShuiActive: false,
    geKongSeat: null,
    pendingCombo: null,
    pendingPill: null,
    bustCount: 0,
  };
}

function assignSeats(players: PlayerState[]) {
  const map =
    players.length === 2 ? [0, 2] : players.length === 3 ? [0, 1, 2] : [0, 1, 2, 3];
  players.forEach((p, i) => {
    p.seat = map[i] ?? i;
  });
}

function roomDecks(state: RoomState): DeckCounts {
  return state.decks ?? defaultDeckCounts();
}

function makePublicDeck(counts: Record<string, number>): Token[] {
  const tokens: Token[] = [];
  for (const id of PUBLIC_IDS) {
    const n = Math.max(0, Math.floor(counts[id] ?? 0));
    for (let i = 0; i < n; i++) {
      tokens.push({ uid: uid(), defId: id, beltTurn: 0 });
    }
  }
  return shuffle(tokens);
}

export const BELT_STEP_MS = 1400;

/** Move the belt clockwise and refill holes. One step per BELT_STEP_MS while the meal is in play. */
export function advanceBelt(state: RoomState, now: number): number {
  if (state.phase !== "action") return 0;
  if (!state.beltStepMs) state.beltStepMs = BELT_STEP_MS;
  if (!state.beltAnchorAt) {
    state.beltAnchorAt = now;
    return 0;
  }
  let steps = Math.floor((now - state.beltAnchorAt) / state.beltStepMs);
  if (steps <= 0) return 0;
  const cap = 2000;
  if (steps > cap) {
    state.beltAnchorAt += (steps - cap) * state.beltStepMs;
    steps = cap;
  }
  for (let i = 0; i < steps; i++) {
    rotateBelt(state);
    refill(state);
  }
  state.beltAnchorAt += steps * state.beltStepMs;
  return steps;
}

function stomachRoom(p: PlayerState): number {
  return p.cap - p.stomach;
}

export function winnerIds(players: PlayerState[]): string[] {
  const contenders = players.filter((p) => p.vp >= 30);
  if (contenders.length === 0) return [];
  const best = Math.max(...contenders.map(stomachRoom));
  return contenders.filter((p) => stomachRoom(p) === best).map((p) => p.id);
}

function refill(state: RoomState) {
  for (let i = 0; i < 20; i++) {
    if (!state.belt[i] && state.deck.length > 12) {
      const token = state.deck.shift();
      if (!token) break;
      token.beltTurn = state.turn;
      state.belt[i] = token;
    }
  }
}

function rotateBelt(state: RoomState) {
  const last = state.belt[19];
  for (let i = 19; i > 0; i--) state.belt[i] = state.belt[i - 1];
  state.belt[0] = last;
}

function tickHeat(state: RoomState) {
  for (const p of state.players) {
    for (const cell of p.cells) {
      if (cell && cell.placedTurn < state.turn) {
        cell.heat = Math.max(0, cell.heat - 1);
      }
    }
  }
}

function firstEmptyPot(p: PlayerState): number {
  return p.cells.findIndex((c) => !c);
}

function drawFrom(
  deck: string[],
  discard: string[],
  counts: Record<string, number>,
): string | null {
  if (deck.length === 0) {
    deck.push(...shuffle(discard.splice(0, discard.length)));
  }
  if (deck.length === 0) {
    deck.push(...shuffle(copiesFromCounts(counts)));
  }
  return deck.shift() ?? null;
}

function drawSauce(state: RoomState, p: PlayerState): boolean {
  if (p.sauces.length >= 2) return false;
  const card = drawFrom(state.sauceDeck, state.sauceDiscard, roomDecks(state).sauces);
  if (!card) return false;
  p.sauces.push(card);
  return true;
}

function drawSkill(state: RoomState, p: PlayerState): boolean {
  if (p.skills.length >= 3) return false;
  const card = drawFrom(state.skillDeck, state.skillDiscard, roomDecks(state).skills);
  if (!card) return false;
  p.skills.push(card);
  return true;
}

function spendSkill(state: RoomState, p: PlayerState, skillId: string) {
  const i = p.skills.indexOf(skillId);
  if (i < 0) throw new GameError("你没有这张技能");
  if (p.skillUsedThisTurn) throw new GameError("本拍已用过技能");
  p.skills.splice(i, 1);
  state.skillDiscard.push(skillId);
  p.skillUsedThisTurn = true;
}

function colorCount(p: PlayerState, color: Color): number {
  return p.cells.filter((c) => c && FOODS[c.token.defId]?.color === color).length;
}

function maybeCombo(state: RoomState, p: PlayerState, color: Color) {
  if (colorCount(p, color) !== 3) return;
  if (p.pendingCombo) return;
  const sauceFree = p.sauces.length < 2;
  const skillFree = p.skills.length < 3;
  if (!sauceFree && !skillFree) {
    log(state, `${p.name} 凑齐 3 ${color}，但技能与蘸料都满，未摸牌`);
    if (p.sauces.includes("plum")) {
      p.stomach = Math.max(0, p.stomach - 1);
      log(state, `${p.name} 糖醋酸梅：胃 −1`);
    }
    return;
  }
  if (sauceFree && !skillFree) {
    drawSauce(state, p);
    log(state, `${p.name} 同色连击，自动摸蘸料`);
  } else if (skillFree && !sauceFree) {
    drawSkill(state, p);
    log(state, `${p.name} 同色连击，自动摸技能`);
  } else {
    p.pendingCombo = { color };
    log(state, `${p.name} 同色连击，请选择摸技能或蘸料`);
  }
  if (p.sauces.includes("plum")) {
    p.stomach = Math.max(0, p.stomach - 1);
    log(state, `${p.name} 糖醋酸梅：胃 −1`);
  }
}

function canAct(p: PlayerState, kind: "take" | "eat" | "skill" | "free") {
  if (p.skipTurns > 0) throw new GameError("撑爆跳过：本拍不能行动");
  if (p.pendingCombo) throw new GameError("请先选择连击摸牌");
  if (p.pendingPill && kind !== "eat") throw new GameError("请先确认是否使用健胃消食片");
  if (p.ready) throw new GameError("你已结束本拍");
}

function placeInPot(state: RoomState, p: PlayerState, token: Token, fromBeltTurn: number) {
  const slot = firstEmptyPot(p);
  if (slot < 0) throw new GameError("九宫格已满");
  const def = FOODS[token.defId];
  if (!def) throw new GameError("未知食材");
  const cell: PotCell = {
    token,
    heat: def.steps,
    satietyMod: 0,
    placedTurn: state.turn,
  };
  p.cells[slot] = cell;
  if (p.sauces.includes("full") && fromBeltTurn === state.turn && state.turn > 0) {
    p.vp += 1;
    log(state, `${p.name} 特调麻酱：新菜下锅 +1 VP`);
  }
  maybeCombo(state, p, def.color);
  return slot;
}

function computeEat(state: RoomState, p: PlayerState, cellIndex: number) {
  const cell = p.cells[cellIndex];
  if (!cell) throw new GameError("该格没有菜");
  if (cell.heat !== 0) throw new GameError("火候未到 0，还不能吃");
  const def = FOODS[cell.token.defId];
  if (!def) throw new GameError("未知食材");
  const isOwner = def.kind === "private" && def.pot === p.potId;

  let satiety = Math.max(0, def.satiety + cell.satietyMod);
  if (p.sauces.includes("garlic") && def.color === "red") {
    satiety = Math.max(1, satiety - 1);
  }

  let vp = def.vp;
  if (p.potId === "spicy" && def.color === "red") vp += 1;
  if (p.potId === "tomato" && def.color === "green") vp += 1;
  if (p.potId === "tomyum" && def.color === "blue") {
    if (!(isOwner && def.effect === "tom_yum_shrimp")) vp += 2;
  }
  if (p.sauces.includes("soy") && def.color === "blue") vp += 1;
  if (p.sauces.includes("leek") && (def.color === "green" || def.color === "yellow")) vp += 1;
  if (p.sauces.includes("chili") && p.stomach < p.cap && p.cap - p.stomach <= 3) {
    vp += 1;
  }
  if (p.potId === "mushroom") {
    const colors = new Set(
      p.cells.filter(Boolean).map((c) => FOODS[c!.token.defId]?.color),
    );
    if (["red", "blue", "green", "yellow"].every((c) => colors.has(c as Color))) {
      vp += 2;
    }
  }
  if (isOwner && def.effect === "goose_intestine") {
    const remains = p.cells.some(
      (c, i) => i !== cellIndex && c && FOODS[c.token.defId]?.color === "red",
    );
    if (remains) vp += 2;
  }
  return { cell, def, isOwner, satiety, vp };
}

function applySuccessfulEat(
  state: RoomState,
  p: PlayerState,
  cellIndex: number,
  satiety: number,
  vp: number,
) {
  const cell = p.cells[cellIndex]!;
  const def = FOODS[cell.token.defId]!;
  const isOwner = def.kind === "private" && def.pot === p.potId;
  p.cells[cellIndex] = null;
  p.stomach += satiety;
  p.vp += vp;
  p.ateThisTurn += 1;
  p.plates.push({
    uid: cell.token.uid,
    defId: def.id,
    color: def.color,
    vp,
    turn: state.turn,
    spat: false,
  });
  if (p.potId === "tomato" && def.color === "green") {
    p.tomatoEnergy = Math.min(3, p.tomatoEnergy + 1);
  }
  if (isOwner && def.effect === "gluten") {
    p.stomach = Math.max(0, p.stomach - 1);
  }
  if (isOwner && def.effect === "soup_bao") {
    p.tomatoEnergy = Math.min(3, p.tomatoEnergy + 2);
  }
  if (isOwner && def.effect === "ribs") {
    p.cap += 2;
    log(state, `${p.name} 滋补菌汤小排：胃上限永久 +2（现 ${p.cap}）`);
  }
  if (isOwner && def.effect === "lemongrass") {
    p.extraEatNext = true;
    log(state, `${p.name} 香茅草烤鱼块：下回合可多吃 1 份`);
  }
  if (isOwner && def.effect === "frog") {
    if (drawSkill(state, p)) log(state, `${p.name} 麻辣牛蛙：免费抽 1 技能`);
    else log(state, `${p.name} 麻辣牛蛙：技能已满，未抽到`);
  }
  log(state, `${p.name} 吃下 ${def.name}（饱腹 ${satiety}，+${vp} VP）`);
}

function spitHighest(p: PlayerState) {
  const live = p.plates.filter((x) => !x.spat);
  if (live.length === 0) return null;
  const maxVp = Math.max(...live.map((x) => x.vp));
  const candidates = live.filter((x) => x.vp === maxVp);
  const newest = candidates[candidates.length - 1];
  newest.spat = true;
  p.vp = Math.max(0, p.vp - newest.vp);
  return newest;
}

function bust(state: RoomState, p: PlayerState) {
  p.bustCount += 1;
  const mushroomFirst = p.potId === "mushroom" && !p.mushroomFirstBustUsed;
  if (mushroomFirst) {
    p.mushroomFirstBustUsed = true;
    log(state, `${p.name} 撑爆！菌菇第一次豁免吐盘`);
  } else {
    const spat = spitHighest(p);
    if (spat) {
      const name = FOODS[spat.defId]?.name ?? spat.defId;
      log(state, `${p.name} 撑爆，吐出 ${name}（退 ${spat.vp} VP）`);
    } else {
      log(state, `${p.name} 撑爆，没有可吐的盘子`);
    }
  }
  p.skipTurns = 1;
  p.stomach = Math.floor(p.cap / 2);
  p.pendingPill = null;
  log(state, `${p.name} 跳过下一拍，胃重置为 ${p.stomach}`);
}

function injectPrivates(state: RoomState) {
  const counts = roomDecks(state).foods;
  const extra: Token[] = [];
  for (const id of ALL_PRIVATE_IDS) {
    const n = Math.max(0, Math.floor(counts[id] ?? 0));
    for (let i = 0; i < n; i++) {
      extra.push({ uid: uid(), defId: id, beltTurn: state.turn });
    }
  }
  if (extra.length === 0) {
    log(state, "第一轮结束，本局未配置私房菜");
    return;
  }
  state.deck = shuffle([...state.deck, ...extra]);
  log(state, `第一轮结束，${extra.length} 道私房菜洗入补货堆`);
}

function checkEnd(state: RoomState) {
  const contenders = state.players.filter((p) => p.vp >= 30);
  if (contenders.length === 0) return false;
  state.phase = "ended";
  state.winners = winnerIds(state.players);
  const names = state.players
    .filter((p) => state.winners.includes(p.id))
    .map((p) => p.name)
    .join("、");
  if (contenders.length === 1) {
    log(state, `终局！${names} 达到 30，大胃王`);
  } else if (state.winners.length === 1) {
    log(state, `终局！同时达到 30，剩余胃量更多：${names} 为大胃王`);
  } else {
    log(state, `终局！同时达到 30 且剩余胃量相同，并列大胃王：${names}`);
  }
  return true;
}

function nextBeat(state: RoomState) {
  if (!state.roundOneDone) {
    state.roundOneDone = true;
    injectPrivates(state);
  }
  state.turn += 1;
  tickHeat(state);
  for (const p of state.players) {
    const skipping = p.skipTurns > 0;
    if (skipping) p.skipTurns -= 1;
    p.ready = skipping;
    p.tookThisTurn = false;
    p.ateThisTurn = 0;
    p.skillUsedThisTurn = false;
    p.tomyumUsedThisTurn = false;
    p.kuaiKuaiActive = false;
    p.shunShuiActive = false;
    p.geKongSeat = null;
    p.extraEatThisTurn = p.extraEatNext ? 2 : 1;
    p.extraEatNext = false;
    p.pendingCombo = null;
    p.pendingPill = null;
  }
  state.lastTakes = [];
  log(state, `第 ${state.turn} 拍：全场火候 −1。传送带仍在自行转动`);
}

function tryAdvance(state: RoomState) {
  if (state.phase !== "action") return;
  if (state.players.some((p) => p.pendingCombo || p.pendingPill)) return;
  const waiting = state.players.filter((p) => p.skipTurns === 0);
  const group = waiting.length ? waiting : state.players;
  if (!group.every((p) => p.ready)) return;
  if (checkEnd(state)) return;
  nextBeat(state);
}

function beginDeal(state: RoomState) {
  assignSeats(state.players);
  const decks = roomDecks(state);
  state.decks = decks;
  state.sauceDeck = shuffle(copiesFromCounts(decks.sauces));
  state.skillDeck = shuffle(copiesFromCounts(decks.skills));
  state.sauceDiscard = [];
  state.skillDiscard = [];
  state.deck = makePublicDeck(decks.foods);
  state.belt = Array.from({ length: 20 }, () => null);
  state.turn = 0;
  refill(state);
  state.turn = 1;
  for (const p of state.players) {
    const pot = p.potId ? POTS[p.potId] : POTS.spicy;
    p.cap = pot.cap;
    p.privateHints = p.potId
      ? PRIVATE_BY_POT[p.potId].filter((id) => (decks.foods[id] ?? 0) > 0)
      : [];
    p.extraEatThisTurn = 1;
    drawSauce(state, p);
    drawSauce(state, p);
  }
  state.phase = "action";
  state.beltAnchorAt = Date.now();
  state.beltStepMs = BELT_STEP_MS;
  log(state, "开局：传送带铺满并开始持续顺时针转，每人抽 2 张蘸料。第 1 拍开始");
}

export function createRoomState(
  code: string,
  hostId: string,
  hostName: string,
  hasPassword: boolean,
  decks: DeckCounts = defaultDeckCounts(),
): RoomState {
  return {
    code,
    hostId,
    hasPassword,
    phase: "lobby",
    turn: 0,
    roundOneDone: false,
    belt: Array.from({ length: 20 }, () => null),
    deck: [],
    sauceDeck: [],
    skillDeck: [],
    sauceDiscard: [],
    skillDiscard: [],
    decks,
    players: [emptyPlayer(hostId, hostName, 0)],
    lastTakes: [],
    events: [{ at: Date.now(), turn: 0, text: `${hostName} 开了房间 ${code}` }],
    winners: [],
    matchId: null,
    createdAt: Date.now(),
  };
}

export function joinState(state: RoomState, userId: string, name: string) {
  const existing = state.players.find((p) => p.id === userId);
  if (existing) {
    existing.name = name;
    return;
  }
  if (state.phase !== "lobby") throw new GameError("对局已开始，只能由原账号重连");
  if (state.players.length >= 4) throw new GameError("房间已满");
  state.players.push(emptyPlayer(userId, name, state.players.length));
  log(state, `${name} 入座`);
}

function takeFood(state: RoomState, p: PlayerState, cellIndex: number, tokenUid?: string) {
  canAct(p, "take");
  if (p.tookThisTurn) throw new GameError("本拍已经拿过菜");
  const reach = accessCells(p);
  let index = cellIndex;
  if (tokenUid) {
    const logical = state.belt.findIndex((token) => token?.uid === tokenUid);
    if (logical >= 0) index = logical;
  }
  const fraction = beltFraction(state.beltAnchorAt, state.beltStepMs, Date.now());
  const visible = seenCell(index, fraction);
  if (!reach.includes(visible) && !reach.includes(index)) {
    throw new GameError("这格不在你的夹菜范围");
  }
  const token = state.belt[index];
  if (token && (!tokenUid || token.uid === tokenUid)) {
    state.belt[index] = null;
    placeInPot(state, p, token, token.beltTurn);
    p.tookThisTurn = true;
    state.lastTakes.push({
      turn: state.turn,
      cellIndex,
      playerId: p.id,
      tokenUid: token.uid,
    });
    log(state, `${p.name} 从 ${cellIndex} 格夹走 ${FOODS[token.defId]?.name}`);
    return;
  }
  const rec = state.lastTakes.find(
    (t) => t.turn === state.turn && t.cellIndex === cellIndex,
  );
  if (rec && p.kuaiKuaiActive && rec.playerId !== p.id) {
    const victim = player(state, rec.playerId);
    const idx = victim.cells.findIndex((c) => c?.token.uid === rec.tokenUid);
    if (idx < 0) throw new GameError("那盘菜已经不在锅里，截胡失败");
    const stolen = victim.cells[idx]!;
    victim.cells[idx] = null;
    const slot = firstEmptyPot(p);
    if (slot < 0) throw new GameError("九宫格已满，截胡失败");
    stolen.placedTurn = state.turn;
    p.cells[slot] = stolen;
    p.tookThisTurn = true;
    rec.playerId = p.id;
    maybeCombo(state, p, FOODS[stolen.token.defId]?.color ?? "white");
    log(state, `${p.name} 快筷截胡，抢走 ${FOODS[stolen.token.defId]?.name}`);
    return;
  }
  throw new GameError("这格是空的");
}

function eatFood(
  state: RoomState,
  p: PlayerState,
  cellIndex: number,
  usePill?: boolean,
  force?: boolean,
) {
  canAct(p, "eat");
  if (p.ateThisTurn >= p.extraEatThisTurn) throw new GameError("本拍吃的份数已满");
  const preview = computeEat(state, p, cellIndex);
  let stomachNow = p.stomach;
  if (usePill) {
    if (!p.skills.includes("xiaoshi")) throw new GameError("没有健胃消食片");
    if (p.skillUsedThisTurn && p.pendingPill?.cell !== cellIndex) {
      throw new GameError("本拍已用过技能");
    }
    if (!p.skillUsedThisTurn) spendSkill(state, p, "xiaoshi");
    stomachNow = Math.max(0, stomachNow - 3);
    p.stomach = stomachNow;
    log(state, `${p.name} 打出健胃消食片，胃 −3 → ${p.stomach}`);
    p.pendingPill = null;
  }
  const wouldBust = stomachNow + preview.satiety >= p.cap;
  if (wouldBust && !force && !usePill && p.skills.includes("xiaoshi") && !p.skillUsedThisTurn) {
    p.pendingPill = { cell: cellIndex };
    log(state, `${p.name} 即将撑爆，可打出健胃消食片`);
    return;
  }
  p.pendingPill = null;
  if (wouldBust) {
    p.cells[cellIndex] = null;
    p.ateThisTurn += 1;
    log(state, `${p.name} 吃 ${preview.def.name} 撑爆，本拍这口作废`);
    bust(state, p);
    return;
  }
  applySuccessfulEat(state, p, cellIndex, preview.satiety, preview.vp);
}

function playSkill(state: RoomState, p: PlayerState, action: Extract<ClientAction, { type: "skill" }>) {
  canAct(p, "skill");
  const { skillId } = action;
  if (skillId === "xiaoshi") {
    spendSkill(state, p, skillId);
    p.stomach = Math.max(0, p.stomach - 3);
    log(state, `${p.name} 健胃消食片：胃 → ${p.stomach}`);
    return;
  }
  if (skillId === "kuaikuai") {
    spendSkill(state, p, skillId);
    p.kuaiKuaiActive = true;
    log(state, `${p.name} 快筷截胡：本拍夹菜最高优先`);
    return;
  }
  if (skillId === "shunshui") {
    spendSkill(state, p, skillId);
    p.shunShuiActive = true;
    log(state, `${p.name} 顺水推舟：夹菜范围 +2`);
    return;
  }
  if (skillId === "gekong") {
    if (!action.opponentId) throw new GameError("请选择一名对手");
    const opp = player(state, action.opponentId);
    if (opp.id === p.id) throw new GameError("不能隔空夹自己");
    spendSkill(state, p, skillId);
    p.geKongSeat = opp.seat;
    log(state, `${p.name} 隔空夹菜：对准 ${opp.name} 面前 3 格`);
    return;
  }
  if (skillId === "cuishu") {
    const targets = action.targets ?? [];
    if (targets.length === 0 || targets.length > 2) throw new GameError("催熟请选 1–2 份己锅食材");
    for (const t of targets) {
      if (t.playerId !== p.id) throw new GameError("催熟只能选自己锅");
      const cell = p.cells[t.cell];
      if (!cell) throw new GameError("所选格子是空的");
    }
    spendSkill(state, p, skillId);
    for (const t of targets) {
      const cell = p.cells[t.cell]!;
      cell.heat = Math.max(0, cell.heat - 1);
    }
    log(state, `${p.name} 猛火催熟：${targets.length} 份火候 −1`);
    return;
  }
  if (skillId === "kongwen") {
    const targets = action.targets ?? [];
    if (targets.length === 0 || targets.length > 2) throw new GameError("控温请选 1–2 份食材");
    for (const t of targets) {
      const owner = player(state, t.playerId);
      if (!owner.cells[t.cell]) throw new GameError("所选格子是空的");
    }
    spendSkill(state, p, skillId);
    for (const t of targets) {
      const owner = player(state, t.playerId);
      const cell = owner.cells[t.cell]!;
      cell.heat = Math.min(3, cell.heat + 1);
    }
    log(state, `${p.name} 加汤控温：${targets.length} 份火候 +1`);
    return;
  }
  throw new GameError("未知技能");
}

export function applyAction(
  state: RoomState,
  userId: string,
  action: ClientAction,
): RoomState {
  const next = structuredClone(state) as RoomState;
  const me = player(next, userId);

  if (action.type === "start") {
    if (me.id !== next.hostId) throw new GameError("只有房主可以开局");
    if (next.phase !== "lobby") throw new GameError("已经开过局");
    if (next.players.length < 2 || next.players.length > 4) {
      throw new GameError("需要 2–4 名玩家");
    }
    next.phase = "pot_select";
    for (const p of next.players) p.potId = null;
    log(next, "请同时选锅，可以选重复的锅");
    return next;
  }

  if (action.type === "selectPot") {
    if (next.phase !== "pot_select") throw new GameError("现在不是选锅阶段");
    if (!POTS[action.potId]) throw new GameError("未知锅底");
    me.potId = action.potId;
    log(next, `${me.name} 选择了 ${POTS[action.potId].name}`);
    if (next.players.every((p) => p.potId)) beginDeal(next);
    return next;
  }

  if (next.phase === "ended") throw new GameError("对局已结束");
  if (next.phase !== "action" && action.type !== "forceReady") {
    throw new GameError("还没开局");
  }
  if (next.phase === "action") advanceBelt(next, Date.now());

  if (action.type === "take") takeFood(next, me, action.cell, action.tokenUid);
  else if (action.type === "eat") eatFood(next, me, action.cell, action.usePill, action.force);
  else if (action.type === "skill") playSkill(next, me, action);
  else if (action.type === "tomato") {
    canAct(me, "free");
    if (me.potId !== "tomato") throw new GameError("只有番茄锅能花番茄能量");
    if (me.tomatoEnergy < 1) throw new GameError("没有番茄能量");
    const cell = me.cells[action.cell];
    if (!cell) throw new GameError("该格没有菜");
    const def = FOODS[cell.token.defId];
    const current = Math.max(0, (def?.satiety ?? 0) + cell.satietyMod);
    if (current <= 1) throw new GameError("饱腹已经最低");
    cell.satietyMod -= 1;
    me.tomatoEnergy -= 1;
    log(next, `${me.name} 花 1 层番茄能量，${def?.name} 饱腹 −1`);
  } else if (action.type === "tomyum") {
    canAct(me, "free");
    if (me.potId !== "tomyum") throw new GameError("只有冬阴功能拨火候");
    if (me.tomyumUsedThisTurn) throw new GameError("本拍已用过酸辣开胃");
    const cell = me.cells[action.cell];
    if (!cell) throw new GameError("该格没有菜");
    const def = FOODS[cell.token.defId];
    const max = def?.steps ?? 3;
    const nextHeat = cell.heat + action.delta;
    if (nextHeat < 0 || nextHeat > max) throw new GameError("超出该菜火候范围");
    cell.heat = nextHeat;
    me.tomyumUsedThisTurn = true;
    log(next, `${me.name} 酸辣开胃：${def?.name} 火候 ${action.delta > 0 ? "+" : ""}${action.delta}`);
  } else if (action.type === "combo") {
    if (!me.pendingCombo) throw new GameError("没有待选的连击");
    if (action.kind === "sauce") {
      if (!drawSauce(next, me)) throw new GameError("蘸料槽已满");
      log(next, `${me.name} 连击摸了蘸料`);
    } else {
      if (!drawSkill(next, me)) throw new GameError("技能槽已满");
      log(next, `${me.name} 连击摸了技能`);
    }
    me.pendingCombo = null;
  } else if (action.type === "ready") {
    if (me.pendingCombo) throw new GameError("请先选择连击摸牌");
    if (me.pendingPill) throw new GameError("请先确认撑爆处理");
    me.ready = true;
    log(next, `${me.name} 结束本拍`);
    tryAdvance(next);
  } else if (action.type === "forceReady") {
    if (me.id !== next.hostId) throw new GameError("只有房主可以催拍");
    for (const p of next.players) {
      if (!p.pendingCombo && !p.pendingPill) p.ready = true;
    }
    log(next, "房主催拍，未决行动的玩家视为结束");
    tryAdvance(next);
  }

  return next;
}

export function publicView(state: RoomState) {
  return {
    ...state,
    decks: undefined,
    deckCount: state.deck.length,
    sauceCount: state.sauceDeck.length,
    skillCount: state.skillDeck.length,
    serverNow: Date.now(),
  };
}

export function matchSummary(state: RoomState) {
  return {
    matchId: state.matchId,
    code: state.code,
    turn: state.turn,
    endedAt: Date.now(),
    winners: state.winners,
    players: state.players.map((p) => ({
      id: p.id,
      name: p.name,
      potId: p.potId,
      vp: p.vp,
      bustCount: p.bustCount,
      stomach: p.stomach,
      cap: p.cap,
      plates: p.plates,
      sauces: p.sauces,
      skills: p.skills,
    })),
    events: state.events,
  };
}
