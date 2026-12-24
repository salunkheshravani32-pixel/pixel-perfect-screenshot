import type {
  EmployeeDef,
  EmployeeId,
  GameState,
  MissionType,
  ProductDef,
  ProductId,
  UpgradeDef,
  UpgradeId,
} from "./types";

export const STARTING_CASH = 10000;
export const DAY_LENGTH_MS = 180_000;
export const MAX_LEVEL = 5;
/** XP needed to reach each level (index 0 = level 1). */
export const LEVEL_XP = [0, 200, 600, 1400, 3000];
/** Cash reward for reaching each level. */
export const LEVEL_REWARD = [0, 500, 1000, 2000, 4000];
export const LEVEL_TITLES = [
  "Corner Shop Owner",
  "Local Favourite",
  "Market Trader",
  "Retail Boss",
  "Shop Emperor",
];
export const XP_PER_ITEM = 2;
export const XP_PER_CUSTOMER = 5;

export const BASE_SHELF_SLOTS = 6;
export const BASE_STORAGE = 120;
export const BASE_FLOOR = 3;
export const BASE_ARRIVAL_MS = 4500;
export const BASE_CHECKOUT_MS = 4000;
export const BROWSE_MS = 3000;
export const LEAVE_MS = 1400;

export const PRODUCTS: ProductDef[] = [
  { id: "rice", name: "Rice", emoji: "🍚", unit: "1 kg", cost: 45, market: 60, unlockLevel: 1 },
  { id: "milk", name: "Milk", emoji: "🥛", unit: "500 ml", cost: 25, market: 32, unlockLevel: 1 },
  { id: "bread", name: "Bread", emoji: "🍞", unit: "loaf", cost: 30, market: 40, unlockLevel: 1 },
  { id: "sugar", name: "Sugar", emoji: "🍬", unit: "1 kg", cost: 38, market: 48, unlockLevel: 1 },
  { id: "oil", name: "Cooking Oil", emoji: "🌻", unit: "1 L", cost: 120, market: 150, unlockLevel: 1 },
  { id: "snacks", name: "Snacks", emoji: "🍿", unit: "pack", cost: 15, market: 22, unlockLevel: 1 },
  { id: "salt", name: "Salt", emoji: "🧂", unit: "1 kg", cost: 18, market: 25, unlockLevel: 1 },
  { id: "biscuits", name: "Biscuits", emoji: "🍪", unit: "pack", cost: 20, market: 30, unlockLevel: 1 },
  { id: "tea", name: "Tea", emoji: "🍵", unit: "250 g", cost: 85, market: 110, unlockLevel: 1 },
  { id: "soap", name: "Soap", emoji: "🧼", unit: "bar", cost: 28, market: 38, unlockLevel: 1 },
  { id: "eggs", name: "Eggs", emoji: "🥚", unit: "dozen", cost: 60, market: 78, unlockLevel: 2 },
  { id: "noodles", name: "Noodles", emoji: "🍜", unit: "pack", cost: 12, market: 18, unlockLevel: 2 },
  { id: "coffee", name: "Coffee", emoji: "☕", unit: "200 g", cost: 150, market: 195, unlockLevel: 3 },
  { id: "chocolate", name: "Chocolate", emoji: "🍫", unit: "bar", cost: 40, market: 58, unlockLevel: 3 },
  { id: "ghee", name: "Ghee", emoji: "🧈", unit: "500 ml", cost: 280, market: 350, unlockLevel: 4 },
  { id: "juice", name: "Fruit Juice", emoji: "🧃", unit: "1 L", cost: 70, market: 95, unlockLevel: 4 },
  { id: "dryfruits", name: "Dry Fruits", emoji: "🥜", unit: "250 g", cost: 400, market: 520, unlockLevel: 5 },
  { id: "basmati", name: "Premium Basmati", emoji: "🌾", unit: "1 kg", cost: 180, market: 235, unlockLevel: 5 },
];

export const PRODUCT_MAP = Object.fromEntries(PRODUCTS.map((p) => [p.id, p])) as Record<
  ProductId,
  ProductDef
>;

