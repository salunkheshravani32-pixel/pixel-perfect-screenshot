import {
  ACHIEVEMENTS,
  BASE_ARRIVAL_MS,
  BASE_CHECKOUT_MS,
  BASE_FLOOR,
  BASE_SHELF_SLOTS,
  BASE_STORAGE,
  BROWSE_MS,
  CUSTOMER_AVATARS,
  DAY_LENGTH_MS,
  EMPLOYEES,
  EMPLOYEE_MAP,
  LEAVE_MS,
  LEVEL_REWARD,
  LEVEL_XP,
  MAX_LEVEL,
  MISSION_TITLES,
  PRODUCTS,
  PRODUCT_MAP,
  STARTING_CASH,
  UPGRADE_MAP,
  XP_PER_CUSTOMER,
  XP_PER_ITEM,
} from "./data";
import type {
  ActionResult,
  ActivityKind,
  EmployeeId,
  GameEvent,
  GameState,
  MissionState,
  MissionType,
  ProductId,
  ProductState,
  UpgradeId,
} from "./types";

export type Rng = () => number;

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const clone = (s: GameState): GameState => JSON.parse(JSON.stringify(s)) as GameState;

/* ---------------------------------- setup --------------------------------- */

export function createMissions(level: number): MissionState[] {
  const scale = 1 + 0.5 * (level - 1);
  const make = (type: MissionType, base: number, cash: number, xp: number): MissionState => ({
    type,
    target: Math.round(base * scale),
    rewardCash: Math.round(cash * scale),
    rewardXp: Math.round(xp * scale),
    claimed: false,
  });
  return [
    make("sell", 10, 150, 30),
    make("profit", 500, 300, 50),
    make("serve", 15, 200, 40),
    make("restock", 20, 100, 20),
  ];
}

export function createInitialState(): GameState {
  const products = {} as Record<ProductId, ProductState>;
  let listed = 0;
  for (const p of PRODUCTS) {
    const list = p.unlockLevel === 1 && listed < BASE_SHELF_SLOTS;
    if (list) listed += 1;
    products[p.id] = { stock: 0, price: p.market, listed: list, soldToday: 0, soldTotal: 0 };
  }
  return {
    version: 1,
    player: { name: "", avatar: "🧑‍💼" },
    cash: STARTING_CASH,
    xp: 0,
    level: 1,
    day: 1,
    dayElapsedMs: 0,
    open: false,
    products,
    upgrades: { biggerShop: 0, shelves: 0, checkout: 0, decor: 0, storage: 0, service: 0 },
    employees: { cashier: 0, stockManager: 0, storeManager: 0 },
    stats: {
      revenue: 0,
      cogs: 0,
      salaries: 0,
      customersServed: 0,
      customersLost: 0,
      itemsSold: 0,
      unitsPurchased: 0,
      missionsCompleted: 0,
      upgradesBought: 0,
      spentOnUpgrades: 0,
      spentOnStaff: 0,
      rewardsEarned: 0,
    },
    today: { revenue: 0, profit: 0, customers: 0, itemsSold: 0, unitsPurchased: 0 },
    history: [],
    satisfaction: 70,
    missions: createMissions(1),
    achievements: [],
    activity: [],
    nextId: 1,
    settings: { sound: true, notifications: true },
    arrivalTimerMs: 2000,
    restockTimerMs: 5000,
    customers: [],
  };
}

/* --------------------------------- derived -------------------------------- */

export interface Modifiers {
  floorCap: number;
  shelfSlots: number;
  storageCap: number;
  checkoutMs: number;
  arrivalMs: number;
  happinessBonus: number;
  rating: number;
  checkoutSpeed: number;
}

export function ratingOf(satisfaction: number): number {
  return Math.round((1 + clamp(satisfaction, 0, 100) / 25) * 10) / 10;
}

