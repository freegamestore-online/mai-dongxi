// The rules. Nothing here draws or touches the page, so tests can play whole weeks.
import {
  COLOR_IDS, type ColorId, FIRST_STOCK, HOME_SPOTS, KIND_IDS, type KindId, kind, LEVELS, MARKS, PARCEL, PLACES, SELL_FROM, SHOP_IDS, SHOPS, type ShopId,
  type Slot, START_MONEY, STYLE_IDS, type StyleId, VISITORS, WANTS, type Want, WANT_IDS, wantOf,
} from "./data";

export interface Item { id: number; kind: KindId; color: ColorId; paid: number }
export interface Offer { kind: KindId; color: ColorId; price: number; was: number; tried: boolean; sold: boolean }
/** A bundle at the wholesale market. What is inside is always in plain view. */
export interface Bundle { goods: { kind: KindId; color: ColorId }[]; price: number; sold: boolean }
export interface Place { id: number; mark: 0 | 1 | 2 }
export interface Look { skin: number; hair: number; tint: number }
export interface Counts { bought: number; sold: number; earned: number; deals: number; looks: number; days: number }
export interface Save {
  v: 1; seed: number; money: number; day: number; next: number;
  items: Item[]; worn: Partial<Record<Slot, number>>; home: (number | null)[]; shelf: (Place | null)[];
  stock: Record<ShopId, Offer[]>; bundles: Bundle[]; parcel: number[]; trend: { color: ColorId; style: StyleId };
  hearts: number; quest: number; posed: boolean; look: Look; seen: string[]; n: Counts;
}

