import { CalendarDays, Check, Contact, History, MapPin, ChartColumn } from "lucide-react";
import type { ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getNetworkingSummary, type PersonView } from "@/api/store";
import { CURRENT_ATTENDEE_ID } from "@/mocks/data";
import { formatDateLong } from "@/lib/format";
import { useReviewStage } from "@/lib/review";
import { AppShell } from "@/components/linkup/AppShell";
import { Avatar, StatePill, StatusPill } from "@/components/linkup/bits";
import { EmptyState } from "@/components/linkup/EmptyState";
import { cardClasses } from "@/components/linkup/events";
import { buttonClasses } from "@/components/ui/button";

/** UC8 View Networking Summary: "registered events, sent connection requests, and accepted
 *  connections" (Table 11), in that order. Calculated from EventRegistration and
 *  ConnectionRequest records (4.2.1). */
export function SummaryPage() {
  const [params] = useSearchParams();
  return <SummaryPageContent key={params.get("state") ?? ""} />;
}

function SummaryPageContent() {
  useReviewStage(); // "noprofile": a new attendee with no activity
  const summary = getNetworkingSummary(CURRENT_ATTENDEE_ID);

  return (
    <AppShell
      role="ATTENDEE"
      header={{
        title: "Networking summary",
        note: "Your registered events, sent connection requests and accepted connections.",
      }}
    >
      {summary.isEmpty ? (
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
        <div className="space-y-10">
          <Section title="Registered events" count={summary.registeredEvents.length} empty="You haven't registered for an event yet.">
            {summary.registeredEvents.map(({ event, organizerName, ended }) => (
              <Row
                key={event.eventId}
                first={
                  <div className="min-w-0">
                    <p className="truncate font-display text-[16px] font-bold leading-6 text-ink">{event.name}</p>
                    <p className="truncate text-[13px] text-muted">By {organizerName}</p>
                  </div>
                }
                middle={
                  <div className="flex flex-wrap gap-x-6 gap-y-1 text-[14px] text-body">
                    <IconText icon={CalendarDays}>{formatDateLong(event.eventDate)}</IconText>
                    <IconText icon={MapPin}>{event.location}</IconText>
                  </div>
                }
                status={
                  ended ? (
                    <StatePill tone="pending" icon={History}>
                      Ended
                    </StatePill>
                  ) : (
                    <StatePill tone="accepted" icon={Check}>
                      Registered
                    </StatePill>
                  )
                }
              />
            ))}
          </Section>

          <Section
            title="Sent connection requests"
            count={summary.sentRequests.length}
            empty="You haven't sent a connection request yet."
          >
            {summary.sentRequests.map(({ requestId, status, event, person }) => (
              <Row
                key={requestId}
                first={<Person person={person} sub={event.name} />}
                middle={
                  <p className="text-[14px] text-muted">
                    {status === "PENDING"
                      ? `Waiting for ${person.firstName}'s response`
                      : status === "ACCEPTED"
                        ? "Contact information shared"
                        : "Request closed"}
                  </p>
                }
                status={<StatusPill status={status} />}
              />
            ))}
          </Section>

          <Section title="Accepted connections" count={summary.acceptedConnections.length} empty="You don't have an accepted connection yet.">
            {summary.acceptedConnections.map(({ requestId, event, person, contactInformation }) => (
              <Row
                key={requestId}
                first={<Person person={person} sub={event.name} />}
                middle={
                  // The contact information is shown only here, for accepted connections (3.5.2)
                  <p className="flex min-w-0 items-center gap-2.5 text-[14px]">
                    <Contact size={17} className="shrink-0 text-brand-ink" aria-hidden />
                    <span className="sr-only">Contact information: </span>
                    <span className="min-w-0 break-words font-semibold text-ink">{contactInformation}</span>
                  </p>
                }
              />
            ))}
          </Section>
        </div>
      )}
    </AppShell>
  );
}

/** A titled list on one navy card. The count sits next to the title. */
function Section({ title, count, empty, children }: { title: string; count: number; empty: string; children: ReactNode }) {
  const id = `summary-${title.toLowerCase().replace(/\s+/g, "-")}`;
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="mb-4 flex items-center gap-2.5 font-display text-[20px] font-bold leading-7 text-page-ink">
        {title}
        <span className="grid h-6 min-w-6 place-items-center rounded-full bg-pill-bg px-2 text-[13px] font-bold tabular-nums text-page-muted ring-1 ring-inset ring-pill-line">
          {count}
        </span>
      </h2>
      {count > 0 ? (
        <ul className={cardClasses}>{children}</ul>
      ) : (
        <p className="rounded-2xl border border-dashed border-pill-line px-6 py-5 text-[15px] text-page-muted">{empty}</p>
      )}
    </section>
  );
}

/** One row. All three lists share these columns, so they line up down the page. */
function Row({ first, middle, status }: { first: ReactNode; middle: ReactNode; status?: ReactNode }) {
  return (
    <li className="grid items-center gap-x-6 gap-y-2 border-t border-line px-5 py-4 first:border-t-0 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_8rem]">
      {first}
      {middle}
      <div className="md:justify-self-end">{status}</div>
    </li>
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

function IconText({ icon: Icon, children }: { icon: typeof CalendarDays; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Icon size={16} className="shrink-0 text-brand-ink" aria-hidden />
      {children}
    </span>
  );
}
