// Every screen, what a tap does on it, and the little animations. The rules live in sim.ts.
import { coin, type G, goods, HAIRS, heart, type Mood, type Person, person, SKINS, star, type Thing, TINTS } from "./art";
import { COLOR_IDS, COLORS, KIND_IDS, kind, LEVELS, SELL_FROM, SHOP_IDS, SHOPS, type ShopId, type Slot, STYLES, WANT_IDS, WANTS as W } from "./data";
import { front, inside, room, sky, SPOTS } from "./scene";
import * as sim from "./sim";
import { box, inset, type R, Ui } from "./ui";
import { fullName, goalText, type Lang, say, wish, type Word, word } from "./words";

export type Sound = "tap" | "coin" | "no" | "level" | "win" | "put";
export interface Hooks { sound: (s: Sound) => void; change: (s: sim.Save) => void; live: (text: string) => void }
type View = "street" | "mine" | "wardrobe" | "home" | "market" | "serve" | ShopId;
type Sheet =
  | { is: "parcel" } | { is: "offer"; o: sim.Offer; from: number | null; said: Word | null } | { is: "got"; id: number }
  | { is: "pick"; at: "shelf" | "home"; spot: number } | { is: "price"; spot: number } | { is: "summary" } | { is: "level"; n: number } | { is: "look" };
interface Serve { left: number; g: sim.Guest; p: Person; phase: "in" | "ask" | "dear" | "bye" | "out"; since: number; line: string; mood: Mood; spot: number; offer: number; sold: number; got: number; hearts: number }
interface Bit { x: number; y: number; vx: number; vy: number; born: number; is: "coin" | "heart" | "star" }

const TABS: Slot[] = ["top", "bottom", "dress", "shoes", "hat", "bag", "extra"];
const TAB_ART: Record<Slot, Thing> = {
  top: { kind: "tee", color: "blue" }, bottom: { kind: "shorts", color: "green" }, dress: { kind: "sun", color: "pink" }, shoes: { kind: "sneakers", color: "red" },
  hat: { kind: "cap", color: "yellow" }, bag: { kind: "tote", color: "purple" }, extra: { kind: "beads", color: "pink" }, thing: { kind: "lamp", color: "yellow" },
};
const MINE = ["#4f9d69", "#eefaee"] as const, MARKET = ["#b8733f", "#fff1dc"] as const;

export class Game {
  ui = new Ui();
  view: View = "street";
  sheets: Sheet[] = [];
  serve: Serve | null = null;
  bits: Bit[] = [];
  toast = { text: "", until: 0 };
  slot: Slot = "top";
  page: Record<string, number> = {};
  /** No flying coins for people who ask for less motion. */
  still = false;
  /** True while something on screen is really moving. */
  get lively() { return this.bits.length > 0 || (this.serve !== null && this.serve.phase !== "ask") || this.sheets.at(-1)?.is === "offer"; }
  /** The shop level the player has already been told about. */
  private shown: number;
  constructor(public s: sim.Save, public l: Lang, private hooks: Hooks) {
    this.shown = sim.level(s);
    if (s.parcel.length) this.sheets.push({ is: "parcel" });
  }

  private wd = (k: Word, n?: string | number) => word(this.l, k, n);
  private say(text: string, secs = 2.2) { this.toast = { text, until: this.ui.t + secs }; this.hooks.live(text); }
  private keep(sound?: Sound) { if (sound) this.hooks.sound(sound); this.hooks.change(this.s); }
  private go(v: View) { this.view = v; this.ui.focus = null; this.hooks.sound("tap"); }
  private open(x: Sheet) { this.sheets.push(x); this.page.pick = 0; this.ui.focus = null; this.hooks.sound("tap"); }
  private shut() { this.sheets.pop(); this.ui.focus = null; }
  private burst(is: Bit["is"], n: number, x: number, y: number) {
    if (this.still) return;
    const u = this.ui.u;
    for (let i = 0; i < n; i++) this.bits.push({ x, y, is, vx: (Math.random() - 0.5) * 260 * u, vy: -(120 + Math.random() * 200) * u, born: this.ui.t + i * 0.03 });
  }
  me(extra?: Thing): Person {
    const worn: Person["worn"] = {};
    for (const [k, id] of Object.entries(this.s.worn)) { const i = sim.item(this.s, id); if (i) worn[k as Slot] = i; }
    if (extra) { const sl = kind(extra.kind).slot; if (sl === "dress") { delete worn.top; delete worn.bottom; } if (sl === "top" || sl === "bottom") delete worn.dress; worn[sl] = extra; }
    return { ...this.s.look, worn };
  }

  speak(l: Lang) { this.l = l; const v = this.serve; if (v && v.phase !== "dear" && v.phase !== "bye") v.line = wish(l, v.g); }

  /* Input */
  down(x: number, y: number) { this.ui.focus = null; this.ui.held = this.ui.at(x, y)?.id ?? null; }
  up(x: number, y: number) { const h = this.ui.at(x, y), was = this.ui.held; this.ui.held = null; if (h && h.id === was) h.go(); }
  key(k: string): boolean {
    const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[k];
    if (d) this.ui.move(...d);
    else if (k === "Enter" || k === " ") this.ui.press();
    else if (k === "Escape") { const h = this.ui.hits.find((x) => x.id === "close" || x.id === "back"); h?.go(); }
    else return false;
    return true;
  }

  /* One frame */
  draw(g: G, w: number, h: number, t: number) {
    const ui = this.ui, dt = Math.min(0.05, Math.max(0, t - ui.t));
    ui.begin(g, w, h, t);
    if (this.serve) this.drawServe(box(0, 0, w, h));
    else {
      const r = this.nav();
      if (this.view === "street") this.drawStreet(r);
      else if (this.view === "mine") this.drawMine(r);
      else if (this.view === "wardrobe") this.drawWardrobe(r);
      else if (this.view === "home") this.drawHome(r);
      else if (this.view === "market") this.drawMarket(r);
      else this.drawShop(r, this.view as ShopId);
      // Goals pay out by themselves, one at a time, when nothing else is on screen.
      if (!this.sheets.length && t > this.toast.until) { const c = sim.claim(this.s); if (c) { this.say(`${goalText(this.l, c)}  ${this.wd("got", c.prize)}`, 2.6); this.burst("star", 14, w / 2, h * 0.3); this.keep("win"); } }
    }
    const top = this.sheets.at(-1);
    if (top) this.drawSheet(top);
    this.bits = this.bits.filter((b) => t - b.born < 1.1);
    for (const b of this.bits) {
      if (t < b.born) continue;
      b.vy += 620 * ui.u * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      g.globalAlpha = Math.min(1, (1.1 - (t - b.born)) * 2.5);
      if (b.is === "coin") coin(g, b.x, b.y, 9 * ui.u); else if (b.is === "heart") heart(g, b.x, b.y, 9 * ui.u, "#ef6f8b"); else star(g, b.x, b.y, 10 * ui.u, "#f6c445", "#a3700f");
      g.globalAlpha = 1;
    }
    if (t < this.toast.until) {
      const mw = Math.min(w - 24, 400 * ui.u), ls = ui.lines(this.toast.text, mw - 28 * ui.u, 15).length, r = box((w - mw) / 2, 8 * ui.u, mw, (22 + ls * 20) * ui.u);
      ui.round(r, 16 * ui.u, "#43292f", "#fffaf3", 2);
      ui.para(this.toast.text, w / 2, r.y + r.h / 2, mw - 28 * ui.u, 15, { color: "#fffaf3" });
    }
  }

