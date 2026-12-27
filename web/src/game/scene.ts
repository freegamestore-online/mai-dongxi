// The places: the street, the shop fronts, the rooms behind them and the player's home.
import { type G, goods, type Thing } from "./art";
import { box, type R, type Ui } from "./ui";

export function sky(ui: Ui, r: R) {
  const { g, u, t, dark } = ui, s = g.createLinearGradient(0, r.y, 0, r.y + r.h);
  s.addColorStop(0, dark ? "#2b2450" : "#a5defa"); s.addColorStop(0.6, dark ? "#6d4a7d" : "#ffe9d6"); s.addColorStop(1, dark ? "#4a3a55" : "#f1cdb0");
  g.fillStyle = s; g.fillRect(r.x, r.y, r.w, r.h);
  g.fillStyle = dark ? "rgba(255,255,255,.7)" : "rgba(255,255,255,.85)";
  if (dark) { for (let i = 0; i < 24; i++) { g.beginPath(); g.arc(r.x + ((i * 97) % 100) / 100 * r.w, r.y + ((i * 41) % 100) / 100 * r.h * 0.6, 1.2 + (i % 3) * 0.5, 0, 7); g.fill(); } return; }
  g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip();
  for (let i = 0; i < 3; i++) {
    const x = r.x + ((i * 0.37 * r.w + t * 6 * u) % (r.w + 120 * u)) - 60 * u, y = r.y + (24 + i * 34) * u;
    g.beginPath(); for (const [a, b, c] of [[0, 0, 15], [17, -6, 18], [36, 1, 14]] as const) { g.moveTo(x + a * u + c * u, y + b * u); g.arc(x + a * u, y + b * u, c * u, 0, 7); } g.fill();
  }
  g.restore();
}

export function awning(g: G, r: R, hue: string, n = 6) {
  const w = r.w / n;
  for (let i = 0; i < n; i++) {
    g.beginPath(); g.moveTo(r.x + i * w, r.y); g.lineTo(r.x + (i + 1) * w, r.y); g.lineTo(r.x + (i + 1) * w, r.y + r.h - w / 2);
    g.arc(r.x + (i + 0.5) * w, r.y + r.h - w / 2, w / 2, 0, Math.PI); g.closePath();
    g.fillStyle = i % 2 ? "#fffaf3" : hue; g.fill(); g.strokeStyle = "rgba(60,20,30,.28)"; g.lineWidth = 1.4; g.stroke();
  }
}

/** One shop on the street, with real goods in the window. */
export function front(ui: Ui, id: string, r: R, name: string, hue: string, hue2: string, show: Thing[], go: () => void, badge?: string) {
  const { g, u, dark } = ui, down = ui.held === id ? 2 : 0;
  r = box(r.x, r.y + down, r.w, r.h);
  ui.round(box(r.x + 2, r.y + r.h - 6 * u, r.w - 4, 11 * u), 6 * u, "rgba(60,20,30,.22)");
  ui.round(r, 12 * u, hue, "rgba(60,20,30,.35)", 2);
  const sh = Math.max(24, r.h * 0.2), ah = r.h * 0.17;
  ui.round(box(r.x + 6 * u, r.y + 5 * u, r.w - 12 * u, sh), 8 * u, "#fffaf3");
  ui.text(name, r.x + r.w / 2, r.y + 5 * u + sh / 2, 15.5, { color: "#43292f", bold: 800, max: r.w - 24 * u });
  const y = r.y + sh + 9 * u, win = box(r.x + 8 * u, y + ah * 0.6, r.w * 0.68 - 10 * u, r.y + r.h - y - ah * 0.6 - 10 * u);
  const door = box(r.x + r.w * 0.7 + 2 * u, win.y, r.w * 0.3 - 10 * u, r.y + r.h - win.y);
  ui.round(win, 6 * u, dark ? "#ffe7a8" : hue2, "rgba(60,20,30,.4)", 2);
  ui.round(door, 6 * u, dark ? "#ffd98a" : "#fffaf3", "rgba(60,20,30,.4)", 2);
  g.fillStyle = "rgba(60,20,30,.55)"; g.beginPath(); g.arc(door.x + door.w * 0.22, door.y + door.h * 0.6, 2.6 * u, 0, 7); g.fill();
  const inner = box(win.x, win.y + ah * 0.35, win.w, win.h - ah * 0.35), n = show.length, s = Math.min(inner.h * 0.88, (inner.w / Math.max(1, n)) * 0.94);
  show.forEach((x, i) => goods(g, x, inner.x + (inner.w * (i + 0.5)) / n, inner.y + inner.h / 2, s));
  awning(g, box(r.x - 3 * u, y, r.w + 6 * u, ah), hue, 8);
  if (badge) { const b = box(r.x + r.w - 40 * u, r.y - 6 * u, 46 * u, 22 * u); ui.round(b, 11 * u, "#f6c445", "#a3700f", 1.6); ui.text(badge, b.x + b.w / 2, b.y + b.h / 2, 12, { color: "#4c3203", bold: 800, max: b.w - 6 }); }
  ui.ring(id, r, 12 * u);
  ui.hit(id, r, go);
}