export function getModifiers(s: GameState): Modifiers {
  const rating = ratingOf(s.satisfaction);
  const checkoutSpeed = 1 + 0.25 * s.upgrades.checkout + 0.2 * s.employees.cashier;
  const pull = (1 + 0.12 * s.upgrades.decor + 0.1 * s.upgrades.biggerShop) * (0.55 + (0.45 * rating) / 5);
  return {
    floorCap: BASE_FLOOR + 2 * s.upgrades.biggerShop,
    shelfSlots: BASE_SHELF_SLOTS + 2 * s.upgrades.shelves,
    storageCap: BASE_STORAGE + 80 * s.upgrades.storage,
    checkoutSpeed,
    checkoutMs: Math.round(BASE_CHECKOUT_MS / checkoutSpeed),
    arrivalMs: Math.round(BASE_ARRIVAL_MS / pull),
    happinessBonus: 4 * s.upgrades.decor + 6 * s.upgrades.service + 8 * s.employees.storeManager,
    rating,
  };
}

export function totalStock(s: GameState): number {
  let n = 0;
  for (const p of PRODUCTS) n += s.products[p.id].stock;
  return n;
}

export function listedCount(s: GameState): number {
  let n = 0;
  for (const p of PRODUCTS) if (s.products[p.id].listed) n += 1;
  return n;
}

export function dailySalaries(s: GameState): number {
  let n = 0;
  for (const e of EMPLOYEES) n += e.salary * s.employees[e.id];
  return n;
}

export function netProfit(s: GameState): number {
  return s.stats.revenue - s.stats.cogs - s.stats.salaries;
}

export function isUnlocked(s: GameState, id: ProductId): boolean {
  return s.level >= PRODUCT_MAP[id].unlockLevel;
}

export function missionProgress(s: GameState, m: MissionState): number {
  switch (m.type) {
    case "sell":
      return s.today.itemsSold;
    case "profit":
      return s.today.profit;
    case "serve":
      return s.today.customers;
    case "restock":
      return s.today.unitsPurchased;
  }
}

export function levelProgress(s: GameState): { current: number; needed: number; pct: number; max: boolean } {
  if (s.level >= MAX_LEVEL) return { current: s.xp, needed: s.xp, pct: 100, max: true };
  const floor = LEVEL_XP[s.level - 1] ?? 0;
  const next = LEVEL_XP[s.level] ?? floor;
  const span = Math.max(1, next - floor);
  return {
    current: s.xp - floor,
    needed: span,
    pct: clamp(((s.xp - floor) / span) * 100, 0, 100),
    max: false,
  };
}

/** Chance that a customer who wants a product accepts its price. */
export function buyChance(price: number, market: number): number {
  return clamp(0.9 - 1.5 * (price / market - 1), 0.05, 0.98);
}

/* --------------------------------- helpers -------------------------------- */

function log(s: GameState, kind: ActivityKind, text: string, amount = 0) {
  s.activity.unshift({ id: s.nextId, day: s.day, kind, text, amount });
  s.nextId += 1;
  if (s.activity.length > 40) s.activity.length = 40;
}

function addXp(s: GameState, amount: number, events: GameEvent[]) {
  s.xp += amount;
  while (s.level < MAX_LEVEL && s.xp >= (LEVEL_XP[s.level] ?? Infinity)) {
    s.level += 1;
    const reward = LEVEL_REWARD[s.level - 1] ?? 0;
    s.cash += reward;
    s.stats.rewardsEarned += reward;
    log(s, "level", `Reached level ${s.level}`, reward);
    events.push({ type: "levelUp", level: s.level, reward });
  }
}

function checkMilestones(before: GameState, s: GameState, events: GameEvent[]) {
  for (const a of ACHIEVEMENTS) {
    if (!s.achievements.includes(a.id) && a.done(s)) {
      s.achievements.push(a.id);
      events.push({ type: "achievement", title: a.title });
    }
  }
  s.missions.forEach((m, i) => {
    const prev = before.missions[i];
    if (m.claimed) return;
    const wasDone = prev !== undefined && prev.target === m.target && missionProgress(before, prev) >= prev.target;
    if (!wasDone && missionProgress(s, m) >= m.target) {
      events.push({ type: "missionReady", title: MISSION_TITLES[m.type](m.target) });
    }
  });
}