  /* Shared pieces */
  /** A light patch behind goods, so black clothes show in the evening colours too. */
  private plate(r: R, all = false) { const w = all ? r.w : Math.min(r.w - 20, r.h * 1.3); this.ui.round(box(r.x + (r.w - w) / 2, r.y, w, r.h), 20 * this.ui.u, this.ui.tile); }
  private price(n: number, x: number, y: number, size: number, was?: number, color?: string) {
    const { ui } = this, { g, u } = ui, px = Math.max(12, size * u);
    g.font = `800 ${px}px Manrope, sans-serif`;
    const tw = g.measureText(String(n)).width, r = px * 0.52, ww = was ? g.measureText(String(was)).width * 0.8 + 6 * u : 0, x0 = x - (tw + r * 2 + 4 * u + ww) / 2;
    coin(g, x0 + r, y, r);
    ui.text(String(n), x0 + r * 2 + 4 * u, y, size, { align: "left", bold: 800, color: was ? "#c8304f" : color });
    if (was) { const xx = x0 + r * 2 + 10 * u + tw; ui.text(String(was), xx, y + 1, size * 0.8, { align: "left", color: ui.muted }); g.strokeStyle = ui.muted; g.lineWidth = 1.6; g.beginPath(); g.moveTo(xx - 1, y); g.lineTo(xx + ww - 5 * u, y); g.stroke(); }
  }
  private tag(r: R, i: Thing) { if (sim.trendy(this.s, i)) star(this.ui.g, r.x + 13 * this.ui.u, r.y + 13 * this.ui.u, 8.5 * this.ui.u, "#f6c445", "#a3700f", 1.6); }
  private label(text: string, r: R, color = "#43292f") {
    const { ui } = this, b = box(r.x + r.w * 0.12, r.y + r.h * 0.4, r.w * 0.76, 22 * ui.u);
    ui.round(b, 11 * ui.u, color); ui.text(text, b.x + b.w / 2, b.y + b.h / 2, 12, { color: "#fffaf3", max: b.w - 8 });
  }

  private nav(): R {
    const { ui } = this, { g, u, w, h } = ui, big = Math.max(54, 60 * u);
    const bar = ui.wide ? box(0, 0, Math.max(62, 74 * u), h) : box(0, h - big, w, big);
    const tabs: [View, Word][] = [["street", "street"], ["mine", "mine"], ["wardrobe", "wardrobe"], ["home", "home"]];
    const inShop = this.view === "market" || SHOP_IDS.includes(this.view as ShopId);
    tabs.forEach(([v, k], i) => {
      const r = ui.wide ? box(bar.x, bar.y + (bar.h * i) / 4, bar.w, bar.h / 4) : box(bar.x + (bar.w * i) / 4, bar.y, bar.w / 4, bar.h);
      const on = this.view === v || (v === "street" && inShop);
      g.fillStyle = on ? (ui.dark ? "#5b3a4b" : "#ffd9d9") : ui.paper; g.fillRect(r.x, r.y, r.w, r.h);
      const s = Math.min(r.h * 0.56, 34 * u), cx = r.x + r.w / 2, cy = r.y + r.h * 0.38;
      if (v === "mine") { ui.round(box(cx - s * 0.42, cy - s * 0.2, s * 0.84, s * 0.62), 3, "#4f9d69", "#1f5733", 1.6); ui.round(box(cx - s * 0.12, cy + s * 0.02, s * 0.24, s * 0.4), 2, "#fffaf3"); for (let j = 0; j < 4; j++) ui.round(box(cx - s * 0.5 + j * s * 0.25, cy - s * 0.45, s * 0.25, s * 0.34), 4, j % 2 ? "#fffaf3" : "#8fcf9f", "#1f5733", 1.2); }
      else goods(g, v === "street" ? TAB_ART.bag : v === "wardrobe" ? TAB_ART.top : TAB_ART.thing, cx, cy, s);
      ui.text(this.wd(k), cx, r.y + r.h * 0.83, 12, { bold: on ? 800 : 700, color: on ? (ui.dark ? "#ffd0da" : "#a82a48") : ui.muted, max: r.w - 4 });
      ui.ring(`tab-${v}`, inset(r, 4), 8);
      ui.hit(`tab-${v}`, r, () => this.go(v));
    });
    g.fillStyle = ui.edge; if (ui.wide) g.fillRect(bar.w - 1.5, 0, 1.5, h); else g.fillRect(0, bar.y, w, 1.5);
    return ui.wide ? box(bar.w, 0, w - bar.w, h) : box(0, 0, w, h - big);
  }

  /** What is in fashion, the goal and the way to tomorrow. Returns the room left under it. */
  private header(r: R, next = true): R {
    const { ui, s } = this, { g, u } = ui, p = 8 * u, rh = Math.max(44, 42 * u), one = ui.wide;
    const nw = next ? 96 * u : 0, inner = r.w - p * 2;
    const tr = box(r.x + p, r.y + p, one ? (inner - nw) * 0.42 - p : inner - nw - (next ? p : 0), rh);
    const go = one ? box(tr.x + tr.w + p, tr.y, inner - nw - tr.w - p - (next ? p : 0), rh) : box(tr.x, tr.y + rh + p * 0.7, inner, 36 * u);
    ui.round(tr, 14 * u, ui.paper, ui.edge, 1.6);
    star(g, tr.x + 19 * u, tr.y + rh / 2, 11 * u, "#f6c445", "#a3700f");
    const c = COLORS[s.trend.color], what = `${this.wd("today")}  ${say(this.l, c.name)} · ${say(this.l, STYLES[s.trend.style])}`;
    ui.text(what, tr.x + 36 * u, tr.y + rh / 2, 14, { align: "left", max: tr.w - 72 * u });
    g.beginPath(); g.arc(tr.x + tr.w - 19 * u, tr.y + rh / 2, 10 * u, 0, 7); g.fillStyle = c.main; g.fill(); g.strokeStyle = c.deep; g.lineWidth = 2; g.stroke();
    const q = sim.goal(s), have = Math.min(q.n, q.have(s));
    ui.round(go, 14 * u, ui.dark ? "#4b3a2c" : "#fff0c2", ui.dark ? "#8b6a35" : "#e3bd58", 1.6);
    if (q.n > 1) ui.bar(box(go.x + 10 * u, go.y + go.h - 7 * u, go.w - 20 * u, 3.5 * u), have / q.n, "#d98e16");
    ui.text(`${this.wd("goal")}  ${goalText(this.l, q)}`, go.x + 12 * u, go.y + go.h / 2 - (q.n > 1 ? 2 * u : 0), 14, { align: "left", max: go.w - 84 * u });
    ui.text(q.n > 1 ? `${have}/${q.n}` : `+${q.prize}`, go.x + go.w - 12 * u, go.y + go.h / 2 - (q.n > 1 ? 2 * u : 0), 13, { align: "right", color: ui.dark ? "#ffd98a" : "#7a5208", bold: 800 });
    if (next) ui.button("next", box(r.x + r.w - p - nw, tr.y, nw, rh + 3 * u), this.wd("sleep"), () => this.tomorrow(), "plain", false, (x, y, z) => { g.beginPath(); g.arc(x, y, z * 0.4, 0.6, 5); g.arc(x + z * 0.2, y - z * 0.05, z * 0.32, 4.9, 0.9, true); g.closePath(); g.fillStyle = ui.dark ? "#ffe592" : "#7b5cc0"; g.fill(); });
    const b = go.y + go.h + p;
    return box(r.x + p, b, inner, r.y + r.h - b - p);
  }
  private tomorrow() { sim.nextDay(this.s); this.page = {}; this.sheets.push({ is: "parcel" }); this.keep("level"); }
  private title(r: R, text: string, back: () => void): R {
    const { ui } = this, { u, g } = ui, p = 8 * u, h = Math.max(44, 42 * u);
    ui.button("back", box(r.x + p, r.y + p, h + 6, h), "", back, "quiet", false, (x, y, z) => { g.strokeStyle = ui.ink; g.lineWidth = 3.6 * u; g.beginPath(); g.moveTo(x + z * 0.16, y - z * 0.36); g.lineTo(x - z * 0.2, y); g.lineTo(x + z * 0.16, y + z * 0.36); g.stroke(); });
    const mw = 88 * u, m = box(r.x + r.w - p - mw, r.y + p, mw, h), tw = Math.min(r.w - h - mw - p * 5, 240 * u), b = box(r.x + h + p * 2 + 6, r.y + p, tw, h);
    ui.round(b, 14 * u, ui.paper, ui.edge, 1.6);
    ui.text(text, b.x + b.w / 2, b.y + b.h / 2, 18, { title: true, bold: 800, max: b.w - 16 * u });
    ui.round(m, 14 * u, ui.paper, ui.edge, 1.6); this.price(this.s.money, m.x + m.w / 2, m.y + m.h / 2, 15);
    return box(r.x + p, r.y + h + p * 2, r.w - p * 2, r.h - h - p * 3);
  }