/** A shop seen from inside: papered wall, skirting and a wooden floor. */
export function inside(ui: Ui, r: R, hue: string, hue2: string, floor = 0.78) {
  const { g, u, dark } = ui, fy = r.y + r.h * floor;
  g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip();
  g.fillStyle = dark ? "#40333f" : hue2; g.fillRect(r.x, r.y, r.w, r.h);
  g.globalAlpha = dark ? 0.16 : 0.13; g.fillStyle = hue;
  for (let x = r.x; x < r.x + r.w; x += 44 * u) g.fillRect(x, r.y, 22 * u, fy - r.y);
  g.globalAlpha = 1;
  g.fillStyle = dark ? "#6b4c40" : "#e2b48a"; g.fillRect(r.x, fy, r.w, r.y + r.h - fy);
  g.strokeStyle = dark ? "#553a31" : "#cc9a6e"; g.lineWidth = 1.6; g.beginPath();
  for (let y = fy + 16 * u; y < r.y + r.h; y += 18 * u) { g.moveTo(r.x, y); g.lineTo(r.x + r.w, y); }
  g.stroke();
  g.fillStyle = dark ? "#2c222c" : "#fffaf3"; g.fillRect(r.x, fy - 7 * u, r.w, 8 * u);
  g.restore();
}

/** Where pretty things can stand at home, as shares of the room: three on the wall shelf, three on the cabinet, three on the rug. */
export const SPOTS = [[0.17, 0.27], [0.37, 0.27], [0.57, 0.27], [0.17, 0.59], [0.37, 0.59], [0.57, 0.59], [0.14, 0.92], [0.37, 0.95], [0.6, 0.92]] as const;
export function room(ui: Ui, r: R) {
  const { g, u, dark } = ui, X = (n: number) => r.x + r.w * n, Y = (n: number) => r.y + r.h * n;
  inside(ui, r, "#6aa7c9", "#eaf5f3", 0.74);
  const win = box(X(0.74), Y(0.08), r.w * 0.2, r.h * 0.24);
  ui.round(win, 8 * u, dark ? "#2b2450" : "#a5defa", "#fffaf3", 6 * u);
  g.fillStyle = dark ? "#fff3b8" : "#ffd34d"; g.beginPath(); g.arc(win.x + win.w * 0.66, win.y + win.h * 0.36, Math.min(win.w, win.h) * 0.17, 0, 7); g.fill();
  g.strokeStyle = "#fffaf3"; g.lineWidth = 4 * u; g.beginPath(); g.moveTo(win.x + win.w / 2, win.y); g.lineTo(win.x + win.w / 2, win.y + win.h); g.stroke();
  ui.round(box(X(0.05), Y(0.27), r.w * 0.64, 9 * u), 4 * u, "#b9794a", "#7a4a28", 2);
  const cab = box(X(0.05), Y(0.59), r.w * 0.64, r.h * 0.17);
  ui.round(cab, 8 * u, "#f0c08c", "#8a5630", 2.4);
  for (let i = 0; i < 3; i++) { const d = box(cab.x + 8 * u + (i * (cab.w - 8 * u)) / 3, cab.y + 9 * u, (cab.w - 8 * u) / 3 - 8 * u, cab.h - 18 * u); ui.round(d, 5 * u, "#f8d6ab", "#8a5630", 1.6); g.fillStyle = "#8a5630"; g.beginPath(); g.arc(d.x + d.w / 2, d.y + d.h / 2, 3 * u, 0, 7); g.fill(); }
  g.fillStyle = dark ? "#8a5570" : "#f7a9bd"; g.beginPath(); g.ellipse(X(0.44), Y(0.915), r.w * 0.42, r.h * 0.065, 0, 0, 7); g.fill();
  g.strokeStyle = "#fffaf3"; g.lineWidth = 2.4 * u; g.beginPath(); g.ellipse(X(0.44), Y(0.915), r.w * 0.39, r.h * 0.05, 0, 0, 7); g.stroke();
}
