import { describe, expect, it } from "vitest";
import { KIND_IDS, kind, SELL_FROM, wantOf } from "./data";
import * as S from "./sim";

/** Opens the shop once and serves everyone who can be served. */
function open(s: S.Save) {
  S.fillShelf(s);
  for (let n = S.crowd(s); n > 0 && s.shelf.some(Boolean); n--) {
    const g = S.guest(s);
    const spot = s.shelf.findIndex((p) => p && S.fits(g, S.item(s, p.id)!));
    if (spot < 0) continue;
    const a = S.show(s, g, spot);
    if (a.is === "dear") S.close(s, g, spot, a.offer);
  }
}

describe("the shop", () => {
  it("starts with clothes to sell and no coins", () => {
    const s = S.newSave(3);
    expect(s.money).toBe(0);
    expect(S.fillShelf(s)).toBe(4);
    expect(s.shelf.every((p) => wantOf(S.item(s, p!.id)!.kind) === "clothes")).toBe(true);
  });

  it("sells shoes, accessories and pretty things only after it grows", () => {
    const s = S.newSave(3);
    expect(S.sells(s, "clothes")).toBe(true);
    for (const w of ["shoes", "jewels", "thing"] as const) { expect(S.sells(s, w)).toBe(false); expect(SELL_FROM[w]).toBeGreaterThan(1); }
    s.hearts = 1000;
    expect(S.sells(s, "thing")).toBe(true);
  });

  it("can be played for a month from any start without getting stuck", () => {
    for (let seed = 1; seed <= 25; seed++) {
      const s = S.newSave(seed);
      for (let day = 0; day < 30; day++) {
        open(s);
        for (const b of s.bundles) S.buyBundle(s, b);
        const o = s.stock.clothes.find((x) => !x.sold && x.price <= s.money);
        if (o) expect(S.buy(s, o)).not.toBeNull();
        while (S.claim(s));
        expect(s.money).toBeGreaterThanOrEqual(0);
        S.nextDay(s);
        expect(S.fillShelf(s)).toBeGreaterThan(0);
      }
      expect(S.level(s)).toBeGreaterThan(3);
    }
  });
});

describe("shopping", () => {
  it("never sells what the player can't afford, or the same thing twice", () => {
    const s = S.newSave(5), o = s.stock.shoes[0]!;
    expect(S.buy(s, o)).toBeNull();
    s.money = 500;
    expect(S.buy(s, o)?.kind).toBe(o.kind);
    expect(s.money).toBe(500 - o.price);
    expect(S.buy(s, o)).toBeNull();
  });

  it("gives one try at a better price", () => {
    const s = S.newSave(5), o = s.stock.things[0]!, was = o.price;
    expect(S.haggle(s, o, 0.5)).toBe(2);
    expect(o.price).toBeLessThan(was);
    expect(S.haggle(s, o, 0.5)).toBe(0);
  });
});

describe("clothes", () => {
  it("keeps every thing in one place at a time", () => {
    const s = S.newSave(9);
    s.money = 5000;
    for (const k of KIND_IDS) S.buy(s, { kind: k, color: "red", price: 1, was: 1, tried: false, sold: false });
    const find = (slot: string) => s.items.findLast((i) => kind(i.kind).slot === slot)!.id;
    S.wear(s, find("dress"));
    expect(s.worn.top ?? s.worn.bottom).toBeUndefined();
    S.wear(s, find("top"));
    expect(s.worn.dress).toBeUndefined();
    S.setShelf(s, 0, find("top"));
    expect(s.worn.top).toBeUndefined();
    expect(S.useOf(s, find("top"))).toBe("shelf");
    S.setHome(s, 0, find("top"));
    expect(s.home[0]).toBeNull();
    S.setHome(s, 0, find("thing"));
    expect(S.useOf(s, find("thing"))).toBe("home");
  });
});

describe("saving", () => {
  it("comes back the same, and survives a broken save", () => {
    const s = S.newSave(11);
    open(s);
    S.nextDay(s);
    expect(S.load(JSON.stringify(s))).toEqual(s);
    expect(S.load("{")).toBeNull();
    expect(S.load(null)).toBeNull();
    expect(S.load(JSON.stringify({ ...s, items: [], home: [99], shelf: [{ id: 99, mark: 1 }] }))?.home.every((x) => x === null)).toBe(true);
  });
});