const fail = (state: GameState, error: string): ActionResult => ({ state, ok: false, error, events: [] });

function done(before: GameState, s: GameState, events: GameEvent[] = []): ActionResult {
  checkMilestones(before, s, events);
  return { state: s, ok: true, events };
}

/* --------------------------------- actions -------------------------------- */

export function buyStock(state: GameState, id: ProductId, qty: number): ActionResult {
  const def = PRODUCT_MAP[id];
  if (!Number.isInteger(qty) || qty <= 0) return fail(state, "Choose how many units to buy.");
  if (!isUnlocked(state, id)) return fail(state, `${def.name} unlocks at level ${def.unlockLevel}.`);
  const cost = def.cost * qty;
  if (cost > state.cash) return fail(state, "Not enough cash for this purchase.");
  const free = getModifiers(state).storageCap - totalStock(state);
  if (qty > free) {
    return fail(state, free <= 0 ? "Your stock room is full." : `Only room for ${free} more units.`);
  }
  const s = clone(state);
  s.cash -= cost;
  s.products[id].stock += qty;
  s.stats.unitsPurchased += qty;
  s.today.unitsPurchased += qty;
  log(s, "purchase", `Bought ${qty} × ${def.name}`, -cost);
  return done(state, s);
}

export function setPrice(state: GameState, id: ProductId, price: number): ActionResult {
  const def = PRODUCT_MAP[id];
  if (!Number.isFinite(price)) return fail(state, "Enter a valid price.");
  const next = clamp(Math.round(price), 1, def.cost * 3);
  const s = clone(state);
  s.products[id].price = next;
  return { state: s, ok: true, events: [] };
}

export function setListed(state: GameState, id: ProductId, listed: boolean): ActionResult {
  const def = PRODUCT_MAP[id];
  if (listed) {
    if (!isUnlocked(state, id)) return fail(state, `${def.name} unlocks at level ${def.unlockLevel}.`);
    if (state.products[id].listed) return { state, ok: true, events: [] };
    if (listedCount(state) >= getModifiers(state).shelfSlots) {
      return fail(state, "All shelves are in use. Remove a product or buy more shelves.");
    }
  }
  const s = clone(state);
  s.products[id].listed = listed;
  log(s, "info", listed ? `${def.name} added to the shelves` : `${def.name} removed from the shelves`);
  return { state: s, ok: true, events: [] };
}

export function setOpen(state: GameState, open: boolean): ActionResult {
  if (open) {
    const hasStock = PRODUCTS.some((p) => state.products[p.id].listed && state.products[p.id].stock > 0);
    if (!hasStock) return fail(state, "Buy stock for your shelves before opening the shop.");
  }
  const s = clone(state);
  s.open = open;
  if (!open) s.customers = [];
  log(s, "info", open ? "Shop opened for business" : "Shop closed");
  return { state: s, ok: true, events: [] };
}

export function buyUpgrade(state: GameState, id: UpgradeId): ActionResult {
  const def = UPGRADE_MAP[id];
  const current = state.upgrades[id];
  const cost = def.costs[current];
  const needLevel = def.requiresLevel[current];
  if (cost === undefined || needLevel === undefined) return fail(state, `${def.name} is fully upgraded.`);
  if (state.level < needLevel) return fail(state, `Reach level ${needLevel} to unlock this upgrade.`);
  if (cost > state.cash) return fail(state, "Not enough cash for this upgrade.");
  const s = clone(state);
  s.cash -= cost;
  s.upgrades[id] = current + 1;
  s.stats.upgradesBought += 1;
  s.stats.spentOnUpgrades += cost;
  log(s, "upgrade", `${def.name} upgraded to level ${current + 1}`, -cost);
  return done(state, s);
}

