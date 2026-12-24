import { PRODUCTS } from "@/game/data";
import { rupees } from "@/game/format";
import { useGame } from "@/game/store";
import { cn } from "@/lib/utils";

const MOOD = { happy: "😊", ok: "😐", sad: "😞" } as const;

/** Live view of the shop: shelves, customers walking through, and the billing counter. */
export function ShopFloor({ compact = false }: { compact?: boolean }) {
  const { state, mods, salePops } = useGame();
  const listed = PRODUCTS.filter((p) => state.products[p.id].listed);
  const emptySlots = Math.max(0, mods.shelfSlots - listed.length);
  const shopName = state.player.name ? `${state.player.name}'s Store` : "Your Store";
  const counterStaff = state.employees.cashier > 0 ? "🧑‍💼" : state.player.avatar;

  return (
    <div className="overflow-hidden rounded-3xl border-2 border-wood-deep/40 bg-card shadow-card">
      {/* Signboard + awning */}
      <div className="relative bg-hero px-4 py-2.5 text-primary-foreground">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <span aria-hidden className="text-xl">🏪</span>
            <span className="truncate font-display text-lg font-bold">{shopName}</span>
          </div>
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide",
              state.open ? "bg-success text-success-foreground" : "bg-card/25 text-primary-foreground",
            )}
          >
            {state.open ? "Open" : "Closed"}
          </span>
        </div>
      </div>
      <div className="awning h-3 w-full opacity-90" aria-hidden />

      {/* Shelves */}
      <div className="bg-wood/25 p-3">
        <div className={cn("grid gap-2", compact ? "grid-cols-4 sm:grid-cols-6" : "grid-cols-3 sm:grid-cols-4 lg:grid-cols-6")}>
          {listed.map((p) => {
            const ps = state.products[p.id];
            const fill = Math.min(100, (ps.stock / 20) * 100);
            return (
              <div
                key={p.id}
                className="rounded-xl border-b-4 border-wood-deep/60 bg-card px-1.5 pb-1.5 pt-2 text-center"
                title={`${p.name}: ${ps.stock} in stock`}
              >
                <div aria-hidden className={cn("text-2xl leading-none transition", ps.stock === 0 && "opacity-25 grayscale")}>
                  {p.emoji}
                </div>
                {!compact ? <div className="mt-1 truncate text-[11px] font-medium">{p.name}</div> : null}
                <div
                  className={cn(
                    "mt-1 text-[11px] font-bold tabular-nums",
                    ps.stock === 0 ? "text-destructive" : ps.stock <= 5 ? "text-warning-foreground" : "text-muted-foreground",
                  )}
                >
                  {ps.stock === 0 ? "Empty" : `×${ps.stock}`}
                </div>
                <div className="mt-1 h-1 overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn("h-full rounded-full transition-[width] duration-500", ps.stock <= 5 ? "bg-warning" : "bg-success")}
                    style={{ width: `${fill}%` }}
                  />
                </div>
              </div>
            );
          })}
          {Array.from({ length: emptySlots }).map((_, i) => (
            <div
              key={`empty-${i}`}
              className="grid min-h-16 place-items-center rounded-xl border-2 border-dashed border-wood-deep/40 text-[11px] text-muted-foreground"
            >
              Free shelf
            </div>
          ))}
        </div>
      </div>

      {/* Floor */}
      <div className={cn("floor-tiles relative overflow-hidden", compact ? "h-24" : "h-32 sm:h-36")}>
        {state.upgrades.decor >= 1 ? <span aria-hidden className="absolute left-[4%] top-1 text-xl">🪴</span> : null}
        {state.upgrades.decor >= 2 ? <span aria-hidden className="absolute left-[40%] top-0 text-lg">🏮</span> : null}
        {state.upgrades.decor >= 3 ? <span aria-hidden className="absolute left-[62%] top-0 text-lg">✨</span> : null}

        <span aria-hidden className="absolute bottom-2 left-1 text-2xl">🚪</span>

        {/* Counter */}
        <div className="absolute bottom-2 right-2 flex flex-col items-center">
          <span aria-hidden className="text-2xl leading-none">{counterStaff}</span>
          <div className="mt-0.5 rounded-lg border-b-4 border-wood-deep bg-wood px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-coin-foreground">
            Billing
          </div>
          {salePops.map((pop) => (
            <span
              key={pop.id}
              className="pointer-events-none absolute -top-5 right-0 animate-float-up whitespace-nowrap rounded-full bg-success px-2 py-0.5 text-xs font-bold text-success-foreground"
            >
              +{rupees(pop.amount)}
            </span>
          ))}
        </div>

        {/* Customers */}
        {state.customers.map((c) => {
          const left = c.stage === "browsing" ? 12 + c.spot * 46 : c.stage === "checkout" ? 68 : -6;
          return (
            <div
              key={c.id}
              className={cn(
                "absolute bottom-3 transition-[left,opacity] duration-700 ease-in-out",
                c.stage === "leaving" && "opacity-0 delay-300",
              )}
              style={{ left: `${left}%` }}
            >
              <div className="animate-walk-in">
                <div className={cn("relative text-3xl leading-none", c.stage !== "leaving" && "animate-bob")}>
                  <span aria-hidden>{c.avatar}</span>
                  {c.stage === "checkout" ? <span aria-hidden className="absolute -right-3 -top-1 text-base">🧺</span> : null}
                  {c.mood ? <span aria-hidden className="absolute -right-3 -top-2 animate-pop-in text-base">{MOOD[c.mood]}</span> : null}
                </div>
              </div>
            </div>
          );
        })}

        {!state.open ? (
          <div className="absolute inset-0 grid place-items-center bg-foreground/35 backdrop-blur-[1px]">
            <span className="rounded-full bg-card px-4 py-1.5 text-sm font-bold shadow-card">Shop is closed</span>
          </div>
        ) : state.customers.length === 0 ? (
          <div className="absolute inset-x-0 top-3 text-center text-xs text-muted-foreground">Waiting for customers…</div>
        ) : null}
      </div>
    </div>
  );
}
