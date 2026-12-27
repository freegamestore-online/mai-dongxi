// Every picture of goods and people, drawn with paths so it stays sharp at any size.
// People stand on x = 0 from y = 0 (hair) to y = 396 (floor); clothes share those numbers,
// so the same drawing is the picture on the shelf and the thing being worn.
import { COLORS, type ColorId, type KindId, kind, type Slot } from "./data";

export type G = CanvasRenderingContext2D;
type Tone = (typeof COLORS)[ColorId];
export interface Thing { kind: KindId; color: ColorId }
export interface Person { skin: number; hair: number; tint: number; worn: Partial<Record<Slot, Thing>> }
export type Mood = "calm" | "happy" | "sad" | "love";

const paths = new Map<string, Path2D>();
const path = (d: string) => { let p = paths.get(d); if (!p) paths.set(d, (p = new Path2D(d))); return p; };
function fill(g: G, d: string, c: string | CanvasGradient, line?: string, w = 2.6) {
  const p = path(d);
  g.fillStyle = c;
  g.fill(p);
  if (line) { g.strokeStyle = line; g.lineWidth = w; g.stroke(p); }
}
function line(g: G, d: string, c: string, w = 2) { g.strokeStyle = c; g.lineWidth = w; g.stroke(path(d)); }
function dot(g: G, x: number, y: number, r: number, c: string, o?: string, w = 2, ry = r) {
  g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, Math.PI * 2); g.fillStyle = c; g.fill();
  if (o) { g.strokeStyle = o; g.lineWidth = w; g.stroke(); }
}
function limb(g: G, d: string, w: number, c: string, o: string) { line(g, d, o, w + 5); line(g, d, c, w); }
const both = (g: G, f: () => void) => { f(); g.save(); g.scale(-1, 1); f(); g.restore(); };
function shade(g: G, c: Tone, x0: number, x1: number) { const s = g.createLinearGradient(x0, 0, x1, 0); s.addColorStop(0, c.light); s.addColorStop(0.35, c.main); s.addColorStop(1, c.dark); return s; }
function drop(g: G, a: string, b: string, y0: number, y1: number) { const s = g.createLinearGradient(0, y0, 0, y1); s.addColorStop(0, a); s.addColorStop(1, b); return s; }
export function star(g: G, x: number, y: number, r: number, c: string, o?: string, w = 2) {
  g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const q = i % 2 ? r * 0.5 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  g.closePath(); g.fillStyle = c; g.fill();
  if (o) { g.strokeStyle = o; g.lineWidth = w; g.stroke(); }
}
export function heart(g: G, x: number, y: number, r: number, c: string, o?: string, w = 2) {
  g.beginPath(); g.moveTo(x, y + r * 0.9);
  g.bezierCurveTo(x - r * 1.5, y - r * 0.1, x - r * 0.8, y - r * 1.1, x, y - r * 0.35);
  g.bezierCurveTo(x + r * 0.8, y - r * 1.1, x + r * 1.5, y - r * 0.1, x, y + r * 0.9);
  g.closePath(); g.fillStyle = c; g.fill();
  if (o) { g.strokeStyle = o; g.lineWidth = w; g.stroke(); }
}
export function coin(g: G, x: number, y: number, r: number) {
  dot(g, x, y, r, "#f7bd2d", "#a86a0b", Math.max(1.2, r * 0.13));
  dot(g, x, y, r * 0.68, "#ffdc6e");
  star(g, x, y, r * 0.44, "#d98e16");
}

const gold = "#f6c445", goldDark = "#a3700f", cream = "#fffaf0";

/* Clothes */
const BODY_TOP = "M-19,117 Q0,130 19,117 L35,123 C40,150 31,182 32,215 Q0,223 -32,215 C-31,182 -40,150 -35,123 Z";
const SLEEVE_LONG = "M34,134 Q48,168 53,204", SLEEVE_SHORT = "M34,134 Q40,148 43,160";
const sleeves = (g: G, d: string, w: number, c: Tone) => both(g, () => limb(g, d, w, c.main, c.deep));

type Draw = (g: G, c: Tone) => void;
/** Shoes are worn seen from the front and sold seen from the side. */
const foot = (g: G, f: () => void) => both(g, f);