export function hireEmployee(state: GameState, id: EmployeeId): ActionResult {
  const def = EMPLOYEE_MAP[id];
  if (state.level < def.unlockLevel) return fail(state, `Reach level ${def.unlockLevel} to hire a ${def.name}.`);
  if (state.employees[id] >= def.max) return fail(state, `You already have the maximum number of ${def.name}s.`);
  if (def.hireCost > state.cash) return fail(state, "Not enough cash to hire.");
  const s = clone(state);
  s.cash -= def.hireCost;
  s.employees[id] += 1;
  s.stats.spentOnStaff += def.hireCost;
  log(s, "staff", `Hired a ${def.name}`, -def.hireCost);
  return done(state, s);
}

export function fireEmployee(state: GameState, id: EmployeeId): ActionResult {
  const def = EMPLOYEE_MAP[id];
  if (state.employees[id] <= 0) return fail(state, `You have no ${def.name} to let go.`);
  const s = clone(state);
  s.employees[id] -= 1;
  log(s, "staff", `Let a ${def.name} go`);
  return { state: s, ok: true, events: [] };
}

export function claimMission(state: GameState, index: number): ActionResult {
  const m = state.missions[index];
  if (!m) return fail(state, "Mission not found.");
  if (m.claimed) return fail(state, "Reward already claimed.");
  if (missionProgress(state, m) < m.target) return fail(state, "Mission is not complete yet.");
  const s = clone(state);
  const events: GameEvent[] = [];
  grantMission(s, index, events);
  return done(state, s, events);
}

function grantMission(s: GameState, index: number, events: GameEvent[]) {
  const m = s.missions[index];
  if (!m || m.claimed) return;
  m.claimed = true;
  s.cash += m.rewardCash;
  s.stats.rewardsEarned += m.rewardCash;
  s.stats.missionsCompleted += 1;
  log(s, "mission", `Mission complete: ${MISSION_TITLES[m.type](m.target)}`, m.rewardCash);
  addXp(s, m.rewardXp, events);
}

export function updatePlayer(state: GameState, patch: { name?: string; avatar?: string }): ActionResult {
  const s = clone(state);
  if (patch.name !== undefined) {
    const name = patch.name.trim().slice(0, 20);
    if (!name) return fail(state, "Enter a name.");
    s.player.name = name;
  }
  if (patch.avatar !== undefined) s.player.avatar = patch.avatar;
  return { state: s, ok: true, events: [] };
}

export function updateSettings(
  state: GameState,
  patch: { sound?: boolean; notifications?: boolean },
): ActionResult {
  const s = clone(state);
  s.settings = { ...s.settings, ...patch };
  return { state: s, ok: true, events: [] };
}

/* ------------------------------- simulation ------------------------------- */

function pickDistinct<T>(items: T[], count: number, rng: Rng): T[] {
  const pool = [...items];
  const out: T[] = [];
  while (out.length < count && pool.length > 0) {
    const i = Math.floor(rng() * pool.length);
    const [item] = pool.splice(i, 1);
    if (item !== undefined) out.push(item);
  }
  return out;
}

function rate(s: GameState, happiness: number, weight = 0.08) {
  s.satisfaction = clamp(s.satisfaction * (1 - weight) + happiness * weight, 0, 100);
}

