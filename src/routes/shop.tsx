import { createFileRoute, Link } from "@tanstack/react-router";
import { Clock, Lock, Minus, PackagePlus, Plus, Smile, Timer, Trash2, Users, Warehouse } from "lucide-react";
import { useEffect, useState } from "react";
import { OpenToggle } from "@/components/game/OpenToggle";
import { ShopFloor } from "@/components/game/ShopFloor";
import { Meter, PageHeader, Panel, PanelTitle, Pill, ProductImage, Stars, StatCard } from "@/components/game/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PRODUCTS, UPGRADE_MAP } from "@/game/data";
import { isUnlocked, listedCount, totalStock } from "@/game/engine";
import { rupees } from "@/game/format";
import { useGame } from "@/game/store";
import type { ProductDef } from "@/game/types";

export const Route = createFileRoute("/shop")({
  head: () => ({
    meta: [
      { title: "Shop – SHOP EMPIRE" },
      { name: "description", content: "Run your grocery store: arrange shelves, set prices and watch customers shop live." },
      { property: "og:title", content: "Shop – SHOP EMPIRE" },
      { property: "og:description", content: "Run your grocery store: arrange shelves, set prices and watch customers shop live." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ShopPage,
});

function PriceEditor({ def }: { def: ProductDef }) {
  const { state, setPrice } = useGame();
  const price = state.products[def.id].price;
  const [draft, setDraft] = useState(String(price));
  useEffect(() => setDraft(String(price)), [price]);
  const commit = () => {
    const n = Number(draft);
    if (draft.trim() === "" || !Number.isFinite(n)) setDraft(String(price));
    else setPrice(def.id, n);
  };
  return (
    <div className="flex items-center gap-1">
      <Button size="icon-sm" variant="outline" aria-label={`Lower ${def.name} price`} onClick={() => setPrice(def.id, price - 1)}>
        <Minus />
      </Button>
      <div className="relative">
        <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">₹</span>
        <Input
          inputMode="numeric"
          aria-label={`${def.name} selling price`}
          value={draft}
          onChange={(e) => setDraft(e.target.value.replace(/[^0-9]/g, ""))}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
          className="h-8 w-20 rounded-lg pl-5 text-center font-semibold tabular-nums"
        />
      </div>
      <Button size="icon-sm" variant="outline" aria-label={`Raise ${def.name} price`} onClick={() => setPrice(def.id, price + 1)}>
        <Plus />
      </Button>
    </div>
  );
}

function ShopPage() {
  const { state, mods, setListed, buyUpgrade } = useGame();
  const listed = PRODUCTS.filter((p) => state.products[p.id].listed);
  const unlisted = PRODUCTS.filter((p) => !state.products[p.id].listed);
  const inside = state.customers.filter((c) => c.stage !== "leaving").length;
  const used = listedCount(state);
  const stock = totalStock(state);
  const storageLevel = state.upgrades.storage;
  const storageDef = UPGRADE_MAP.storage;
  const storageCost = storageDef.costs[storageLevel];
  const storageNeed = storageDef.requiresLevel[storageLevel] ?? 1;

  return (
    <div>
      <PageHeader title="Your shop" subtitle="Arrange shelves, set prices and watch customers shop." action={<OpenToggle />} />

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="grid content-start gap-4 sm:gap-5">
          <ShopFloor />

          <Panel>
            <PanelTitle
              title="On the shelves"
              action={
                <Pill tone={used >= mods.shelfSlots ? "warning" : "primary"}>
                  {used}/{mods.shelfSlots} shelves used
                </Pill>
              }
            />
            {listed.length === 0 ? (
              <p className="rounded-2xl bg-muted p-4 text-center text-sm text-muted-foreground">
                No products on the shelves. Add some from the list below.
              </p>
            ) : (
              <ul className="grid gap-2.5">
                {listed.map((def) => {
                  const p = state.products[def.id];
                  const margin = p.price - def.cost;
                  const pct = Math.round((margin / def.cost) * 100);
                  const vsMarket = p.price / def.market;
                  return (
                    <li key={def.id} className="rounded-2xl border p-3">
                      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
                        <ProductImage emoji={def.emoji} index={PRODUCTS.indexOf(def)} size="sm" dim={p.stock === 0} />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold">{def.name}</div>
                          <div className="truncate text-xs text-muted-foreground">
                            {p.stock === 0 ? "Out of stock" : `${p.stock} in stock`} · {p.soldToday} sold today
                          </div>
                        </div>
                        <Button
                          size="icon-sm"
                          variant="ghost"
                          aria-label={`Remove ${def.name} from shelves`}
                          onClick={() => setListed(def.id, false)}
                        >
                          <Trash2 className="text-destructive" />
                        </Button>
                      </div>
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                        <PriceEditor def={def} />
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Pill tone="info">Cost {rupees(def.cost)}</Pill>
                          <Pill tone={margin > 0 ? "success" : "destructive"}>
                            {margin >= 0 ? "+" : ""}
                            {rupees(margin)} ({pct}%)
                          </Pill>
                          {vsMarket > 1.15 ? <Pill tone="warning">Pricey</Pill> : vsMarket < 0.9 ? <Pill tone="coin">Bargain</Pill> : null}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="mt-3 text-xs text-muted-foreground">
              Customers buy more often when prices are near the usual market price, and walk out when items are pricey or sold out.
            </p>
          </Panel>

          <Panel>
            <PanelTitle icon={PackagePlus} title="Add products" />
            {unlisted.length === 0 ? (
              <p className="rounded-2xl bg-muted p-4 text-center text-sm text-muted-foreground">Every product is on your shelves.</p>
            ) : (
              <ul className="grid gap-2 sm:grid-cols-2">
                {unlisted.map((def) => {
                  const unlocked = isUnlocked(state, def.id);
                  return (
                    <li key={def.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border p-2.5">
                      <ProductImage emoji={def.emoji} index={PRODUCTS.indexOf(def)} size="sm" dim={!unlocked} />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold">{def.name}</div>
                        <div className="truncate text-xs text-muted-foreground">
                          Cost {rupees(def.cost)} · sells ~{rupees(def.market)}
                        </div>
                      </div>
                      {unlocked ? (
                        <Button size="sm" variant="secondary" aria-label={`Add ${def.name} to shelves`} onClick={() => setListed(def.id, true)}>
                          <Plus /> Add
                        </Button>
                      ) : (
                        <Pill tone="warning">
                          <Lock className="size-3" /> Lv {def.unlockLevel}
                        </Pill>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </div>

        <div className="grid content-start gap-4 sm:gap-5">
          <div className="grid grid-cols-2 gap-3">
            <StatCard icon={Users} label="Customers inside" value={`${inside}/${mods.floorCap}`} hint="Shop floor space" tone="primary" />
            <StatCard icon={Clock} label="New customer" value={`~${(mods.arrivalMs / 1000).toFixed(1)}s`} hint="Average wait" tone="info" />
            <StatCard icon={Timer} label="Checkout time" value={`${(mods.checkoutMs / 1000).toFixed(1)}s`} hint={`${Math.round(mods.checkoutSpeed * 100)}% speed`} tone="coin" />
            <StatCard icon={Users} label="Walked away" value={String(state.stats.customersLost)} hint="All time" tone="destructive" />
          </div>

          <Panel>
            <PanelTitle icon={Smile} title="Customer satisfaction" />
            <div className="flex items-center justify-between gap-3">
              <div className="font-display text-3xl font-bold tabular-nums">{Math.round(state.satisfaction)}%</div>
              <div className="text-right">
                <Stars rating={mods.rating} />
                <div className="text-xs text-muted-foreground">{mods.rating.toFixed(1)} shop rating</div>
              </div>
            </div>
            <Meter
              className="mt-3"
              value={state.satisfaction}
              tone={state.satisfaction >= 70 ? "success" : state.satisfaction >= 45 ? "warning" : "destructive"}
              label="Customer satisfaction"
            />
            <p className="mt-2.5 text-xs text-muted-foreground">A higher rating brings customers in faster.</p>
          </Panel>

          <Panel>
            <PanelTitle title="Today's sales" />
            <dl className="grid grid-cols-3 gap-2 text-center">
              {[
                ["Revenue", rupees(state.today.revenue)],
                ["Profit", rupees(state.today.profit)],
                ["Items", String(state.today.itemsSold)],
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl bg-muted p-2.5">
                  <dt className="text-[11px] text-muted-foreground">{label}</dt>
                  <dd className="font-display text-lg font-bold tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          </Panel>

          <Panel>
            <PanelTitle icon={Warehouse} title="Shop capacity" />
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Stock room</span>
              <span className="font-semibold tabular-nums">
                {stock}/{mods.storageCap} units
              </span>
            </div>
            <Meter className="mt-1.5" value={(stock / mods.storageCap) * 100} tone={stock >= mods.storageCap ? "destructive" : "info"} label="Stock room usage" />
            {storageCost === undefined ? (
              <p className="mt-3 text-sm font-medium text-success">Stock room is fully upgraded.</p>
            ) : (
              <Button
                className="mt-3 w-full"
                variant="coin"
                disabled={state.level < storageNeed || state.cash < storageCost}
                onClick={() => buyUpgrade("storage")}
              >
                {state.level < storageNeed ? `Unlocks at level ${storageNeed}` : `Add 80 units · ${rupees(storageCost)}`}
              </Button>
            )}
            <Button asChild variant="ghost" size="sm" className="mt-1 w-full">
              <Link to="/upgrades">See all upgrades</Link>
            </Button>
          </Panel>
        </div>
      </div>
    </div>
  );
}