  /* Street */
  private drawStreet(r: R) {
    const { ui, s } = this, u = ui.u;
    sky(ui, r);
    const a = this.header(r), cols = ui.wide ? 3 : 2, rows = 6 / cols, gap = 12 * u;
    const ww = Math.min((a.w - gap * (cols - 1)) / cols, 300 * u), hh = Math.min((a.h - gap * (rows - 1) - 8 * u) / rows, ww * 0.95), x0 = a.x + (a.w - ww * cols - gap * (cols - 1)) / 2, y0 = a.y + 6 * u + (a.h - hh * rows - gap * (rows - 1)) / 2;
    const at = (i: number) => box(x0 + (i % cols) * (ww + gap), y0 + Math.floor(i / cols) * (hh + gap), ww, hh);
    SHOP_IDS.forEach((id, i) => { const d = SHOPS[id]; front(ui, `shop-${id}`, at(i), say(this.l, d.name), d.hue, d.hue2, s.stock[id].filter((o) => !o.sold).slice(0, 2), () => this.go(id)); });
    front(ui, "shop-market", at(4), this.wd("market"), MARKET[0], MARKET[1], s.bundles.find((b) => !b.sold)?.goods.slice(0, 2) ?? [], () => this.go("market"));
    const mine = s.shelf.flatMap((p) => (p ? [sim.item(s, p.id)!] : [])).slice(0, 2);
    front(ui, "shop-mine", at(5), this.wd("mine"), MINE[0], MINE[1], mine, () => this.go("mine"), this.wd("lv", sim.level(s)));
  }

  /* A shop */
  private drawShop(r: R, id: ShopId) {
    const { ui, s } = this, { g, u } = ui, d = SHOPS[id];
    inside(ui, r, d.hue, d.hue2, ui.wide ? 0.86 : 0.93);
    const a = this.title(r, say(this.l, d.name), () => this.go("street"));
    const keeper: Person = { skin: SHOP_IDS.indexOf(id) + 1, hair: [2, 0, 5, 4][SHOP_IDS.indexOf(id)]!, tint: [0, 1, 0, 2][SHOP_IDS.indexOf(id)]!, worn: { top: { kind: "shirt", color: (["pink", "blue", "purple", "yellow"] as const)[SHOP_IDS.indexOf(id)]! }, bottom: { kind: "jeans", color: "black" }, shoes: { kind: "flats", color: "black" } } };
    let list: R;
    const pose = { t: ui.t, mood: "happy" as Mood, wave: ui.t % 6 < 2 };
    if (ui.wide) {
      const kw = a.w * 0.27, bh = Math.min(a.h * 0.3, 76 * u);
      ui.bubble(say(this.l, d.hello), box(a.x, a.y, kw, bh), "down", 13);
      person(g, keeper, a.x + kw / 2, a.y + a.h - 4 * u, a.h - bh - 16 * u, pose);
      list = box(a.x + kw + 10 * u, a.y - 44 * u, a.w - kw - 10 * u, a.h + 44 * u);
      list = box(list.x, a.y, list.w, a.h);
    } else {
      const kh = Math.min(a.h * 0.27, 170 * u), kw = kh * 0.5;
      person(g, keeper, a.x + kw * 0.75, a.y + kh, kh, pose);
      ui.bubble(say(this.l, d.hello), box(a.x + kw * 1.5, a.y + kh * 0.18, a.w - kw * 1.5, kh * 0.6), "left", 15);
      list = box(a.x, a.y + kh + 8 * u, a.w, a.h - kh - 8 * u);
    }
    ui.grid(6, list, 9 * u, 0.86).forEach((c, i) => {
      const o = s.stock[id][i]!;
      ui.card(c);
      const ps = 24 * u;
      goods(g, o, c.x + c.w / 2, c.y + (c.h - ps) / 2 + 3 * u, Math.min(c.w, c.h - ps) * 0.8);
      this.price(o.price, c.x + c.w / 2, c.y + c.h - ps / 2 - 4 * u, 16, o.price < o.was ? o.was : undefined, "#43292f");
      this.tag(c, o);
      if (o.sold) { g.globalAlpha = 0.6; ui.round(c, 16 * u, ui.tile); g.globalAlpha = 1; this.label(this.wd("soldOut"), c); return; }
      ui.ring(`offer-${i}`, c, 16 * u);
      ui.hit(`offer-${i}`, c, () => this.open({ is: "offer", o, from: null, said: null }));
    });
  }

  private drawMarket(r: R) {
    const { ui, s } = this, { g, u } = ui;
    inside(ui, r, MARKET[0], MARKET[1], 0.94);
    const a = this.title(r, this.wd("market"), () => this.go("street")), th = 30 * u;
    ui.round(box(a.x, a.y, a.w, th), 12 * u, ui.paper, ui.edge, 1.4);
    ui.text(this.wd("marketHi"), a.x + a.w / 2, a.y + th / 2, 14, { max: a.w - 16 * u });
    const cols = ui.wide ? 2 : 1, gap = 9 * u, ls = box(a.x, a.y + th + gap, a.w, a.h - th - gap), cw = (ls.w - gap * (cols - 1)) / cols, ch = Math.min(150 * u, (ls.h - gap * (4 / cols - 1)) / (4 / cols));
    s.bundles.forEach((b, i) => {
      const c = box(ls.x + (i % cols) * (cw + gap), ls.y + Math.floor(i / cols) * (ch + gap), cw, ch), bw = Math.max(92 * u, c.w * 0.27), gw = (c.w - bw - 18 * u) / 3;
      ui.card(c);
      b.goods.forEach((x, j) => { goods(g, x, c.x + 6 * u + gw * (j + 0.5), c.y + c.h / 2, Math.min(gw * 0.9, c.h * 0.78)); this.tag(box(c.x + 2 * u + gw * j, c.y, 0, 0), x); });
      const bx = c.x + c.w - bw - 6 * u, bh = Math.min(48 * u, Math.max(44, c.h * 0.5));
      if (b.sold) { this.label(this.wd("soldOut"), box(bx, c.y, bw, c.h)); return; }
      ui.text(`${this.wd("worth")} ${b.goods.reduce((n, x) => n + sim.worth(x), 0)}`, bx + bw / 2, c.y + (c.h - bh) / 2 - 4 * u, 12, { color: "#7d6167" });
      ui.button(`bundle-${i}`, box(bx, c.y + c.h - bh - Math.max(5, (c.h - bh) / 2 - 10 * u), bw, bh), String(b.price), () => {
        if (!sim.buyBundle(s, b)) { this.say(this.wd("poor")); this.hooks.sound("no"); return; }
        this.say(this.wd("bought")); this.burst("star", 10, bx, c.y + c.h / 2); this.keep("coin");
      }, "main", s.money < b.price, (x, y, z) => coin(g, x, y, z * 0.42));
    });
  }

