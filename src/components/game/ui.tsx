import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Tone = "primary" | "coin" | "success" | "info" | "warning" | "destructive";

const TONE_SOFT: Record<Tone, string> = {
  primary: "bg-primary/12 text-primary",
  coin: "bg-coin/30 text-coin-foreground",
  success: "bg-success/15 text-success",
  info: "bg-info/15 text-info",
  warning: "bg-warning/20 text-warning-foreground",
  destructive: "bg-destructive/12 text-destructive",
};

const TONE_BAR: Record<Tone, string> = {
  primary: "bg-hero",
  coin: "bg-coin-gradient",
  success: "bg-success",
  info: "bg-info",
  warning: "bg-warning",
  destructive: "bg-destructive",
};

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section className={cn("rounded-3xl border bg-card p-4 shadow-card sm:p-5", className)}>{children}</section>
  );
}

export function PanelTitle({
  icon: Icon,
  title,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
      <h2 className="flex min-w-0 items-center gap-2 text-lg font-bold leading-tight">
        {Icon ? <Icon className="size-5 shrink-0 text-primary" /> : null}
        <span className="truncate">{title}</span>
      </h2>
      {action}
    </div>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle: string; action?: ReactNode }) {
  return (
    <header className="mb-4 flex flex-wrap items-end justify-between gap-3 sm:mb-6">
      <div className="min-w-0">
        <h1 className="text-2xl font-extrabold leading-tight sm:text-3xl">{title}</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>
      </div>
      {action}
    </header>
  );
}

export function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  tone = "primary",
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  hint?: string;
  tone?: Tone;
}) {
  return (
    <div className="animate-rise rounded-2xl border bg-card p-3.5 shadow-card">
      <div className="flex items-center gap-2">
        <span className={cn("grid size-8 shrink-0 place-items-center rounded-xl", TONE_SOFT[tone])}>
          <Icon className="size-4" />
        </span>
        <span className="truncate text-xs font-medium text-muted-foreground">{label}</span>
      </div>
      <div className="mt-2 truncate font-display text-2xl font-bold leading-none tabular-nums">{value}</div>
      {hint ? <div className="mt-1 truncate text-xs text-muted-foreground">{hint}</div> : null}
    </div>
  );
}

export function Meter({
  value,
  tone = "primary",
  className,
  label,
}: {
  value: number;
  tone?: Tone;
  className?: string;
  label: string;
}) {
  const pct = Math.min(100, Math.max(0, value));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("h-2.5 w-full overflow-hidden rounded-full bg-muted", className)}
    >
      <div
        className={cn("h-full rounded-full transition-[width] duration-500 ease-out", TONE_BAR[tone])}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function Pill({ tone = "primary", className, children }: { tone?: Tone; className?: string; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold",
        TONE_SOFT[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

const TILE_TINTS = [
  "bg-primary/12",
  "bg-coin/30",
  "bg-success/15",
  "bg-info/15",
  "bg-warning/20",
  "bg-destructive/12",
];

/** The picture for a product: its emoji on a tinted tile. */
export function ProductImage({
  emoji,
  index,
  size = "md",
  dim = false,
}: {
  emoji: string;
  index: number;
  size?: "sm" | "md" | "lg";
  dim?: boolean;
}) {
  const sizes = { sm: "size-10 text-xl rounded-xl", md: "size-14 text-3xl rounded-2xl", lg: "size-16 text-4xl rounded-2xl" };
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center leading-none",
        sizes[size],
        TILE_TINTS[index % TILE_TINTS.length],
        dim && "opacity-45 grayscale",
      )}
    >
      {emoji}
    </span>
  );
}

export function Stars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} aria-hidden className={cn("text-sm leading-none", rating >= i - 0.25 ? "" : "opacity-25 grayscale")}>
          ⭐
        </span>
      ))}
    </span>
  );
}
