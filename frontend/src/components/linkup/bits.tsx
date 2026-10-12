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
      className={cn("grid shrink-0 place-items-center rounded-full bg-linear-to-br from-avatar-from to-avatar-to font-display font-bold text-white", text)}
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
  more: "border border-line text-muted",
};

export function Chip({ children, tone }: { children: ReactNode; tone: ChipTone }) {
  return (
    <span className={cn("inline-flex h-[26px] items-center rounded-full px-2.5 text-[13px] font-medium", tones[tone])}>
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
      <s.Icon size={14} strokeWidth={2.25} aria-hidden />
      {s.label}
    </span>
  );
}

/** Shows up to `max` chips and a "+N" chip for the rest. */
export function ChipList({ items, tone, max = 3 }: { items: string[]; tone: ChipTone; max?: number }) {
  const shown = items.slice(0, max);
  const rest = items.length - shown.length;
  return (
    <div className="flex flex-wrap gap-1.5">
      {shown.map((t) => (
        <Chip key={t} tone={tone}>
          {t}
        </Chip>
      ))}
      {rest > 0 && <Chip tone="more">+{rest}</Chip>}
    </div>
  );
}