  /* My shop */
  private shelf(r: R, tap: (i: number) => void, mark = -1) {
    const { ui, s } = this, { g, u } = ui, n = sim.places(s);
    ui.grid(n, r, 8 * u, 0.9).forEach((c, i) => {
      const p = s.shelf[i], it = p && sim.item(s, p.id);
      if (it) {
        ui.card(c, i === mark);
        const ps = 22 * u;
        goods(g, it, c.x + c.w / 2, c.y + (c.h - ps) / 2 + 2 * u, Math.min(c.w, c.h - ps) * 0.8);
        this.price(sim.ask(s, p!), c.x + c.w / 2, c.y + c.h - ps / 2 - 4 * u, 15, undefined, "#43292f");
        this.tag(c, it);
      } else {
        g.setLineDash([6 * u, 6 * u]); ui.round(c, 16 * u, ui.dark ? "rgba(255,255,255,.08)" : "rgba(255,255,255,.6)", ui.dark ? "#9d8a98" : "#8fb69b", 2); g.setLineDash([]);
        if (!this.serve) { ui.text("+", c.x + c.w / 2, c.y + c.h * 0.42, 28, { color: ui.dark ? "#e8d9e2" : "#2f7a4d" }); ui.text(this.wd("empty"), c.x + c.w / 2, c.y + c.h * 0.76, 12, { color: ui.muted, max: c.w - 8 }); }
      }
      ui.ring(`place-${i}`, c, 16 * u);
      if (it || !this.serve) ui.hit(`place-${i}`, c, () => tap(i));
    });
  }
  private drawMine(r: R) {
    const { ui, s } = this, { g, u } = ui, lv = sim.level(s);
    inside(ui, r, MINE[0], MINE[1], 0.9);
    const a = this.header(r, false), lh = 34 * u, bh = Math.max(46, 50 * u);
    const lr = box(a.x, a.y, a.w, lh);
    ui.round(lr, 14 * u, ui.paper, ui.edge, 1.6);
    const name = this.wd("level", lv), lw = 104 * u;
    ui.text(name, lr.x + 12 * u, lr.y + lh / 2, 15, { align: "left", bold: 800, max: lw - 12 * u });
    const lo = LEVELS[lv - 1]!, hi = LEVELS[lv];
    const soon = WANT_IDS.find((w) => SELL_FROM[w] === lv + 1), note = hi === undefined ? this.wd("maxLevel") : soon ? `${this.wd("opensAt", lv + 1)}${this.l ? ": " : ""}${say(this.l, W[soon].name)}` : this.wd("hearts", hi - s.hearts);
    const nw = Math.min(160 * u, lr.w * 0.42), bx = lr.x + lw + 24 * u;
    heart(g, bx - 8 * u, lr.y + lh / 2, 8 * u, "#ef6f8b", "#a82a48");
    ui.bar(box(bx + 6 * u, lr.y + lh / 2 - 6 * u, lr.x + lr.w - nw - 14 * u - bx, 12 * u), hi === undefined ? 1 : (s.hearts - lo) / (hi - lo));
    ui.text(note, lr.x + lr.w - 10 * u, lr.y + lh / 2, 12.5, { align: "right", color: ui.muted, max: nw - 8 * u });
    const bot = box(a.x, a.y + a.h - bh, a.w, bh), any = s.shelf.some(Boolean);
    this.shelf(box(a.x, a.y + lh + 9 * u, a.w, a.h - lh - bh - 20 * u), (i) => this.open(s.shelf[i] ? { is: "price", spot: i } : { is: "pick", at: "shelf", spot: i }));
    const half = (bot.w - 10 * u) / 2, full = s.shelf.every(Boolean);
    ui.button("fill", box(bot.x, bot.y, half, bh), this.wd("fill"), () => { if (full) return; const n = sim.fillShelf(s); if (n) this.keep("put"); else { this.say(this.wd("noGoods"), 3.4); this.hooks.sound("no"); } }, any ? "quiet" : "main", full);
    ui.button("open", box(bot.x + half + 10 * u, bot.y, half, bh), this.wd("open"), () => this.start(), "good", !any);
  }

  /* Customers */
  private start() {
    if (!this.s.shelf.some(Boolean)) { this.say(this.wd("needGoods")); this.hooks.sound("no"); return; }
    this.serve = { left: sim.crowd(this.s), sold: 0, got: 0, hearts: 0 } as Serve;
    this.hooks.sound("tap");
    this.guest();
  }
  private guest() {
    const v = this.serve!, s = this.s;
    if (!v.left || !s.shelf.some(Boolean)) { this.finish(); return; }
    v.left--;
    v.g = sim.guest(s);
    const f = v.g.face, c = (n: number) => COLOR_IDS[(f >> n) % COLOR_IDS.length]!, from = (sl: Slot, n: number): Thing => { const k = KIND_IDS.filter((x) => kind(x).slot === sl && kind(x).tier < 3); return { kind: k[(f >> n) % k.length]!, color: c(n + 1) }; };
    v.p = { skin: f % SKINS.length, hair: (f >> 3) % HAIRS, tint: (f >> 5) % (TINTS.length - 1), worn: f % 3 ? { top: from("top", 2), bottom: from("bottom", 4), shoes: from("shoes", 6) } : { dress: from("dress", 2), shoes: from("shoes", 6) } };
    if (f % 5 < 2) v.p.worn.hat = from("hat", 7);
    Object.assign(v, { phase: "in", since: this.ui.t, line: wish(this.l, v.g), mood: "calm", spot: -1 });
    this.hooks.live(v.line);
  }
  private phase(p: Serve["phase"]) { this.serve!.phase = p; this.serve!.since = this.ui.t; }
  private line(text: string, mood: Mood) { const v = this.serve!; v.line = text; v.mood = mood; this.hooks.live(text); }
  private offer(i: number) {
    const v = this.serve!;
    if (v.phase !== "ask") return;
    v.spot = i;
    this.answer(sim.show(this.s, v.g, i), true);
  }
  private answer(a: sim.Answer, glad: boolean) {
    const v = this.serve!, { w, h, wide } = this.ui;
    if (a.is === "no") { this.line(this.wd(v.g.tries > 1 ? "no2" : "no1"), "calm"); v.line += ` ${wish(this.l, v.g)}`; v.spot = -1; this.hooks.sound("no"); }
    else if (a.is === "leaves") { this.line(this.wd("leaves"), "sad"); this.phase("bye"); this.hooks.sound("no"); }
    else if (a.is === "dear") { this.line(this.wd("dear", a.offer), "sad"); v.offer = a.offer; this.phase("dear"); }
    else {
      v.sold++; v.got += a.got + a.tip; v.hearts += a.hearts;
      this.line(glad ? `${this.wd((["yes1", "yes2", "yes3"] as const)[v.g.face % 3]!)}  +${a.got + a.tip}` : `${this.wd("fine")}  +${a.got}`, glad ? "love" : "happy");
      const x = w * (wide ? 0.15 : 0.36), y = h * (wide ? 0.5 : 0.3);
      this.burst("coin", 9, x, y); this.burst("heart", a.hearts * 2, x, y);
      this.phase("bye"); this.keep("coin");
    }
  }
  private finish() {
    const s = this.s, was = this.shown;
    this.sheets.push({ is: "summary" });
    const now = sim.level(s);
    if (now > was) { this.shown = now; this.sheets.push({ is: "level", n: now }); this.hooks.sound("level"); this.burst("star", 24, this.ui.w / 2, this.ui.h * 0.4); }
    this.last = this.serve!;
    this.serve = null; this.view = "mine";
    this.hooks.change(s);
  }
  private last: Serve | null = null;

