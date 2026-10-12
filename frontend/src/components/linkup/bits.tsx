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

export function Chip({ children, muted }: { children: ReactNode; muted?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex h-[26px] items-center rounded-full px-2.5 text-[13px] font-medium",
        muted ? "border border-line text-muted" : "bg-chip text-body",
      )}
    >
      {children}
    </span>
  );
}

const statusStyle: Record<RequestStatus, { label: string; cls: string; Icon: typeof Check }> = {
  PENDING: { label: "Pending", cls: "bg-pending-tint text-pending", Icon: Clock3 },
  ACCEPTED: { label: "Accepted", cls: "bg-brand-tint text-brand-dark", Icon: Check },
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
export function ChipList({ items, max = 3 }: { items: string[]; max?: number }) {
  const shown = items.slice(0, max);
  const rest = items.length - shown.length;
  return (
    <div className="flex flex-wrap gap-1.5">
      {shown.map((t) => (
        <Chip key={t}>{t}</Chip>
      ))}
      {rest > 0 && <Chip muted>+{rest}</Chip>}
    </div>
  );
}