/** A customer at the counter buys what they want from the shelves. */
export function completeSale(s: GameState, customerId: number, rng: Rng, events: GameEvent[]) {
  const customer = s.customers.find((c) => c.id === customerId);
  if (!customer) return;
  const mods = getModifiers(s);
  const listed = PRODUCTS.filter((p) => s.products[p.id].listed);
  const wantCount = 1 + Math.floor(rng() * 3) + (s.employees.storeManager > 0 && rng() < 0.5 ? 1 : 0);
  const wants = pickDistinct(listed, wantCount, rng);

  let revenue = 0;
  let cogs = 0;
  let items = 0;
  let missing = 0;
  let pricey = 0;
  let priceRatioSum = 0;

  for (const def of wants) {
    const p = s.products[def.id];
    priceRatioSum += p.price / def.market;
    if (p.stock <= 0) {
      missing += 1;
      continue;
    }
    if (rng() > buyChance(p.price, def.market)) {
      pricey += 1;
      continue;
    }
    const qty = Math.min(p.stock, rng() < 0.35 ? 2 : 1);
    p.stock -= qty;
    p.soldToday += qty;
    p.soldTotal += qty;
    items += qty;
    revenue += qty * p.price;
    cogs += qty * def.cost;
  }

  const n = Math.max(1, wants.length);
  const avgRatio = wants.length > 0 ? priceRatioSum / wants.length : 1;
  let happiness =
    75 + mods.happinessBonus - 20 * (missing / n) - 25 * (pricey / n) + clamp((1 - avgRatio) * 40, -15, 15);
  if (items === 0) happiness = Math.min(happiness, 35);
  happiness = clamp(happiness, 0, 100);
  rate(s, happiness);

  customer.stage = "leaving";
  customer.timerMs = LEAVE_MS;
  customer.spent = revenue;
  customer.mood = happiness >= 70 ? "happy" : happiness >= 45 ? "ok" : "sad";

  if (items === 0) {
    s.stats.customersLost += 1;
    events.push({ type: "walkout", reason: missing >= pricey ? "empty" : "pricey" });
    return;
  }

  const profit = revenue - cogs;
  s.cash += revenue;
  s.stats.revenue += revenue;
  s.stats.cogs += cogs;
  s.stats.itemsSold += items;
  s.stats.customersServed += 1;
  s.today.revenue += revenue;
  s.today.profit += profit;
  s.today.itemsSold += items;
  s.today.customers += 1;
  log(s, "sale", `Customer bought ${items} item${items === 1 ? "" : "s"}`, revenue);
  events.push({ type: "sale", amount: revenue, profit });
  addXp(s, items * XP_PER_ITEM + XP_PER_CUSTOMER, events);
}

function autoRestock(s: GameState, events: GameEvent[]) {
  const managers = s.employees.stockManager;
  if (managers <= 0) return;
  const threshold = managers >= 2 ? 8 : 4;
  const batch = managers >= 2 ? 15 : 10;
  const cap = getModifiers(s).storageCap;
  let units = 0;
  let spent = 0;
  for (const def of PRODUCTS) {
    const p = s.products[def.id];
    if (!p.listed || p.stock > threshold) continue;
    const qty = Math.min(batch, cap - totalStock(s), Math.floor(s.cash / def.cost));
    if (qty <= 0) continue;
    p.stock += qty;
    s.cash -= qty * def.cost;
    units += qty;
    spent += qty * def.cost;
  }
  if (units > 0) {
    s.stats.unitsPurchased += units;
    s.today.unitsPurchased += units;
    log(s, "purchase", `Stock Manager restocked ${units} units`, -spent);
    events.push({ type: "restock", units });
  }
}

export function endDay(s: GameState, events: GameEvent[]) {
  // Completed missions the player forgot to claim are paid out automatically.
  s.missions.forEach((m, i) => {
    if (!m.claimed && missionProgress(s, m) >= m.target) grantMission(s, i, events);
  });

  // Staff who cannot be paid leave, most expensive first.
  let quit = 0;
  const byCost = [...EMPLOYEES].sort((a, b) => b.salary - a.salary);
  while (dailySalaries(s) > s.cash) {
    const e = byCost.find((d) => s.employees[d.id] > 0);
    if (!e) break;
    s.employees[e.id] -= 1;
    quit += 1;
    log(s, "staff", `${e.name} quit — salary could not be paid`);
  }
  const salaries = dailySalaries(s);
  if (salaries > 0) {
    s.cash -= salaries;
    s.stats.salaries += salaries;
    log(s, "salary", `Paid staff salaries for day ${s.day}`, -salaries);
  }

  s.history.push({
    day: s.day,
    revenue: s.today.revenue,
    profit: s.today.profit - salaries,
    customers: s.today.customers,
  });
  if (s.history.length > 7) s.history.shift();

  events.push({ type: "dayEnd", day: s.day, salaries, quit });
  s.day += 1;
  s.dayElapsedMs = 0;
  s.today = { revenue: 0, profit: 0, customers: 0, itemsSold: 0, unitsPurchased: 0 };
  for (const p of PRODUCTS) s.products[p.id].soldToday = 0;
  s.missions = createMissions(s.level);
}

