import type { FoodDef, PotId, SauceDef, SkillDef } from "./types";

export const POTS: Record<
  PotId,
  { id: PotId; name: string; cap: number; passive: string; accent: string }
> = {
  spicy: {
    id: "spicy",
    name: "麻辣红油锅",
    cap: 15,
    passive: "嗜辣如命：红肉熟吃 +1 VP",
    accent: "#c23b2a",
  },
  tomato: {
    id: "tomato",
    name: "番茄浓汤锅",
    cap: 17,
    passive: "鲜蔬契约：蔬菜熟吃 +1 VP。番茄能量 0–3，花 1 层减锅内某菜 1 饱腹",
    accent: "#d4533b",
  },
  mushroom: {
    id: "mushroom",
    name: "菌菇清汤锅",
    cap: 15,
    passive: "五味调和：吃时九宫格有红蓝绿黄 +2 VP。第一次撑爆不吐盘",
    accent: "#7a5a3a",
  },
  tomyum: {
    id: "tomyum",
    name: "冬阴功锅",
    cap: 14,
    passive: "海鲜狂欢：海鲜熟吃 +2 VP。酸辣开胃：行动阶段免费拨 1 份火候 ±1",
    accent: "#c47a22",
  },
};

export const FOODS: Record<string, FoodDef> = {
  beef: { id: "beef", name: "极品肥牛卷", color: "red", steps: 2, satiety: 3, vp: 4, kind: "public" },
  tripe: { id: "tripe", name: "鲜切脆毛肚", color: "red", steps: 1, satiety: 2, vp: 3, kind: "public" },
  duck: { id: "duck", name: "九尺鲜鸭肠", color: "red", steps: 1, satiety: 2, vp: 3, kind: "public" },
  throat: { id: "throat", name: "精品猪黄喉", color: "red", steps: 2, satiety: 3, vp: 4, kind: "public" },
  shrimp: { id: "shrimp", name: "手打黑虎虾滑", color: "blue", steps: 3, satiety: 2, vp: 5, kind: "public" },
  cuttle: { id: "cuttle", name: "深海墨鱼仔", color: "blue", steps: 2, satiety: 2, vp: 3, kind: "public" },
  basa: { id: "basa", name: "嫩滑巴沙鱼", color: "blue", steps: 2, satiety: 2, vp: 3, kind: "public" },
  scallop: { id: "scallop", name: "蒜蓉大扇贝", color: "blue", steps: 3, satiety: 3, vp: 5, kind: "public" },
  baby: { id: "baby", name: "高山娃娃菜", color: "green", steps: 2, satiety: 1, vp: 2, kind: "public" },
  spinach: { id: "spinach", name: "嫩叶菠菜", color: "green", steps: 1, satiety: 1, vp: 2, kind: "public" },
  enoki: { id: "enoki", name: "鲜金针菇", color: "green", steps: 2, satiety: 1, vp: 2, kind: "public" },
  napa: { id: "napa", name: "甜脆大白菜", color: "green", steps: 2, satiety: 1, vp: 2, kind: "public" },
  bell: { id: "bell", name: "黄金响铃卷", color: "yellow", steps: 1, satiety: 2, vp: 3, kind: "public" },
  tofu: { id: "tofu", name: "老卤冻豆腐", color: "yellow", steps: 3, satiety: 2, vp: 4, kind: "public" },
  skin: { id: "skin", name: "千张油豆皮", color: "yellow", steps: 2, satiety: 2, vp: 3, kind: "public" },
  pork: { id: "pork", name: "现炸小酥肉", color: "yellow", steps: 1, satiety: 3, vp: 4, kind: "public" },

  goose: { id: "goose", name: "极品九尺鹅肠", color: "white", steps: 1, satiety: 2, vp: 6, kind: "private", pot: "spicy", effect: "goose_intestine" },
  tender: { id: "tender", name: "手切吊龙嫩牛", color: "white", steps: 2, satiety: 3, vp: 7, kind: "private", pot: "spicy" },
  frog: { id: "frog", name: "麻辣特色牛蛙", color: "white", steps: 3, satiety: 3, vp: 8, kind: "private", pot: "spicy", effect: "frog" },
  goldbeef: { id: "goldbeef", name: "黄金浓汤肥牛", color: "white", steps: 2, satiety: 2, vp: 6, kind: "private", pot: "tomato" },
  bao: { id: "bao", name: "番茄菌菇汤包", color: "white", steps: 2, satiety: 1, vp: 5, kind: "private", pot: "tomato", effect: "soup_bao" },
  gluten: { id: "gluten", name: "浓汤吸汁面筋", color: "white", steps: 1, satiety: 2, vp: 5, kind: "private", pot: "tomato", effect: "gluten" },
  porcini: { id: "porcini", name: "野生牛肝菌拼盘", color: "white", steps: 2, satiety: 1, vp: 6, kind: "private", pot: "mushroom" },
  bamboo: { id: "bamboo", name: "竹荪酿虾滑", color: "white", steps: 3, satiety: 2, vp: 7, kind: "private", pot: "mushroom", effect: "bamboo_fungus" },
  ribs: { id: "ribs", name: "滋补菌汤小排", color: "white", steps: 3, satiety: 3, vp: 7, kind: "private", pot: "mushroom", effect: "ribs" },
  tshrimp: { id: "tshrimp", name: "冬阴功大头虾", color: "white", steps: 2, satiety: 2, vp: 7, kind: "private", pot: "tomyum", effect: "tom_yum_shrimp" },
  squid: { id: "squid", name: "泰式鲜鱿鱼花", color: "white", steps: 1, satiety: 2, vp: 6, kind: "private", pot: "tomyum" },
  lemon: { id: "lemon", name: "香茅草烤鱼块", color: "white", steps: 2, satiety: 2, vp: 6, kind: "private", pot: "tomyum", effect: "lemongrass" },
};

