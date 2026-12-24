import { Link } from "@tanstack/react-router";
import {
  ArrowUpCircle,
  Boxes,
  Coins,
  LayoutDashboard,
  Menu,
  Store,
  Target,
  Trophy,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { DAY_LENGTH_MS, LEVEL_TITLES, PLAYER_AVATARS } from "@/game/data";
import { levelProgress, missionProgress } from "@/game/engine";
import { clock, rupees } from "@/game/format";
import { useGame } from "@/game/store";
import { cn } from "@/lib/utils";
import { OpenToggle } from "./OpenToggle";
import { Meter } from "./ui";

type NavPath = "/" | "/shop" | "/inventory" | "/missions" | "/staff" | "/upgrades" | "/multiplayer" | "/profile";
interface NavItem {
  to: NavPath;
  label: string;
  icon: LucideIcon;
}

const NAV: NavItem[] = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/shop", label: "Shop", icon: Store },
  { to: "/inventory", label: "Inventory", icon: Boxes },
  { to: "/missions", label: "Missions", icon: Target },
  { to: "/staff", label: "Staff", icon: Users },
  { to: "/upgrades", label: "Upgrades", icon: ArrowUpCircle },
  { to: "/multiplayer", label: "Multiplayer", icon: Trophy },
  { to: "/profile", label: "Profile", icon: UserRound },
];
const MOBILE_MAIN = NAV.slice(0, 4);
const MOBILE_MORE = NAV.slice(4);

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <img src="/favicon.svg" alt="" className="size-9 rounded-xl" />
      <div className="leading-none">
        <div className="font-display text-lg font-extrabold tracking-tight">SHOP EMPIRE</div>
        <div className="mt-0.5 text-[11px] text-muted-foreground">Build your business empire</div>
      </div>
    </div>
  );
}

function Splash() {
  return (
    <div className="grid min-h-dvh place-items-center bg-background">
      <div className="text-center">
        <img src="/favicon.svg" alt="" className="mx-auto size-16 animate-bob rounded-2xl shadow-pop" />
        <div className="mt-4 font-display text-2xl font-extrabold">SHOP EMPIRE</div>
        <p className="mt-1 text-sm text-muted-foreground">Opening your shop…</p>
      </div>
    </div>
  );
}

function Welcome() {
  const { state, updatePlayer } = useGame();
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState(state.player.avatar);
  return (
    <div className="grid min-h-dvh place-items-center bg-background p-4">
      <form
        className="w-full max-w-md animate-pop-in rounded-3xl border bg-card p-6 shadow-pop"
        onSubmit={(e) => {
          e.preventDefault();
          updatePlayer({ name, avatar });
        }}
      >
        <div className="rounded-2xl bg-hero p-5 text-center text-primary-foreground">
          <div aria-hidden className="text-5xl">🏪</div>
          <h1 className="mt-2 text-3xl font-extrabold">SHOP EMPIRE</h1>
          <p className="mt-1 text-sm opacity-90">
            Start with a small grocery store and {rupees(state.cash)}. Grow it into an empire.
          </p>
        </div>
        <div className="mt-5 grid gap-2">
          <Label htmlFor="player-name">Your name</Label>
          <Input
            id="player-name"
            value={name}
            maxLength={20}
            autoComplete="nickname"
            placeholder="e.g. Shravani"
            onChange={(e) => setName(e.target.value)}
            className="h-11 rounded-xl text-base"
          />
        </div>
        <fieldset className="mt-4">
          <legend className="text-sm font-medium">Pick your avatar</legend>
          <div className="mt-2 grid grid-cols-8 gap-1.5">
            {PLAYER_AVATARS.map((a) => (
              <button
                key={a}
                type="button"
                aria-label={`Avatar ${a}`}
                aria-pressed={avatar === a}
                onClick={() => setAvatar(a)}
                className={cn(
                  "grid aspect-square place-items-center rounded-xl border-2 text-2xl transition",
                  avatar === a ? "border-primary bg-accent" : "border-transparent bg-muted hover:bg-accent",
                )}
              >
                {a}
              </button>
            ))}
          </div>
        </fieldset>
        <Button type="submit" variant="hero" size="lg" className="mt-6 w-full" disabled={!name.trim()}>
          Start my shop
        </Button>
      </form>
    </div>
  );
}

