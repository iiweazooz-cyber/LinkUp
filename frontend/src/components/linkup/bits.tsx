import { Check, Clock3, X } from "lucide-react";
import { useId, type ReactNode } from "react";
import type { RequestStatus } from "@/types";
import { cn, initials } from "@/lib/format";

/** Initials avatar. There is no photo column in the database, so there are no photos. */
export function Avatar({ firstName, lastName, size = 40 }: { firstName: string; lastName: string; size?: 32 | 40 | 48 }) {
  const text = size === 32 ? "text-[13px]" : size === 48 ? "text-[17px]" : "text-[15px]";
  return (
    <span
      aria-hidden
      className={cn("grid shrink-0 place-items-center rounded-full bg-linear-to-br from-brand to-cyan font-display font-bold text-white", text)}
      style={{ width: size, height: size }}
    >
      {initials(firstName, lastName)}
    </span>
  );
}

/** Chip colours tell the three profile categories apart. */
export type ChipTone = "skill" | "interest" | "goal" | "more";

const tones: Record<ChipTone, string> = {
  skill: "bg-skill-bg text-skill-fg",
  interest: "bg-interest-bg text-interest-fg",
  goal: "bg-goal-bg text-goal-fg",
  more: "bg-surface text-muted ring-1 ring-inset ring-line-strong",
};

/** A tag. Tags you share are in colour; the others are plain. */
export function Chip({ children, tone, shared = true }: { children: ReactNode; tone: ChipTone; shared?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex h-7 items-center rounded-full px-2.5 text-[13px] font-semibold",
        shared ? tones[tone] : "bg-surface/70 text-muted ring-1 ring-inset ring-line-strong",
      )}
    >
      {children}
    </span>
  );
}

const statusStyle: Record<RequestStatus, { label: string; cls: string; Icon: typeof Check }> = {
  PENDING: { label: "Pending", cls: "bg-pending-bg text-pending-fg", Icon: Clock3 },
  ACCEPTED: { label: "Accepted", cls: "bg-accepted-bg text-accepted-fg", Icon: Check },
  REJECTED: { label: "Rejected", cls: "bg-chip text-body", Icon: X },
};

/** Status words are the database values in sentence case. */
export function StatusPill({ status }: { status: RequestStatus }) {
  const s = statusStyle[status];
  return (
    <span className={cn("inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-semibold", s.cls)}>
      <s.Icon size={14} strokeWidth={2.5} aria-hidden />
      {s.label}
    </span>
  );
}

/** Items you share come first, in colour. Shows up to `max`, then "+N". */
export function ChipList({
  items,
  shared,
  tone,
  max = 3,
}: {
  items: string[];
  shared: string[];
  tone: Exclude<ChipTone, "more">;
  max?: number;
}) {
  const ordered = [...items].sort((a, b) => Number(shared.includes(b)) - Number(shared.includes(a)));
  const shown = ordered.slice(0, max);
  const rest = ordered.length - shown.length;
  return (
    <div className="flex flex-wrap gap-1.5">
      {shown.map((t) => (
        <Chip key={t} tone={tone} shared={shared.includes(t)}>
          {t}
        </Chip>
      ))}
      {rest > 0 && <Chip tone="more">+{rest}</Chip>}
    </div>
  );
}

/** Match score as a ring. `onColor` is the white version for coloured backgrounds. */
export function MatchRing({ pct, size = 60, onColor = false }: { pct: number; size?: number; onColor?: boolean }) {
  const id = useId().replace(/:/g, "");
  const stroke = 6;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div
      className="relative grid shrink-0 place-items-center"
      style={{ width: size, height: size }}
      role="meter"
      aria-label={`Match score ${pct} percent`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
    >
      <svg width={size} height={size} className="absolute inset-0 -rotate-90" aria-hidden>
        <defs>
          <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#4F7BFF" />
            <stop offset="1" stopColor="#19C3E0" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} stroke={onColor ? "rgb(255 255 255 / 0.3)" : "var(--color-chip)"} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          stroke={onColor ? "#FFFFFF" : `url(#${id}g)`}
          strokeDasharray={`${(c * pct) / 100} ${c}`}
        />
      </svg>
      <span className={cn("relative text-center leading-none", onColor ? "text-white" : "text-ink")}>
        <span className="block font-display font-bold tabular-nums" style={{ fontSize: Math.round(size * 0.27) }}>
          {pct}%
        </span>
        <span className={cn("mt-0.5 block font-semibold", onColor ? "text-white/85" : "text-muted")} style={{ fontSize: Math.round(size * 0.18) }}>
          match
        </span>
      </span>
    </div>
  );
}