export function rnd(s: { seed: number }): number {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const pick = <T>(s: { seed: number }, list: readonly T[]): T => list[Math.floor(rnd(s) * list.length)]!;
const between = (s: { seed: number }, a: number, b: number) => a + rnd(s) * (b - a);

export const level = (s: Save) => LEVELS.filter((n) => s.hearts >= n).length;
export const places = (s: Save) => PLACES[level(s) - 1]!;
export const sells = (s: Save, w: Want) => level(s) >= SELL_FROM[w];
export const sellable = (s: Save, i: { kind: KindId }) => sells(s, wantOf(i.kind));
export const worth = (i: { kind: KindId }) => kind(i.kind).worth;
export const trendy = (s: Save, i: { kind: KindId; color: ColorId }) => i.color === s.trend.color || kind(i.kind).styles.includes(s.trend.style);
export const item = (s: Save, id: number | null | undefined) => s.items.find((i) => i.id === id);

export function newSave(seed = (Date.now() ^ (Math.random() * 1e9)) | 0): Save {
  const s: Save = {
    v: 1, seed, money: START_MONEY, day: 1, next: 1, items: [], worn: {}, home: Array(HOME_SPOTS).fill(null), shelf: Array(PLACES[0]!).fill(null),
    stock: {} as Save["stock"], bundles: [], parcel: [], trend: { color: "pink", style: "cute" }, hearts: 0, quest: 0, posed: false,
    look: { skin: 1, hair: 0, tint: 0 }, seen: [], n: { bought: 0, sold: 0, earned: 0, deals: 0, looks: 0, days: 0 },
  };
  // Everyone needs something to wear on day one. These can be sold too.
  s.worn = { top: add(s, "tee", "white", 0).id, bottom: add(s, "shorts", "blue", 0).id, shoes: add(s, "sandals", "yellow", 0).id };
  s.seen = [];
  restock(s);
  parcel(s, FIRST_STOCK);
  return s;
}

/** Reads a stored game and repairs anything a later version may have changed. */
export function load(text: string | null): Save | null {
  if (!text) return null;
  try {
    const raw = JSON.parse(text) as Save;
    if (raw.v !== 1 || !Array.isArray(raw.items) || typeof raw.money !== "number") return null;
    const s = { ...newSave(raw.seed), ...raw };
    s.items = s.items.filter((i) => i.kind in Object.fromEntries(KIND_IDS.map((x) => [x, 1])) && COLOR_IDS.includes(i.color));
    const has = (id: number | null | undefined) => s.items.some((i) => i.id === id);
    for (const k of Object.keys(s.worn) as Slot[]) if (!has(s.worn[k])) delete s.worn[k];
    s.home = Array.from({ length: HOME_SPOTS }, (_, i) => (has(s.home[i]) ? s.home[i]! : null));
    s.shelf = Array.from({ length: places(s) }, (_, i) => (s.shelf[i] && has(s.shelf[i]!.id) ? s.shelf[i]! : null));
    s.n = { ...newSave(1).n, ...raw.n };
    if (!s.bundles.length || SHOP_IDS.some((x) => !s.stock[x]?.every((o) => KIND_IDS.includes(o.kind)))) restock(s);
    return s;
  } catch {
    return null;
  }
}

function add(s: Save, k: KindId, color: ColorId, paid: number): Item {
  const i = { id: s.next++, kind: k, color, paid };
  s.items.push(i);
  if (!s.seen.includes(k)) s.seen.push(k);
  return i;
}

export function restock(s: Save) {
  const top = Math.min(3, level(s));
  s.trend = { color: pick(s, COLOR_IDS), style: pick(s, STYLE_IDS) };
  for (const shop of SHOP_IDS) {
    const pool = KIND_IDS.filter((id) => SHOPS[shop].sells.includes(kind(id).slot) && kind(id).tier <= top);
    const offers: Offer[] = [];
    let left = [...pool];
    const want = 6;
    while (offers.length < want) {
      if (!left.length) left = [...pool];
      const id = pick(s, left);
      left = left.filter((x) => x !== id);
      // Something in the day's colour is always worth looking for.
      const color = offers.length === 0 ? s.trend.color : pick(s, COLOR_IDS);
      if (offers.some((o) => o.kind === id && o.color === color)) continue;
      const was = Math.max(5, Math.round(kind(id).worth * between(s, 0.85, 1.15)));
      const sale = rnd(s) < 0.2;
      offers.push({ kind: id, color, was, price: sale ? Math.max(4, Math.round(was * 0.7)) : was, tried: false, sold: false });
    }
    // The first few sales always buy something.
    if (s.day === 1 && !offers.some((o) => o.price <= 20)) { const o = offers[1]!; o.price = Math.min(o.price, 15); }
    s.stock[shop] = offers;
  }
  const ready = WANT_IDS.filter((w) => sells(s, w));
  s.bundles = Array.from({ length: 4 }, (_, n) => {
    const w = n < ready.length ? ready[ready.length - 1 - n]! : pick(s, ready);
    const pool = KIND_IDS.filter((id) => wantOf(id) === w && kind(id).tier <= top);
    const goods = Array.from({ length: 3 }, () => ({ kind: pick(s, pool), color: rnd(s) < 0.3 ? s.trend.color : pick(s, COLOR_IDS) }));
    return { goods, sold: false, price: Math.round(goods.reduce((a, x) => a + worth(x), 0) * between(s, 0.55, 0.7)) };
  });
}

export function buyBundle(s: Save, b: Bundle): boolean {
  if (b.sold || s.money < b.price) return false;
  s.money -= b.price;
  b.sold = true;
  for (const x of b.goods) add(s, x.kind, x.color, Math.round(b.price / b.goods.length));
  return true;
}

/** Free clothes to sell, so an empty purse and an empty shelf never end the game. */
function parcel(s: Save, n: number) {
  const pool = KIND_IDS.filter((id) => wantOf(id) === "clothes" && kind(id).tier === 1);
  s.parcel = Array.from({ length: n }, (_, i) => add(s, pick(s, pool), i === 0 ? s.trend.color : pick(s, COLOR_IDS), 0).id);
}

export function nextDay(s: Save) {
  s.day++;
  s.n.days++;
  s.posed = false;
  restock(s);
  parcel(s, PARCEL);
}

export function buy(s: Save, o: Offer): Item | null {
  if (o.sold || s.money < o.price) return null;
  s.money -= o.price;
  o.sold = true;
  s.n.bought++;
  return add(s, o.kind, o.color, o.price);
}

/** `at` is where the marker stopped, 0 to 1. The middle is best. One try for each thing. */
export function haggle(s: Save, o: Offer, at: number): 0 | 1 | 2 {
  if (o.tried || o.sold) return 0;
  o.tried = true;
  const off = Math.abs(at - 0.5);
  const how = off < 0.07 ? 2 : off < 0.2 ? 1 : 0;
  if (how) { o.price = Math.max(3, Math.round(o.price * (how === 2 ? 0.7 : 0.85))); s.n.deals++; }
  return how;
}

export type Use = "worn" | "home" | "shelf" | null;
export const useOf = (s: Save, id: number): Use =>
  Object.values(s.worn).includes(id) ? "worn" : s.home.includes(id) ? "home" : s.shelf.some((p) => p?.id === id) ? "shelf" : null;

export function free(s: Save, id: number) {
  for (const k of Object.keys(s.worn) as Slot[]) if (s.worn[k] === id) delete s.worn[k];
  s.home = s.home.map((x) => (x === id ? null : x));
  s.shelf = s.shelf.map((p) => (p?.id === id ? null : p));
}

export function wear(s: Save, id: number) {
  const i = item(s, id);
  if (!i) return;
  const slot = kind(i.kind).slot;
  if (slot === "thing") return;
  if (s.worn[slot] === id) { delete s.worn[slot]; return; }
  free(s, id);
  if (slot === "dress") { delete s.worn.top; delete s.worn.bottom; }
  if (slot === "top" || slot === "bottom") delete s.worn.dress;
  s.worn[slot] = id;
}

export function setHome(s: Save, spot: number, id: number | null) {
  if (id !== null) { if (!item(s, id) || kind(item(s, id)!.kind).slot !== "thing") return; free(s, id); }
  s.home[spot] = id;
}

export function setShelf(s: Save, spot: number, id: number | null, mark: 0 | 1 | 2 = 1) {
  if (spot >= places(s)) return;
  if (id !== null) { const i = item(s, id); if (!i || !sellable(s, i)) return; free(s, id); }
  s.shelf[spot] = id === null ? null : { id, mark };
}

/** Puts every spare thing on the empty places. Leaves what is worn or at home alone. */
export function fillShelf(s: Save): number {
  let put = 0;
  for (let i = 0; i < places(s); i++) {
    if (s.shelf[i]) continue;
    const spare = s.items.find((x) => useOf(s, x.id) === null && sellable(s, x));
    if (!spare) break;
    s.shelf[i] = { id: spare.id, mark: 1 };
    put++;
  }
  return put;
}

export const ask = (s: Save, p: Place) => Math.round(worth(item(s, p.id)!) * MARKS[p.mark]);

/* Customers */
export interface Guest { want: Want; color: ColorId | null; style: StyleId | null; ease: number; tries: number; face: number }

export function fits(g: Guest, i: { kind: KindId; color: ColorId }): boolean {
  const k = kind(i.kind);
  return WANTS[g.want].slots.includes(k.slot) && (!g.color || g.color === i.color) && (!g.style || k.styles.includes(g.style));
}

export const crowd = (s: Save) => Math.min(VISITORS, s.shelf.filter(Boolean).length + 1);

export function guest(s: Save): Guest {
  const things = s.shelf.flatMap((p) => (p ? [item(s, p.id)!] : []));
  const g: Guest = { want: pick(s, WANT_IDS.filter((w) => sells(s, w))), color: null, style: null, ease: between(s, 1.15, 1.85), tries: 0, face: Math.floor(rnd(s) * 1e6) };
  // Most people want something that is really on the shelf, or the game would feel unfair.
  if (things.length && rnd(s) < 0.85) {
    const i = pick(s, things);
    g.want = wantOf(i.kind);
    const r = rnd(s);
    if (r < 0.4) g.color = i.color;
    else if (r < 0.75) g.style = pick(s, kind(i.kind).styles);
  } else if (rnd(s) < 0.6) g.color = rnd(s) < 0.5 ? s.trend.color : pick(s, COLOR_IDS);
  return g;
}

export type Answer = { is: "sold"; got: number; tip: number; hearts: number } | { is: "dear"; offer: number } | { is: "no" } | { is: "leaves" };

export function show(s: Save, g: Guest, spot: number): Answer {
  const p = s.shelf[spot];
  if (!p) return { is: "no" };
  const i = item(s, p.id)!;
  if (!fits(g, i)) return ++g.tries >= 3 ? { is: "leaves" } : { is: "no" };
  const most = Math.round(worth(i) * g.ease * (trendy(s, i) ? 1.3 : 1));
  const price = ask(s, p);
  if (price > most) return { is: "dear", offer: most };
  return close(s, g, spot, price, true);
}

export function close(s: Save, g: Guest, spot: number, price: number, glad = false): Answer {
  const p = s.shelf[spot]!;
  const i = item(s, p.id)!;
  const first = g.tries === 0;
  const tip = glad && first ? Math.max(1, Math.round(price * (trendy(s, i) ? 0.2 : 0.1))) : 0;
  const hearts = first ? 2 : 1;
  s.shelf[spot] = null;
  s.items = s.items.filter((x) => x.id !== i.id);
  s.money += price + tip;
  s.n.earned += price + tip;
  s.n.sold++;
  s.hearts += hearts;
  while (s.shelf.length < places(s)) s.shelf.push(null);
  return { is: "sold", got: price, tip, hearts };
}

/* The day's look: wear three things that match what is in fashion. */
export const LOOK_NEEDS = 3;
export const lookScore = (s: Save) => Object.values(s.worn).filter((id) => { const i = item(s, id); return i && trendy(s, i); }).length;
export const lookPrize = (s: Save) => 20 + level(s) * 10;
export function pose(s: Save): number {
  if (s.posed || lookScore(s) < LOOK_NEEDS) return 0;
  s.posed = true;
  s.n.looks++;
  const prize = lookPrize(s);
  s.money += prize;
  s.n.earned += prize;
  return prize;
}

/* Goals, one at a time, so there is always a next thing to do. */
export type Goal = { id: string; n: number; prize: number; have: (s: Save) => number };
const g = (id: string, n: number, prize: number, have: (s: Save) => number): Goal => ({ id, n, prize, have });
export const GOALS: Goal[] = [
  g("shelf", 1, 5, (s) => Math.min(1, s.shelf.filter(Boolean).length + s.n.sold)),
  g("sell", 1, 10, (s) => s.n.sold),
  g("buy", 1, 10, (s) => s.n.bought),
  g("deal", 1, 10, (s) => s.n.deals),
  g("home", 1, 15, (s) => s.home.filter((x) => x !== null).length),
  g("sell", 6, 25, (s) => s.n.sold),
  g("look", 1, 25, (s) => s.n.looks),
  g("level", 2, 30, level),
  g("kinds", 12, 40, (s) => s.seen.length),
  g("sell", 25, 60, (s) => s.n.sold),
  g("home", 5, 60, (s) => s.home.filter((x) => x !== null).length),
  g("level", 4, 100, level),
  g("kinds", 25, 120, (s) => s.seen.length),
  g("purse", 1000, 150, (s) => s.money),
  g("kinds", KIND_IDS.length, 300, (s) => s.seen.length),
];
export function goal(s: Save): Goal {
  const extra = s.quest - GOALS.length;
  return GOALS[s.quest] ?? g("sell", 50 + extra * 15, 100, (x) => x.n.sold);
}
export function claim(s: Save): Goal | null {
  const now = goal(s);
  if (now.have(s) < now.n) return null;
  s.money += now.prize;
  s.n.earned += now.prize;
  s.quest++;
  return now;
}
