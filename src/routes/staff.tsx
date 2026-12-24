import { createFileRoute } from "@tanstack/react-router";
import { Lock, UserMinus, UserPlus } from "lucide-react";
import { PageHeader, Panel, Pill, StatCard } from "@/components/game/ui";
import { Button } from "@/components/ui/button";
import { DAY_LENGTH_MS, EMPLOYEES } from "@/game/data";
import { dailySalaries } from "@/game/engine";
import { clock, rupees } from "@/game/format";
import { useGame } from "@/game/store";
import type { EmployeeId, GameState } from "@/game/types";
import { CalendarClock, Users, Wallet } from "lucide-react";

export const Route = createFileRoute("/staff")({
  head: () => ({
    meta: [
      { title: "Staff – SHOP EMPIRE" },
      { name: "description", content: "Hire cashiers, a stock manager and a store manager to run your shop faster." },
      { property: "og:title", content: "Staff – SHOP EMPIRE" },
      { property: "og:description", content: "Hire cashiers, a stock manager and a store manager to run your shop faster." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: StaffPage,
});

function productivity(id: EmployeeId, s: GameState, checkoutMs: number): { label: string; value: string }[] {
  const n = s.employees[id];
  switch (id) {
    case "cashier":
      return [
        { label: "Checkout boost", value: `+${n * 20}%` },
        { label: "Checkout time", value: `${(checkoutMs / 1000).toFixed(1)}s` },
      ];
    case "stockManager":
      return [
        { label: "Refills when below", value: n === 0 ? "—" : `${n >= 2 ? 8 : 4} units` },
        { label: "Refill size", value: n === 0 ? "—" : `${n >= 2 ? 15 : 10} units` },
      ];
    case "storeManager":
      return [
        { label: "Customer happiness", value: `+${n * 8}` },
        { label: "Bigger baskets", value: n > 0 ? "Active" : "—" },
      ];
  }
}

function StaffPage() {
  const { state, mods, hire, fire } = useGame();
  const payroll = dailySalaries(state);
  const headcount = EMPLOYEES.reduce((n, e) => n + state.employees[e.id], 0);

  return (
    <div>
      <PageHeader title="Staff" subtitle="Hire a team. Salaries are paid at the end of every day." />

      <div className="mb-4 grid grid-cols-3 gap-3">
        <StatCard icon={Users} label="Team size" value={String(headcount)} tone="primary" />
        <StatCard icon={Wallet} label="Daily salaries" value={rupees(payroll)} tone="coin" />
        <StatCard icon={CalendarClock} label="Next payday" value={clock(DAY_LENGTH_MS - state.dayElapsedMs)} hint="Shop open time" tone="info" />
      </div>

      <ul className="grid gap-3 lg:grid-cols-3">
        {EMPLOYEES.map((e) => {
          const count = state.employees[e.id];
          const locked = state.level < e.unlockLevel;
          const full = count >= e.max;
          return (
            <li key={e.id}>
              <Panel className="h-full">
                <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
                  <span aria-hidden className="grid size-14 place-items-center rounded-2xl bg-accent text-3xl">
                    {e.emoji}
                  </span>
                  <div className="min-w-0">
                    <h2 className="truncate text-lg font-bold leading-tight">{e.name}</h2>
                    <p className="truncate text-xs text-muted-foreground">{e.role}</p>
                  </div>
                  <Pill tone={count > 0 ? "success" : "primary"}>
                    {count}/{e.max} hired
                  </Pill>
                </div>
                <p className="mt-3 text-sm text-muted-foreground">{e.perk}</p>

                <dl className="mt-3 grid grid-cols-2 gap-2 text-center">
                  <div className="rounded-xl bg-muted px-1 py-2">
                    <dt className="text-[11px] text-muted-foreground">Hiring cost</dt>
                    <dd className="text-sm font-bold tabular-nums">{rupees(e.hireCost)}</dd>
                  </div>
                  <div className="rounded-xl bg-muted px-1 py-2">
                    <dt className="text-[11px] text-muted-foreground">Salary / day</dt>
                    <dd className="text-sm font-bold tabular-nums">{rupees(e.salary)}</dd>
                  </div>
                  {productivity(e.id, state, mods.checkoutMs).map((row) => (
                    <div key={row.label} className="rounded-xl bg-accent px-1 py-2">
                      <dt className="text-[11px] text-muted-foreground">{row.label}</dt>
                      <dd className="text-sm font-bold tabular-nums text-accent-foreground">{row.value}</dd>
                    </div>
                  ))}
                </dl>

                <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                  <Button
                    variant="hero"
                    disabled={locked || full || state.cash < e.hireCost}
                    aria-label={`Hire ${e.name}`}
                    onClick={() => hire(e.id)}
                  >
                    {locked ? <Lock /> : <UserPlus />}
                    {locked ? `Unlocks at level ${e.unlockLevel}` : full ? "Team full" : `Hire · ${rupees(e.hireCost)}`}
                  </Button>
                  <Button variant="outline" disabled={count === 0} aria-label={`Let ${e.name} go`} onClick={() => fire(e.id)}>
                    <UserMinus />
                  </Button>
                </div>
              </Panel>
            </li>
          );
        })}
      </ul>

      <p className="mt-4 rounded-2xl bg-muted p-3 text-xs text-muted-foreground">
        If you cannot cover salaries at the end of a day, the most expensive staff members quit first.
      </p>
    </div>
  );
}