const WEAR: Partial<Record<KindId, Draw>> = {
  tee(g, c) {
    fill(g, BODY_TOP, shade(g, c, -36, 40), c.deep);
    sleeves(g, SLEEVE_SHORT, 21, c);
    line(g, "M-19,118 Q0,133 19,118", c.dark, 4);
    heart(g, 0, 164, 13, c.main === "#f7f3ec" ? "#f48fb1" : cream);
  },
  knit(g, c) {
    fill(g, BODY_TOP, shade(g, c, -36, 40), c.deep);
    g.save(); g.clip(path(BODY_TOP));
    for (const y of [142, 166, 190]) { g.fillStyle = c.main === "#f7f3ec" ? "#4a90d9" : cream; g.fillRect(-50, y, 100, 10); }
    g.restore();
    line(g, BODY_TOP, c.deep, 2.6);
    sleeves(g, SLEEVE_LONG, 18, c);
    both(g, () => { limb(g, "M52,198 L53,206", 18, c.dark, c.deep); line(g, "M35,146 L53,141 M41,166 L59,162", c.main === "#f7f3ec" ? "#4a90d9" : cream, 5); });
    fill(g, "M-20,115 Q0,127 20,115 L21,124 Q0,137 -21,124 Z", c.dark, c.deep, 2.2);
    fill(g, "M-32,208 Q0,216 32,208 L32,218 Q0,227 -32,218 Z", c.dark, c.deep, 2.2);
  },
  shirt(g, c) {
    fill(g, BODY_TOP, shade(g, c, -36, 40), c.deep);
    sleeves(g, SLEEVE_LONG, 17, c);
    line(g, "M0,130 L0,218", c.dark, 2);
    for (const y of [146, 164, 182, 200]) dot(g, 0, y, 2.4, cream, c.deep, 1.2);
    fill(g, "M9,152 L25,152 L25,168 Q17,173 9,168 Z", c.light, c.dark, 1.6);
    both(g, () => fill(g, "M0,129 L19,114 L25,122 L10,140 Z", c.light, c.deep, 2.2));
    both(g, () => line(g, "M45,197 L61,193", c.deep, 2.4));
  },
  hoodie(g, c) {
    fill(g, "M-30,128 C-34,102 34,102 30,128 Q0,142 -30,128 Z", c.dark, c.deep);
    fill(g, "M-20,118 Q0,130 20,118 L37,124 C44,150 36,184 36,218 Q0,227 -36,218 C-36,184 -44,150 -37,124 Z", shade(g, c, -38, 44), c.deep);
    sleeves(g, SLEEVE_LONG, 21, c);
    both(g, () => limb(g, "M52,199 L53,206", 20, c.dark, c.deep));
    fill(g, "M-20,184 L20,184 L27,208 L-27,208 Z", c.dark, c.deep, 2);
    line(g, "M-24,119 Q0,144 24,119", c.deep, 3);
    line(g, "M-8,134 L-9,158 M8,134 L9,156", cream, 3);
    line(g, "M-35,212 Q0,221 35,212", c.deep, 2);
  },
  puffer(g, c) {
    fill(g, "M-22,114 Q0,124 22,114 L42,124 C49,150 42,184 43,218 Q0,230 -43,218 C-42,184 -49,150 -42,124 Z", shade(g, c, -44, 50), c.deep);
    both(g, () => { limb(g, SLEEVE_LONG, 26, c.main, c.deep); line(g, "M30,156 Q42,160 53,150 M36,178 Q48,182 61,172 M40,196 Q52,201 65,191", c.deep, 2); });
    line(g, "M-43,148 Q0,158 43,148 M-41,172 Q0,182 41,172 M-42,196 Q0,206 42,196", c.dark, 2.6);
    line(g, "M0,122 L0,224", c.deep, 3);
    fill(g, "M-25,108 Q0,122 25,108 L25,122 Q0,137 -25,122 Z", c.light, c.deep, 2.4);
    dot(g, 0, 134, 3, gold, goldDark, 1);
  },
  tang(g, c) {
    fill(g, "M-20,117 Q0,126 20,117 L36,123 C41,150 34,184 38,226 Q0,235 -38,226 C-34,184 -41,150 -36,123 Z", shade(g, c, -38, 42), c.deep);
    sleeves(g, SLEEVE_LONG, 20, c);
    both(g, () => { limb(g, "M52,200 L53,206", 20, cream, c.deep); });
    for (const [x, y] of [[-19, 156], [18, 178], [-17, 206]] as const) { dot(g, x, y, 7, "transparent", gold, 1.8); dot(g, x, y, 2.4, gold); }
    line(g, "M0,128 L0,230", c.deep, 2.4);
    for (const y of [146, 168, 190, 212]) { line(g, `M-11,${y} L11,${y}`, gold, 3.4); dot(g, 0, y, 3.4, gold, goldDark, 1.2); }
    fill(g, "M-20,109 Q-10,122 0,122 Q10,122 20,109 L22,121 Q10,133 0,131 Q-10,133 -22,121 Z", c.dark, gold, 2.2);
  },
  shorts(g, c) {
    fill(g, "M-32,206 L32,206 L39,262 L4,264 L0,242 L-4,264 L-39,262 Z", shade(g, c, -36, 40), c.deep);
    fill(g, "M-32,204 L32,204 L33,214 L-33,214 Z", c.dark, c.deep, 2);
    line(g, "M-37,254 L-5,256 M37,254 L5,256 M0,214 L0,242", c.dark, 2.4);
    line(g, "M-5,214 L-6,226 M5,214 L6,226", cream, 2.4);
  },
  jeans(g, c) {
    fill(g, "M-32,206 L32,206 L36,246 L32,368 L5,368 L0,250 L-5,368 L-32,368 L-36,246 Z", shade(g, c, -36, 40), c.deep);
    fill(g, "M-32,204 L32,204 L33,214 L-33,214 Z", c.dark, c.deep, 2);
    line(g, "M0,214 L0,250 M-30,219 Q-20,232 -33,238 M30,219 Q20,232 33,238", c.deep, 2);
    line(g, "M-32,358 L-6,358 M32,358 L6,358", c.light, 3);
    dot(g, 0, 209, 3, gold, goldDark, 1);
  },
  pleats(g, c) {
    fill(g, "M-30,206 L30,206 L48,272 L36,278 L24,273 L12,279 L0,274 L-12,279 L-24,273 L-36,278 L-48,272 Z", shade(g, c, -44, 50), c.deep);
    line(g, "M-19,214 L-36,277 M-7,214 L-12,278 M7,214 L12,278 M19,214 L36,277", c.dark, 2.4);
    line(g, "M-45,262 L-24,264 L0,265 L24,264 L45,262", cream, 2.6);
    fill(g, "M-30,203 L30,203 L32,214 L-32,214 Z", c.dark, c.deep, 2);
  },
  joggers(g, c) {
    fill(g, "M-33,206 L33,206 L40,250 Q38,320 28,360 L8,360 Q2,300 0,254 Q-2,300 -8,360 L-28,360 Q-38,320 -40,250 Z", shade(g, c, -38, 42), c.deep);
    both(g, () => { fill(g, "M7,356 L29,356 L28,370 L8,370 Z", c.dark, c.deep, 2); line(g, "M33,222 Q35,290 26,352", cream, 3.6); });
    fill(g, "M-33,203 L33,203 L34,215 L-34,215 Z", c.dark, c.deep, 2);
    line(g, "M-4,215 L-7,236 M4,215 L7,234", cream, 2.6);
  },
  maxi(g, c) {
    fill(g, "M-29,206 L29,206 C38,260 50,310 54,352 Q26,366 0,358 Q-26,366 -54,352 C-50,310 -38,260 -29,206 Z", drop(g, c.light, c.dark, 206, 360), c.deep);
    line(g, "M-14,216 C-18,270 -24,320 -27,358 M12,216 C16,270 22,320 27,358 M0,240 L0,356", c.dark, 2);
    for (const [x, y] of [[-34, 330], [-10, 340], [18, 334], [40, 326], [-20, 290], [16, 296], [0, 262]] as const) { for (let i = 0; i < 5; i++) dot(g, x + Math.cos(i * 1.257) * 4, y + Math.sin(i * 1.257) * 4, 2.6, cream); dot(g, x, y, 2.2, gold); }
    fill(g, "M-29,203 L29,203 L31,214 L-31,214 Z", c.dark, c.deep, 2);
  },
  sun(g, c) {
    fill(g, "M-23,132 Q0,142 23,132 L29,190 C42,226 50,254 53,282 Q26,294 0,288 Q-26,294 -53,282 C-50,254 -42,226 -29,190 Z", shade(g, c, -46, 52), c.deep);
    both(g, () => line(g, "M18,135 L17,117", c.deep, 7)); both(g, () => line(g, "M18,135 L17,116", c.main, 3.4));
    line(g, "M-51,272 Q-26,283 0,278 Q26,283 51,272", cream, 5);
    fill(g, "M-29,186 L29,186 L31,197 L-31,197 Z", cream, c.deep, 2);
    for (const [x, y] of [[-14, 158], [12, 166], [-26, 224], [0, 214], [24, 232], [-10, 252], [36, 260], [-38, 258], [14, 264]] as const) dot(g, x, y, 3.6, cream);
  },
  dungarees(g, c) {
    fill(g, BODY_TOP, "#fff6e8", "#81766b");
    both(g, () => limb(g, SLEEVE_SHORT, 21, "#fff6e8", "#81766b"));
    line(g, "M-19,118 Q0,133 19,118", "#d9d0c4", 4);
    fill(g, "M-33,200 L-20,196 L-20,156 L20,156 L20,196 L33,200 L38,248 L33,366 L6,366 L0,256 L-6,366 L-33,366 L-38,248 Z", shade(g, c, -36, 40), c.deep);
    both(g, () => { line(g, "M16,162 L22,121", c.deep, 11); line(g, "M16,162 L22,122", c.main, 6.4); dot(g, 16, 164, 4, gold, goldDark, 1.4); fill(g, "M6,350 L33,350 L33,367 L6,367 Z", c.light, c.deep, 2); });
    fill(g, "M-12,170 L12,170 L12,186 Q0,193 -12,186 Z", c.light, c.deep, 2);
    line(g, "M-33,202 L33,202 M0,206 L0,256", c.deep, 2);
    star(g, 0, 179, 6, gold);
  },
  qipao(g, c) {
    fill(g, "M-20,116 Q0,126 20,116 L35,123 C38,150 24,176 26,196 C40,226 37,290 31,336 Q0,344 -31,336 C-37,290 -40,226 -26,196 C-24,176 -38,150 -35,123 Z", shade(g, c, -36, 40), c.deep);
    both(g, () => limb(g, "M34,133 L38,143", 20, c.main, c.deep));
    line(g, "M0,122 C8,140 26,140 33,152", gold, 3.4);
    line(g, "M-30,331 Q0,339 30,331", gold, 3.4);
    fill(g, "M30,266 L36,266 L31,336 L22,337 Z", "#f0c3a4", c.deep, 1.6);
    dot(g, 12, 139, 3.6, gold, goldDark, 1.2); dot(g, 27, 145, 3.6, gold, goldDark, 1.2);
    line(g, "M-20,306 C-10,280 -26,262 -8,238 C2,222 -8,206 2,192", c.deep, 2.4);
    for (const [x, y, r] of [[-18, 282, 7], [-6, 246, 8], [-14, 262, 5], [0, 212, 6], [-20, 310, 5]] as const) { for (let i = 0; i < 5; i++) dot(g, x + Math.cos(i * 1.257) * r * 0.6, y + Math.sin(i * 1.257) * r * 0.6, r * 0.45, "#ffe3ec"); dot(g, x, y, r * 0.3, gold); }
    fill(g, "M-18,106 Q0,117 18,106 L21,121 Q0,133 -21,121 Z", c.dark, gold, 2.2);
  },
  gown(g, c) {
    fill(g, "M-28,190 C-70,226 -84,300 -86,366 Q-64,382 -43,370 Q-22,384 0,372 Q22,384 43,370 Q64,382 86,366 C84,300 70,226 28,190 Z", drop(g, c.light, c.main, 190, 380), c.deep);
    fill(g, "M-28,192 C-44,236 -48,300 -43,366 M28,192 C44,236 48,300 43,366", "transparent");
    line(g, "M-24,198 C-44,240 -48,300 -43,368 M24,198 C44,240 48,300 43,368 M0,200 L0,370", c.dark, 2.2);
    fill(g, "M-28,196 C-52,212 -66,238 -72,262 Q-52,270 -40,252 Q-28,272 -14,254 Q0,274 14,254 Q28,272 40,252 Q52,270 72,262 C66,238 52,212 28,196 Z", c.light, c.deep, 2.2);
    fill(g, "M-27,134 Q-14,126 0,137 Q14,126 27,134 L27,196 Q0,206 -27,196 Z", shade(g, c, -28, 32), c.deep);
    both(g, () => dot(g, 34, 138, 13, c.light, c.deep, 2.4, 11));
    for (const [x, y] of [[-54, 300], [-22, 316], [20, 306], [58, 312], [-66, 346], [-2, 344], [40, 344], [-34, 232], [32, 230], [0, 238]] as const) star(g, x, y, 5, "#fff8d8");
    fill(g, "M-28,190 L28,190 L29,200 L-29,200 Z", gold, goldDark, 1.6);
    heart(g, 0, 160, 7, gold, goldDark, 1.4);
  },

  sneakers(g, c) { foot(g, () => { fill(g, "M6,390 L7,372 Q17,366 27,372 Q36,380 37,390 Z", shade(g, c, 4, 40), c.deep); line(g, "M13,376 L25,378 M13,382 L28,384", cream, 2.6); fill(g, "M4,387 L39,387 Q40,396 34,396 L8,396 Q3,396 4,387 Z", cream, c.deep, 2); }); },
  flats(g, c) { foot(g, () => { fill(g, "M7,394 Q4,380 11,380 Q19,388 28,380 Q37,384 37,394 Z", shade(g, c, 4, 40), c.deep); fill(g, "M19,386 L12,381 L12,391 Z M19,386 L26,381 L26,391 Z", c.light, c.deep, 1.4); }); },
  sandals(g, c) { foot(g, () => { fill(g, "M5,389 L38,389 Q39,396 34,396 L8,396 Q4,396 5,389 Z", "#c99a63", "#6d4a24", 2); line(g, "M8,388 Q20,372 35,388", c.deep, 9); line(g, "M8,388 Q20,372 35,388", c.main, 5); line(g, "M9,372 L27,372", c.deep, 7); line(g, "M9,372 L27,372", c.main, 3.4); }); },
  wellies(g, c) { foot(g, () => { fill(g, "M5,390 L5,326 L30,326 L30,370 Q40,378 39,390 Z", shade(g, c, 4, 42), c.deep); fill(g, "M3,322 L32,322 L32,333 L3,333 Z", c.light, c.deep, 2.2); fill(g, "M4,388 L40,388 L40,396 L4,396 Z", c.dark, c.deep, 2); line(g, "M11,342 L11,366", c.light, 4); }); },
  boots(g, c) { foot(g, () => { fill(g, "M6,390 L5,318 L30,318 L29,366 Q40,376 39,390 Z", shade(g, c, 4, 42), c.deep); line(g, "M9,340 L27,340 M9,358 L27,358", c.deep, 3); dot(g, 22, 340, 3, gold, goldDark, 1); dot(g, 22, 358, 3, gold, goldDark, 1); fill(g, "M3,388 L41,388 L41,397 L25,397 L24,393 L15,393 L14,397 L3,397 Z", "#2e2b36", "#17151d", 1.6); }); },
  hightops(g, c) { foot(g, () => { fill(g, "M6,390 L5,344 L29,344 L29,370 Q38,378 38,390 Z", shade(g, c, 4, 42), c.deep); line(g, "M11,352 L24,354 M11,361 L24,363 M12,370 L26,372", cream, 2.6); star(g, 26, 382, 4.4, cream); fill(g, "M3,387 L40,387 L40,397 L3,397 Z", cream, c.deep, 2); line(g, "M4,392 L39,392", c.main, 2); }); },
  heels(g, c) { foot(g, () => { g.globalAlpha = 0.92; fill(g, "M8,394 Q3,376 11,376 Q18,386 27,376 Q36,382 36,394 Z", drop(g, "#ffffff", c.light, 374, 396), c.dark); g.globalAlpha = 1; star(g, 19, 385, 5.4, c.main, c.deep, 1); star(g, 31, 380, 3, "#ffffff"); }); },

  cap(g, c) { fill(g, "M-48,46 C-50,-6 50,-6 48,46 Q0,30 -48,46 Z", shade(g, c, -46, 52), c.deep); line(g, "M0,7 L0,36 M-24,14 Q-30,26 -29,38 M24,14 Q30,26 29,38", c.dark, 2); fill(g, "M-46,40 Q0,24 46,40 Q58,50 50,57 Q0,38 -50,57 Q-58,50 -46,40 Z", c.dark, c.deep); dot(g, 0, 7, 4, c.light, c.deep, 1.6); star(g, 0, 23, 8, cream); },
  bow(g, c) { g.save(); g.translate(26, 14); g.rotate(0.35); both(g, () => { fill(g, "M3,0 C14,-20 34,-18 32,0 C34,18 14,20 3,0 Z", shade(g, c, 0, 36), c.deep); line(g, "M10,0 L24,-5 M10,1 L24,6", c.dark, 2); }); fill(g, "M-5,8 L-14,26 L-3,21 Z M5,8 L14,26 L3,21 Z", c.main, c.deep, 2); dot(g, 0, 0, 7.5, c.light, c.deep, 2.2); g.restore(); },
  beanie(g, c) { dot(g, 0, -6, 13, cream, c.deep, 2.4); for (let i = 0; i < 7; i++) line(g, `M0,-6 L${Math.cos(i * 0.9) * 9},${-6 + Math.sin(i * 0.9) * 9}`, "#d9d0c4", 1.6); fill(g, "M-48,36 C-50,-10 50,-10 48,36 Z", shade(g, c, -46, 52), c.deep); line(g, "M-26,4 Q-32,18 -31,32 M-9,-1 L-10,30 M9,-1 L10,30 M26,4 Q32,18 31,32", c.dark, 2.4); fill(g, "M-52,30 Q0,18 52,30 L52,48 Q0,36 -52,48 Z", c.light, c.deep); line(g, "M-36,28 L-36,43 M-18,26 L-18,40 M0,25 L0,39 M18,26 L18,40 M36,28 L36,43", c.dark, 2); },
  sunhat(g, c) { fill(g, "M-80,46 Q-70,24 0,24 Q70,24 80,46 Q40,58 0,46 Q-40,58 -80,46 Z", "#f1d28c", "#8f5a0c"); fill(g, "M-40,36 C-42,-8 42,-8 40,36 Q0,46 -40,36 Z", "#f7dfa4", "#8f5a0c"); line(g, "M-34,10 Q0,18 34,10 M-28,0 Q0,7 28,0", "#d8b061", 2); fill(g, "M-41,24 Q0,34 41,24 L41,36 Q0,47 -41,36 Z", c.main, c.deep, 2.2); fill(g, "M34,30 L56,22 L54,40 Z", c.light, c.deep, 2); },
  beret(g, c) { fill(g, "M-50,34 C-66,6 -30,-14 10,-12 C54,-10 66,14 50,34 Q0,22 -50,34 Z", shade(g, c, -54, 58), c.deep); line(g, "M10,-12 Q14,-22 20,-20", c.deep, 5); fill(g, "M-48,30 Q0,18 48,30 L47,40 Q0,28 -47,40 Z", c.dark, c.deep, 2.2); line(g, "M-38,10 Q-20,-2 4,-3", c.light, 4); },
  crown(g, c) { fill(g, "M-34,24 L-40,-14 L-20,2 L0,-24 L20,2 L40,-14 L34,24 Q0,16 -34,24 Z", drop(g, "#ffe48a", gold, -24, 24), goldDark); for (const [x, y] of [[-40, -14], [0, -24], [40, -14]] as const) dot(g, x, y, 5, c.main, goldDark, 1.8); fill(g, "M0,-6 L7,4 L0,14 L-7,4 Z", c.main, c.deep, 1.8); dot(g, -20, 12, 3.6, c.light, c.deep, 1.4); dot(g, 20, 12, 3.6, c.light, c.deep, 1.4); },

  tote(g, c) { fill(g, "M34,196 L80,196 L84,254 L30,254 Z", shade(g, c, 30, 88), c.deep); line(g, "M44,200 Q44,170 57,170 Q70,170 70,200", c.deep, 6); line(g, "M44,200 Q44,170 57,170 Q70,170 70,200", c.light, 2.6); dot(g, 57, 226, 11, cream); dot(g, 53, 223, 1.8, c.deep); dot(g, 61, 223, 1.8, c.deep); line(g, "M52,229 Q57,234 62,229", c.deep, 2); },
  satchel(g, c) { line(g, "M-30,122 Q14,164 50,212", c.deep, 6.4); line(g, "M-30,122 Q14,164 50,212", c.dark, 3); fill(g, "M30,206 L78,206 Q82,250 76,250 L32,250 Q26,250 30,206 Z", shade(g, c, 28, 84), c.deep); fill(g, "M28,204 L80,204 L77,228 Q54,240 31,228 Z", c.light, c.deep, 2.2); fill(g, "M48,226 L60,226 L60,238 L48,238 Z", gold, goldDark, 1.6); },
  starbag(g, c) { line(g, "M-30,122 Q14,164 48,206", gold, 3.4); star(g, 54, 228, 32, c.main, c.deep, 3); star(g, 54, 228, 20, c.light); dot(g, 47, 226, 2.4, c.deep); dot(g, 61, 226, 2.4, c.deep); line(g, "M50,233 Q54,237 58,233", c.deep, 2); },
  shades(g, c) { both(g, () => { fill(g, "M4,62 L34,60 Q37,84 20,84 Q6,84 4,62 Z", c.deep, "#17151d", 2.6); line(g, "M34,64 L45,62", "#17151d", 4); fill(g, "M10,66 L18,65 L12,76 Z", c.light); }); line(g, "M-5,65 Q0,61 5,65", "#17151d", 4); },
  scarf(g, c) { fill(g, "M12,124 L30,122 L36,184 L16,186 Z", c.main, c.deep); line(g, "M16,186 L15,194 M23,186 L23,194 M30,185 L31,193", c.deep, 2.6); line(g, "M15,150 L33,148 M16,166 L34,164", cream, 5); fill(g, "M-32,108 Q0,126 32,108 Q40,126 28,132 Q0,144 -28,132 Q-40,126 -32,108 Z", shade(g, c, -34, 38), c.deep); line(g, "M-18,118 L-14,134 M0,121 L0,137 M18,118 L14,134", cream, 5); },
  beads(g, c) { const cs = [c.main, "#f9c63c", c.light, "#58b368", c.main, "#4a90d9", c.light]; for (let i = 0; i < 7; i++) { const a = Math.PI * (0.92 - i * 0.14); dot(g, Math.cos(a) * 26, 118 + Math.sin(a) * 26, 5.6, cs[i]!, c.deep, 1.6); } },
  earrings(g, c) { both(g, () => { line(g, "M46,80 L46,90", goldDark, 2); star(g, 46, 99, 10, c.main, c.deep, 1.8); dot(g, 46, 80, 2.6, gold, goldDark, 1); }); },
  pearls(g, c) { for (let i = 0; i < 9; i++) { const a = Math.PI * (0.95 - i * 0.1125); dot(g, Math.cos(a) * 25, 117 + Math.sin(a) * 21, 4.6, "#fffdf8", "#b8a998", 1.4); } fill(g, "M0,138 L7,147 L0,158 L-7,147 Z", c.main, c.deep, 1.6); },
};
/** What part of the body each picture covers, for fitting it on a shelf. */
const FRAME: Partial<Record<KindId, [number, number, number, number]>> = {
  tee: [-58, 108, 116, 120], knit: [-68, 108, 136, 122], shirt: [-66, 108, 132, 116], hoodie: [-68, 102, 136, 128], puffer: [-72, 102, 144, 130], tang: [-68, 104, 136, 132],
  shorts: [-44, 198, 88, 72], jeans: [-42, 198, 84, 176], pleats: [-54, 198, 108, 86], joggers: [-46, 198, 92, 178], maxi: [-60, 198, 120, 170],
  sun: [-60, 110, 120, 186], dungarees: [-58, 110, 116, 262], qipao: [-52, 100, 104, 244], gown: [-92, 118, 184, 268],
  cap: [-60, -4, 120, 68], bow: [-14, -18, 80, 66], beanie: [-58, -24, 116, 78], sunhat: [-86, -6, 172, 68], beret: [-66, -26, 132, 72], crown: [-50, -34, 100, 64],
  tote: [24, 162, 68, 98], satchel: [20, 176, 68, 82], starbag: [16, 188, 76, 76], shades: [-50, 54, 100, 36], scarf: [-44, 102, 88, 98], beads: [-36, 100, 72, 52], earrings: [-60, 74, 120, 40], pearls: [-34, 100, 68, 62],
};
/** Straps would look odd hanging in the air, so shoulder bags are sold with a short handle. */
const LOOP = (g: G, c: Tone) => { line(g, "M36,208 Q54,164 72,208", c.deep, 6); line(g, "M36,208 Q54,164 72,208", c.main, 2.8); };

