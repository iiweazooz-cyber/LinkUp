// Event pieces shared by the Events page (UC4) and the attendee Home.

import { Ban, CalendarCheck, Check, Clock3, Lock, MapPin, UserRoundPen, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { EventView } from "@/api/store";
import { cn, dayOfMonth, formatDate, formatTime, monthShort } from "@/lib/format";
import { Button, buttonClasses } from "@/components/ui/button";
import { StatePill } from "./bits";
import { pageButtonClasses } from "./page-controls";

export const cardClasses =
  "overflow-hidden rounded-2xl border border-card-edge bg-surface shadow-[0_2px_6px_rgba(0,0,0,0.12)]";

/** The date as a small calendar tile: it plays the role the avatar plays on a badge. */
export function DateTile({ iso }: { iso: string }) {
  return (
    <span
      aria-hidden
      className="grid h-[60px] w-[54px] shrink-0 content-center justify-items-center rounded-xl bg-avatar-bg text-avatar-fg"
    >
      <span className="text-[12px] font-bold leading-4">{monthShort(iso)}</span>
      <span className="font-display text-[24px] font-bold leading-none text-ink">{dayOfMonth(iso)}</span>
    </span>
  );
}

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

function when(v: EventView) {
  const e = v.event;
  return `${formatDate(e.eventDate)}, ${formatTime(e.startTime)} to ${formatTime(e.endTime)}`;
}

interface CardProps {
  view: EventView;
  /** False while the profile is incomplete (UC4 precondition). */
  canRegister: boolean;
  onRegister: (v: EventView) => void;
}

/** One published event, in the same badge shape as the suggestion cards. */
export function EventCard({ view, canRegister, onRegister }: CardProps) {
  const { event, spotsLeft, isFull, organizerName } = view;
  const taken = Math.round(((event.capacity - spotsLeft) / event.capacity) * 100);

  return (
    <article className={cn("flex h-full flex-col transition-shadow hover:shadow-[0_18px_36px_-14px_rgba(0,0,0,0.45)]", cardClasses)}>
      {/* Band: category and places left */}
      <div className="flex h-12 items-center justify-between bg-band px-5">
        <CategoryChip>{event.category}</CategoryChip>
        <span className="text-[15px] font-bold tabular-nums text-band-fg">
          {isFull ? (
            "Full"
          ) : (
            <>
              {spotsLeft} <span className="text-[13px] font-medium text-band-muted">{spotsLeft === 1 ? "place" : "places"} left</span>
            </>
          )}
        </span>
      </div>

      {/* How full the event is: fills from left to right */}
      <div
        className="h-1.5 bg-track"
        role="meter"
        aria-label={`${event.capacity - spotsLeft} of ${event.capacity} places taken`}
        aria-valuemin={0}
        aria-valuemax={event.capacity}
        aria-valuenow={event.capacity - spotsLeft}
      >
        <div className="meter-fill h-full rounded-r-full bg-meter" style={{ width: `${taken}%` }} />
      </div>

      <div className="flex-1 px-5 pb-5 pt-4">
        <div className="flex items-center gap-3.5">
          <DateTile iso={event.eventDate} />
          <div className="min-w-0">
            <h3 className="font-display text-[20px] font-bold leading-[26px] text-ink">{event.name}</h3>
            <p className="mt-0.5 text-[13px] text-muted">By {organizerName}</p>
          </div>
        </div>
        <ul className="mt-4 space-y-2 text-[14px] leading-[22px] text-body">
          <Info icon={Clock3}>{when(view)}</Info>
          <Info icon={MapPin}>{event.location}</Info>
        </ul>
      </div>

      <footer className="flex h-[72px] items-center justify-between gap-3 border-t border-line px-5">
        <EventActions view={view} canRegister={canRegister} onRegister={onRegister} />
      </footer>
    </article>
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
  if (view.hasOtherActiveEvent) {
    return (
      <span className="flex items-center gap-2 text-[13px] text-muted">
        <Lock size={15} aria-hidden />
        You can register after your current event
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

/** Home: your current event as a ticket. The stub on the left carries the date. */
export function CurrentEventTicket({ view, daysToGo }: { view: EventView; daysToGo: number }) {
  const { event, organizerName } = view;
  const weekday = formatDate(event.eventDate).split(",")[0];
  return (
    <article className={cn("flex flex-col sm:flex-row", cardClasses)}>
      <div className="flex shrink-0 items-center gap-4 bg-band px-6 py-5 sm:w-[168px] sm:flex-col sm:items-center sm:justify-center sm:gap-0 sm:border-r sm:border-dashed sm:border-line sm:py-6">
        <span className="text-[15px] font-bold text-band-fg">{monthShort(event.eventDate)}</span>
        <span className="font-display text-[56px] font-bold leading-[60px] tabular-nums text-ink">{dayOfMonth(event.eventDate)}</span>
        <span className="text-[14px] text-band-muted">{weekday}</span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-1 flex-col gap-4 px-6 pb-5 pt-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <CategoryChip>{event.category}</CategoryChip>
              <span className="text-[14px] font-semibold text-band-fg">
                {daysToGo === 0 ? "Today" : daysToGo === 1 ? "Tomorrow" : `In ${daysToGo} days`}
              </span>
            </div>
            <h2 className="mt-3 font-display text-[28px] font-bold leading-[34px] text-ink">{event.name}</h2>
            <p className="mt-1 text-[14px] text-muted">By {organizerName}</p>
          </div>
          <ul className="space-y-2 text-[14px] leading-[22px] text-body lg:mt-10 lg:w-[300px]">
            <Info icon={Clock3}>
              {formatTime(event.startTime)} to {formatTime(event.endTime)}
            </Info>
            <Info icon={MapPin}>{event.location}</Info>
          </ul>
        </div>
        <footer className="flex min-h-[72px] flex-wrap items-center justify-between gap-3 border-t border-line px-6 py-3">
          <StatePill tone="accepted" icon={Check}>
            Registered
          </StatePill>
          <Link to={`/events/${event.eventId}/suggestions`} className={buttonClasses("primary", "md")}>
            View suggestions
          </Link>
        </footer>
      </div>
    </article>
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