  private drawServe(r: R) {
    const { ui, s } = this, { g, u, t } = ui, v = this.serve!, p = 8 * u;
    const since = t - v.since;
    if (v.phase === "in" && since > 0.7) this.phase("ask");
    if (v.phase === "bye" && since > 1.5) this.phase("out");
    if (v.phase === "out" && since > 0.6) { this.guest(); if (!this.serve) return; }
    const sc = ui.wide ? box(r.x, r.y, r.w * 0.46, r.h) : box(r.x, r.y, r.w, r.h * 0.46);
    inside(ui, r, MINE[0], MINE[1], ui.wide ? 0.88 : 0.42);
    const bb = Math.min(sc.h * 0.3, 92 * u), ph = sc.h - bb - 24 * u, foot = sc.y + sc.h - 6 * u;
    const ease = (n: number) => 1 - (1 - Math.min(1, Math.max(0, n))) ** 2, q = t - v.since, spot = sc.x + sc.w * 0.32;
    const moving = v.phase === "in" || v.phase === "out";
    const x = v.phase === "in" ? sc.x - ph * 0.3 + (spot - sc.x + ph * 0.3) * ease(q / 0.7) : v.phase === "out" ? spot - (spot - sc.x + ph * 0.3) * ease(q / 0.6) : spot;
    person(g, this.me(), sc.x + sc.w * 0.76, foot, ph * 0.94, { t, mood: v.phase === "bye" && v.mood !== "sad" ? "happy" : "calm" });
    const cn = box(sc.x + sc.w * 0.56, foot - ph * 0.36, sc.w * 0.4, ph * 0.36);
    ui.round(cn, 10 * u, "#f0c08c", "#8a5630", 2.4); ui.round(box(cn.x - 6 * u, cn.y - 4 * u, cn.w + 12 * u, 12 * u), 6 * u, "#b9794a", "#7a4a28", 2);
    heart(g, cn.x + cn.w / 2, cn.y + cn.h * 0.58, 11 * u, "#fffaf3");
    g.save(); g.beginPath(); g.rect(sc.x, sc.y, sc.w, sc.h); g.clip();
    person(g, v.p, x, foot, ph, { t, mood: v.mood, walk: moving ? t * 11 : 0 });
    g.restore();
    if (!moving) {
      const bw = sc.w - p * 2 - 0, b = box(sc.x + p, sc.y + p, Math.min(bw, 420 * u), bb);
      const k = Math.min(1, 0.85 + since * 1.6);
      g.save(); g.translate(spot, b.y + b.h); g.scale(k, k); g.translate(-spot, -b.y - b.h);
      ui.bubble(v.line, b, "down", 16); g.restore();
    }
    const rest = ui.wide ? box(sc.w + p, r.y + p, r.w - sc.w - p * 2, r.h - p * 2) : box(r.x + p, sc.y + sc.h + p, r.w - p * 2, r.h - sc.h - p * 2), bh = Math.max(46, 48 * u);
    const row = box(rest.x, rest.y + rest.h - bh, rest.w, bh), half = (row.w - 10 * u) / 2;
    ui.round(box(rest.x, rest.y, rest.w, 28 * u), 12 * u, ui.paper, ui.edge, 1.2);
    ui.text(v.phase === "dear" ? fullName(this.l, sim.item(s, s.shelf[v.spot]!.id)!) : this.wd("wait"), rest.x + rest.w / 2, rest.y + 14 * u, 13, { color: ui.muted, max: rest.w - 16 * u });
    this.shelf(box(rest.x, rest.y + 36 * u, rest.w, rest.h - bh - 46 * u), (i) => this.offer(i), v.phase === "dear" ? v.spot : -1);
    if (v.phase === "dear") {
      ui.button("deal", box(row.x, row.y, half, bh), `${this.wd("takeIt")} ${v.offer}`, () => this.answer(sim.close(s, v.g, v.spot, v.offer), false), "good", false, (cx, cy, z) => coin(g, cx, cy, z * 0.42));
      ui.button("refuse", box(row.x + half + 10 * u, row.y, half, bh), this.wd("refuse"), () => { this.line(this.wd("bye"), "calm"); this.phase("bye"); }, "quiet");
    } else {
      ui.button("back", box(row.x, row.y, half, bh), this.l ? "Close shop" : "关门", () => this.finish(), "quiet");
      ui.button("none", box(row.x + half + 10 * u, row.y, half, bh), this.wd("none"), () => { if (v.phase === "ask") { this.line(this.wd("bye"), "calm"); this.phase("bye"); } }, "plain", v.phase !== "ask");
    }
  }

  /** A grid of things with arrows when they do not all fit. */
  private pager(id: string, list: sim.Item[], r: R, tap: (i: sim.Item) => void, on?: (i: sim.Item) => boolean) {
    const { ui, s } = this, { g, u } = ui, gap = 7 * u, want = 80 * u, cols = Math.max(2, Math.floor((r.w + gap) / (want + gap)));
    const fitRows = (h: number) => Math.max(1, Math.floor((h + gap) / (want * 0.92 + gap)));
    const many = list.length > cols * fitRows(r.h), bs = Math.max(44, 40 * u), ah = many ? bs + 3 : 0, rows = fitRows(r.h - ah), per = cols * rows, pages = Math.max(1, Math.ceil(list.length / per));
    const at = Math.min(this.page[id] ?? 0, pages - 1), cw = (r.w - gap * (cols - 1)) / cols, ch = Math.min(cw * 1.1, (r.h - ah - gap * (rows - 1)) / rows);
    list.slice(at * per, at * per + per).forEach((it, i) => {
      const c = box(r.x + (i % cols) * (cw + gap), r.y + Math.floor(i / cols) * (ch + gap), cw, ch), use = sim.useOf(s, it.id);
      ui.card(c, on?.(it));
      goods(g, it, c.x + c.w / 2, c.y + c.h / 2, Math.min(c.w, c.h) * 0.76);
      this.tag(c, it);
      if (use === "shelf" || use === "home") { const b = box(c.x + 4 * u, c.y + c.h - 21 * u, c.w - 8 * u, 18 * u); ui.round(b, 9 * u, "#43292f"); ui.text(this.wd(use === "shelf" ? "onShelf" : "atHome"), b.x + b.w / 2, b.y + b.h / 2, 11, { color: "#fffaf3", max: b.w - 4 }); }
      ui.ring(`${id}-${it.id}`, c, 16 * u);
      ui.hit(`${id}-${it.id}`, c, () => tap(it));
    });
    if (many) {
      const y = r.y + r.h - bs, turn = (d: number) => () => { this.page[id] = (at + d + pages) % pages; this.hooks.sound("tap"); };
      const arrow = (d: number) => (x: number, yy: number, z: number) => { g.strokeStyle = ui.ink; g.lineWidth = 3.4; g.beginPath(); g.moveTo(x - d * z * 0.16, yy - z * 0.32); g.lineTo(x + d * z * 0.18, yy); g.lineTo(x - d * z * 0.16, yy + z * 0.32); g.stroke(); };
      ui.button(`${id}-prev`, box(r.x, y, bs * 1.35, bs), "", turn(-1), "plain", false, arrow(-1));
      ui.text(`${at + 1} / ${pages}`, r.x + r.w / 2, y + bs / 2, 14);
      ui.button(`${id}-next`, box(r.x + r.w - bs * 1.35, y, bs * 1.35, bs), "", turn(1), "plain", false, arrow(1));
    }
  }