function TopBar() {
  const { state } = useGame();
  const lp = levelProgress(state);
  return (
    <div className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-2 sm:gap-3 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-coin-gradient px-3 py-1.5 text-sm font-bold text-coin-foreground shadow-sm">
            <Coins className="size-4" />
            <span className="tabular-nums" data-testid="cash">
              {rupees(state.cash)}
            </span>
          </span>
          <div className="hidden min-w-0 flex-1 items-center gap-2 sm:flex sm:max-w-56">
            <span className="shrink-0 rounded-full bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground">
              Lv {state.level}
            </span>
            <Meter value={lp.pct} label="XP progress" />
          </div>
          <span className="shrink-0 rounded-full bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground sm:hidden">
            Lv {state.level}
          </span>
        </div>
        <span className="shrink-0 rounded-full bg-secondary px-2.5 py-1.5 text-xs font-semibold tabular-nums text-secondary-foreground">
          Day {state.day} · {clock(DAY_LENGTH_MS - state.dayElapsedMs)}
        </span>
        <OpenToggle size="sm" className="shrink-0" />
      </div>
    </div>
  );
}

const linkBase = "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors";

function Sidebar() {
  const { state } = useGame();
  const lp = levelProgress(state);
  const claimable = state.missions.filter((m) => !m.claimed && missionProgress(state, m) >= m.target).length;
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r bg-sidebar p-4 lg:flex">
      <Brand />
      <nav className="mt-6 grid gap-1" aria-label="Main">
        {NAV.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            activeOptions={{ exact: true }}
            className={cn(linkBase, "text-muted-foreground hover:bg-accent hover:text-accent-foreground")}
            activeProps={{ className: cn(linkBase, "bg-hero text-primary-foreground shadow-pop") }}
          >
            <item.icon className="size-5 shrink-0" />
            <span className="flex-1">{item.label}</span>
            {item.to === "/missions" && claimable > 0 ? (
              <span className="rounded-full bg-coin px-1.5 text-xs font-bold text-coin-foreground">{claimable}</span>
            ) : null}
          </Link>
        ))}
      </nav>
      <div className="mt-auto rounded-2xl border bg-background p-3">
        <div className="flex items-center gap-2.5">
          <span aria-hidden className="grid size-10 place-items-center rounded-xl bg-accent text-2xl">
            {state.player.avatar}
          </span>
          <div className="min-w-0">
            <div className="truncate text-sm font-bold">{state.player.name}</div>
            <div className="truncate text-xs text-muted-foreground">
              Lv {state.level} · {LEVEL_TITLES[state.level - 1]}
            </div>
          </div>
        </div>
        <Meter className="mt-2.5" value={lp.pct} label="XP progress" />
        <div className="mt-1 text-[11px] text-muted-foreground">
          {lp.max ? "Max level reached" : `${lp.current} / ${lp.needed} XP`}
        </div>
      </div>
    </aside>
  );
}

function BottomNav() {
  const [open, setOpen] = useState(false);
  const item = "flex flex-1 flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-semibold";
  return (
    <nav
      aria-label="Main"
      className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 px-2 pt-1.5 backdrop-blur-md lg:hidden"
    >
      <div className="mx-auto flex max-w-lg items-stretch gap-1">
        {MOBILE_MAIN.map((n) => (
          <Link
            key={n.to}
            to={n.to}
            activeOptions={{ exact: true }}
            className={cn(item, "text-muted-foreground")}
            activeProps={{ className: cn(item, "bg-accent text-primary") }}
          >
            <n.icon className="size-5" />
            {n.label === "Dashboard" ? "Home" : n.label === "Inventory" ? "Stock" : n.label}
          </Link>
        ))}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger className={cn(item, "cursor-pointer text-muted-foreground")}>
            <Menu className="size-5" />
            More
          </SheetTrigger>
          <SheetContent side="bottom" className="rounded-t-3xl">
            <SheetHeader className="text-left">
              <SheetTitle>More</SheetTitle>
              <SheetDescription>Grow your team, upgrade and compete.</SheetDescription>
            </SheetHeader>
            <div className="mt-4 grid grid-cols-2 gap-2 pb-4">
              {MOBILE_MORE.map((n) => (
                <Link
                  key={n.to}
                  to={n.to}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 rounded-2xl border bg-background p-3.5 text-sm font-semibold"
                  activeProps={{ className: "flex items-center gap-3 rounded-2xl border border-primary bg-accent p-3.5 text-sm font-semibold text-primary" }}
                >
                  <n.icon className="size-5 text-primary" />
                  {n.label}
                </Link>
              ))}
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { state, ready } = useGame();
  if (!ready) return <Splash />;
  if (!state.player.name) return <Welcome />;
  return (
    <div className="min-h-dvh bg-background">
      <Sidebar />
      <div className="lg:pl-64">
        <TopBar />
        <main className="mx-auto max-w-6xl px-3 pb-28 pt-4 sm:px-6 sm:pt-6 lg:pb-10">{children}</main>
      </div>
      <BottomNav />
    </div>
  );
}