export const PUBLIC_IDS = [
  "beef", "tripe", "duck", "throat",
  "shrimp", "cuttle", "basa", "scallop",
  "baby", "spinach", "enoki", "napa",
  "bell", "tofu", "skin", "pork",
] as const;

export const PRIVATE_BY_POT: Record<PotId, string[]> = {
  spicy: ["goose", "tender", "frog"],
  tomato: ["goldbeef", "bao", "gluten"],
  mushroom: ["porcini", "bamboo", "ribs"],
  tomyum: ["tshrimp", "squid", "lemon"],
};

export const ALL_PRIVATE_IDS = Object.values(PRIVATE_BY_POT).flat();

export const SAUCES: Record<string, SauceDef> = {
  garlic: { id: "garlic", name: "川味香油蒜泥碟", text: "捞出红色食材时，该菜占用胃容量 −1（最低 1）" },
  soy: { id: "soy", name: "秘制海鲜酱油碟", text: "捞出蓝色食材时额外 +1 VP" },
  leek: { id: "leek", name: "麻酱腐乳韭菜花", text: "捞出绿色或黄色食材时额外 +1 VP" },
  chili: { id: "chili", name: "干碟辣椒面", text: "胃距离上限 ≤3 且未撑爆时，本回合捞出的菜各额外 +1 VP" },
  plum: { id: "plum", name: "糖醋酸梅解腻汁", text: "成功同色连击时，除摸牌外胃容量 −1" },
  full: { id: "full", name: "特调麻酱全料碗", text: "本回合夹到刚从牌库补上传送带的新菜，下锅时 +1 VP" },
};

export const SKILLS: Record<string, SkillDef> = {
  kuaikuai: { id: "kuaikuai", name: "快筷截胡", window: "夹菜", text: "本回合同步夹菜最高优先，同时指向同一菜时归你" },
  cuishu: { id: "cuishu", name: "猛火催熟", window: "火候", text: "己锅最多 2 份火候各 −1（到 0 当拍可吃）" },
  kongwen: { id: "kongwen", name: "加汤控温", window: "任意", text: "己或对手锅最多 2 份火候各 +1（更生，最高 3）" },
  xiaoshi: { id: "xiaoshi", name: "健胃消食片", window: "紧急", text: "胃 −3（最低 0），可在将撑爆时打出" },
  shunshui: { id: "shunshui", name: "顺水推舟", window: "夹菜", text: "本回合可拿范围沿传送带前方再 +2 格" },
  gekong: { id: "gekong", name: "隔空夹菜", window: "夹菜", text: "本回合可从任意对手面前 3 格夹 1 份" },
};

export const SAUCE_IDS = Object.keys(SAUCES);
export const SKILL_IDS = Object.keys(SKILLS);

export const COLOR_LABEL: Record<string, string> = {
  red: "红肉",
  blue: "海鲜",
  green: "蔬菜",
  yellow: "豆制品",
  white: "私房菜",
};

export const COLOR_HEX: Record<string, string> = {
  red: "#c43b32",
  blue: "#2b6cb0",
  green: "#2f855a",
  yellow: "#d69e2e",
  white: "#f7f3ea",
};

/** Belt/pot labels on a phone; full name stays on title / desktop. */
export const FOOD_SHORT: Record<string, string> = {
  beef: "肥牛",
  tripe: "毛肚",
  duck: "鸭肠",
  throat: "黄喉",
  shrimp: "虾滑",
  cuttle: "墨鱼",
  basa: "巴沙",
  scallop: "扇贝",
  baby: "娃娃菜",
  spinach: "菠菜",
  enoki: "金针菇",
  napa: "白菜",
  bell: "响铃卷",
  tofu: "冻豆腐",
  skin: "豆皮",
  pork: "小酥肉",
  goose: "鹅肠",
  tender: "吊龙",
  frog: "牛蛙",
  goldbeef: "浓汤肥牛",
  bao: "汤包",
  gluten: "面筋",
  porcini: "牛肝菌",
  bamboo: "竹荪虾滑",
  ribs: "菌汤小排",
  tshrimp: "大头虾",
  squid: "鱿鱼花",
  lemon: "香茅鱼",
};