/** One shoe seen from the side, toe to the right, about 100 wide and 70 tall. */
const SIDE: Partial<Record<KindId, Draw>> = {
  sneakers(g, c) { fill(g, "M8,58 L10,26 Q22,34 34,22 Q48,36 66,40 Q92,44 94,58 Z", shade(g, c, 6, 100), c.deep); fill(g, "M30,58 Q38,36 58,58 Z", cream); line(g, "M40,28 L50,20 M48,33 L57,26 M56,37 L65,30", cream, 3.4); fill(g, "M4,55 L97,55 Q99,69 90,69 L10,69 Q2,69 4,55 Z", cream, c.deep, 2.4); },
  flats(g, c) { fill(g, "M6,66 Q2,36 12,34 Q24,58 58,48 Q92,44 96,66 Z", shade(g, c, 4, 100), c.deep); line(g, "M12,37 Q26,60 60,50", c.light, 3); fill(g, "M68,48 L56,38 L56,56 Z M68,48 L80,38 L80,56 Z", c.light, c.deep, 2); dot(g, 68, 47, 4, gold, goldDark, 1.4); },
  sandals(g, c) { fill(g, "M4,60 L96,60 Q98,70 90,70 L10,70 Q2,70 4,60 Z", "#c99a63", "#6d4a24", 2.4); line(g, "M10,60 Q8,34 20,28 Q34,30 40,60", c.deep, 10); line(g, "M10,60 Q8,34 20,28 Q34,30 40,60", c.main, 5.6); line(g, "M54,60 Q68,34 88,60", c.deep, 14); line(g, "M54,60 Q68,34 88,60", c.main, 9); for (let i = 0; i < 5; i++) dot(g, 70 + Math.cos(i * 1.257) * 5, 45 + Math.sin(i * 1.257) * 5, 3.6, cream); dot(g, 70, 45, 3, gold); },
  wellies(g, c) { fill(g, "M12,62 L12,-10 L46,-10 L48,30 Q92,32 94,62 Z", shade(g, c, 8, 100), c.deep); fill(g, "M9,-14 L49,-14 L49,0 L9,0 Z", c.light, c.deep, 2.4); line(g, "M20,10 L20,44", c.light, 5); for (const [x, y] of [[34, 14], [36, 40], [60, 46], [78, 52]] as const) dot(g, x, y, 4, cream); fill(g, "M7,58 L96,58 L96,70 L7,70 Z", c.dark, c.deep, 2.2); },
  boots(g, c) { fill(g, "M12,60 L10,-14 L44,-14 L46,28 Q90,34 94,60 Z", shade(g, c, 8, 100), c.deep); line(g, "M12,10 L45,10 M13,34 L52,34", c.deep, 5); fill(g, "M32,4 L42,4 L42,16 L32,16 Z M34,28 L44,28 L44,40 L34,40 Z", gold, goldDark, 1.6); fill(g, "M7,57 L96,57 L96,66 L36,66 L34,72 L7,72 Z", "#2e2b36", "#17151d", 2); },
  hightops(g, c) { fill(g, "M10,58 L10,2 L44,2 Q46,30 64,38 Q92,42 94,58 Z", shade(g, c, 6, 100), c.deep); line(g, "M34,10 L46,8 M36,19 L48,17 M40,28 L52,25 M47,36 L58,31", cream, 3.4); dot(g, 24, 24, 9, cream, c.deep, 1.8); star(g, 24, 24, 6, c.main); fill(g, "M76,46 Q94,48 94,58 L72,58 Z", cream, c.deep, 1.8); fill(g, "M5,55 L97,55 L97,70 L5,70 Z", cream, c.deep, 2.4); line(g, "M6,62 L96,62", c.main, 3); },
  heels(g, c) { g.globalAlpha = 0.94; fill(g, "M8,22 Q22,20 32,34 Q56,58 82,56 Q96,58 97,70 L62,70 Q34,62 22,46 L18,70 L12,70 Z", drop(g, "#ffffff", c.light, 16, 74), c.dark); g.globalAlpha = 1; line(g, "M16,28 Q28,34 40,50", "#ffffff", 4); star(g, 78, 54, 9, c.main, c.deep, 1.6); star(g, 30, 14, 5, gold); star(g, 58, 34, 4, gold); star(g, 94, 40, 3.4, gold); },
};

