import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { CloudOff, Medal, Swords, UserPlus, Users } from "lucide-react";
import { PageHeader, Panel, PanelTitle, Pill, Stars } from "@/components/game/ui";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LEVEL_TITLES } from "@/game/data";
import { compact, rupees } from "@/game/format";
import { getMultiplayerService, toProfile, type PlayerProfile } from "@/game/multiplayer";
import { useGame } from "@/game/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/multiplayer")({
  head: () => ({
    meta: [
      { title: "Multiplayer – SHOP EMPIRE" },
      { name: "description", content: "Leaderboards, friends and weekly competitions for SHOP EMPIRE shop owners." },
      { property: "og:title", content: "Multiplayer – SHOP EMPIRE" },
      { property: "og:description", content: "Leaderboards, friends and weekly competitions for SHOP EMPIRE shop owners." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MultiplayerPage,
});

function metricValue(p: PlayerProfile, metric: "revenue" | "profit" | "customers" | "rating"): string {
  if (metric === "rating") return `${p.rating.toFixed(1)} ★`;
  if (metric === "customers") return compact(p.customers);
  return rupees(p[metric]);
}

function MultiplayerPage() {
  const { state } = useGame();
  const service = getMultiplayerService();
  const you = toProfile(state);
  // Rankings are sorted here so an online service only has to return players.
  const { data: board = [you] } = useQuery({
    queryKey: ["leaderboard", you.revenue, you.name, you.avatar, you.level],
    queryFn: () => service.getLeaderboard(you),
  });
  const { data: friends = [] } = useQuery({ queryKey: ["friends"], queryFn: () => service.getFriends() });
  const { data: competitions = [] } = useQuery({ queryKey: ["competitions"], queryFn: () => service.getCompetitions() });
  const ranked = [...board].sort((a, b) => b.revenue - a.revenue);

  return (
    <div>
      <PageHeader title="Multiplayer" subtitle="Compare your empire with other shop owners." />

      {!service.online ? (
        <div className="mb-4 grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 rounded-2xl border border-info/40 bg-info/10 p-3.5">
          <CloudOff className="mt-0.5 size-5 text-info" />
          <div className="text-sm">
            <p className="font-bold">Online play is not switched on yet</p>
            <p className="mt-0.5 text-muted-foreground">
              You are playing on this device only, so no other players are shown. Your own shop appears here with its real numbers.
            </p>
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Tabs defaultValue="leaderboard">
          <TabsList className="h-10 w-full rounded-xl">
            <TabsTrigger value="leaderboard" className="flex-1 rounded-lg">Leaderboard</TabsTrigger>
            <TabsTrigger value="friends" className="flex-1 rounded-lg">Friends</TabsTrigger>
            <TabsTrigger value="weekly" className="flex-1 rounded-lg">Weekly</TabsTrigger>
          </TabsList>

          <TabsContent value="leaderboard">
            <Panel>
              <PanelTitle icon={Medal} title="Business leaderboard" action={<Pill tone="primary">By revenue</Pill>} />
              <ol className="grid gap-2">
                {ranked.map((p, i) => (
                  <li
                    key={p.id}
                    className={cn(
                      "grid grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border p-3",
                      p.isYou && "border-primary bg-primary/6",
                    )}
                  >
                    <span className="grid size-8 place-items-center rounded-full bg-coin-gradient font-display text-sm font-bold text-coin-foreground">
                      {i + 1}
                    </span>
                    <span aria-hidden className="grid size-10 place-items-center rounded-xl bg-accent text-2xl">
                      {p.avatar}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold">
                        {p.name} {p.isYou ? <span className="font-medium text-muted-foreground">(you)</span> : null}
                      </div>
                      <div className="truncate text-xs text-muted-foreground">
                        Level {p.level} · {compact(p.customers)} customers
                      </div>
                    </div>
                    <span className="font-display text-base font-bold tabular-nums">{rupees(p.revenue)}</span>
                  </li>
                ))}
              </ol>
              {!service.online ? (
                <p className="mt-3 rounded-2xl bg-muted p-3 text-center text-xs text-muted-foreground">
                  Other players' rankings will appear here once online play is switched on.
                </p>
              ) : null}
            </Panel>
          </TabsContent>

          <TabsContent value="friends">
            <Panel>
              <PanelTitle
                icon={Users}
                title="Friends"
                action={
                  <Button size="sm" variant="secondary" disabled={!service.online}>
                    <UserPlus /> Add friend
                  </Button>
                }
              />
              {friends.length === 0 ? (
                <div className="rounded-2xl bg-muted p-6 text-center">
                  <div aria-hidden className="text-4xl">🤝</div>
                  <p className="mt-2 text-sm font-semibold">No friends yet</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {service.online
                      ? "Add a friend to compare shops and send challenges."
                      : "Adding friends needs online play, which is not switched on yet."}
                  </p>
                </div>
              ) : (
                <ul className="grid gap-2">
                  {friends.map((f) => (
                    <li key={f.profile.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border p-3">
                      <span aria-hidden className="grid size-10 place-items-center rounded-xl bg-accent text-2xl">
                        {f.profile.avatar}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold">{f.profile.name}</div>
                        <div className="text-xs text-muted-foreground">Level {f.profile.level}</div>
                      </div>
                      <Pill tone={f.status === "accepted" ? "success" : "warning"}>{f.status === "accepted" ? "Friend" : "Pending"}</Pill>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </TabsContent>

          <TabsContent value="weekly">
            <Panel>
              <PanelTitle icon={Swords} title="Weekly competitions" />
              <ul className="grid gap-2.5 sm:grid-cols-2">
                {competitions.map((c) => (
                  <li key={c.id} className="rounded-2xl border p-3">
                    <div className="flex items-center gap-2.5">
                      <span aria-hidden className="grid size-10 place-items-center rounded-xl bg-accent text-xl">
                        {c.emoji}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold">{c.title}</div>
                        <div className="truncate text-xs text-muted-foreground">{c.description}</div>
                      </div>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between rounded-xl bg-muted px-3 py-2 text-sm">
                      <span className="text-muted-foreground">Your score so far</span>
                      <span className="font-bold tabular-nums">{metricValue(you, c.metric)}</span>
                    </div>
                    <div className="mt-2 text-xs text-muted-foreground">Prize: {c.prize}</div>
                  </li>
                ))}
              </ul>
              {!service.online ? (
                <p className="mt-3 rounded-2xl bg-muted p-3 text-center text-xs text-muted-foreground">
                  Competitions start and prizes are awarded once online play is switched on. Scores above are your all-time numbers.
                </p>
              ) : null}
            </Panel>
          </TabsContent>
        </Tabs>

        <Panel className="self-start">
          <PanelTitle title="Your player card" />
          <div className="rounded-2xl bg-hero p-4 text-center text-primary-foreground">
            <div aria-hidden className="mx-auto grid size-16 place-items-center rounded-2xl bg-card/20 text-4xl">
              {you.avatar}
            </div>
            <div className="mt-2 truncate font-display text-xl font-bold">{you.name}</div>
            <div className="text-xs opacity-90">
              Level {you.level} · {LEVEL_TITLES[you.level - 1]}
            </div>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-2 text-center">
            {[
              ["Revenue", rupees(you.revenue)],
              ["Net profit", rupees(you.profit)],
              ["Customers", compact(you.customers)],
              ["Achievements", String(state.achievements.length)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-muted px-1 py-2">
                <dt className="text-[11px] text-muted-foreground">{label}</dt>
                <dd className="text-sm font-bold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-3 flex items-center justify-center gap-2 text-sm">
            <Stars rating={you.rating} />
            <span className="font-semibold tabular-nums">{you.rating.toFixed(1)}</span>
          </div>
          <p className="mt-2 text-center text-xs text-muted-foreground">This is what other players will see.</p>
        </Panel>
      </div>
    </div>
  );
}
