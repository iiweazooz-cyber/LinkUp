// Event pieces shared by the Events page (UC4), both home pages, the networking summary (UC8)
// and the organizer's pages (UC3).

import { ArrowUpRight, Ban, CalendarCheck, CalendarDays, Check, Clock3, Globe, Lock, MapPin, UserRoundPen, type LucideIcon } from "lucide-react";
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
 *  date, time, place and the event's own web page if it has one, then a footer.
 *  The Events page, the attendee home and the organizer home use it. */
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
      <div className="flex h-10 items-center justify-between bg-band px-4">
        <CategoryChip>{event.category}</CategoryChip>
        <RegisteredCount count={registeredCount} capacity={event.capacity} />
      </div>
      <CapacityMeter count={registeredCount} capacity={event.capacity} />

      <div className="flex-1 px-4 pb-4 pt-4">
        <h3 className="font-display text-[18px] font-bold leading-6 text-ink">{event.name}</h3>
        {by && <p className="mt-0.5 text-[13px] text-muted">By {by}</p>}
        <ul className="mt-4 space-y-2 text-[14px] leading-[22px] text-body">
          <Info icon={CalendarDays}>{formatDateLong(event.eventDate)}</Info>
          <Info icon={Clock3}>
            {formatTime(event.startTime)} to {formatTime(event.endTime)}
          </Info>
          <Info icon={MapPin}>{event.location}</Info>
          {event.link && (
            <Info icon={Globe}>
              <a
                href={event.link}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Event page of ${event.name}, opens in a new tab`}
                className="inline-flex items-center gap-1 font-semibold text-brand underline-offset-2 hover:underline"
              >
                Event page
                <ArrowUpRight size={15} aria-hidden />
              </a>
            </Info>
          )}
        </ul>
      </div>

      <footer className="flex min-h-[60px] flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-2">{footer}</footer>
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
    return <RegisteredActions eventId={view.event.eventId} />;
  }
  if (view.isFull) {
    return (
      <StatePill tone="pending" icon={Ban}>
        Event full
      </StatePill>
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

/** A registered event's footer, on the Events page and the attendee home: the way into the
 *  event's connection suggestions (UC5 step 1). */
function RegisteredActions({ eventId }: { eventId: number }) {
  return (
    <>
      <StatePill tone="accepted" icon={Check}>
        Registered
      </StatePill>
      <Link to={`/events/${eventId}/suggestions`} className={buttonClasses("primary", "sm")}>
        View relevant suggestions
      </Link>
    </>
  );
}

/** Home: one of your current events, the same card as on the Events page. */
export function CurrentEventCard({ view }: { view: EventView }) {
  return (
    <EventCardShell
      event={view.event}
      registeredCount={view.registeredCount}
      by={view.organizerName}
      footer={<RegisteredActions eventId={view.event.eventId} />}
    />
  );
}

/** One event as a row in a list (the networking summary):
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
