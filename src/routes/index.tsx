import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Activity as ActivityIcon,
  ArrowRight,
  BarChart3,
  Coins,
  ShoppingBag,
  Star,
  Store,
  Target,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { MissionList } from "@/components/game/MissionList";
import { OpenToggle } from "@/components/game/OpenToggle";
import { ShopFloor } from "@/components/game/ShopFloor";
import { Panel, PanelTitle, Stars, StatCard } from "@/components/game/ui";
import { Button } from "@/components/ui/button";
import { LEVEL_TITLES } from "@/game/data";
import { levelProgress, netProfit, totalStock } from "@/game/engine";
import { compact, rupees } from "@/game/format";
import { useGame } from "@/game/store";
import type { ActivityKind } from "@/game/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard – SHOP EMPIRE" },
      { name: "description", content: "Your grocery empire at a glance: cash, profit, customers, rating and daily missions." },
      { property: "og:title", content: "Dashboard – SHOP EMPIRE" },
      { property: "og:description", content: "Your grocery empire at a glance: cash, profit, customers, rating and daily missions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

const KIND_EMOJI: Record<ActivityKind, string> = {
  sale: "🛒",
  purchase: "📦",
  upgrade: "🏗️",
  staff: "🤝",
  mission: "🎯",
  level: "🎉",
  salary: "💸",
  info: "📣",
};

function Dashboard() {
  const { state, mods } = useGame();
  const lp = levelProgress(state);
  const profit = netProfit(state);
  const needsStock = totalStock(state) === 0;
  const maxRevenue = Math.max(1, state.today.revenue, ...state.history.map((d) => d.revenue));
  const bars = [...state.history, { day: state.day, revenue: state.today.revenue, profit: state.today.profit, customers: state.today.customers }];

  return (
    <div className="grid gap-4 sm:gap-5">
      {/* Player card */}
      <section className="animate-rise overflow-hidden rounded-3xl bg-hero p-4 text-primary-foreground shadow-pop sm:p-6">
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
          <span aria-hidden className="grid size-16 place-items-center rounded-2xl bg-card/20 text-4xl sm:size-20 sm:text-5xl">
            {state.player.avatar}
          </span>
          <div className="min-w-0">
            <p className="text-sm opacity-85">Welcome back,</p>
            <h1 className="truncate text-2xl font-extrabold leading-tight sm:text-3xl">{state.player.name}</h1>
            <p className="truncate text-sm opacity-90">
              Level {state.level} · {LEVEL_TITLES[state.level - 1]}
            </p>
          </div>
        </div>
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
            <span>{lp.max ? "Max level reached" : `XP to level ${state.level + 1}`}</span>
            <span className="tabular-nums">{lp.max ? `${compact(state.xp)} XP` : `${lp.current} / ${lp.needed}`}</span>
          </div>
          <div
            role="progressbar"
            aria-label="XP progress"
            aria-valuenow={Math.round(lp.pct)}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-3 overflow-hidden rounded-full bg-card/25"
          >
            <div className="h-full rounded-full bg-coin-gradient transition-[width] duration-500" style={{ width: `${lp.pct}%` }} />
          </div>
        </div>
      </section>

      {needsStock ? (
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-coin-deep/40 bg-coin/20 p-3.5">
          <p className="text-sm font-medium text-coin-foreground">
            Your shelves are empty. Buy some stock, then open the shop to welcome customers.
          </p>
          <Button asChild variant="coin" size="sm">
            <Link to="/inventory">Buy stock</Link>
          </Button>
        </div>
      ) : null}

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatCard icon={Wallet} label="Cash" value={rupees(state.cash)} tone="coin" />
        <StatCard icon={Coins} label="Total revenue" value={rupees(state.stats.revenue)} hint={`Today ${rupees(state.today.revenue)}`} tone="info" />
        <StatCard
          icon={TrendingUp}
          label="Total profit"
          value={rupees(profit)}
          hint={`Today ${rupees(state.today.profit)}`}
          tone={profit < 0 ? "destructive" : "success"}
        />
        <StatCard icon={Users} label="Customers" value={compact(state.stats.customersServed)} hint={`Today ${state.today.customers}`} tone="primary" />
        <StatCard icon={Star} label="Shop rating" value={mods.rating.toFixed(1)} hint={`${Math.round(state.satisfaction)}% satisfied`} tone="warning" />
        <StatCard icon={ShoppingBag} label="Items sold" value={compact(state.stats.itemsSold)} hint={`Today ${state.today.itemsSold}`} tone="primary" />
      </div>

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="grid content-start gap-4 sm:gap-5">
          <Panel>
            <PanelTitle
              icon={Store}
              title="Shop overview"
              action={
                <Button asChild variant="ghost" size="sm">
                  <Link to="/shop">
                    Manage <ArrowRight />
                  </Link>
                </Button>
              }
            />
            <ShopFloor compact />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm">
                <Stars rating={mods.rating} />
                <span className="font-semibold tabular-nums">{mods.rating.toFixed(1)}</span>
                <span className="text-muted-foreground">
                  · {totalStock(state)}/{mods.storageCap} units in stock
                </span>
              </div>
              <OpenToggle size="sm" />
            </div>
          </Panel>

          <Panel>
            <PanelTitle icon={BarChart3} title="Daily revenue" />
            <div className="flex h-32 items-end gap-2" role="img" aria-label="Revenue for recent days">
              {bars.map((d, i) => {
                const today = i === bars.length - 1;
                return (
                  <div key={d.day} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                    <span className="truncate text-[10px] font-semibold tabular-nums text-muted-foreground">
                      {d.revenue > 0 ? rupees(d.revenue) : ""}
                    </span>
                    <div className="flex h-20 w-full items-end">
                      <div
                        className={cn("w-full rounded-t-lg transition-[height] duration-500", today ? "bg-hero" : "bg-primary/25")}
                        style={{ height: `${Math.max(3, (d.revenue / maxRevenue) * 100)}%` }}
                      />
                    </div>
                    <span className={cn("text-[11px]", today ? "font-bold text-primary" : "text-muted-foreground")}>
                      {today ? "Today" : `Day ${d.day}`}
                    </span>
                  </div>
                );
              })}
            </div>
          </Panel>
        </div>

        <div className="grid content-start gap-4 sm:gap-5">
          <Panel>
            <PanelTitle
              icon={Target}
              title="Daily missions"
              action={
                <Button asChild variant="ghost" size="sm">
                  <Link to="/missions">
                    All <ArrowRight />
                  </Link>
                </Button>
              }
            />
            <MissionList />
          </Panel>

          <Panel>
            <PanelTitle icon={ActivityIcon} title="Recent activity" />
            {state.activity.length === 0 ? (
              <p className="rounded-2xl bg-muted p-4 text-center text-sm text-muted-foreground">
                Nothing yet. Your sales, purchases and upgrades will show up here.
              </p>
            ) : (
              <ul className="grid gap-1">
                {state.activity.slice(0, 8).map((a) => (
                  <li key={a.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2.5 rounded-xl px-1 py-1.5">
                    <span aria-hidden className="grid size-8 place-items-center rounded-lg bg-muted text-base">
                      {KIND_EMOJI[a.kind]}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">{a.text}</div>
                      <div className="text-[11px] text-muted-foreground">Day {a.day}</div>
                    </div>
                    {a.amount !== 0 ? (
                      <span className={cn("text-sm font-bold tabular-nums", a.amount > 0 ? "text-success" : "text-destructive")}>
                        {a.amount > 0 ? "+" : ""}
                        {rupees(a.amount)}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
