export type ProductId =
  | "rice"
  | "milk"
  | "bread"
  | "sugar"
  | "oil"
  | "snacks"
  | "salt"
  | "biscuits"
  | "tea"
  | "soap"
  | "eggs"
  | "noodles"
  | "coffee"
  | "chocolate"
  | "ghee"
  | "juice"
  | "dryfruits"
  | "basmati";

export type UpgradeId = "biggerShop" | "shelves" | "checkout" | "decor" | "storage" | "service";
export type EmployeeId = "cashier" | "stockManager" | "storeManager";
export type MissionType = "sell" | "profit" | "serve" | "restock";

export interface ProductDef {
  id: ProductId;
  name: string;
  emoji: string;
  unit: string;
  /** What the player pays per unit. */
  cost: number;
  /** The price customers consider fair. */
  market: number;
  unlockLevel: number;
}

export interface ProductState {
  stock: number;
  price: number;
  listed: boolean;
  soldToday: number;
  soldTotal: number;
}

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  description: string;
  costs: number[];
  /** Player level needed for each upgrade level. */
  requiresLevel: number[];
}

export interface EmployeeDef {
  id: EmployeeId;
  name: string;
  role: string;
  emoji: string;
  hireCost: number;
  salary: number;
  max: number;
  perk: string;
  unlockLevel: number;
}

export interface MissionState {
  type: MissionType;
  target: number;
  rewardCash: number;
  rewardXp: number;
  claimed: boolean;
}

export type ActivityKind =
  | "sale"
  | "purchase"
  | "upgrade"
  | "staff"
  | "mission"
  | "level"
  | "salary"
  | "info";

export interface Activity {
  id: number;
  day: number;
  kind: ActivityKind;
  text: string;
  amount: number;
}

export interface DaySummary {
  day: number;
  revenue: number;
  profit: number;
  customers: number;
}

export type CustomerStage = "browsing" | "checkout" | "leaving";

export interface Customer {
  id: number;
  avatar: string;
  stage: CustomerStage;
  timerMs: number;
  /** 0..1 position among the shelves. */
  spot: number;
  mood: "happy" | "ok" | "sad" | null;
  spent: number;
}

export interface TodayStats {
  revenue: number;
  profit: number;
  customers: number;
  itemsSold: number;
  unitsPurchased: number;
}

export interface LifetimeStats {
  revenue: number;
  cogs: number;
  salaries: number;
  customersServed: number;
  customersLost: number;
  itemsSold: number;
  unitsPurchased: number;
  missionsCompleted: number;
  upgradesBought: number;
  spentOnUpgrades: number;
  spentOnStaff: number;
  rewardsEarned: number;
}

export interface GameState {
  version: 1;
  player: { name: string; avatar: string };
  cash: number;
  xp: number;
  level: number;
  day: number;
  dayElapsedMs: number;
  open: boolean;
  products: Record<ProductId, ProductState>;
  upgrades: Record<UpgradeId, number>;
  employees: Record<EmployeeId, number>;
  stats: LifetimeStats;
  today: TodayStats;
  history: DaySummary[];
  satisfaction: number;
  missions: MissionState[];
  achievements: string[];
  activity: Activity[];
  nextId: number;
  settings: { sound: boolean; notifications: boolean };
  arrivalTimerMs: number;
  restockTimerMs: number;
  customers: Customer[];
}

export type GameEvent =
  | { type: "sale"; amount: number; profit: number }
  | { type: "walkout"; reason: "full" | "empty" | "pricey" }
  | { type: "levelUp"; level: number; reward: number }
  | { type: "missionReady"; title: string }
  | { type: "achievement"; title: string }
  | { type: "dayEnd"; day: number; salaries: number; quit: number }
  | { type: "restock"; units: number };

export interface ActionResult {
  state: GameState;
  ok: boolean;
  error?: string;
  events: GameEvent[];
}
