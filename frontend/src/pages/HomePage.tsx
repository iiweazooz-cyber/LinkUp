import { CalendarSearch, Clock3, Inbox, MapPin, UsersRound } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { getMyEvents, getPublishedEvents, hasCompleteProfile, type MyEventView } from "@/api/store";
import { CURRENT_ATTENDEE_ID, users } from "@/mocks/data";
import { cn, formatDate, formatTime } from "@/lib/format";
import { AppShell } from "@/components/linkup/AppShell";
import { EmptyState } from "@/components/linkup/EmptyState";
import { cardClasses, CategoryChip, DateTile, ProfileNotice } from "@/components/linkup/events";
import { pageButtonClasses, SectionTitle } from "@/components/linkup/page-controls";
import { buttonClasses } from "@/components/ui/button";

/** Attendee home (UC1 lands here): the events you registered for, each one the way into
 *  its connection suggestions (UC5 step 1: "opens the suggested connections section for the registered event"). */
export function HomePage() {
  const [params] = useSearchParams();
  const forced = params.get("state"); // "noprofile" | "empty" for review screenshots
  const me = users.find((u) => u.userId === CURRENT_ATTENDEE_ID)!;
  const profileComplete = forced !== "noprofile" && hasCompleteProfile(CURRENT_ATTENDEE_ID);
  const mine = forced === "empty" || forced === "noprofile" ? [] : getMyEvents(CURRENT_ATTENDEE_ID);
  const open = getPublishedEvents(CURRENT_ATTENDEE_ID).filter((v) => !v.isRegistered && !v.isFull).length;

  return (
    <AppShell
      role="ATTENDEE"
      header={{
        title: `Welcome back, ${me.firstName}`,
        note:
          mine.length > 0
            ? "Open one of your events to see who you should meet there."
            : "Register for an event to see who you should meet there.",
      }}
    >
      {!profileComplete && <ProfileNotice />}

      <SectionTitle>Your events</SectionTitle>
      {mine.length > 0 ? (
        <div className="space-y-4">
          {mine.map((v) => (
            <MyEventRow key={v.event.eventId} v={v} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={CalendarSearch}
          title="You're not registered for any events yet"
          action={
            <Link to="/events" className={buttonClasses("primary", "md")}>
              Browse events
            </Link>
          }
        >
          Register for an event and LinkUp suggests the attendees you share the most with.
        </EmptyState>
      )}

      {mine.length > 0 && open > 0 && (
        <div className="mt-8 flex flex-col items-start gap-4 rounded-2xl bg-pill-bg p-5 ring-1 ring-inset ring-pill-line sm:flex-row sm:items-center">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-canvas text-pill-icon">
            <CalendarSearch size={22} aria-hidden />
          </span>
          <div className="flex-1">
            <p className="font-display text-[17px] font-bold text-page-ink">
              {open} more {open === 1 ? "event is" : "events are"} open for registration
            </p>
            <p className="mt-0.5 text-[14px] text-page-muted">Each event you join gives you a new list of people to meet.</p>
          </div>
          <Link to="/events" className={pageButtonClasses()}>
            Browse events
          </Link>
        </div>
      )}
    </AppShell>
  );
}

function MyEventRow({ v }: { v: MyEventView }) {
  const { event } = v;
  return (
    <article className={cn("flex flex-col gap-5 p-5 lg:flex-row lg:items-center lg:gap-6", cardClasses)}>
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <DateTile iso={event.eventDate} size="lg" />
        <div className="min-w-0">
          <CategoryChip>{event.category}</CategoryChip>
          <h3 className="mt-1.5 font-display text-[22px] font-bold leading-7 text-ink">{event.name}</h3>
          <p className="mt-1.5 flex flex-col gap-1 text-[14px] text-body">
            <span className="inline-flex items-center gap-2">
              <Clock3 size={16} className="text-brand-ink" aria-hidden />
              {formatDate(event.eventDate)}, {formatTime(event.startTime)} to {formatTime(event.endTime)}
            </span>
            <span className="inline-flex items-center gap-2">
              <MapPin size={16} className="text-brand-ink" aria-hidden />
              {event.location}
            </span>
          </p>
        </div>
      </div>

      <dl className="flex gap-8 border-line lg:border-l lg:pl-6">
        <Stat icon={UsersRound} value={v.suggestionCount} label={v.suggestionCount === 1 ? "suggestion" : "suggestions"} />
        <Stat icon={Inbox} value={v.requestsToAnswer} label={v.requestsToAnswer === 1 ? "request to answer" : "requests to answer"} />
      </dl>

      <Link to={`/events/${event.eventId}/suggestions`} className={cn(buttonClasses("primary", "lg"), "lg:w-[188px]")}>
        View suggestions
      </Link>
    </article>
  );
}

function Stat({ icon: Icon, value, label }: { icon: typeof Inbox; value: number; label: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <Icon size={18} className="text-brand-ink" aria-hidden />
      <div className="flex flex-col-reverse">
        <dt className="text-[13px] leading-4 text-muted">{label}</dt>
        <dd className="font-display text-[24px] font-bold leading-7 tabular-nums text-ink">{value}</dd>
      </div>
    </div>
  );
}
