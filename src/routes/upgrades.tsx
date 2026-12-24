import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Check, HeartHandshake, LayoutGrid, Lock, Maximize2, Sparkles, Warehouse, Zap, type LucideIcon } from "lucide-react";
import { PageHeader, Panel, Pill } from "@/components/game/ui";
import { Button } from "@/components/ui/button";
import { BASE_CHECKOUT_MS, BASE_FLOOR, BASE_SHELF_SLOTS, BASE_STORAGE, UPGRADES } from "@/game/data";
import { rupees } from "@/game/format";
import { useGame } from "@/game/store";
import type { UpgradeId } from "@/game/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/upgrades")({
  head: () => ({
    meta: [
      { title: "Upgrades – SHOP EMPIRE" },
      { name: "description", content: "Expand your shop with more space, shelves, faster checkout and better service." },
      { property: "og:title", content: "Upgrades – SHOP EMPIRE" },
      { property: "og:description", content: "Expand your shop with more space, shelves, faster checkout and better service." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: UpgradesPage,
});

const ICONS: Record<UpgradeId, LucideIcon> = {
  biggerShop: Maximize2,
  shelves: LayoutGrid,
  checkout: Zap,
  decor: Sparkles,
  storage: Warehouse,
  service: HeartHandshake,
};

/** What the upgrade gives at a given level, in the player's terms. */
function effect(id: UpgradeId, level: number): string {
  switch (id) {
    case "biggerShop":
      return `${BASE_FLOOR + 2 * level} customers inside, +${level * 10}% visitors`;
    case "shelves":
      return `${BASE_SHELF_SLOTS + 2 * level} product shelves`;
    case "checkout":
      return `${(BASE_CHECKOUT_MS / (1 + 0.25 * level) / 1000).toFixed(1)}s base checkout`;
    case "decor":
      return `+${level * 12}% visitors, +${level * 4} happiness`;
    case "storage":
      return `${BASE_STORAGE + 80 * level} units of stock`;
    case "service":
      return `+${level * 6} customer happiness`;
  }
}

function UpgradesPage() {
  const { state, buyUpgrade } = useGame();
  return (
    <div>
      <PageHeader title="Upgrades" subtitle="Invest your profits. Every upgrade changes how the shop runs." />
      <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {UPGRADES.map((u) => {
          const level = state.upgrades[u.id];
          const max = u.costs.length;
          const cost = u.costs[level];
          const need = u.requiresLevel[level] ?? 1;
          const Icon = ICONS[u.id];
          const maxed = cost === undefined;
          const locked = !maxed && state.level < need;
          return (
            <li key={u.id}>
              <Panel className="flex h-full flex-col">
                <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
                  <span className="grid size-12 place-items-center rounded-2xl bg-hero text-primary-foreground">
                    <Icon className="size-6" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="truncate text-lg font-bold leading-tight">{u.name}</h2>
                    <div className="mt-1 flex gap-1" aria-label={`Level ${level} of ${max}`}>
                      {Array.from({ length: max }).map((_, i) => (
                        <span key={i} className={cn("h-1.5 w-5 rounded-full", i < level ? "bg-coin-deep" : "bg-muted")} />
                      ))}
                    </div>
                  </div>
                  <Pill tone={maxed ? "success" : "primary"}>{maxed ? "Max" : `Lv ${level}`}</Pill>
                </div>
                <p className="mt-3 text-sm text-muted-foreground">{u.description}</p>

                <div className="mt-3 rounded-2xl bg-muted p-3 text-sm">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Effect</div>
                  <div className="mt-1 font-semibold">{effect(u.id, level)}</div>
                  {!maxed ? (
                    <div className="mt-1 flex items-start gap-1.5 font-semibold text-success">
                      <ArrowRight className="mt-0.5 size-4 shrink-0" />
                      <span>{effect(u.id, level + 1)}</span>
                    </div>
                  ) : null}
                </div>

                <div className="mt-auto pt-3">
                  {maxed ? (
                    <div className="flex h-9 items-center justify-center gap-1.5 rounded-xl bg-success/15 text-sm font-semibold text-success">
                      <Check className="size-4" /> Fully upgraded
                    </div>
                  ) : (
                    <Button
                      className="w-full"
                      variant="coin"
                      disabled={locked || state.cash < cost}
                      aria-label={`Upgrade ${u.name}`}
                      onClick={() => buyUpgrade(u.id)}
                    >
                      {locked ? <Lock /> : null}
                      {locked ? `Unlocks at level ${need}` : state.cash < cost ? `Need ${rupees(cost)}` : `Upgrade · ${rupees(cost)}`}
                    </Button>
                  )}
                </div>
              </Panel>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
