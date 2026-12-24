import { createFileRoute } from "@tanstack/react-router";
import { Check, Lock, Map as MapIcon, Target } from "lucide-react";
import { MissionList } from "@/components/game/MissionList";
import { Meter, PageHeader, Panel, PanelTitle, Pill } from "@/components/game/ui";
import { DAY_LENGTH_MS, EMPLOYEES, LEVEL_REWARD, LEVEL_TITLES, LEVEL_XP, PRODUCTS, UPGRADES, XP_PER_CUSTOMER, XP_PER_ITEM } from "@/game/data";
import { levelProgress } from "@/game/engine";
import { clock, rupees } from "@/game/format";
import { useGame } from "@/game/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/missions")({
  head: () => ({
    meta: [
      { title: "Missions & Levels – SHOP EMPIRE" },
      { name: "description", content: "Complete daily missions, earn XP and unlock new products and upgrades across five levels." },
      { property: "og:title", content: "Missions & Levels – SHOP EMPIRE" },
      { property: "og:description", content: "Complete daily missions, earn XP and unlock new products and upgrades across five levels." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MissionsPage,
});

function unlocksAt(level: number): string[] {
  const out: string[] = [];
  for (const p of PRODUCTS) if (p.unlockLevel === level) out.push(`${p.emoji} ${p.name}`);
  for (const e of EMPLOYEES) if (e.unlockLevel === level) out.push(`${e.emoji} ${e.name}`);
  for (const u of UPGRADES) {
    u.requiresLevel.forEach((need, i) => {
      if (need === level && level > 1) out.push(`${u.name} ${i + 1}`);
    });
  }
  return out;
}

function MissionsPage() {
  const { state } = useGame();
  const lp = levelProgress(state);
  return (
    <div>
      <PageHeader
        title="Missions & levels"
        subtitle="Finish missions before the day ends to earn cash and XP."
        action={<Pill tone="info">New missions in {clock(DAY_LENGTH_MS - state.dayElapsedMs)}</Pill>}
      />
      <div className="grid gap-4 sm:gap-5 lg:grid-cols-2">
        <div className="grid content-start gap-4 sm:gap-5">
          <Panel>
            <PanelTitle icon={Target} title={`Day ${state.day} missions`} />
            <MissionList />
            <p className="mt-3 text-xs text-muted-foreground">
              The day clock runs while your shop is open. Finished missions you forget to claim are paid out when the day ends.
            </p>
          </Panel>
          <Panel>
            <PanelTitle title="How you earn XP" />
            <ul className="grid gap-2 text-sm">
              <li className="flex justify-between rounded-xl bg-muted px-3 py-2">
                <span>Each item sold</span>
                <span className="font-bold">+{XP_PER_ITEM} XP</span>
              </li>
              <li className="flex justify-between rounded-xl bg-muted px-3 py-2">
                <span>Each customer served</span>
                <span className="font-bold">+{XP_PER_CUSTOMER} XP</span>
              </li>
              <li className="flex justify-between rounded-xl bg-muted px-3 py-2">
                <span>Each mission completed</span>
                <span className="font-bold">Bonus XP</span>
              </li>
            </ul>
          </Panel>
        </div>

        <Panel>
          <PanelTitle icon={MapIcon} title="Level roadmap" />
          <div className="mb-4 rounded-2xl bg-accent p-3">
            <div className="flex items-center justify-between text-sm font-semibold text-accent-foreground">
              <span>
                Level {state.level} · {LEVEL_TITLES[state.level - 1]}
              </span>
              <span className="tabular-nums">{lp.max ? "MAX" : `${lp.current}/${lp.needed} XP`}</span>
            </div>
            <Meter className="mt-2 bg-card" value={lp.pct} tone="coin" label="Level progress" />
          </div>
          <ol className="grid gap-2.5">
            {LEVEL_TITLES.map((title, i) => {
              const level = i + 1;
              const reached = state.level >= level;
              const current = state.level === level;
              const unlocks = unlocksAt(level);
              return (
                <li
                  key={title}
                  className={cn("rounded-2xl border p-3", current ? "border-primary bg-primary/6" : reached ? "bg-success/8" : "bg-card")}
                >
                  <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
                    <span
                      className={cn(
                        "grid size-9 place-items-center rounded-xl font-display text-base font-bold",
                        reached ? "bg-hero text-primary-foreground" : "bg-muted text-muted-foreground",
                      )}
                    >
                      {reached && !current ? <Check className="size-4" /> : level}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold">{title}</div>
                      <div className="text-xs text-muted-foreground">
                        {level === 1 ? "Where every empire starts" : `${LEVEL_XP[i]?.toLocaleString("en-IN")} XP · reward ${rupees(LEVEL_REWARD[i] ?? 0)}`}
                      </div>
                    </div>
                    {current ? <Pill tone="primary">You are here</Pill> : reached ? null : <Lock className="size-4 text-muted-foreground" />}
                  </div>
                  {unlocks.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {(level === 1 ? ["🛒 10 starter products", ...unlocks.filter((u) => u.includes("Cashier"))] : unlocks).map((u) => (
                        <span key={u} className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium">
                          {u}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ol>
        </Panel>
      </div>
    </div>
  );
}
