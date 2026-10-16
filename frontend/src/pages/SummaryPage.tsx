import { CalendarDays, ChartColumn, Check, Contact, History, MapPin, Send, UsersRound, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getNetworkingSummary, type PersonView, type SummaryRequest } from "@/api/store";
import { CURRENT_ATTENDEE_ID } from "@/mocks/data";
import { cn, formatDateLong } from "@/lib/format";
import { useReviewStage } from "@/lib/review";
import { AppShell } from "@/components/linkup/AppShell";
import { Avatar, StatePill, StatusPill } from "@/components/linkup/bits";
import { EmptyState } from "@/components/linkup/EmptyState";
import { cardClasses } from "@/components/linkup/events";
import { buttonClasses } from "@/components/ui/button";

/** UC8 View Networking Summary: Table 1 Must Have 7, "Personal networking summary".
 *  "registered events, sent connection requests, and accepted connections" (Table 11), in that order.
 *  The three tiles are NetworkingSummary's registeredEventsCount, sentRequestsCount and
 *  acceptedConnectionsCount (Figure 16); the lists are getRegisteredEvents(), getSentRequests() and
 *  getAcceptedConnections(). Calculated from EventRegistration and ConnectionRequest records (4.2.1).
 *  Not called a "dashboard": in the report that word is only used for the organizer engagement
 *  dashboard (Table 1, Should Have). */
export function SummaryPage() {
  const [params] = useSearchParams();
  return <SummaryPageContent key={params.get("state") ?? ""} />;
}

function SummaryPageContent() {
  useReviewStage(); // "noprofile": a new attendee with no activity
  const s = getNetworkingSummary(CURRENT_ATTENDEE_ID);

  const current = s.registeredEvents.filter((e) => !e.ended).length;
  const ended = s.registeredEvents.length - current;
  const fromEvents = new Set(s.acceptedConnections.map((c) => c.event.eventId)).size;

  return (
    <AppShell
      role="ATTENDEE"
      header={{
        title: "Networking summary",
        note: "Your registered events, sent connection requests and accepted connections.",
      }}
    >
      {s.isEmpty ? (
        // UC8 alternative flow
        <EmptyState
          icon={ChartColumn}
          title="Your networking summary is empty"
          action={
            <Link to="/events" className={buttonClasses("primary", "md")}>
              Browse events
            </Link>
          }
        >
          Register for an event and connect with other attendees. Your activity will appear here.
        </EmptyState>
      ) : (
        <>
          {/* The three numbers, in the order of UC8 */}
          <div className="grid gap-5 md:grid-cols-3" aria-label="Summary in numbers" role="group">
            <Tile icon={CalendarDays} label="Registered events" value={s.registeredEvents.length}>
              {current} current, {ended} ended
            </Tile>
            <Tile icon={Send} label="Sent connection requests" value={s.sentRequests.length}>
              <StatusBar requests={s.sentRequests} />
            </Tile>
            <Tile icon={UsersRound} label="Accepted connections" value={s.acceptedConnections.length}>
              {fromEvents === 0 ? "None yet" : `From ${fromEvents} ${fromEvents === 1 ? "event" : "events"}`}
            </Tile>
          </div>

          <Panel title="Registered events" className="mt-8" empty="You haven't registered for an event yet." count={s.registeredEvents.length}>
            {s.registeredEvents.map(({ event, organizerName, ended }) => (
              <li
                key={event.eventId}
                className="grid items-center gap-x-6 gap-y-2 border-t border-line px-5 py-4 first:border-t-0 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_8rem]"
              >
                <div className="min-w-0">
                  <p className="truncate font-display text-[16px] font-bold leading-6 text-ink">{event.name}</p>
                  <p className="truncate text-[13px] text-muted">By {organizerName}</p>
                </div>
                <div className="flex flex-wrap gap-x-6 gap-y-1 text-[14px] text-body">
                  <IconText icon={CalendarDays}>{formatDateLong(event.eventDate)}</IconText>
                  <IconText icon={MapPin}>{event.location}</IconText>
                </div>
                <div className="md:justify-self-end">
                  {ended ? (
                    <StatePill tone="pending" icon={History}>
                      Ended
                    </StatePill>
                  ) : (
                    <StatePill tone="accepted" icon={Check}>
                      Registered
                    </StatePill>
                  )}
                </div>
              </li>
            ))}
          </Panel>

          <div className="mt-5 grid items-start gap-5 xl:grid-cols-2">
            <Panel title="Sent connection requests" empty="You haven't sent a connection request yet." count={s.sentRequests.length}>
              {s.sentRequests.map(({ requestId, status, event, person }) => (
                <li key={requestId} className="flex items-center justify-between gap-4 border-t border-line px-5 py-4 first:border-t-0">
                  <Person person={person} sub={event.name} />
                  <StatusPill status={status} />
                </li>
              ))}
            </Panel>

            <Panel title="Accepted connections" empty="You don't have an accepted connection yet." count={s.acceptedConnections.length}>
              {s.acceptedConnections.map(({ requestId, event, person, contactInformation }) => (
                <li
                  key={requestId}
                  className="grid items-center gap-x-4 gap-y-2 border-t border-line px-5 py-4 first:border-t-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]"
                >
                  <Person person={person} sub={event.name} />
                  {/* Contact information is shown only for accepted connections (3.5.2) */}
                  <p className="flex min-w-0 items-center gap-2 text-[14px]">
                    <Contact size={16} className="shrink-0 text-brand-ink" aria-hidden />
                    <span className="sr-only">Contact information: </span>
                    <span className="min-w-0 break-words font-semibold text-ink">{contactInformation}</span>
                  </p>
                </li>
              ))}
            </Panel>
          </div>
        </>
      )}
    </AppShell>
  );
}

