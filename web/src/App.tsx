import { GameConfirm, GameShell, GameTopbar, useGameSounds } from "@freegamestore/games";
import { useCallback, useEffect, useRef, useState } from "react";

import { load, newSave, type Save } from "./game/sim";
import { Game, type Sound } from "./game/stage";
import type { Lang } from "./game/words";

const KEY = "mai-dongxi:v1", LANG = "mai-dongxi:lang";
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* Private mode: the game still plays. */ } };
const firstLang = (): Lang => { const l = read(LANG); return l === "0" || l === "1" ? (Number(l) as Lang) : navigator.language.toLowerCase().startsWith("zh") ? 0 : 1; };

const TEXT = {
  title: ["买东西", "Let's Shop"],
  coins: ["金币", "Coins"],
  again: ["重新开始？", "Start again?"],
  lose: ["你的店、衣服和金币都会没有，从第一天重新玩。", "You'll lose your shop, your clothes and your coins, and go back to day one."],
  yes: ["重新开始", "Start again"],
  no: ["继续玩", "Keep playing"],
  what: ["逛街和开店的游戏", "A game about shopping and running your own shop"],
} as const;

const HOW = [
  ["开店：把衣服摆上货架，开门营业。客人说想要什么，就点给他看。", "Your shop: put clothes on the shelf and open up. Customers say what they want, so tap the right thing to show them."],
  ["赚钱：第一次就拿对，客人会多给小费和爱心。爱心够了，店铺升级，就能卖鞋子、首饰和摆件。", "Earning: get it right first time for a tip and more hearts. Hearts raise your shop level, and then you can sell shoes, accessories and pretty things too."],
  ["逛街：四家店每天换新货。衣服可以先试穿，还可以讲价，把指针停在绿色里最便宜。", "Shopping: four shops with new things every day. Try clothes on first, or haggle. Stop the pointer in the green for the best price."],
  ["进货：批发市场一包三件，很便宜，拿回店里卖。", "Stock: the market sells cheap bundles of three to sell in your shop."],
  ["流行：每天流行一种颜色和风格，有星星的东西更好卖。穿三件流行的去走秀，还有奖金。", "Fashion: every day one colour and one style are in. Things with a star sell for more. Wear three of them and show off for a prize."],
  ["我的家：把漂亮的东西摆在家里。", "Home: put your prettiest things on show."],
] as const;

const Rules = ({ l }: { l: Lang }) => (
  <div className="grid gap-3 text-[16px] leading-relaxed">
    {HOW.map((x) => <p key={x[1]}>{x[l]}</p>)}
    <p>{l ? "The coins are pretend, and your game is saved on this device. More free games at " : "金币都是假的，不用花真钱。进度存在这台设备上。更多免费游戏："}<a className="font-bold text-accent underline" href="https://freegamestore.online">freegamestore.online</a></p>
  </div>
);

export default function App() {
  const [l, setL] = useState<Lang>(firstLang);
  const [save, setSave] = useState<Save>(() => load(read(KEY)) ?? newSave());
  // The game changes its save as it plays, seed included, so only a counter may start a new screen.
  const [run, setRun] = useState(0);
  const [money, setMoney] = useState(save.money);
  const [ask, setAsk] = useState(false);
  const change = useCallback((s: Save) => { write(KEY, JSON.stringify(s)); setMoney(s.money); }, []);
  useEffect(() => { document.documentElement.lang = l ? "en" : "zh-CN"; write(LANG, String(l)); }, [l]);
  return (
    <GameShell
      topbar={
        <GameTopbar
          title={TEXT.title[l]}
          stats={[{ label: TEXT.coins[l], value: money, accent: true }]}
          rules={<Rules l={l} />}
          about={<p>{TEXT.what[l]}</p>}
          onRestart={() => setAsk(true)}
          actions={<button type="button" onClick={() => setL(l ? 0 : 1)} aria-label={l ? "换成中文" : "Switch to English"} className="grid min-h-[36px] min-w-[36px] place-items-center rounded-lg text-[15px] font-bold text-accent">{l ? "中" : "EN"}</button>}
        />
      }
    >
      <Play key={run} save={save} l={l} change={change} />
      <GameConfirm open={ask} title={TEXT.again[l]} message={TEXT.lose[l]} confirmLabel={TEXT.yes[l]} cancelLabel={TEXT.no[l]} variant="danger" onCancel={() => setAsk(false)} onConfirm={() => { const s = newSave(); setAsk(false); setSave(s); setRun(run + 1); change(s); }} />
    </GameShell>
  );
}

const isDark = () => document.documentElement.dataset.theme === "dark" || (!document.documentElement.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches);

function Play({ save, l, change }: { save: Save; l: Lang; change: (s: Save) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const sounds = useGameSounds();
  const play = useRef(sounds);
  play.current = sounds;
  const [said, setSaid] = useState("");
  const [game] = useState(() => new Game(save, l, {
    sound: (s: Sound) => {
      const p = play.current;
      ({ tap: p.playMove, coin: p.playScore, no: p.playError, level: p.playLevelUp, win: p.playClear, put: p.playDrop })[s]();
    },
    change,
    live: setSaid,
  }));
  useEffect(() => game.speak(l), [game, l]);

  useEffect(() => {
    const c = canvas.current, g = c?.getContext("2d");
    if (!c || !g) return;
    game.still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, k = 1, id = 0, last = 0, busy = 0;
    const size = () => {
      const r = c.getBoundingClientRect();
      w = r.width; h = r.height; k = Math.min(2.5, devicePixelRatio || 1);
      c.width = Math.round(w * k); c.height = Math.round(h * k);
      last = 0;
    };
    const frame = (ms: number) => {
      id = requestAnimationFrame(frame);
      // Full speed while something moves, half speed while the player is thinking.
      if (!w || !h || (ms > busy && !game.lively && ms - last < 30)) return;
      last = ms;
      game.ui.dark = isDark();
      g.setTransform(k, 0, 0, k, 0, 0);
      game.draw(g, w, h, ms / 1000);
    };
    const at = (e: PointerEvent, go: (x: number, y: number) => void) => { const r = c.getBoundingClientRect(); busy = performance.now() + 700; go(e.clientX - r.left, e.clientY - r.top); };
    const down = (e: PointerEvent) => { if (e.isPrimary && e.button === 0) at(e, (x, y) => game.down(x, y)); };
    const up = (e: PointerEvent) => { if (e.isPrimary) at(e, (x, y) => game.up(x, y)); };
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector("[role=dialog]") || /^(BUTTON|A|INPUT)$/.test((e.target as HTMLElement).tagName)) return;
      busy = performance.now() + 700;
      if (game.key(e.key)) e.preventDefault();
    };
    const watch = new ResizeObserver(size);
    watch.observe(c); size();
    c.addEventListener("pointerdown", down); c.addEventListener("pointerup", up); window.addEventListener("keydown", key);
    id = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(id); watch.disconnect(); c.removeEventListener("pointerdown", down); c.removeEventListener("pointerup", up); window.removeEventListener("keydown", key); };
  }, [game]);

  return (
    <>
      <canvas ref={canvas} tabIndex={0} role="application" aria-label={TEXT.what[l]} className="absolute inset-0 h-full w-full touch-none outline-none" />
      <p className="sr-only" aria-live="polite">{said}</p>
    </>
  );
}