  private drawWardrobe(r: R) {
    const { ui, s } = this, { g, u, t } = ui, p = 8 * u, bh = Math.max(44, 46 * u);
    inside(ui, r, "#c9839b", "#fff0f2", ui.wide ? 0.88 : 0.46);
    const a = this.header(r, false);
    const me = ui.wide ? box(a.x, a.y, a.w * 0.36, a.h) : box(a.x, a.y, a.w, a.h * 0.44), rest = ui.wide ? box(a.x + me.w + p, a.y, a.w - me.w - p, a.h) : box(a.x, a.y + me.h + p, a.w, a.h - me.h - p);
    // Tall mirror behind the player.
    const mw = Math.min(me.h * 0.62, me.w * 0.94), cx = ui.wide ? me.x + me.w / 2 : me.x + me.w * 0.3;
    ui.round(box(cx - mw / 2, me.y, mw, me.h), mw / 2, ui.dark ? "#6b5670" : "#d9eef5", "#c79a4a", 5 * u);
    const score = sim.lookScore(s), ready = !s.posed && score >= sim.LOOK_NEEDS;
    const bw = ui.wide ? (rest.w - p) / 2 : me.w * 0.4, by = ui.wide ? rest.y + rest.h - bh : me.y + me.h - bh;
    person(g, this.me(), cx, me.y + me.h - 8 * u, me.h * 0.92, { t, mood: s.posed || ready ? "happy" : "calm", wave: ready || (s.posed && t % 5 < 2) });
    const b1 = ui.wide ? box(rest.x, by, bw, bh) : box(me.x + me.w - bw, by - bh - p, bw, bh), b2 = ui.wide ? box(rest.x + bw + p, by, bw, bh) : box(me.x + me.w - bw, by, bw, bh);
    ui.button("look", b1, this.wd("me"), () => this.open({ is: "look" }), "quiet");
    ui.button("pose", b2, s.posed ? this.wd("poseDone") : `${this.wd("pose")} ${score}/${sim.LOOK_NEEDS}`, () => {
      const got = sim.pose(s);
      if (!got) { if (!s.posed) this.say(this.wd("poseNeed", score), 3); this.hooks.sound("no"); return; }
      this.say(this.wd("poseWin", got)); this.burst("star", 20, cx, me.y + me.h * 0.4); this.burst("coin", 8, cx, me.y + me.h * 0.4); this.keep("win");
    }, "main", s.posed);
    if (!ui.wide) { const tip = box(me.x + me.w - bw, me.y, bw, b1.y - me.y - p); if (tip.h > 40 * u) { ui.round(tip, 14 * u, ui.paper, ui.edge, 1.4); ui.para(this.wd(s.posed ? "poseDone" : ready ? "poseReady" : "poseNeed", score), tip.x + tip.w / 2, tip.y + tip.h / 2, tip.w - 14 * u, 13); } }
    const body = ui.wide ? box(rest.x, rest.y, rest.w, rest.h - bh - p) : rest, tw = body.w / TABS.length, th = Math.max(44, 46 * u);
    TABS.forEach((sl, i) => {
      const c = box(body.x + tw * i, body.y, tw, th), on = this.slot === sl;
      ui.round(inset(c, 1.5), 12 * u, on ? (ui.dark ? "#8a4560" : "#ffc6cf") : ui.paper, on ? "#e8506f" : ui.edge, on ? 2.6 : 1.4);
      goods(g, TAB_ART[sl], c.x + c.w / 2, c.y + c.h / 2, Math.min(c.w, c.h) * 0.66);
      ui.ring(`slot-${sl}`, c, 12 * u);
      ui.hit(`slot-${sl}`, c, () => { this.slot = sl; this.page.ward = 0; this.hooks.sound("tap"); });
    });
    const list = s.items.filter((i) => kind(i.kind).slot === this.slot), lr = box(body.x, body.y + th + p, body.w, body.h - th - p);
    if (!list.length) { const e = box(lr.x, lr.y, lr.w, Math.min(lr.h, 70 * u)); ui.round(e, 14 * u, ui.paper, ui.edge, 1.4); ui.para(this.wd("nothing"), e.x + e.w / 2, e.y + e.h / 2, e.w - 24 * u, 15, { color: ui.muted }); }
    this.pager("ward", list, lr, (i) => { sim.wear(s, i.id); this.keep("put"); }, (i) => sim.useOf(s, i.id) === "worn");
  }

  private drawHome(r: R) {
    const { ui, s } = this, { g, u, t } = ui;
    sky(ui, r);
    const a = this.header(r), top = a.y - 4 * u;
    const rm = box(r.x, top, r.w, r.y + r.h - top);
    room(ui, rm);
    const none = s.home.every((x) => x === null), size = Math.min(rm.w * 0.17, rm.h * 0.2, 150 * u);
    person(g, this.me(), rm.x + rm.w * 0.845, rm.y + rm.h * 0.96, Math.min(rm.h * 0.56, rm.w * 0.62), { t, mood: "happy", wave: t % 7 < 1.6 });
    SPOTS.forEach(([fx, fy], i) => {
      const x = rm.x + rm.w * fx, y = rm.y + rm.h * fy, it = sim.item(s, s.home[i]), hs = Math.max(48, size), c = box(x - hs / 2, y - hs, hs, hs);
      if (it) goods(g, it, x, y - size * 0.46, size);
      else { const q = size * (0.27 + Math.sin(t * 3 + i) * 0.015); g.beginPath(); g.arc(x, y - size * 0.42, q, 0, 7); g.fillStyle = "rgba(255,226,130,.55)"; g.fill(); g.strokeStyle = "#d98e16"; g.lineWidth = 2; g.setLineDash([5, 5]); g.stroke(); g.setLineDash([]); ui.text("+", x, y - size * 0.42, 17, { color: "#7a5208", bold: 800 }); }
      ui.ring(`spot-${i}`, c, 12 * u);
      ui.hit(`spot-${i}`, c, () => this.open({ is: "pick", at: "home", spot: i }));
    });
    if (none) { const b = box(rm.x + rm.w * 0.05, rm.y + rm.h * 0.3 + 10 * u, rm.w * 0.64, 30 * u); ui.round(b, 14 * u, ui.paper, ui.edge, 1.4); ui.text(this.wd("homeHint"), b.x + b.w / 2, b.y + b.h / 2, 13, { max: b.w - 12 * u }); }
  }

