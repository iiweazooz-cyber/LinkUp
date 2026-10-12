import { Check, Clock3, X } from "lucide-react";
import type { ReactNode } from "react";
import type { RequestStatus } from "@/types";
import { cn, initials } from "@/lib/format";

/** Initials avatar. There is no photo column in the database, so there are no photos. */
export function Avatar({ firstName, lastName, size = 40 }: { firstName: string; lastName: string; size?: 32 | 40 | 48 }) {
  const text = size === 32 ? "text-[13px]" : size === 48 ? "text-[17px]" : "text-[15px]";
  return (
    <span
      aria-hidden
      className={cn("grid shrink-0 place-items-center rounded-full bg-brand-tint font-display font-bold text-brand-dark", text)}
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