/* Pretty things, in a 100 by 100 box standing on y = 96 */
const THING: Partial<Record<KindId, Draw>> = {
  candle(g, c) { dot(g, 50, 90, 32, "#e8dccb", "#81766b", 2.4, 7); fill(g, "M26,48 L74,48 L72,88 Q50,95 28,88 Z", shade(g, c, 24, 78), c.deep); dot(g, 50, 48, 24, c.light, c.deep, 2.4, 6); line(g, "M50,48 L50,38", "#46434f", 3); fill(g, "M50,12 C62,28 58,40 50,40 C42,40 38,28 50,12 Z", "#ffb52e", "#dd7a1c", 1.8); fill(g, "M50,24 C55,32 53,38 50,38 C47,38 45,32 50,24 Z", "#fff3b8"); fill(g, "M36,62 L64,62 L64,78 L36,78 Z", cream, c.dark, 1.6); heart(g, 50, 70, 5, c.main); },
  vase(g, c) { line(g, "M50,56 L50,28 M46,56 Q38,40 28,32 M54,56 Q62,42 74,34", "#36894c", 3.4); fill(g, "M40,46 Q32,40 30,46 Q34,52 40,50 Z M60,46 Q68,42 70,48 Q66,53 60,50 Z", "#58b368"); for (const [x, y, r, p] of [[50, 20, 7, "#f48fb1"], [26, 29, 6, "#f9c63c"], [76, 31, 6, "#ffffff"]] as const) { for (let i = 0; i < 6; i++) dot(g, x + Math.cos(i * 1.047) * r, y + Math.sin(i * 1.047) * r, r * 0.72, p, "#7d3c50", 1.1); dot(g, x, y, r * 0.62, p === "#f9c63c" ? "#a3621a" : gold); } fill(g, "M38,52 L62,52 Q60,60 68,68 Q76,88 60,96 L40,96 Q24,88 32,68 Q40,60 38,52 Z", shade(g, c, 26, 76), c.deep); line(g, "M31,74 Q50,82 69,74", cream, 4); line(g, "M37,64 Q30,74 34,84", c.light, 4); },
  bear(g, c) { both2(g, () => dot(g, 30, 20, 11, c.main, c.deep, 2.4)); both2(g, () => dot(g, 30, 20, 5.5, c.light)); both2(g, () => dot(g, 27, 84, 13, c.main, c.deep, 2.4, 11)); dot(g, 50, 72, 25, c.main, c.deep, 2.4, 23); dot(g, 50, 74, 15, c.light); both2(g, () => dot(g, 24, 62, 8, c.main, c.deep, 2.4, 13)); dot(g, 50, 34, 26, c.main, c.deep, 2.4, 23); dot(g, 50, 42, 11, c.light, undefined, 0, 9); both2(g, () => dot(g, 40, 32, 3.2, "#2e2b36")); dot(g, 50, 38, 4, "#2e2b36", undefined, 0, 3); line(g, "M50,41 L50,45 M44,46 Q50,51 56,46", "#2e2b36", 2); fill(g, "M50,58 L36,51 L36,66 Z M50,58 L64,51 L64,66 Z", c.main === "#e2483d" ? "#4a90d9" : "#e2483d", "#7d1c20", 1.8); dot(g, 50, 58, 4, gold, goldDark, 1.2); both2(g, () => dot(g, 27, 85, 6, c.light)); },
  frame(g, c) { fill(g, "M12,14 L88,14 L88,86 L12,86 Z", shade(g, c, 8, 96), c.deep, 3); fill(g, "M22,24 L78,24 L78,76 L22,76 Z", drop(g, "#8fd3f0", "#fdebc4", 24, 66), c.deep, 2.2); g.save(); g.clip(path("M22,24 L78,24 L78,76 L22,76 Z")); dot(g, 62, 40, 7, "#ffd34d"); fill(g, "M16,76 L38,46 L56,70 L64,58 L84,78 Z", "#58b368"); fill(g, "M30,57 L38,46 L45,55 L38,58 Z", "#ffffff"); g.restore(); line(g, "M17,20 L40,20", c.light, 3); line(g, "M30,14 L50,3 L70,14", c.deep, 2.4); dot(g, 50, 4, 3, gold, goldDark, 1.2); },
  lamp(g, c) { g.save(); g.globalAlpha = 0.35; dot(g, 50, 44, 44, "#ffe9a3"); g.restore(); line(g, "M50,50 L50,86", goldDark, 8); line(g, "M50,50 L50,86", gold, 4); dot(g, 50, 90, 22, gold, goldDark, 2.4, 6); fill(g, "M34,10 L66,10 L84,54 Q50,64 16,54 Z", shade(g, c, 14, 88), c.deep); line(g, "M17,51 Q50,61 83,51", c.light, 4); line(g, "M42,12 L34,56 M58,12 L66,56", c.dark, 2); line(g, "M70,56 L70,68", goldDark, 2); dot(g, 70, 70, 3, gold, goldDark, 1.2); },
  clock(g, c) { line(g, "M28,84 L20,95 M72,84 L80,95", c.deep, 7); both2(g, () => fill(g, "M18,30 Q18,10 40,14 Z", c.light, c.deep, 2.6)); line(g, "M50,16 L50,8 M43,7 L57,7", c.deep, 4); dot(g, 50, 56, 36, c.main, c.deep, 3); dot(g, 50, 56, 27, cream, c.deep, 2.2); for (let i = 0; i < 12; i++) dot(g, 50 + Math.cos(i * 0.5236) * 21, 56 + Math.sin(i * 0.5236) * 21, i % 3 ? 1.4 : 2.6, c.deep); line(g, "M50,56 L50,40 M50,56 L62,62", "#2e2b36", 3.6); dot(g, 50, 56, 3.4, "#e2483d"); },
  teapot(g, c) { line(g, "M22,56 Q4,54 8,72 Q12,84 26,80", c.deep, 10); line(g, "M22,56 Q4,54 8,72 Q12,84 26,80", c.main, 5); fill(g, "M74,66 Q84,64 88,46 L98,46 Q94,80 72,84 Z", c.main, c.deep, 2.6); fill(g, "M20,64 Q20,42 50,42 Q80,42 80,64 Q80,92 62,95 L38,95 Q20,92 20,64 Z", shade(g, c, 18, 86), c.deep); fill(g, "M32,42 Q50,28 68,42 Q50,49 32,42 Z", c.light, c.deep, 2.4); dot(g, 50, 30, 5.5, gold, goldDark, 1.8); for (const [x, y] of [[50, 68], [34, 62], [66, 62]] as const) { for (let i = 0; i < 5; i++) dot(g, x + Math.cos(i * 1.257 - 1.57) * 5, y + Math.sin(i * 1.257 - 1.57) * 5, 3.4, cream); dot(g, x, y, 2.6, gold); } g.globalAlpha = 0.5; line(g, "M92,38 Q86,30 93,22 Q98,16 92,8", "#b9c4c9", 3); g.globalAlpha = 1; },
  lantern(g, c) { line(g, "M50,2 L50,16", goldDark, 3); fill(g, "M36,14 L64,14 L64,23 L36,23 Z M36,71 L64,71 L64,80 L36,80 Z", gold, goldDark, 2); fill(g, "M36,23 L64,23 Q88,30 88,47 Q88,64 64,71 L36,71 Q12,64 12,47 Q12,30 36,23 Z", shade(g, c, 10, 94), c.deep); line(g, "M42,23 Q28,47 42,71 M58,23 Q72,47 58,71 M50,23 L50,71", c.dark, 2.2); dot(g, 50, 47, 13, gold, goldDark, 1.8); star(g, 50, 47, 8, c.main); line(g, "M43,80 L42,95 M50,80 L50,98 M57,80 L58,95", c.main, 3.4); },
  globe(g, c) { fill(g, "M20,76 L80,76 L86,94 Q50,100 14,94 Z", shade(g, c, 12, 90), c.deep); line(g, "M22,86 Q50,92 78,86", gold, 3); dot(g, 50, 44, 37, "#d7effb", "#5b7f97", 2.8); g.save(); g.beginPath(); g.arc(50, 44, 35, 0, 7); g.clip(); fill(g, "M6,64 Q50,50 94,64 L94,84 L6,84 Z", "#ffffff"); fill(g, "M34,64 L34,44 L58,44 L58,64 Z", "#f7dfa4", "#8f5a0c", 2); fill(g, "M29,46 L46,28 L63,46 Z", c.main, c.deep, 2); fill(g, "M42,64 L42,53 L50,53 L50,64 Z", "#8f5a0c"); fill(g, "M70,30 L80,48 L75,48 L84,64 L58,64 L66,48 L61,48 Z", "#36894c", "#1f5733", 1.6); for (const [x, y] of [[24, 32], [36, 20], [54, 18], [70, 22], [20, 50], [28, 58], [64, 40], [80, 42], [46, 38]] as const) dot(g, x, y, 2.4, "#ffffff"); g.restore(); line(g, "M24,34 Q28,20 40,15", "#ffffff", 4.4); },
  musicbox(g, c) { fill(g, "M12,60 L88,60 L88,92 Q50,98 12,92 Z", shade(g, c, 10, 92), c.deep); fill(g, "M16,60 L22,18 L78,18 L84,60 Z", c.dark, c.deep); fill(g, "M23,56 L28,25 L72,25 L77,56 Z", "#fff1d6", goldDark, 1.8); dot(g, 50, 60, 20, gold, goldDark, 2, 5); line(g, "M50,58 L50,46", "#f0c3a4", 3); fill(g, "M34,48 Q50,34 66,48 Q50,55 34,48 Z", "#ffc3d6", "#9c3a60", 1.6); fill(g, "M45,42 L55,42 L53,30 L47,30 Z", "#f48fb1", "#9c3a60", 1.4); line(g, "M46,32 Q36,24 48,12 M54,32 Q64,24 52,12", "#f0c3a4", 2.8); dot(g, 50, 24, 5.6, "#f0c3a4", "#9c6a45", 1.2); dot(g, 50, 18, 3, "#5a3825"); star(g, 26, 77, 6, gold); star(g, 50, 79, 7, gold); star(g, 74, 77, 6, gold); line(g, "M88,76 L97,76 L97,68", goldDark, 3.4); },
};
function both2(g: G, f: () => void) { f(); g.save(); g.translate(100, 0); g.scale(-1, 1); f(); g.restore(); }

