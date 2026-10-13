// Event pieces shared by the Events page (UC4) and the attendee Home.

import { Ban, CalendarCheck, CalendarDays, Check, Clock3, Lock, MapPin, UserRoundPen, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { EventView, PersonView } from "@/api/store";
import { cn, dayOfMonth, formatDate, formatDateLong, formatTime, monthShort } from "@/lib/format";
import { Button, buttonClasses } from "@/components/ui/button";
import { Avatar, StatePill } from "./bits";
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

/** Home: your current event, in the same badge shape as the event cards, with the date written out. */
export function CurrentEventCard({ view, topMatches }: { view: EventView; topMatches: PersonView[] }) {
  const { event, organizerName } = view;
  return (
    <article className={cardClasses}>
      <div className="flex h-14 items-center justify-between bg-band px-6">
        <CategoryChip>{event.category}</CategoryChip>
        <StatePill tone="accepted" icon={Check}>
          Registered
        </StatePill>
      </div>

      <div className="px-6 pb-6 pt-5">
        <h2 className="font-display text-[26px] font-bold leading-8 text-ink">{event.name}</h2>
        <p className="mt-1 text-[14px] text-muted">By {organizerName}</p>
        <dl className="mt-6 grid gap-5 md:grid-cols-3">
          <Fact icon={CalendarDays} label="Date">
            {formatDateLong(event.eventDate)}
          </Fact>
          <Fact icon={Clock3} label="Time">
            {formatTime(event.startTime)} to {formatTime(event.endTime)}
          </Fact>
          <Fact icon={MapPin} label="Place">
            {event.location}
          </Fact>
        </dl>
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-line px-6 py-4">
        {topMatches.length > 0 ? (
          <div className="flex items-center gap-3">
            <div className="flex">
              {topMatches.map((p, i) => (
                <Avatar
                  key={p.userId}
                  firstName={p.firstName}
                  lastName={p.lastName}
                  size={40}
                  className={cn("bg-avatar-solid ring-2 ring-surface", i > 0 && "-ml-1")}
                />
              ))}
            </div>
            <p className="text-[14px] text-body">
              <span className="font-semibold text-ink">{names(topMatches)}</span>{" "}
              {topMatches.length === 1 ? "is your top match" : "are your top matches"}
            </p>
          </div>
        ) : (
          <p className="text-[14px] text-body">Your suggestions for this event are ready.</p>
        )}
        <Link to={`/events/${event.eventId}/suggestions`} className={buttonClasses("primary", "md")}>
          View suggestions
        </Link>
      </footer>
    </article>
  );
}

function names(people: PersonView[]) {
  const first = people.map((p) => p.firstName);
  return first.length <= 1 ? first.join("") : `${first.slice(0, -1).join(", ")} and ${first[first.length - 1]}`;
}

function Fact({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-tint text-brand-ink">
        <Icon size={19} aria-hidden />
      </span>
      <div className="min-w-0">
        <dt className="text-[13px] leading-5 text-muted">{label}</dt>
        <dd className="text-[15px] font-semibold leading-[22px] text-ink">{children}</dd>
      </div>
    </div>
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
