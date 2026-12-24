import { describe, expect, it } from "vitest";
import {
  buyStock,
  buyUpgrade,
  claimMission,
  completeSale,
  createInitialState,
  deserialize,
  endDay,
  hireEmployee,
  netProfit,
  serialize,
  setOpen,
  tick,
} from "@/game/engine";
import type { GameEvent, GameState } from "@/game/types";

const withCustomer = (s: GameState): GameState => ({
  ...s,
  customers: [{ id: 999, avatar: "🧑", stage: "checkout", timerMs: 0, spot: 0.5, mood: null, spent: 0 }],
});

describe("SHOP EMPIRE rules", () => {
  it("starts with ₹10,000 and no stock", () => {
    const s = createInitialState();
    expect(s.cash).toBe(10000);
    expect(Object.values(s.products).every((p) => p.stock === 0)).toBe(true);
  });

  it("cannot open the shop before buying stock", () => {
    const s = createInitialState();
    expect(setOpen(s, true).ok).toBe(false);
    const stocked = buyStock(s, "rice", 5).state;
    expect(setOpen(stocked, true).ok).toBe(true);
  });

  it("buying stock deducts cash and adds inventory", () => {
    const r = buyStock(createInitialState(), "rice", 10);
    expect(r.ok).toBe(true);
    expect(r.state.cash).toBe(10000 - 45 * 10);
    expect(r.state.products.rice.stock).toBe(10);
  });

  it("blocks purchases the player cannot afford", () => {
    const s = { ...createInitialState(), cash: 100 };
    const r = buyStock(s, "oil", 1);
    expect(r.ok).toBe(false);
    expect(r.state.cash).toBe(100);
    expect(r.state.products.oil.stock).toBe(0);
  });

  it("a sale lowers inventory, raises cash and revenue, and books the right profit", () => {
    let s = createInitialState();
    for (const id of Object.keys(s.products) as (keyof typeof s.products)[]) s.products[id].listed = false;
    s.products.rice.listed = true;
    s = withCustomer(buyStock(s, "rice", 10).state);
    const cashBefore = s.cash;
    const events: GameEvent[] = [];
    // rng 0 => wants one product, accepts the price, buys 2 units.
    completeSale(s, 999, () => 0, events);
    expect(s.products.rice.stock).toBe(8);
    expect(s.cash).toBe(cashBefore + 120);
    expect(s.stats.revenue).toBe(120);
    expect(s.stats.cogs).toBe(90);
    expect(s.today.profit).toBe(30);
    expect(netProfit(s)).toBe(30);
    expect(s.xp).toBe(2 * 2 + 5);
    expect(events.some((e) => e.type === "sale")).toBe(true);
  });

  it("sells nothing when shelves are empty", () => {
    const s = withCustomer(createInitialState());
    completeSale(s, 999, () => 0, []);
    expect(s.stats.revenue).toBe(0);
    expect(s.cash).toBe(10000);
  });

  it("upgrades deduct cash and are blocked without funds", () => {
    const r = buyUpgrade(createInitialState(), "decor");
    expect(r.ok).toBe(true);
    expect(r.state.cash).toBe(9000);
    expect(r.state.upgrades.decor).toBe(1);
    expect(buyUpgrade({ ...createInitialState(), cash: 50 }, "decor").ok).toBe(false);
  });

  it("levels up from XP and pays the level reward", () => {
    let s = createInitialState();
    s.today.itemsSold = 10;
    s.xp = 190; // sell mission gives 30 XP; level 2 needs 200
    const r = claimMission(s, 0);
    expect(r.ok).toBe(true);
    expect(r.state.level).toBe(2);
    expect(r.state.cash).toBe(10000 + 150 + 500);
    s = r.state;
    expect(claimMission(s, 0).ok).toBe(false);
  });

  it("does not pay out unfinished missions", () => {
    expect(claimMission(createInitialState(), 1).ok).toBe(false);
  });

  it("pays salaries at the end of the day", () => {
    const s = hireEmployee(createInitialState(), "cashier").state;
    expect(s.cash).toBe(9200);
    endDay(s, []);
    expect(s.cash).toBe(9200 - 120);
    expect(s.stats.salaries).toBe(120);
    expect(s.day).toBe(2);
  });

  it("does nothing while the shop is closed", () => {
    const s = createInitialState();
    expect(tick(s, 5000).state).toBe(s);
  });

  it("restores a saved game", () => {
    const s = buyStock(createInitialState(), "milk", 4).state;
    const loaded = deserialize(serialize(s));
    expect(loaded?.cash).toBe(s.cash);
    expect(loaded?.products.milk.stock).toBe(4);
    expect(deserialize("not json")).toBeNull();
  });
});