/** Draws one thing to fill a box of `size`, centred on x, y. */
export function goods(g: G, t: Thing, x: number, y: number, size: number) {
  const c = COLORS[t.color];
  g.save();
  g.lineCap = "round"; g.lineJoin = "round";
  g.translate(x, y);
  const slot = kind(t.kind).slot;
  if (slot === "thing") { g.scale(size / 100, size / 100); g.translate(-50, -50); THING[t.kind]!(g, c); }
  else if (slot === "shoes") {
    const s = size / 122;
    g.scale(s, s); g.translate(-60, -30);
    g.save(); g.translate(18, -14); SIDE[t.kind]!(g, c); g.restore();
    g.translate(0, 8); SIDE[t.kind]!(g, c);
  } else {
    const [bx, by, bw, bh] = FRAME[t.kind]!;
    const s = size / Math.max(bw, bh);
    g.scale(s, s); g.translate(-bx - bw / 2, -by - bh / 2);
    if (t.kind === "satchel" || t.kind === "starbag") { LOOP(g, c); g.save(); g.beginPath(); g.rect(bx, 198, bw, 70); g.clip(); WEAR[t.kind]!(g, c); g.restore(); }
    else WEAR[t.kind]!(g, c);
  }
  g.restore();
}

/* People */
export const SKINS = [["#ffe0c8", "#eab491"], ["#f7cba6", "#d99a70"], ["#dfa679", "#b3784c"], ["#b0774d", "#82502c"], ["#7d5136", "#54321e"]] as const;
export const TINTS = [["#3b2a26", "#1d1311"], ["#6d4227", "#3f2412"], ["#c4652a", "#7f3a12"], ["#ecc062", "#a87a22"], ["#2c2f42", "#14161f"], ["#d9759a", "#8d3b5a"]] as const;
export const HAIRS = 6;

