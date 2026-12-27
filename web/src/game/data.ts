// What the shops sell, and every number worth tuning. Draws nothing.
export type Pair = readonly [zh: string, en: string];
export type Slot = "top" | "bottom" | "dress" | "shoes" | "hat" | "bag" | "extra" | "thing";
export type ShopId = "clothes" | "shoes" | "extras" | "things";
export type StyleId = "cute" | "cool" | "elegant" | "sporty" | "cosy";
export type ColorId = "red" | "pink" | "yellow" | "green" | "blue" | "purple" | "white" | "black";

/** The player earns every coin by running a shop, so the purse starts empty. */
export const START_MONEY = 0;
/** Clothes waiting on the first morning, and the free parcel that comes every morning after that. */
export const FIRST_STOCK = 4;
export const PARCEL = 3;
/** The most customers in one opening of the player's own shop. */
export const VISITORS = 6;
/** Hearts needed for each shop level, and the shelf places each level has. */
export const LEVELS = [0, 8, 28, 70, 140, 240];
export const PLACES = [4, 6, 8, 10, 12, 12];
/** Asking prices, as a share of what a thing is worth. */
export const MARKS = [1.1, 1.4, 1.8] as const;
export const HOME_SPOTS = 9;

export const COLORS: Record<ColorId, { name: Pair; main: string; dark: string; light: string; deep: string }> = {
  red: { name: ["红色", "Red"], main: "#e2483d", dark: "#b92f2b", light: "#f78577", deep: "#7d1c20" },
  pink: { name: ["粉色", "Pink"], main: "#f48fb1", dark: "#dc6590", light: "#ffc3d6", deep: "#9c3a60" },
  yellow: { name: ["黄色", "Yellow"], main: "#f9c63c", dark: "#dd9a1c", light: "#ffe592", deep: "#8f5a0c" },
  green: { name: ["绿色", "Green"], main: "#58b368", dark: "#36894c", light: "#a0dba3", deep: "#1f5733" },
  blue: { name: ["蓝色", "Blue"], main: "#4a90d9", dark: "#2f6cb3", light: "#9cc9f5", deep: "#1d4170" },
  purple: { name: ["紫色", "Purple"], main: "#9a72d0", dark: "#734cab", light: "#cdb2f0", deep: "#472a72" },
  white: { name: ["白色", "White"], main: "#f7f3ec", dark: "#d9d0c4", light: "#ffffff", deep: "#81766b" },
  black: { name: ["黑色", "Black"], main: "#46434f", dark: "#2e2b36", light: "#77738a", deep: "#17151d" },
};
export const COLOR_IDS = Object.keys(COLORS) as ColorId[];

export const STYLES: Record<StyleId, Pair> = {
  cute: ["可爱", "cute"],
  cool: ["帅气", "cool"],
  elegant: ["优雅", "elegant"],
  sporty: ["运动", "sporty"],
  cosy: ["舒服", "cosy"],
};
export const STYLE_IDS = Object.keys(STYLES) as StyleId[];

export interface Kind { slot: Slot; name: Pair; worth: number; tier: 1 | 2 | 3; styles: StyleId[] }
const k = (slot: Slot, zh: string, en: string, worth: number, tier: 1 | 2 | 3, ...styles: StyleId[]): Kind => ({ slot, name: [zh, en], worth, tier, styles });