  /* Sheets */
  private drawSheet(x: Sheet) {
    const { ui, s } = this, { g, u, t } = ui, wide = ui.wide, p = 14 * u, bh = Math.max(46, 48 * u);
    const row = (r: R, n: number, i: number) => { const w = (r.w - p * 2 - 10 * u * (n - 1)) / n; return box(r.x + p + i * (w + 10 * u), r.y + r.h - bh - p * 0.8, w, bh); };
    const head = (r: R, text: string, size = 22) => ui.text(text, r.x + r.w / 2, r.y + 30 * u, size, { title: true, bold: 800, max: r.w - 100 });
    if (x.is === "parcel") {
      const r = ui.sheet(wide ? 460 : 340, wide ? 270 : 330), first = s.day === 1, ids = s.parcel.map((id) => sim.item(s, id)).filter((i) => !!i);
      ui.text(this.wd(first ? "welcome" : "parcel"), r.x + r.w / 2, r.y + 34 * u, 22, { title: true, bold: 800, max: r.w - 30 * u });
      const sub = ui.para(this.wd(first ? "welcomeSub" : "parcelSub"), r.x + r.w / 2, r.y + 72 * u, r.w - p * 2, 15, { color: ui.muted });
      const y = r.y + 72 * u + sub / 2 + 4 * u, a = box(r.x + p, y, r.w - p * 2, r.y + r.h - bh - p * 1.6 - y), cw = a.w / ids.length;
      this.plate(a, true);
      ids.forEach((i, n) => goods(g, i, a.x + cw * (n + 0.5), a.y + a.h / 2 + Math.sin(t * 3 + n) * 3 * u, Math.min(cw * 0.9, a.h * 0.85)));
      const shut = (v?: View) => { s.parcel = []; this.shut(); if (v) this.view = v; this.keep("tap"); };
      if (first) ui.button("ok", row(r, 1, 0), this.wd("toShop"), () => shut("mine"));
      else { ui.button("close", row(r, 2, 0), this.wd("keep"), () => shut(), "plain"); ui.button("ok", row(r, 2, 1), this.wd("toShop"), () => shut("mine")); }
    } else if (x.is === "offer") {
      const o = x.o, k = kind(o.kind), r = ui.sheet(wide ? 520 : 350, wide ? 305 : 430), thing = k.slot === "thing";
      const fig = box(r.x + p, r.y + p, r.w * 0.44, r.h - bh - p * 2.6);
      ui.round(fig, 18 * u, ui.tile);
      if (thing) goods(g, o, fig.x + fig.w / 2, fig.y + fig.h / 2, Math.min(fig.w, fig.h) * 0.86);
      else person(g, this.me(o), fig.x + fig.w / 2, fig.y + fig.h - 8 * u, Math.min(fig.h * 0.94, fig.w * 2.2), { t, mood: x.said === "deal2" || x.said === "deal1" ? "love" : "happy" });
      const c = box(fig.x + fig.w + p, fig.y + 40 * u, r.x + r.w - fig.x - fig.w - p * 2, fig.h - 40 * u), mx = c.x + c.w / 2;
      const nh = ui.para(fullName(this.l, o), mx, c.y + 22 * u, c.w, 19, { bold: 800, title: true });
      let y = c.y + 22 * u + nh / 2 + 14 * u;
      ui.text(k.styles.map((q) => say(this.l, STYLES[q])).join(" · "), mx, y, 14, { color: ui.muted, max: c.w });
      if (sim.trendy(s, o)) { y += 24 * u; star(g, mx - 40 * u, y, 8 * u, "#f6c445", "#a3700f", 1.6); ui.text(this.wd("today"), mx + 8 * u, y, 13, { color: ui.dark ? "#ffd98a" : "#7a5208", max: c.w - 30 * u }); }
      y += 34 * u;
      this.price(o.price, mx, y, 25, o.price < o.was ? o.was : undefined);
      const left = c.y + c.h - y - 20 * u;
      if (x.from !== null) {
        const at = 0.5 - 0.5 * Math.cos((t - x.from) * 3.4), br = box(c.x, y + 20 * u + left * 0.55, c.w, 22 * u);
        ui.para(this.wd("haggleHow"), mx, y + 20 * u + left * 0.24, c.w, 13, { color: ui.muted });
        ui.round(br, 11 * u, "#f3b7a8"); ui.round(box(br.x + br.w * 0.3, br.y, br.w * 0.4, br.h), 4, "#f9d977"); ui.round(box(br.x + br.w * 0.43, br.y, br.w * 0.14, br.h), 4, "#58b368"); ui.round(br, 11 * u, undefined, "#8a5630", 2);
        const px = br.x + br.w * at; ui.round(box(px - 4 * u, br.y - 6 * u, 8 * u, br.h + 12 * u), 4 * u, "#43292f", "#fffaf3", 2);
        ui.button("stop", row(r, 1, 0), this.wd("stop"), () => {
          const how = sim.haggle(s, o, at); x.from = null; x.said = (["deal0", "deal1", "deal2"] as const)[how];
          this.hooks.live(this.wd(x.said)); if (how) this.burst("star", 12, mx, y); this.keep(how ? "win" : "no");
        });
      } else {
        if (x.said) ui.para(this.wd(x.said), mx, y + 20 * u + left / 2, c.w, 15, { bold: 800, color: ui.dark ? "#ffd0da" : "#a82a48" });
        else if (s.money < o.price) ui.para(this.wd("poor"), mx, y + 20 * u + left / 2, c.w, 13, { color: ui.muted });
        ui.button("haggle", row(r, 2, 0), this.wd("haggle"), () => { x.from = t; this.ui.focus = null; this.hooks.sound("tap"); }, "plain", o.tried);
        ui.button("buy", row(r, 2, 1), this.wd("buy"), () => {
          const i = sim.buy(s, o);
          if (!i) { this.say(this.wd("poor")); this.hooks.sound("no"); return; }
          this.shut(); this.open({ is: "got", id: i.id }); this.burst("star", 18, ui.w / 2, ui.h * 0.4); this.keep("coin");
        }, "main", s.money < o.price);
        // A greyed button must not keep its action.
        if (o.tried) ui.hits = ui.hits.filter((h) => h.id !== "haggle");
      }
      ui.closeButton(r, () => this.shut());
    } else if (x.is === "got") {
      const i = sim.item(s, x.id)!, r = ui.sheet(320, wide ? 280 : 340), thing = kind(i.kind).slot === "thing";
      head(r, this.wd("bought"), 24);
      const a = box(r.x, r.y + 52 * u, r.w, r.h - 52 * u - bh - 44 * u);
      this.plate(a);
      goods(g, i, a.x + a.w / 2, a.y + a.h / 2 + Math.sin(t * 3) * 3 * u, Math.min(a.w, a.h) * 0.84);
      ui.text(fullName(this.l, i), a.x + a.w / 2, a.y + a.h + 14 * u, 16, { max: r.w - 24 * u });
      ui.button("close", row(r, 2, 0), this.wd("keep"), () => this.shut(), "plain");
      ui.button("use", row(r, 2, 1), this.wd(thing ? "putHome" : "wearNow"), () => {
        this.shut();
        if (thing) { const e = s.home.indexOf(null); this.view = "home"; if (e >= 0) sim.setHome(s, e, i.id); else this.say(this.wd("homeHint")); } else sim.wear(s, i.id);
        this.keep("put");
      });
    } else if (x.is === "pick") {
      const r = ui.sheet(wide ? 540 : 350, wide ? 300 : 470), sell = x.at === "shelf", cur = sell ? null : sim.item(s, s.home[x.spot]);
      ui.text(this.wd(sell ? "pickSell" : "pickThing"), r.x + p, r.y + 28 * u, 20, { title: true, bold: 800, align: "left", max: r.w - 90 });
      const list = s.items.filter((i) => (sell ? sim.sellable(s, i) && sim.useOf(s, i.id) !== "shelf" : kind(i.kind).slot === "thing" && s.home[x.spot] !== i.id));
      const a = box(r.x + p, r.y + Math.max(52, 54 * u), r.w - p * 2, r.h - Math.max(52, 54 * u) - p - (cur ? bh + 6 * u : 0));
      if (!list.length) ui.para(this.wd(sell ? "noGoods" : "noThing"), a.x + a.w / 2, a.y + a.h / 2, a.w - 20 * u, 16, { color: ui.muted });
      this.pager("pick", list, a, (i) => { if (sell) sim.setShelf(s, x.spot, i.id); else sim.setHome(s, x.spot, i.id); this.shut(); this.keep("put"); }, (i) => sim.useOf(s, i.id) === "worn");
      if (cur) ui.button("away", row(r, 1, 0), this.wd("putAway"), () => { sim.setHome(s, x.spot, null); this.shut(); this.keep("put"); }, "plain");
      ui.closeButton(r, () => this.shut());
    } else if (x.is === "price") {
      const pl = s.shelf[x.spot], i = pl && sim.item(s, pl.id);
      if (!pl || !i) { this.shut(); return; }
      const r = ui.sheet(wide ? 460 : 340, wide ? 290 : 390);
      ui.text(fullName(this.l, i), r.x + p, r.y + 28 * u, 20, { title: true, bold: 800, align: "left", max: r.w - 90 });
      const mb = row(r, 3, 0), my = mb.y - bh - 12 * u, a = box(r.x, r.y + 50 * u, r.w, my - r.y - 82 * u);
      this.plate(a);
      goods(g, i, a.x + a.w / 2, a.y + a.h / 2, Math.min(a.w, a.h) * 0.84);
      ui.text(`${this.wd("worth")} ${sim.worth(i)}   ${i.paid ? `${this.wd("paid")} ${i.paid}` : this.wd("gift")}`, r.x + r.w / 2, a.y + a.h + 14 * u, 14, { color: ui.muted });
      (["cheap", "fair", "high"] as const).forEach((k, n) => { const b = row(r, 3, n); ui.button(`mark-${n}`, box(b.x, my, b.w, bh), `${this.wd(k)} ${sim.ask(s, { id: i.id, mark: n as 0 | 1 | 2 })}`, () => { pl.mark = n as 0 | 1 | 2; this.keep("tap"); }, pl.mark === n ? "good" : "plain"); });
      ui.button("off", row(r, 2, 0), this.wd("takeOff"), () => { sim.setShelf(s, x.spot, null); this.shut(); this.keep("put"); }, "plain");
      ui.button("done", row(r, 2, 1), this.wd("done"), () => this.shut());
      ui.closeButton(r, () => this.shut());
    } else if (x.is === "summary") {
      const v = this.last!, r = ui.sheet(320, 290);
      head(r, this.wd("closed"), 24);
      const lines: [string, (x: number, y: number) => void][] = [
        [this.wd("soldN", v.sold), (a, b) => goods(g, TAB_ART.top, a, b, 28 * u)], [this.wd("earnedN", v.got), (a, b) => coin(g, a, b, 12 * u)], [this.wd("heartsN", v.hearts), (a, b) => heart(g, a, b, 11 * u, "#ef6f8b", "#a82a48")],
      ];
      const y0 = r.y + 62 * u, st = (r.h - 62 * u - bh - p) / 3;
      lines.forEach(([w, f], i) => { const y = y0 + st * (i + 0.45); f(r.x + r.w * 0.22, y); ui.text(w, r.x + r.w * 0.34, y, 18, { align: "left", max: r.w * 0.6 }); });
      ui.button("again", row(r, 2, 0), this.wd("done"), () => this.shut(), "plain");
      ui.button("shop", row(r, 2, 1), this.wd("shopNow"), () => { this.shut(); this.go("street"); });
      ui.closeButton(r, () => this.shut());
    } else if (x.is === "level") {
      const r = ui.sheet(330, 300);
      ui.text(this.wd("lvUp", x.n), r.x + r.w / 2, r.y + 36 * u, 26, { title: true, bold: 800, color: ui.dark ? "#ffd0da" : "#a82a48", max: r.w - 30 * u });
      const news = [this.wd("lvPlaces", sim.places(s))];
      if (x.n === SELL_FROM.shoes) news.push(this.wd("lvShoes"));
      if (x.n === SELL_FROM.jewels) news.push(this.wd("lvJewels"));
      if (x.n === SELL_FROM.thing) news.push(this.wd("lvThing"));
      if (x.n <= 3) news.push(this.wd("lvTier"));
      const st = (r.h - 70 * u - bh - p) / 3;
      news.forEach((w, i) => { const y = r.y + 66 * u + st * (i + 0.5); star(g, r.x + 30 * u, y, 10 * u, "#f6c445", "#a3700f"); ui.text(w, r.x + 48 * u, y, 15, { align: "left", max: r.w - 62 * u }); });
      ui.button("close", row(r, 1, 0), this.wd("done"), () => this.shut());
    } else {
      const r = ui.sheet(wide ? 500 : 350, wide ? 300 : 440), fig = wide ? box(r.x + p, r.y + p, r.w * 0.36, r.h - p * 2) : box(r.x + r.w * 0.22, r.y + p, r.w * 0.5, r.h * 0.44);
      ui.round(fig, 18 * u, ui.tile);
      person(g, this.me(), fig.x + fig.w / 2, fig.y + fig.h - 8 * u, Math.min(fig.h * 0.94, fig.w * 2), { t, mood: "happy", wave: true });
      const c = wide ? box(fig.x + fig.w + p, r.y + Math.max(54, 50 * u), r.w - fig.w - p * 3, r.h - Math.max(54, 50 * u) - 8 * u) : box(r.x + p, fig.y + fig.h + 10 * u, r.w - p * 2, r.y + r.h - fig.y - fig.h - 20 * u);
      ([["skin", SKINS.length], ["hair", HAIRS], ["tint", TINTS.length]] as const).forEach(([k, n], i) => {
        const y = c.y + (c.h / 3) * i, h = Math.max(44, Math.min(c.h / 3 - 4 * u, 52 * u)), bw = 64 * u;
        const turn = (d: number) => () => { s.look[k] = (s.look[k] + d + n) % n; this.keep("tap"); };
        const arrow = (d: number) => (ax: number, ay: number, z: number) => { g.strokeStyle = ui.ink; g.lineWidth = 3.4; g.beginPath(); g.moveTo(ax - d * z * 0.16, ay - z * 0.32); g.lineTo(ax + d * z * 0.18, ay); g.lineTo(ax - d * z * 0.16, ay + z * 0.32); g.stroke(); };
        ui.button(`${k}-prev`, box(c.x, y, bw, h), "", turn(-1), "plain", false, arrow(-1));
        ui.text(`${this.wd(k)}  ${s.look[k] + 1}/${n}`, c.x + c.w / 2, y + h / 2, 16, { max: c.w - bw * 2 - 10 });
        ui.button(`${k}-next`, box(c.x + c.w - bw, y, bw, h), "", turn(1), "plain", false, arrow(1));
      });
      ui.closeButton(r, () => this.shut());
    }
  }
}
