import { createFileRoute } from "@tanstack/react-router";
import { Award, BarChart3, Bell, Pencil, RotateCcw, Settings, Volume2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Meter, PageHeader, Panel, PanelTitle, Pill } from "@/components/game/ui";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ACHIEVEMENTS, LEVEL_TITLES, PLAYER_AVATARS } from "@/game/data";
import { levelProgress, netProfit } from "@/game/engine";
import { compact, rupees } from "@/game/format";
import { playSound } from "@/game/sound";
import { useGame } from "@/game/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Profile & Settings – SHOP EMPIRE" },
      { name: "description", content: "Your SHOP EMPIRE player profile, achievements, game statistics and settings." },
      { property: "og:title", content: "Profile & Settings – SHOP EMPIRE" },
      { property: "og:description", content: "Your SHOP EMPIRE player profile, achievements, game statistics and settings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { state, mods, updatePlayer, updateSettings, resetGame } = useGame();
  const [name, setName] = useState(state.player.name);
  const lp = levelProgress(state);
  const s = state.stats;
  const stats: [string, string][] = [
    ["Days in business", String(state.day)],
    ["Total revenue", rupees(s.revenue)],
    ["Cost of goods sold", rupees(s.cogs)],
    ["Salaries paid", rupees(s.salaries)],
    ["Net profit", rupees(netProfit(state))],
    ["Customers served", compact(s.customersServed)],
    ["Customers who walked away", compact(s.customersLost)],
    ["Items sold", compact(s.itemsSold)],
    ["Units purchased", compact(s.unitsPurchased)],
    ["Missions completed", compact(s.missionsCompleted)],
    ["Rewards earned", rupees(s.rewardsEarned)],
    ["Spent on upgrades", rupees(s.spentOnUpgrades)],
    ["Spent on hiring", rupees(s.spentOnStaff)],
    ["Shop rating", `${mods.rating.toFixed(1)} / 5`],
  ];

  return (
    <div>
      <PageHeader title="Profile & settings" subtitle="Your shop owner card, achievements and game options." />

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-2">
        <div className="grid content-start gap-4 sm:gap-5">
          <Panel>
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
              <span aria-hidden className="grid size-20 place-items-center rounded-3xl bg-hero text-5xl shadow-pop">
                {state.player.avatar}
              </span>
              <div className="min-w-0">
                <h2 className="truncate text-2xl font-extrabold leading-tight">{state.player.name}</h2>
                <p className="truncate text-sm text-muted-foreground">
                  Level {state.level} · {LEVEL_TITLES[state.level - 1]}
                </p>
                <Meter className="mt-2" value={lp.pct} tone="coin" label="XP progress" />
                <p className="mt-1 text-xs text-muted-foreground">
                  {lp.max ? `${compact(state.xp)} XP · max level` : `${lp.current} / ${lp.needed} XP to level ${state.level + 1}`}
                </p>
              </div>
            </div>

            <form
              className="mt-4 grid gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (updatePlayer({ name })) toast.success("Name updated");
              }}
            >
              <Label htmlFor="username">Username</Label>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                <Input id="username" value={name} maxLength={20} onChange={(e) => setName(e.target.value)} className="h-10 rounded-xl" />
                <Button type="submit" variant="secondary" className="h-10" disabled={!name.trim() || name.trim() === state.player.name}>
                  <Pencil /> Save
                </Button>
              </div>
            </form>

            <fieldset className="mt-4">
              <legend className="text-sm font-medium">Avatar</legend>
              <div className="mt-2 grid grid-cols-8 gap-1.5">
                {PLAYER_AVATARS.map((a) => (
                  <button
                    key={a}
                    type="button"
                    aria-label={`Avatar ${a}`}
                    aria-pressed={state.player.avatar === a}
                    onClick={() => updatePlayer({ avatar: a })}
                    className={cn(
                      "grid aspect-square cursor-pointer place-items-center rounded-xl border-2 text-2xl transition",
                      state.player.avatar === a ? "border-primary bg-accent" : "border-transparent bg-muted hover:bg-accent",
                    )}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </fieldset>
          </Panel>

          <Panel>
            <PanelTitle icon={Settings} title="Settings" />
            <div className="grid gap-2">
              <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border p-3">
                <Volume2 className="size-5 text-primary" />
                <div>
                  <Label htmlFor="sound" className="text-sm font-semibold">Sound effects</Label>
                  <p className="text-xs text-muted-foreground">Chimes for sales, rewards and level-ups</p>
                </div>
                <Switch
                  id="sound"
                  checked={state.settings.sound}
                  onCheckedChange={(v) => {
                    updateSettings({ sound: v });
                    if (v) playSound("reward");
                  }}
                />
              </div>
              <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border p-3">
                <Bell className="size-5 text-primary" />
                <div>
                  <Label htmlFor="notifications" className="text-sm font-semibold">Notifications</Label>
                  <p className="text-xs text-muted-foreground">Pop-ups for missions, achievements and day summaries</p>
                </div>
                <Switch id="notifications" checked={state.settings.notifications} onCheckedChange={(v) => updateSettings({ notifications: v })} />
              </div>
            </div>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" className="mt-3 w-full text-destructive">
                  <RotateCcw /> Start a new game
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="rounded-3xl">
                <AlertDialogHeader>
                  <AlertDialogTitle>Start a new game?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This erases your shop, cash, staff, upgrades and achievements on this device. It cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep playing</AlertDialogCancel>
                  <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={resetGame}>
                    Erase and restart
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <p className="mt-2 text-center text-xs text-muted-foreground">Your progress is saved automatically on this device.</p>
          </Panel>
        </div>

        <div className="grid content-start gap-4 sm:gap-5">
          <Panel>
            <PanelTitle
              icon={Award}
              title="Achievements"
              action={
                <Pill tone="coin">
                  {state.achievements.length}/{ACHIEVEMENTS.length}
                </Pill>
              }
            />
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {ACHIEVEMENTS.map((a) => {
                const got = state.achievements.includes(a.id);
                return (
                  <li
                    key={a.id}
                    className={cn("grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2.5 rounded-2xl border p-2.5", got ? "border-coin-deep/50 bg-coin/15" : "bg-muted/50")}
                  >
                    <span aria-hidden className={cn("grid size-10 place-items-center rounded-xl bg-card text-xl", !got && "opacity-40 grayscale")}>
                      {a.emoji}
                    </span>
                    <div className="min-w-0">
                      <div className={cn("truncate text-sm font-bold", !got && "text-muted-foreground")}>{a.title}</div>
                      <div className="truncate text-xs text-muted-foreground">{a.description}</div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Panel>

          <Panel>
            <PanelTitle icon={BarChart3} title="Game statistics" />
            <dl className="grid gap-1">
              {stats.map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-3 rounded-xl px-2 py-1.5 odd:bg-muted">
                  <dt className="text-sm text-muted-foreground">{label}</dt>
                  <dd className="text-sm font-bold tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          </Panel>
        </div>
      </div>
    </div>
  );
}
