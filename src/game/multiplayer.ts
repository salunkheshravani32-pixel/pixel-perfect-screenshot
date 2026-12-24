/**
 * Multiplayer contract.
 *
 * The screens talk only to `MultiplayerService`. Today the game ships with
 * `offlineMultiplayer`, which knows about the local player and nothing else —
 * it never invents other players. To go online, add a second implementation
 * backed by the cloud database (tables: profiles, friendships, weekly_scores)
 * and return it from `getMultiplayerService()` once sign-in is available.
 */
import { netProfit, ratingOf } from "./engine";
import type { GameState } from "./types";

export interface PlayerProfile {
  id: string;
  name: string;
  avatar: string;
  level: number;
  revenue: number;
  profit: number;
  customers: number;
  rating: number;
  isYou: boolean;
}

export interface Friend {
  profile: PlayerProfile;
  status: "accepted" | "pending";
}

export interface Competition {
  id: string;
  title: string;
  description: string;
  emoji: string;
  metric: keyof Pick<PlayerProfile, "revenue" | "profit" | "customers" | "rating">;
  prize: string;
}

export interface MultiplayerService {
  readonly online: boolean;
  getLeaderboard(you: PlayerProfile): Promise<PlayerProfile[]>;
  getFriends(): Promise<Friend[]>;
  getCompetitions(): Promise<Competition[]>;
}

export const WEEKLY_COMPETITIONS: Competition[] = [
  {
    id: "top-earner",
    title: "Top Earner",
    description: "Highest revenue of the week",
    emoji: "💰",
    metric: "revenue",
    prize: "₹5,000 bonus cash",
  },
  {
    id: "profit-king",
    title: "Profit Champion",
    description: "Biggest net profit of the week",
    emoji: "📈",
    metric: "profit",
    prize: "₹3,000 bonus cash",
  },
  {
    id: "crowd-favourite",
    title: "Crowd Favourite",
    description: "Most customers served this week",
    emoji: "👥",
    metric: "customers",
    prize: "Exclusive shop sign",
  },
  {
    id: "five-star",
    title: "Service Star",
    description: "Best shop rating of the week",
    emoji: "⭐",
    metric: "rating",
    prize: "Gold storefront badge",
  },
];

export const offlineMultiplayer: MultiplayerService = {
  online: false,
  getLeaderboard: async (you) => [you],
  getFriends: async () => [],
  getCompetitions: async () => WEEKLY_COMPETITIONS,
};

export function getMultiplayerService(): MultiplayerService {
  return offlineMultiplayer;
}

export function toProfile(s: GameState): PlayerProfile {
  return {
    id: "local",
    name: s.player.name || "You",
    avatar: s.player.avatar,
    level: s.level,
    revenue: s.stats.revenue,
    profit: netProfit(s),
    customers: s.stats.customersServed,
    rating: ratingOf(s.satisfaction),
    isYou: true,
  };
}
