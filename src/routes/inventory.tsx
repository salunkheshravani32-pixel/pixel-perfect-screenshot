import { createFileRoute } from "@tanstack/react-router";
import { Lock, Minus, Plus, ShoppingCart } from "lucide-react";
import { useState } from "react";
import { Meter, PageHeader, Panel, Pill, ProductImage, type Tone } from "@/components/game/ui";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PRODUCTS } from "@/game/data";
import { isUnlocked, totalStock } from "@/game/engine";
import { rupees } from "@/game/format";
import { useGame } from "@/game/store";
import type { ProductDef, ProductId } from "@/game/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/inventory")({
  head: () => ({
    meta: [
      { title: "Inventory – SHOP EMPIRE" },
      { name: "description", content: "Buy stock for your grocery store and track prices, stock levels and profit per sale." },
      { property: "og:title", content: "Inventory – SHOP EMPIRE" },
      { property: "og:description", content: "Buy stock for your grocery store and track prices, stock levels and profit per sale." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: InventoryPage,
});

type Filter = "all" | "low" | "out";

function status(stock: number): { label: string; tone: Tone } {
  if (stock === 0) return { label: "Out of stock", tone: "destructive" };
  if (stock <= 5) return { label: "Low stock", tone: "warning" };
  return { label: "In stock", tone: "success" };
}

function ProductCard({ def, free }: { def: ProductDef; free: number }) {
  const { state, buyStock } = useGame();
  const [qty, setQty] = useState(10);
  const p = state.products[def.id];
  const unlocked = isUnlocked(state, def.id);
  const st = status(p.stock);
  const total = def.cost * qty;
  const affordable = Math.floor(state.cash / def.cost);
  const max = Math.max(0, Math.min(affordable, free));
  const profit = p.price - def.cost;
  const blocked = !unlocked ? "Locked" : total > state.cash ? "Not enough cash" : qty > free ? "Stock room full" : null;

  return (
    <li className={cn("animate-rise rounded-3xl border bg-card p-4 shadow-card", !unlocked && "bg-muted/50")}>
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3">
        <ProductImage emoji={def.emoji} index={PRODUCTS.indexOf(def)} dim={!unlocked} />
        <div className="min-w-0">
          <h2 className="truncate text-base font-bold leading-tight">{def.name}</h2>
          <p className="text-xs text-muted-foreground">{def.unit}</p>
          <div className="mt-1 font-display text-xl font-bold tabular-nums">
            {p.stock} <span className="text-xs font-medium text-muted-foreground">in stock</span>
          </div>
        </div>
        {unlocked ? (
          <Pill tone={st.tone}>{st.label}</Pill>
        ) : (
          <Pill tone="warning">
            <Lock className="size-3" /> Level {def.unlockLevel}
          </Pill>
        )}
      </div>

      <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-muted px-1 py-2">
          <dt className="text-[11px] text-muted-foreground">Buy price</dt>
          <dd className="text-sm font-bold tabular-nums">{rupees(def.cost)}</dd>
        </div>
        <div className="rounded-xl bg-muted px-1 py-2">
          <dt className="text-[11px] text-muted-foreground">Sell price</dt>
          <dd className="text-sm font-bold tabular-nums">{rupees(p.price)}</dd>
        </div>
        <div className="rounded-xl bg-muted px-1 py-2">
          <dt className="text-[11px] text-muted-foreground">Profit / sale</dt>
          <dd className={cn("text-sm font-bold tabular-nums", profit > 0 ? "text-success" : "text-destructive")}>{rupees(profit)}</dd>
        </div>
      </dl>

      {unlocked ? (
        <>
          <div className="mt-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <Button size="icon-sm" variant="outline" aria-label={`Buy fewer ${def.name}`} disabled={qty <= 1} onClick={() => setQty((q) => Math.max(1, q - 1))}>
                <Minus />
              </Button>
              <span className="w-10 text-center font-display text-lg font-bold tabular-nums" aria-label={`${def.name} quantity`}>
                {qty}
              </span>
              <Button size="icon-sm" variant="outline" aria-label={`Buy more ${def.name}`} onClick={() => setQty((q) => q + 1)}>
                <Plus />
              </Button>
            </div>
            <div className="flex gap-1">
              {[5, 10, 25].map((n) => (
                <Button key={n} size="sm" variant={qty === n ? "secondary" : "ghost"} className="px-2" onClick={() => setQty(n)}>
                  {n}
                </Button>
              ))}
              <Button size="sm" variant="ghost" className="px-2" disabled={max < 1} onClick={() => setQty(max)}>
                Max
              </Button>
            </div>
          </div>
          <Button
            className="mt-2.5 w-full"
            variant="hero"
            disabled={blocked !== null}
            aria-label={`Buy ${qty} ${def.name} for ${rupees(total)}`}
            onClick={() => buyStock(def.id as ProductId, qty)}
          >
            <ShoppingCart />
            {blocked ?? `Buy ${qty} · ${rupees(total)}`}
          </Button>
        </>
      ) : (
        <p className="mt-3 rounded-xl bg-muted p-2.5 text-center text-xs text-muted-foreground">
          Reach level {def.unlockLevel} to stock this product.
        </p>
      )}
    </li>
  );
}

function InventoryPage() {
  const { state, mods } = useGame();
  const [filter, setFilter] = useState<Filter>("all");
  const stock = totalStock(state);
  const free = mods.storageCap - stock;
  const stockValue = PRODUCTS.reduce((sum, p) => sum + state.products[p.id].stock * p.cost, 0);
  const visible = PRODUCTS.filter((def) => {
    const s = state.products[def.id].stock;
    if (filter === "all") return true;
    if (!isUnlocked(state, def.id)) return false;
    return filter === "out" ? s === 0 : s > 0 && s <= 5;
  });

  return (
    <div>
      <PageHeader title="Inventory" subtitle="Buy stock with your cash. You can only sell what you have." />

      <Panel className="mb-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-semibold">Stock room</span>
          <span className="tabular-nums text-muted-foreground">
            {stock}/{mods.storageCap} units · worth {rupees(stockValue)}
          </span>
        </div>
        <Meter className="mt-2" value={(stock / mods.storageCap) * 100} tone={free <= 0 ? "destructive" : "info"} label="Stock room usage" />
      </Panel>

      <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)} className="mb-4">
        <TabsList className="h-10 rounded-xl">
          <TabsTrigger value="all" className="rounded-lg px-4">All</TabsTrigger>
          <TabsTrigger value="low" className="rounded-lg px-4">Low stock</TabsTrigger>
          <TabsTrigger value="out" className="rounded-lg px-4">Out of stock</TabsTrigger>
        </TabsList>
      </Tabs>

      {visible.length === 0 ? (
        <p className="rounded-3xl border bg-card p-8 text-center text-sm text-muted-foreground shadow-card">
          {filter === "low" ? "Nothing is running low right now." : "Nothing is out of stock. Nice work!"}
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((def) => (
            <ProductCard key={def.id} def={def} free={free} />
          ))}
        </ul>
      )}
    </div>
  );
}
