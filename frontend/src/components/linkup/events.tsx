// Event pieces shared by the Events page (UC4), both home pages, the networking summary (UC8)
// and the organizer's pages (UC3).

import { Ban, CalendarCheck, CalendarDays, Check, Clock3, Lock, MapPin, UserRoundPen, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { EventView } from "@/api/store";
import type { Event } from "@/types";
import { cn, formatDateLong, formatTime } from "@/lib/format";
import { Button, buttonClasses } from "@/components/ui/button";
import { StatePill } from "./bits";
import { pageButtonClasses } from "./page-controls";

export const cardClasses =
  "overflow-hidden rounded-2xl border border-card-edge bg-surface shadow-[0_2px_6px_rgba(0,0,0,0.12)]";

export function CategoryChip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex h-7 items-center rounded-full bg-chip px-2.5 text-[13px] font-semibold text-chip-fg">{children}</span>
  );
}

export function Info({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <li className="flex items-start gap-2.5">
      <Icon size={17} className="mt-[3px] shrink-0 text-brand-ink" aria-hidden />
      <span>{children}</span>
    </li>
  );
}

interface CardProps {
  view: EventView;
  /** False while the profile is incomplete (UC4 precondition). */
  canRegister: boolean;
  onRegister: (v: EventView) => void;
}

/** One published event, in the same badge shape as the suggestion cards. */
export function EventCard({ view, canRegister, onRegister }: CardProps) {
  return (
    <EventCardShell
      event={view.event}
      registeredCount={view.registeredCount}
      by={view.organizerName}
      footer={<EventActions view={view} canRegister={canRegister} onRegister={onRegister} />}
    />
  );
}

/** The event card itself: category and registrations in the band, the bar under it, then name,
 *  date, time and place, then a footer. The attendee's event list and the organizer's events use it. */
export function EventCardShell({
  event,
  registeredCount,
  by,
  footer,
}: {
  event: Event;
  registeredCount: number;
  by?: string;
  footer: ReactNode;
}) {
  return (
    <article className={cn("flex h-full flex-col transition-shadow hover:shadow-[0_18px_36px_-14px_rgba(0,0,0,0.45)]", cardClasses)}>
      {/* Band: category and registrations against capacity, then the same numbers as a bar */}
      <div className="flex h-12 items-center justify-between bg-band px-5">
        <CategoryChip>{event.category}</CategoryChip>
        <RegisteredCount count={registeredCount} capacity={event.capacity} />
      </div>
      <CapacityMeter count={registeredCount} capacity={event.capacity} />

      <div className="flex-1 px-5 pb-5 pt-4">
        <h3 className="font-display text-[20px] font-bold leading-[26px] text-ink">{event.name}</h3>
        {by && <p className="mt-0.5 text-[13px] text-muted">By {by}</p>}
        <ul className="mt-4 space-y-2 text-[14px] leading-[22px] text-body">
          <Info icon={CalendarDays}>{formatDateLong(event.eventDate)}</Info>
          <Info icon={Clock3}>
            {formatTime(event.startTime)} to {formatTime(event.endTime)}
          </Info>
          <Info icon={MapPin}>{event.location}</Info>
        </ul>
      </div>

      <footer className="flex h-[72px] items-center justify-between gap-3 border-t border-line px-5">{footer}</footer>
    </article>
  );
}

/** "78/120 registered": EventRegistration rows against Event.capacity (computed, not stored). */
export function RegisteredCount({ count, capacity }: { count: number; capacity: number }) {
  return (
    <span className="text-[15px] font-bold tabular-nums text-band-fg">
      {count}
      <span className="text-band-muted">/{capacity}</span> <span className="text-[13px] font-medium text-band-muted">registered</span>
    </span>
  );
}

/** The same numbers as a thin bar under the band; it fills from left to right. */
export function CapacityMeter({ count, capacity }: { count: number; capacity: number }) {
  const taken = Math.min(100, Math.round((count / capacity) * 100));
  return (
    <div
      className="h-1.5 bg-track"
      role="meter"
      aria-label={`${count} of ${capacity} places taken`}
      aria-valuemin={0}
      aria-valuemax={capacity}
      aria-valuenow={count}
    >
      <div className="meter-fill h-full rounded-r-full bg-meter" style={{ width: `${taken}%` }} />
    </div>
  );
}

