import { COLORS, type ColorId, type KindId, kind, type Pair, STYLES, WANTS } from "./data";
import type { Goal, Guest } from "./sim";
export type Lang = 0 | 1;
export const say = (l: Lang, p: Pair) => p[l];
export const fullName = (l: Lang, i: { kind: KindId; color: ColorId }) =>
  l ? `${COLORS[i.color].name[1]} ${kind(i.kind).name[1]}` : COLORS[i.color].name[0] + kind(i.kind).name[0];

const W = {
  title: ["买东西", "Let's Shop"],
  street: ["逛街", "Street"], mine: ["我的店", "My shop"], wardrobe: ["衣橱", "Wardrobe"], home: ["我的家", "Home"],
  market: ["批发市场", "Market"], marketHi: ["一包三件，便宜！拿回店里卖。", "Three in a bundle, cheap! Sell them in your shop."],
  money: ["金币", "Coins"], day: ["第%天", "Day %"], today: ["今天流行", "In fashion"],
  sleep: ["明天", "Next day"], back: ["返回", "Back"], close: ["关闭", "Close"], done: ["好了", "Done"],
  buy: ["买下", "Buy"], haggle: ["讲价", "Haggle"], stop: ["停！", "Stop!"], soldOut: ["卖完了", "Sold"],
  haggleHow: ["停在中间最便宜，只能试一次！", "Stop in the middle for the best price. One try!"],
  deal2: ["好吧好吧，大减价！", "Oh, all right. Big discount!"], deal1: ["那就便宜一点点。", "A little off, then."], deal0: ["不行不行，这个价很实在了。", "No, no. That's a fair price."],
  poor: ["金币不够，先去店里卖东西吧。", "Not enough coins. Sell something in your shop first."],
  bought: ["买到了！", "It's yours!"], wearNow: ["穿上", "Wear it"], putHome: ["放在家里", "Put it at home"], keep: ["先收着", "Keep it"],
  tryOn: ["试穿", "Trying it on"],
  open: ["开门营业", "Open shop"], fill: ["一键摆货", "Fill shelf"], empty: ["空位", "Empty"],
  shelfHint: ["点空位，把衣服摆上来卖。", "Tap an empty place to put something on sale."],
  noGoods: ["没有能卖的了。去批发市场进货，或者等明天早上的包裹。", "Nothing left to sell. Try the market, or wait for tomorrow's parcel."],
  needGoods: ["先摆上东西再开门。", "Put something on the shelf first."],
  level: ["%级店铺", "Shop level %"], lv: ["%级", "Lv %"], opensAt: ["%级可以卖", "Sell at level %"],
  maxLevel: ["最高级啦！", "Top level!"], hearts: ["还要%颗心升级", "% hearts to go"],
  price: ["定价", "Your price"], cheap: ["便宜", "Low"], fair: ["正常", "Fair"], high: ["贵一点", "High"], takeOff: ["收起来", "Take off"],
  worth: ["值", "Worth"], paid: ["进价", "You paid"], gift: ["送的", "Free"],
  none: ["没有合适的", "Nothing suits"], wait: ["点货架上的东西给客人看。", "Tap something on the shelf to show it."],
  no1: ["嗯……不是我想要的。", "Hmm, not what I had in mind."], no2: ["再帮我找找？", "Could you look again?"], leaves: ["算了，我下次再来。", "Never mind. Another time."],
  dear: ["太贵了！% 金币行吗？", "Too much! How about %?"], takeIt: ["成交", "Deal"], refuse: ["不卖", "No deal"],
  yes1: ["太喜欢了！谢谢！", "I love it! Thank you!"], yes2: ["就是它！", "That's the one!"], yes3: ["真漂亮！", "How pretty!"], fine: ["好，成交！", "Done!"], bye: ["没关系，再见！", "No problem. Bye!"],
  closed: ["今天的生意", "Today's takings"], soldN: ["卖出 % 件", "% sold"], earnedN: ["赚了 % 金币", "% coins earned"], heartsN: ["得到 % 颗心", "% hearts"],
  again: ["再开一次", "Open again"], shopNow: ["去逛街", "Go shopping"],
  lvUp: ["升到%级啦！", "Level %!"], lvPlaces: ["货架变大：%个位置", "Bigger shelf: % places"],
  lvShoes: ["现在可以卖鞋子了", "You can now sell shoes"], lvJewels: ["现在可以卖首饰和包包了", "You can now sell jewellery and bags"], lvThing: ["现在可以卖漂亮摆件了", "You can now sell pretty things"], lvTier: ["街上来了更漂亮的新货", "Fancier things are in the shops"],
  parcel: ["早上的包裹到了！", "Your morning parcel is here!"], parcelSub: ["这些衣服送给你，可以卖，也可以自己穿。", "These are free. Sell them or wear them."],
  welcome: ["你的小店开张啦！", "Your little shop is ready!"], welcomeSub: ["把这些衣服卖出去，赚到钱就去逛街！", "Sell these clothes, then go shopping with what you earn!"],
  toShop: ["去摆货", "Stock the shelf"],
  me: ["样子", "Me"], skin: ["肤色", "Skin"], hair: ["发型", "Hair"], tint: ["发色", "Colour"],
  pose: ["走秀", "Show off"], poseDone: ["今天走过秀啦", "Shown off today"], poseWin: ["今天最时髦！+%", "Best dressed! +%"], poseNeed: ["穿 3 件流行的，现在有 % 件", "Wear 3 in fashion. You have %"],
  poseReady: ["够时髦啦，去走秀！", "So stylish! Go and show off!"],
  nothing: ["这里还没有东西，去街上买吧。", "Nothing here yet. Go shopping!"], onShelf: ["店里", "On sale"], atHome: ["家里", "At home"],
  homeHint: ["点光圈，摆上漂亮的东西。", "Tap a glowing spot to put something pretty there."], putAway: ["收回去", "Put away"], pickThing: ["摆哪一个？", "Which one?"], pickSell: ["卖哪一件？", "What will you sell?"],
  noThing: ["还没有漂亮摆件，去亮晶晶看看！", "No pretty things yet. Try Twinkle!"],
  goal: ["目标", "Goal"], got: ["完成！+%", "Done! +%"],
  bundle: ["整包买", "Buy bundle"],
} satisfies Record<string, Pair>;
export type Word = keyof typeof W;
export const word = (l: Lang, w: Word, n?: string | number) => W[w][l].replace("%", String(n ?? ""));