export const UPGRADES: UpgradeDef[] = [
  {
    id: "biggerShop",
    name: "Bigger Shop",
    description: "Knock down a wall so more customers fit inside at once.",
    costs: [2500, 6000, 12000],
    requiresLevel: [1, 2, 4],
  },
  {
    id: "shelves",
    name: "More Shelves",
    description: "Extra shelf slots so you can sell more kinds of products.",
    costs: [1200, 2500, 4500, 7000, 10000],
    requiresLevel: [1, 2, 3, 4, 5],
  },
  {
    id: "checkout",
    name: "Faster Checkout",
    description: "Better billing counter. Customers pay and leave quicker.",
    costs: [1800, 4500, 9000],
    requiresLevel: [1, 3, 4],
  },
  {
    id: "decor",
    name: "Better Decorations",
    description: "Lights, paint and signage that pull in more passers-by.",
    costs: [1000, 3000, 7000],
    requiresLevel: [1, 2, 3],
  },
  {
    id: "storage",
    name: "More Product Capacity",
    description: "A larger stock room to hold more units.",
    costs: [1500, 3500, 6500, 10000],
    requiresLevel: [1, 2, 3, 5],
  },
  {
    id: "service",
    name: "Better Customer Service",
    description: "Staff training and a help desk. Customers leave happier.",
    costs: [2000, 5000, 9500],
    requiresLevel: [2, 3, 5],
  },
];

export const UPGRADE_MAP = Object.fromEntries(UPGRADES.map((u) => [u.id, u])) as Record<
  UpgradeId,
  UpgradeDef
>;

export const EMPLOYEES: EmployeeDef[] = [
  {
    id: "cashier",
    name: "Cashier",
    role: "Billing counter",
    emoji: "🧑‍💼",
    hireCost: 800,
    salary: 120,
    max: 3,
    perk: "+20% checkout speed each",
    unlockLevel: 1,
  },
  {
    id: "stockManager",
    name: "Stock Manager",
    role: "Stock room",
    emoji: "👷",
    hireCost: 1500,
    salary: 200,
    max: 2,
    perk: "Refills shelves automatically when stock runs low",
    unlockLevel: 2,
  },
  {
    id: "storeManager",
    name: "Store Manager",
    role: "Shop floor",
    emoji: "🧑‍🏫",
    hireCost: 2500,
    salary: 350,
    max: 1,
    perk: "Happier customers who buy bigger baskets",
    unlockLevel: 3,
  },
];

export const EMPLOYEE_MAP = Object.fromEntries(EMPLOYEES.map((e) => [e.id, e])) as Record<
  EmployeeId,
  EmployeeDef
>;

export const MISSION_TITLES: Record<MissionType, (target: number) => string> = {
  sell: (t) => `Sell ${t} products`,
  profit: (t) => `Earn ₹${t.toLocaleString("en-IN")} profit`,
  serve: (t) => `Serve ${t} customers`,
  restock: (t) => `Purchase ${t} units of inventory`,
};

export const CUSTOMER_AVATARS = ["👩", "👨", "🧕", "👴", "👵", "🧑", "👩‍🦱", "👨‍🦰", "🧔", "👧", "👦", "👳"];
export const PLAYER_AVATARS = ["🧑‍💼", "👩‍💼", "🧕", "👳", "🦁", "🐯", "🦊", "🐼"];

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  emoji: string;
  done: (s: GameState) => boolean;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: "first-sale",
    title: "First Sale",
    description: "Serve your first customer",
    emoji: "🛒",
    done: (s) => s.stats.customersServed >= 1,
  },
  {
    id: "crowd",
    title: "Crowd Puller",
    description: "Serve 100 customers",
    emoji: "👥",
    done: (s) => s.stats.customersServed >= 100,
  },
  {
    id: "revenue-10k",
    title: "Ten Thousand Club",
    description: "Reach ₹10,000 total revenue",
    emoji: "💰",
    done: (s) => s.stats.revenue >= 10000,
  },
  {
    id: "revenue-100k",
    title: "Lakhpati",
    description: "Reach ₹1,00,000 total revenue",
    emoji: "🏦",
    done: (s) => s.stats.revenue >= 100000,
  },
  {
    id: "boss",
    title: "The Boss",
    description: "Hire your first employee",
    emoji: "🤝",
    done: (s) => s.employees.cashier + s.employees.stockManager + s.employees.storeManager >= 1,
  },
  {
    id: "builder",
    title: "Builder",
    description: "Buy 3 upgrades",
    emoji: "🏗️",
    done: (s) => s.stats.upgradesBought >= 3,
  },
  {
    id: "missions-10",
    title: "Go-Getter",
    description: "Complete 10 missions",
    emoji: "🎯",
    done: (s) => s.stats.missionsCompleted >= 10,
  },
  {
    id: "five-star",
    title: "Five-Star Shop",
    description: "Reach a 4.8 shop rating with 50+ customers served",
    emoji: "⭐",
    done: (s) => s.stats.customersServed >= 50 && 1 + s.satisfaction / 25 >= 4.8,
  },
  {
    id: "emperor",
    title: "Shop Emperor",
    description: "Reach level 5",
    emoji: "👑",
    done: (s) => s.level >= 5,
  },
];