function EventActions({ view, canRegister, onRegister }: CardProps) {
  if (view.isRegistered) {
    return (
      <>
        <StatePill tone="accepted" icon={Check}>
          Registered
        </StatePill>
        <Link to={`/events/${view.event.eventId}/suggestions`} className={buttonClasses("primary", "sm")}>
          View suggestions
        </Link>
      </>
    );
  }
  if (view.isFull) {
    return (
      <>
        <StatePill tone="pending" icon={Ban}>
          Event full
        </StatePill>
        <span className="text-[13px] text-muted">Registration is closed</span>
      </>
    );
  }
  if (!canRegister) {
    return (
      <>
        <span className="text-[13px] text-muted">Complete your profile first</span>
        <Link to="/profile" className={buttonClasses("soft", "sm")}>
          Complete profile
        </Link>
      </>
    );
  }
  if (view.hasReachedEventLimit) {
    return (
      <span className="flex items-center gap-2 text-[13px] text-muted">
        <Lock size={15} aria-hidden />
        You can register after one of your events ends
      </span>
    );
  }
  return (
    <Button className="w-full" onClick={() => onRegister(view)}>
      <CalendarCheck size={18} aria-hidden />
      Register
    </Button>
  );
}

/** Home: one of your current events, in the same badge shape as the event cards, with the date written out. */
export function CurrentEventCard({ view }: { view: EventView }) {
  const { event, organizerName } = view;
  return (
    <EventDetailsCard
      event={event}
      by={organizerName}
      footer={
        <>
          <StatePill tone="accepted" icon={Check} size="lg">
            Registered
          </StatePill>
          <Link to={`/events/${event.eventId}/suggestions`} className={buttonClasses("primary", "md")}>
            View suggestions
          </Link>
        </>
      }
    />
  );
}

/** The large event card on the attendee home: band, name, then date, time and place as
 *  three equal tiles, then a footer. */
export function EventDetailsCard({ event, by, footer }: { event: Event; by?: string; footer: ReactNode }) {
  return (
    <article className={cardClasses}>
      <div className="flex h-14 items-center bg-band px-6">
        <CategoryChip>{event.category}</CategoryChip>
      </div>

      <div className="px-6 pb-6 pt-5">
        <h2 className="font-display text-[26px] font-bold leading-8 text-ink">{event.name}</h2>
        {by && <p className="mt-1 text-[14px] text-muted">By {by}</p>}
        <ul className="mt-5 grid gap-3 md:grid-cols-3">
          <FactTile icon={CalendarDays} label="Date">
            {formatDateLong(event.eventDate)}
          </FactTile>
          <FactTile icon={Clock3} label="Time">
            {formatTime(event.startTime)} to {formatTime(event.endTime)}
          </FactTile>
          <FactTile icon={MapPin} label="Place">
            {event.location}
          </FactTile>
        </ul>
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-6 py-4">{footer}</footer>
    </article>
  );
}

/** One event as a row in a list (the networking summary, the organizer's past events):
 *  name and a line under it, then date, place and any other facts, then its state. */
export function EventRow({ event, sub, facts, state }: { event: Event; sub: string; facts?: ReactNode; state: ReactNode }) {
  return (
    <li className="grid items-center gap-x-6 gap-y-2 border-t border-line px-5 py-4 first:border-t-0 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_8rem]">
      <div className="min-w-0">
        <p className="truncate font-display text-[16px] font-bold leading-6 text-ink">{event.name}</p>
        <p className="truncate text-[13px] text-muted">{sub}</p>
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-1 text-[14px] text-body">
        <IconText icon={CalendarDays}>{formatDateLong(event.eventDate)}</IconText>
        <IconText icon={MapPin}>{event.location}</IconText>
        {facts}
      </div>
      <div className="md:justify-self-end">{state}</div>
    </li>
  );
}

/** A short fact with its icon, on one line. */
export function IconText({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Icon size={16} className="shrink-0 text-brand-ink" aria-hidden />
      {children}
    </span>
  );
}

/** One fact about the event as a small tile: icon, label, value. */
function FactTile({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3 rounded-xl bg-band px-4 py-3.5">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-tint text-brand-ink">
        <Icon size={19} aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="text-[13px] leading-5 text-band-muted">{label}</p>
        <p className="text-[15px] font-semibold leading-[22px] text-ink">{children}</p>
      </div>
    </li>
  );
}

/** A light notice on the page (not a card): icon, one line of title, one of text, optional action. */
export function PageNotice({
  icon: Icon,
  title,
  children,
  action,
}: {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 rounded-2xl bg-pill-bg p-5 ring-1 ring-inset ring-pill-line sm:flex-row sm:items-center">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-canvas text-pill-icon">
        <Icon size={22} aria-hidden />
      </span>
      <div className="flex-1">
        <p className="font-display text-[17px] font-bold text-page-ink">{title}</p>
        <p className="mt-0.5 text-[14px] text-page-muted">{children}</p>
      </div>
      {action}
    </div>
  );
}

/** UC4 needs a complete profile first, so the first-time attendee is sent to the profile. */
export function ProfileNotice() {
  return (
    <PageNotice
      icon={UserRoundPen}
      title="Complete your profile to start networking"
      action={
        <Link to="/profile" className={pageButtonClasses()}>
          Complete profile
        </Link>
      }
    >
      Add your skills, interests, networking goals and contact information.
    </PageNotice>
  );
}