/** One number of the summary: icon and label, the number, one line under it. */
function Tile({ icon: Icon, label, value, children }: { icon: LucideIcon; label: string; value: number; children: ReactNode }) {
  return (
    <article className={cn("flex flex-col p-5", cardClasses)}>
      <p className="flex items-center gap-2.5 text-[14px] font-semibold text-body">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-tint text-brand-ink">
          <Icon size={18} aria-hidden />
        </span>
        {label}
      </p>
      <p className="mt-4 text-[40px] font-bold leading-none text-ink">{value}</p>
      <div className="mt-auto pt-4 text-[14px] text-muted">{children}</div>
    </article>
  );
}

/** Sent requests by status: a thin bar (part of the whole) with a legend that names each part and its count. */
function StatusBar({ requests }: { requests: SummaryRequest[] }) {
  const parts = [
    { status: "PENDING", label: "Pending", cls: "bg-status-pending" },
    { status: "ACCEPTED", label: "Accepted", cls: "bg-status-accepted" },
    { status: "REJECTED", label: "Rejected", cls: "bg-status-rejected" },
  ].map((p) => ({ ...p, n: requests.filter((r) => r.status === p.status).length }));
  const total = requests.length;
  if (total === 0) return <>None yet</>;
  const text = parts.map((p) => `${p.n} ${p.label.toLowerCase()}`).join(", ");
  return (
    <div>
      <div className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-track" role="img" aria-label={text}>
        {parts
          .filter((p) => p.n > 0)
          .map((p) => (
            <span key={p.status} className={cn("h-full", p.cls)} style={{ width: `${(p.n / total) * 100}%` }} title={`${p.label}: ${p.n}`} />
          ))}
      </div>
      <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1" aria-hidden>
        {parts.map((p) => (
          <li key={p.status} className="flex items-center gap-1.5">
            <span className={cn("h-2.5 w-2.5 rounded-sm", p.cls)} />
            {p.label} <span className="font-semibold text-ink">{p.n}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A list on one navy card, with its title in the band (like the other cards). */
function Panel({
  title,
  count,
  empty,
  className,
  children,
}: {
  title: string;
  count: number;
  empty: string;
  className?: string;
  children: ReactNode;
}) {
  const id = `summary-${title.toLowerCase().replace(/\s+/g, "-")}`;
  return (
    <section aria-labelledby={id} className={cn(cardClasses, className)}>
      <div className="flex h-12 items-center bg-band px-5">
        <h2 id={id} className="font-display text-[16px] font-bold text-ink">
          {title}
        </h2>
      </div>
      {count > 0 ? <ul>{children}</ul> : <p className="px-5 py-5 text-[14px] text-muted">{empty}</p>}
    </section>
  );
}

function Person({ person, sub }: { person: PersonView; sub: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar firstName={person.firstName} lastName={person.lastName} size={40} />
      <div className="min-w-0">
        <p className="truncate font-display text-[16px] font-bold leading-6 text-ink">
          {person.firstName} {person.lastName}
        </p>
        <p className="truncate text-[13px] text-muted">{sub}</p>
      </div>
    </div>
  );
}

function IconText({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Icon size={16} className="shrink-0 text-brand-ink" aria-hidden />
      {children}
    </span>
  );
}
