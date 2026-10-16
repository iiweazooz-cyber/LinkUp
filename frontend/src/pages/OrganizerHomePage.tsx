import { CalendarPlus, Check, History, UsersRound } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { getOrganizerEvents, getUser } from "@/api/store";
import { CURRENT_ORGANIZER_ID } from "@/api/session";
import { useReviewStage } from "@/lib/review";
import { AppShell } from "@/components/linkup/AppShell";
import { StatePill } from "@/components/linkup/bits";
import { EmptyState } from "@/components/linkup/EmptyState";
import { cardClasses, EventDetailsCard, EventRow, IconText } from "@/components/linkup/events";
import { HomeHero } from "@/components/linkup/HomeHero";
import { SectionTitle } from "@/components/linkup/page-controls";
import { buttonClasses } from "@/components/ui/button";

/** Organizer home (UC1 lands here): the event management section of UC3 step 1.
 *  The organizer's current event, and the way to create the next one (UC3 step 2).
 *  One event that has not ended at a time (1.7.4), like attendees' registrations.
 *  No engagement numbers beyond the registrations: the organizer engagement dashboard
 *  is a Should Have with no use case (Table 1). */
export function OrganizerHomePage() {
  const [params] = useSearchParams();
  return <OrganizerHomeContent key={params.get("state") ?? ""} />;
}

function OrganizerHomeContent() {
  useReviewStage(); // "before": the organizer before creating the current event (UC3 figure)
  const me = getUser(CURRENT_ORGANIZER_ID);
  const { current, past } = getOrganizerEvents(CURRENT_ORGANIZER_ID);

  return (
    <AppShell role="EVENT_ORGANIZER">
      <HomeHero
        firstName={me.firstName}
        lastName={me.lastName}
        note="Publish your event so attendees can register and meet the people who match them best."
      />

      <div className="mt-8">
        <SectionTitle>Your event</SectionTitle>
        {current ? (
          <>
            <EventDetailsCard
              event={current.event}
              registered={current.registeredCount}
              footer={
                <>
                  <StatePill tone="accepted" icon={Check} size="lg">
                    Published
                  </StatePill>
                  {/* UC3 postcondition */}
                  <p className="text-[14px] text-muted">Visible to attendees for registration</p>
                </>
              }
            />
            <p className="mt-3 text-[14px] text-page-muted">You can create your next event after this one ends.</p>
          </>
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
      </div>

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