function hairBack(g: G, n: number, [c, o]: readonly [string, string]) {
  if (n === 1) fill(g, "M-50,58 C-56,8 56,8 50,58 L54,100 Q44,116 28,108 L-28,108 Q-44,116 -54,100 Z", c, o);
  if (n === 2) fill(g, "M-50,58 C-56,8 56,8 50,58 C52,100 66,140 56,176 Q40,186 28,172 L-28,172 Q-40,186 -56,176 C-66,140 -52,100 -50,58 Z", c, o);
  if (n === 3) both(g, () => { dot(g, 37, 14, 19, c, o, 2.6); line(g, "M30,8 Q38,2 45,10", o, 2); });
  if (n === 4) { fill(g, "M30,22 C76,4 92,54 72,112 Q66,124 58,114 C66,80 54,56 34,48 Z", c, o); line(g, "M46,30 C70,34 74,70 66,104", o, 2); }
  if (n === 5) for (const [x, y, r] of [[-44, 34, 20], [-52, 62, 19], [-46, 90, 17], [44, 34, 20], [52, 62, 19], [46, 90, 17], [-24, 14, 20], [24, 14, 20], [0, 6, 20]] as const) dot(g, x, y, r, c, o, 2.6);
}
function hairFront(g: G, n: number, [c, o]: readonly [string, string]) {
  const cap = "M-47,68 C-54,14 -26,7 2,7 C32,7 54,16 47,68 ";
  if (n === 0) { fill(g, `${cap}C45,54 41,46 35,40 C18,50 -8,46 -19,35 C-25,45 -39,48 -42,58 Z`, c, o); line(g, "M-6,10 Q8,16 12,30 M18,12 Q28,20 30,32", o, 1.8); }
  if (n === 1) { fill(g, `${cap}C46,58 44,50 42,46 Q0,54 -42,46 C-44,50 -46,58 -47,68 Z`, c, o); line(g, "M-22,20 Q-26,34 -24,48 M0,16 L0,50 M22,20 Q26,34 24,48", o, 1.8); }
  if (n === 2) { fill(g, `${cap}C44,50 30,34 4,26 C-8,40 -34,42 -47,68 Z`, c, o); line(g, "M4,10 L4,26 M-14,16 Q-20,30 -34,40", o, 1.8); }
  if (n === 3) { fill(g, `${cap}C44,54 40,46 32,38 Q24,48 14,38 Q4,50 -6,38 Q-16,50 -24,38 Q-38,44 -47,68 Z`, c, o); }
  if (n === 4) { fill(g, `${cap}C42,46 26,40 14,28 C-2,46 -34,42 -47,68 Z`, c, o); dot(g, 40, 30, 7, "#f48fb1", "#9c3a60", 2); }
  if (n === 5) for (const [x, y, r] of [[-34, 34, 13], [-18, 24, 14], [0, 20, 14], [18, 24, 14], [34, 34, 13]] as const) dot(g, x, y, r, c, o, 2.2);
}