export function goalText(l: Lang, g: Goal): string {
  const t: Record<string, Pair> = {
    shelf: ["在店里摆上一件衣服", "Put something on your shelf"],
    sell: g.n === 1 ? ["开门营业，卖出一件", "Open your shop and sell one thing"] : [`一共卖出 ${g.n} 件`, `Sell ${g.n} things`],
    buy: ["去街上买一件喜欢的", "Buy something you like"],
    deal: ["讲价成功一次", "Haggle and get a discount"],
    home: g.n === 1 ? ["买个漂亮东西摆在家里", "Put a pretty thing in your home"] : [`家里摆上 ${g.n} 件`, `Put ${g.n} things in your home`],
    look: ["穿 3 件流行的去走秀", "Wear 3 things in fashion"],
    level: [`把店升到 ${g.n} 级`, `Reach shop level ${g.n}`],
    kinds: [`收集过 ${g.n} 种东西`, `Own ${g.n} different kinds`],
    purse: [`存到 ${g.n} 金币`, `Save up ${g.n} coins`],
  };
  return t[g.id]![l];
}

/** What a customer says, in one short line. */
export function wish(l: Lang, g: Guest): string {
  const w = WANTS[g.want].name[l];
  const c = g.color ? COLORS[g.color].name[l] : "";
  const s = g.style ? STYLES[g.style][l] : "";
  if (l) {
    const what = `${[s, c.toLowerCase()].filter(Boolean).join(" ")} ${g.want === "clothes" ? "clothes" : g.want === "shoes" ? "shoes" : w}`.trim();
    const some = g.want === "clothes" || g.want === "shoes" ? "some" : /^[aeiou]/.test(what) ? "an" : "a";
    return g.face % 2 ? `I'm looking for ${some} ${what}.` : `Do you have ${some} ${what}?`;
  }
  const what = `${s}${s && !c ? "的" : ""}${c}${c ? "的" : ""}${w}`;
  return g.face % 2 ? `我想买${what}。` : `有没有${what}？`;
}
