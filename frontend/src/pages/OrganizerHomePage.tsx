import { CalendarPlus, Check, History, UsersRound } from "lucide-react";
import { Link } from "react-router-dom";
import { getOrganizerEvents, getUser } from "@/api/store";
import { CURRENT_ORGANIZER_ID, NEW_ACCOUNT } from "@/api/session";
import { AppShell } from "@/components/linkup/AppShell";
import { StatePill } from "@/components/linkup/bits";
import { EmptyState } from "@/components/linkup/EmptyState";
import { cardClasses, EventCardShell, EventRow, IconText } from "@/components/linkup/events";
import { HomeHero } from "@/components/linkup/HomeHero";
import { pageButtonClasses, SectionTitle } from "@/components/linkup/page-controls";
import { buttonClasses } from "@/components/ui/button";

/** Organizer home (UC1 lands here): the event management section of UC3 step 1.
 *  The organizer's upcoming events, the way to create another one (UC3 step 2), and past events.
 *  Only registrations against capacity are shown: the organizer engagement dashboard is a
 *  Should Have with no use case (Table 1), and attendee profiles stay private (3.5.2). */
export function OrganizerHomePage() {
  const me = getUser(CURRENT_ORGANIZER_ID);
  const { upcoming, past } = getOrganizerEvents(CURRENT_ORGANIZER_ID);

  return (
    <AppShell role="EVENT_ORGANIZER">
      <HomeHero
        firstName={me.firstName}
        lastName={me.lastName}
        newAccount={NEW_ACCOUNT}
        note="Publish your events so attendees can register and meet the people who match them best."
      />

      <section className="mt-8">
        <SectionTitle
          aside={
            upcoming.length > 0 && (
              <Link to="/organizer/new" className={pageButtonClasses()}>
                <CalendarPlus size={17} aria-hidden />
                Create event
              </Link>
            )
          }
        >
          Upcoming events
        </SectionTitle>
        {upcoming.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {upcoming.map(({ event, registeredCount }) => (
              <EventCardShell
                key={event.eventId}
                event={event}
                registeredCount={registeredCount}
                footer={
                  <>
                    <StatePill tone="accepted" icon={Check}>
                      Published
                    </StatePill>
                    {/* UC3 postcondition; once full, the event list says "Event full" to attendees */}
                    <span className="text-[13px] text-muted">
                      {registeredCount >= event.capacity ? "Registration is closed" : "Open for registration"}
                    </span>
                  </>
                }
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={CalendarPlus}
            title="You don't have an upcoming event"
            action={
              <Link to="/organizer/new" className={buttonClasses("primary", "md")}>
                Create event
              </Link>
            }
          >
            Create an event and publish it so attendees can register.
          </EmptyState>
        )}
      </section>

      {past.length > 0 && (
        <section className="mt-10">
          <SectionTitle>Past events</SectionTitle>
          <ul className={cardClasses}>
            {past.map(({ event, registeredCount }) => (
              <EventRow
                key={event.eventId}
                event={event}
                sub={event.category}
                facts={
                  <IconText icon={UsersRound}>
                    {registeredCount}/{event.capacity} registered
                  </IconText>
                }
                state={
                  <StatePill tone="pending" icon={History}>
                    Ended
                  </StatePill>
                }
              />
            ))}
          </ul>
        </section>
      )}
    </AppShell>
  );
}