export const KINDS = {
  tee: k("top", "T恤", "T-shirt", 12, 1, "sporty", "cute"),
  knit: k("top", "条纹毛衣", "striped jumper", 20, 1, "cosy", "cute"),
  shirt: k("top", "衬衫", "shirt", 24, 1, "elegant"),
  hoodie: k("top", "连帽衫", "hoodie", 34, 2, "sporty", "cosy"),
  puffer: k("top", "羽绒服", "puffer jacket", 62, 2, "cool", "cosy"),
  tang: k("top", "唐装", "Tang jacket", 88, 3, "elegant", "cool"),

  shorts: k("bottom", "短裤", "shorts", 12, 1, "sporty"),
  jeans: k("bottom", "长裤", "trousers", 22, 1, "cool"),
  pleats: k("bottom", "百褶裙", "pleated skirt", 24, 1, "cute"),
  joggers: k("bottom", "运动裤", "joggers", 30, 2, "sporty", "cosy"),
  maxi: k("bottom", "长裙", "long skirt", 48, 2, "elegant"),

  sun: k("dress", "连衣裙", "sundress", 32, 1, "cute"),
  dungarees: k("dress", "背带裤", "dungarees", 44, 2, "cute", "cool"),
  qipao: k("dress", "旗袍", "qipao", 98, 3, "elegant"),
  gown: k("dress", "公主裙", "ball gown", 150, 3, "elegant", "cute"),

  sneakers: k("shoes", "运动鞋", "trainers", 18, 1, "sporty"),
  flats: k("shoes", "芭蕾鞋", "ballet flats", 16, 1, "cute", "elegant"),
  sandals: k("shoes", "凉鞋", "sandals", 14, 1, "cosy"),
  wellies: k("shoes", "雨靴", "rain boots", 26, 1, "cute"),
  boots: k("shoes", "皮靴", "leather boots", 56, 2, "cool"),
  hightops: k("shoes", "高帮鞋", "high-tops", 46, 2, "cool", "sporty"),
  heels: k("shoes", "水晶鞋", "crystal shoes", 120, 3, "elegant"),

  cap: k("hat", "棒球帽", "cap", 14, 1, "sporty", "cool"),
  bow: k("hat", "蝴蝶结", "hair bow", 12, 1, "cute"),
  beanie: k("hat", "毛线帽", "bobble hat", 18, 1, "cosy"),
  sunhat: k("hat", "草帽", "sun hat", 34, 2, "elegant", "cosy"),
  beret: k("hat", "贝雷帽", "beret", 38, 2, "cute", "elegant"),
  crown: k("hat", "小皇冠", "little crown", 130, 3, "elegant"),
  tote: k("bag", "帆布包", "tote bag", 20, 1, "cosy"),
  satchel: k("bag", "斜挎包", "shoulder bag", 42, 2, "cool", "elegant"),
  starbag: k("bag", "星星包", "star bag", 72, 3, "cute"),
  shades: k("extra", "墨镜", "sunglasses", 22, 1, "cool"),
  scarf: k("extra", "围巾", "scarf", 20, 1, "cosy"),
  beads: k("extra", "彩珠项链", "bead necklace", 16, 1, "cute"),
  earrings: k("extra", "星星耳环", "star earrings", 30, 2, "cute", "elegant"),
  pearls: k("extra", "珍珠项链", "pearl necklace", 84, 3, "elegant"),

  candle: k("thing", "香薰蜡烛", "scented candle", 12, 1, "cosy"),
  vase: k("thing", "花瓶", "vase of flowers", 22, 1, "elegant"),
  bear: k("thing", "小熊", "teddy bear", 26, 1, "cute", "cosy"),
  frame: k("thing", "画框", "picture", 18, 1, "elegant"),
  lamp: k("thing", "台灯", "lamp", 36, 2, "cosy"),
  clock: k("thing", "闹钟", "alarm clock", 32, 2, "cool"),
  teapot: k("thing", "茶壶", "teapot", 40, 2, "elegant"),
  lantern: k("thing", "灯笼", "lantern", 46, 2, "cute"),
  globe: k("thing", "水晶球", "snow globe", 78, 3, "cute"),
  musicbox: k("thing", "音乐盒", "music box", 110, 3, "elegant", "cute"),
} satisfies Record<string, Kind>;
export type KindId = keyof typeof KINDS;
export const KIND_IDS = Object.keys(KINDS) as KindId[];
export const kind = (id: KindId): Kind => KINDS[id];

export const SLOT_NAMES: Record<Slot, Pair> = {
  top: ["上衣", "Tops"], bottom: ["裤裙", "Bottoms"], dress: ["连身", "Dresses"], shoes: ["鞋子", "Shoes"],
  hat: ["帽子", "Hats"], bag: ["包包", "Bags"], extra: ["配饰", "Extras"], thing: ["摆件", "Things"],
};

export const SHOPS: Record<ShopId, { name: Pair; sells: Slot[]; hue: string; hue2: string; hello: Pair }> = {
  clothes: { name: ["云朵衣橱", "Cloud Closet"], sells: ["top", "bottom", "dress"], hue: "#ef7d95", hue2: "#fff3f1", hello: ["随便看看，都可以试穿！", "Have a look. You can try anything on!"] },
  shoes: { name: ["哒哒鞋店", "Pitter Patter"], sells: ["shoes"], hue: "#3f9fb5", hue2: "#eefafa", hello: ["走两步试试，舒服吗？", "Take a few steps. Comfy?"] },
  extras: { name: ["叮当配饰", "Jingle"], sells: ["hat", "bag", "extra"], hue: "#8b6fc6", hue2: "#f6f1ff", hello: ["小小一件，马上不一样！", "One small thing changes the whole look!"] },
  things: { name: ["亮晶晶", "Twinkle"], sells: ["thing"], hue: "#e39a2e", hue2: "#fff8e6", hello: ["漂亮的东西都在这里！", "All the pretty things live here!"] },
};
export const SHOP_IDS = Object.keys(SHOPS) as ShopId[];

/** What customers ask for. The player's shop starts with clothes and adds the rest as it grows. */
export type Want = "clothes" | "shoes" | "jewels" | "thing";
export const WANTS: Record<Want, { name: Pair; slots: Slot[] }> = {
  clothes: { name: ["衣服", "clothes"], slots: ["top", "bottom", "dress"] },
  shoes: { name: ["鞋子", "shoes"], slots: ["shoes"] },
  jewels: { name: ["首饰配件", "accessory"], slots: ["hat", "bag", "extra"] },
  thing: { name: ["漂亮摆件", "pretty thing"], slots: ["thing"] },
};
export const WANT_IDS = Object.keys(WANTS) as Want[];
/** The shop level each kind of goods needs before the player can sell it. */
export const SELL_FROM: Record<Want, number> = { clothes: 1, shoes: 2, jewels: 3, thing: 4 };
export const wantOf = (id: KindId): Want => WANT_IDS.find((w) => WANTS[w].slots.includes(kind(id).slot))!;