export interface Pose { t?: number; mood?: Mood; wave?: boolean; walk?: number }
/** Draws a person with the feet at x, y. `h` is the full height. */
export function person(g: G, p: Person, x: number, y: number, h: number, pose: Pose = {}) {
  const { t = 0, mood = "calm", walk = 0 } = pose;
  const wave = pose.wave && p.worn.dress?.kind !== "gown";
  const [sk, so] = SKINS[p.skin % SKINS.length]!;
  const tint = TINTS[p.tint % TINTS.length]!;
  const w = p.worn;
  const put = (s: Slot) => { const it = w[s]; if (it) WEAR[it.kind]?.(g, COLORS[it.color]); };
  g.save();
  g.lineCap = "round"; g.lineJoin = "round";
  g.translate(x, y);
  g.scale(h / 412, h / 412);
  g.save(); g.globalAlpha = 0.16; dot(g, 0, 1, 52, "#000", undefined, 0, 8); g.restore();
  g.translate(0, -396 - Math.abs(Math.sin(walk)) * 7);
  g.rotate(Math.sin(walk) * 0.025);
  const lift = Math.sin(t * 2.2) * 1.2;
  g.save(); g.translate(0, lift); hairBack(g, p.hair % HAIRS, tint); g.restore();
  // Legs and feet
  both(g, () => { limb(g, "M15,214 L16,372", 19, sk, so); });
  if (!w.shoes) both(g, () => fill(g, "M7,394 L7,376 Q17,370 26,376 Q36,384 36,394 Z", sk, so));
  const tall = w.shoes && ["boots", "wellies", "hightops"].includes(w.shoes.kind);
  if (!tall || w.bottom?.kind === "maxi") put("shoes");
  g.save(); g.translate(0, lift);
  if (wave) { line(g, "M-34,132 Q-62,132 -66,92", so, 20); line(g, "M-34,132 Q-62,132 -66,92", sk, 15); dot(g, -66, 88 + Math.sin(t * 9) * 2, 9, sk, so); }
  else { limb(g, "M-34,132 Q-48,168 -54,212", 15, sk, so); dot(g, -55, 216, 9, sk, so); }
  limb(g, "M34,132 Q48,168 54,212", 15, sk, so); dot(g, 55, 216, 9, sk, so);
  limb(g, "M0,104 L0,122", 17, sk, so);
  fill(g, "M-33,124 Q0,112 33,124 C36,150 25,180 26,198 C27,214 32,220 33,234 L-33,234 C-32,220 -27,214 -26,198 C-25,180 -36,150 -33,124 Z", sk, so);
  if (!w.dress && !w.top) fill(g, "M-26,126 L-16,120 Q0,136 16,120 L26,126 L30,212 L-30,212 Z", "#ffffff", "#c9c2ba", 2);
  if (!w.dress && !w.bottom) fill(g, "M-32,206 L32,206 L36,244 L4,246 L0,234 L-4,246 L-36,244 Z", "#ffffff", "#c9c2ba", 2);
  put("bottom");
  g.restore();
  if (tall && w.bottom?.kind !== "maxi") put("shoes");
  g.save(); g.translate(0, lift);
  if (wave) {
    // The raised arm needs its own sleeve, so the drawn one is kept to the right side.
    g.save(); g.beginPath(); g.rect(-36, 90, 200, 320); g.rect(-120, 222, 100, 200); g.clip(); put("top"); put("dress"); g.restore();
    const it = w.top ?? w.dress;
    if (it && !["sun", "gown", "qipao"].includes(it.kind)) { const c = it.kind === "dungarees" ? { main: "#fff6e8", deep: "#81766b" } : COLORS[it.color]; limb(g, ["tee", "dungarees"].includes(it.kind) ? "M-33,134 L-46,133" : "M-33,134 Q-60,133 -64,104", 20, c.main, c.deep); }
  } else { put("top"); put("dress"); }
  if (w.extra && w.extra.kind !== "shades" && w.extra.kind !== "earrings") put("extra");
  // Head
  both(g, () => dot(g, 45, 70, 8, sk, so));
  fill(g, "M-45,60 C-46,20 46,20 45,60 C46,92 26,110 0,110 C-26,110 -46,92 -45,60 Z", sk, so);
  g.save(); g.globalAlpha = 0.5; both(g, () => dot(g, 28, 86, 8, "#ff8f8f", undefined, 0, 5)); g.restore();
  const blink = t % 4.3 < 0.13;
  both(g, () => {
    if (mood === "happy" || blink) line(g, blink && mood !== "happy" ? "M11,73 L23,73" : "M10,75 Q17,65 24,75", "#33262a", 3.4);
    else if (mood === "love") heart(g, 17, 72, 8, "#e2483d");
    else { dot(g, 17, 72, 5.6, "#33262a", undefined, 0, 7.6); dot(g, 19, 69, 2.2, "#ffffff"); }
    line(g, mood === "sad" ? "M10,56 L23,60" : "M10,58 Q17,54 24,58", tint[1], 2.6);
  });
  if (mood === "happy" || mood === "love") fill(g, "M-10,88 Q0,91 10,88 Q8,101 0,101 Q-8,101 -10,88 Z", "#b23a48", "#7a2430", 2);
  else line(g, mood === "sad" ? "M-7,96 Q0,89 7,96" : "M-7,90 Q0,97 7,90", "#7a3a35", 2.8);
  hairFront(g, p.hair % HAIRS, tint);
  if (w.extra?.kind === "shades" || w.extra?.kind === "earrings") put("extra");
  put("hat");
  put("bag");
  g.restore();
  g.restore();
}
