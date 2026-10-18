import { Check, Clock3, X, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { RequestStatus } from "@/types";
import { cn, initials } from "@/lib/format";

/** Initials avatar. There is no photo column in the database, so there are no photos. */
export function Avatar({
  firstName,
  lastName,
  size = 40,
  className,
}: {
  firstName: string;
  lastName: string;
  size?: 32 | 40 | 48 | 64;
  className?: string;
}) {
  const text = { 32: "text-[13px]", 40: "text-[15px]", 48: "text-[17px]", 64: "text-[22px]" }[size];
  return (
    <span
      aria-hidden
      className={cn("grid shrink-0 place-items-center rounded-full bg-avatar-bg font-display font-bold text-avatar-fg", text, className)}
      style={{ width: size, height: size }}
    >
      {initials(firstName, lastName)}
    </span>
  );
}

/** A number in a small round pill: the Requests badge in the menu and the counts on the category tabs.
 *  leading-none keeps the number in the middle: with the page's 24px line height it sat low in the 20px pill. */
export function CountPill({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <span className={cn("grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[12px] font-bold leading-none tabular-nums", className)}>
      {children}
    </span>
  );
}

/** Each profile category has its own colour: skills orange, interests green, goals blue. */
export type ChipTone = "skill" | "interest" | "goal";

const tones: Record<ChipTone, string> = {
  skill: "bg-skill-bg text-skill-fg",
  interest: "bg-interest-bg text-interest-fg",
  goal: "bg-goal-bg text-goal-fg",
};

/** A tag. Tags you share with the person are in their category colour; the others are plain. */
export function Chip({ children, tone, shared = false }: { children: ReactNode; tone?: ChipTone; shared?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex h-7 items-center rounded-full px-2.5 text-[13px] font-semibold",
        shared && tone ? tones[tone] : "bg-chip text-chip-fg",
      )}
    >
      {children}
    </span>
  );
}

const statusStyle: Record<RequestStatus, { label: string; cls: string; Icon: typeof Check }> = {
  PENDING: { label: "Pending", cls: "bg-pending-bg text-pending-fg", Icon: Clock3 },
  ACCEPTED: { label: "Accepted", cls: "bg-accepted-bg text-accepted-fg", Icon: Check },
  REJECTED: { label: "Rejected", cls: "bg-pending-bg text-pending-fg", Icon: X },
};

/** Status words are the database values in sentence case. */
export function StatusPill({ status }: { status: RequestStatus }) {
  const s = statusStyle[status];
  return (
    <span className={cn("inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[14px] font-bold", s.cls)}>
      <s.Icon size={15} strokeWidth={2.75} aria-hidden />
      {s.label}
    </span>
  );
}

/** A state pill for things other than requests (Registered, Event full). Same look as StatusPill. */
export function StatePill({
  tone,
  icon: Icon,
  size = "md",
  className,
  children,
}: {
  tone: "accepted" | "pending";
  icon: LucideIcon;
  /** "lg" matches the height of a md button (40px), for a pill that sits beside one. */
  size?: "md" | "lg";
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full font-bold",
        size === "lg" ? "h-10 gap-2 px-4 text-[15px]" : "h-8 gap-1.5 px-3 text-[14px]",
        tone === "accepted" ? "bg-accepted-bg text-accepted-fg" : "bg-pending-bg text-pending-fg",
        className,
      )}
    >
      <Icon size={size === "lg" ? 17 : 15} strokeWidth={2.75} aria-hidden />
      {children}
    </span>
  );
}

/** Shared items come first, in colour. Shows up to `max`, then "+N". */
export function ChipList({ items, shared, tone, max = 3 }: { items: string[]; shared: string[]; tone: ChipTone; max?: number }) {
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
      {rest > 0 && <Chip>+{rest}</Chip>}
    </div>
  );
}
