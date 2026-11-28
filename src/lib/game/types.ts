export type Color = "red" | "blue" | "green" | "yellow" | "white";
export type PotId = "spicy" | "tomato" | "mushroom" | "tomyum";
export type Phase = "lobby" | "pot_select" | "action" | "ended";

export type PrivateEffect =
  | "goose_intestine"
  | "frog"
  | "soup_bao"
  | "gluten"
  | "bamboo_fungus"
  | "ribs"
  | "tom_yum_shrimp"
  | "lemongrass";

export interface FoodDef {
  id: string;
  name: string;
  color: Color;
  steps: number;
  satiety: number;
  vp: number;
  kind: "public" | "private";
  pot?: PotId;
  effect?: PrivateEffect;
}

export interface SauceDef {
  id: string;
  name: string;
  text: string;
}

export interface SkillDef {
  id: string;
  name: string;
  window: string;
  text: string;
}

export interface Token {
  uid: string;
  defId: string;
  beltTurn: number;
}

export interface PotCell {
  token: Token;
  heat: number;
  satietyMod: number;
  placedTurn: number;
}

export interface Plate {
  uid: string;
  defId: string;
  color: Color;
  vp: number;
  turn: number;
  spat: boolean;
}

export interface TakeRecord {
  turn: number;
  cellIndex: number;
  playerId: string;
  tokenUid: string;
}

export interface GameEvent {
  at: number;
  turn: number;
  text: string;
}

export interface PlayerState {
  id: string;
  name: string;
  seat: number;
  potId: PotId | null;
  cells: (PotCell | null)[];
  stomach: number;
  cap: number;
  vp: number;
  sauces: string[];
  skills: string[];
  privateHints: string[];
  plates: Plate[];
  tomatoEnergy: number;
  skipTurns: number;
  mushroomFirstBustUsed: boolean;
  extraEatNext: boolean;
  extraEatThisTurn: number;
  ready: boolean;
  tookThisTurn: boolean;
  ateThisTurn: number;
  skillUsedThisTurn: boolean;
  tomyumUsedThisTurn: boolean;
  kuaiKuaiActive: boolean;
  shunShuiActive: boolean;
  geKongSeat: number | null;
  pendingCombo: { color: Color } | null;
  pendingPill: { cell: number } | null;
  bustCount: number;
}

export interface DeckCounts {
  foods: Record<string, number>;
  sauces: Record<string, number>;
  skills: Record<string, number>;
}

export interface RoomState {
  code: string;
  hostId: string;
  hasPassword: boolean;
  phase: Phase;
  turn: number;
  roundOneDone: boolean;
  belt: (Token | null)[];
  /** When the current belt layout became current. The belt steps on its own from here. */
  beltAnchorAt?: number;
  beltStepMs?: number;
  deck: Token[];
  sauceDeck: string[];
  skillDeck: string[];
  sauceDiscard: string[];
  skillDiscard: string[];
  decks?: DeckCounts;
  players: PlayerState[];
  lastTakes: TakeRecord[];
  events: GameEvent[];
  winners: string[];
  matchId: string | null;
  createdAt: number;
}

export type ClientAction =
  | { type: "start" }
  | { type: "selectPot"; potId: PotId }
  | { type: "take"; cell: number; tokenUid?: string }
  | { type: "eat"; cell: number; usePill?: boolean; force?: boolean }
  | { type: "skill"; skillId: string; targets?: { playerId: string; cell: number }[]; opponentId?: string }
  | { type: "tomato"; cell: number }
  | { type: "tomyum"; cell: number; delta: 1 | -1 }
  | { type: "combo"; kind: "skill" | "sauce" }
  | { type: "ready" }
  | { type: "forceReady" };

export class GameError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GameError";
  }
}
