import { Check, Gift } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MISSION_TITLES } from "@/game/data";
import { missionProgress } from "@/game/engine";
import { rupees } from "@/game/format";
import { useGame } from "@/game/store";
import type { MissionType } from "@/game/types";
import { cn } from "@/lib/utils";
import { Meter } from "./ui";

const EMOJI: Record<MissionType, string> = { sell: "🛍️", profit: "📈", serve: "🙋", restock: "📦" };

export function MissionList() {
  const { state, claimMission } = useGame();
  return (
    <ul className="grid gap-2.5">
      {state.missions.map((m, i) => {
        const progress = Math.max(0, Math.min(m.target, missionProgress(state, m)));
        const complete = progress >= m.target;
        const title = MISSION_TITLES[m.type](m.target);
        return (
          <li
            key={m.type}
            className={cn(
              "rounded-2xl border p-3 transition-colors",
              m.claimed ? "bg-muted/60" : complete ? "border-success/50 bg-success/8" : "bg-card",
            )}
          >
            <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
              <span aria-hidden className="grid size-10 place-items-center rounded-xl bg-accent text-xl">
                {EMOJI[m.type]}
              </span>
              <div className="min-w-0">
                <div className={cn("truncate text-sm font-semibold", m.claimed && "text-muted-foreground line-through")}>
                  {title}
                </div>
                <div className="mt-0.5 text-xs text-muted-foreground">
                  Reward {rupees(m.rewardCash)} + {m.rewardXp} XP
                </div>
              </div>
              {m.claimed ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-success">
                  <Check className="size-4" /> Claimed
                </span>
              ) : (
                <Button
                  size="sm"
                  variant={complete ? "coin" : "secondary"}
                  disabled={!complete}
                  onClick={() => claimMission(i)}
                  aria-label={`Claim reward for ${title}`}
                >
                  <Gift /> Claim
                </Button>
              )}
            </div>
            <div className="mt-2.5 flex items-center gap-2">
              <Meter value={(progress / m.target) * 100} tone={complete ? "success" : "primary"} label={`${title} progress`} />
              <span className="shrink-0 text-xs font-semibold tabular-nums text-muted-foreground">
                {Math.floor(progress).toLocaleString("en-IN")}/{m.target.toLocaleString("en-IN")}
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