/** Advance the shop by `dtMs` of open time. Does nothing while the shop is closed. */
export function tick(state: GameState, dtMs: number, rng: Rng = Math.random): ActionResult {
  if (!state.open || dtMs <= 0) return { state, ok: true, events: [] };
  const s = clone(state);
  const events: GameEvent[] = [];
  const mods = getModifiers(s);

  // Customers already inside.
  for (const c of [...s.customers]) {
    c.timerMs -= dtMs;
    if (c.timerMs > 0) continue;
    if (c.stage === "browsing") {
      const anything = PRODUCTS.some((p) => s.products[p.id].listed && s.products[p.id].stock > 0);
      if (anything) {
        c.stage = "checkout";
        c.timerMs = mods.checkoutMs;
      } else {
        c.stage = "leaving";
        c.timerMs = LEAVE_MS;
        c.mood = "sad";
        rate(s, 20);
        s.stats.customersLost += 1;
        events.push({ type: "walkout", reason: "empty" });
      }
    } else if (c.stage === "checkout") {
      completeSale(s, c.id, rng, events);
    } else {
      s.customers = s.customers.filter((x) => x.id !== c.id);
    }
  }

  // New arrivals.
  s.arrivalTimerMs -= dtMs;
  if (s.arrivalTimerMs <= 0) {
    s.arrivalTimerMs = mods.arrivalMs * (0.7 + rng() * 0.6);
    const inside = s.customers.filter((c) => c.stage !== "leaving").length;
    if (inside >= mods.floorCap) {
      rate(s, 40, 0.03);
      s.stats.customersLost += 1;
      events.push({ type: "walkout", reason: "full" });
    } else {
      const avatar = CUSTOMER_AVATARS[Math.floor(rng() * CUSTOMER_AVATARS.length)] ?? "🧑";
      s.customers.push({
        id: s.nextId,
        avatar,
        stage: "browsing",
        timerMs: BROWSE_MS * (0.7 + rng() * 0.6),
        spot: rng(),
        mood: null,
        spent: 0,
      });
      s.nextId += 1;
    }
  }

  // Stock manager rounds.
  s.restockTimerMs -= dtMs;
  if (s.restockTimerMs <= 0) {
    s.restockTimerMs = 5000;
    autoRestock(s, events);
  }

  s.dayElapsedMs += dtMs;
  if (s.dayElapsedMs >= DAY_LENGTH_MS) endDay(s, events);

  return done(state, s, events);
}

/* ---------------------------------- saving -------------------------------- */

export function serialize(s: GameState): string {
  return JSON.stringify({ ...s, customers: [] });
}

/** Rebuild a saved game on top of fresh defaults so new fields are always present. */
export function deserialize(raw: string | null): GameState | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<GameState> | null;
    if (!data || typeof data !== "object" || data.version !== 1) return null;
    if (typeof data.cash !== "number" || !Number.isFinite(data.cash)) return null;
    const base = createInitialState();
    const merged: GameState = {
      ...base,
      ...data,
      player: { ...base.player, ...data.player },
      products: { ...base.products },
      upgrades: { ...base.upgrades, ...data.upgrades },
      employees: { ...base.employees, ...data.employees },
      stats: { ...base.stats, ...data.stats },
      today: { ...base.today, ...data.today },
      settings: { ...base.settings, ...data.settings },
      history: Array.isArray(data.history) ? data.history : [],
      missions: Array.isArray(data.missions) && data.missions.length > 0 ? data.missions : base.missions,
      achievements: Array.isArray(data.achievements) ? data.achievements : [],
      activity: Array.isArray(data.activity) ? data.activity : [],
      customers: [],
    };
    for (const p of PRODUCTS) {
      const saved = data.products?.[p.id];
      if (saved) merged.products[p.id] = { ...base.products[p.id], ...saved };
    }
    return merged;
  } catch {
    return null;
  }
}
