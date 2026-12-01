import { CalendarSearch } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getCurrentEvents, hasCompleteProfile, type EventView } from "@/api/store";
import { CURRENT_USER, NEW_ACCOUNT } from "@/api/session";
import { AppShell } from "@/components/linkup/AppShell";
import { EmptyState, LoadingState } from "@/components/linkup/EmptyState";
import { CurrentEventCard, ProfileNotice } from "@/components/linkup/events";
import { HomeHero } from "@/components/linkup/HomeHero";
import { SectionTitle } from "@/components/linkup/page-controls";
import { buttonClasses } from "@/components/ui/button";

/** Attendee home (UC1 lands here). It shows your current events, the way into their
 *  connection suggestions (UC5 step 1). Up to three events at a time (1.7.4). */
export function HomePage() {
  const me = CURRENT_USER!;
  // From the server: your current events (up to three) and whether your profile is complete
  const [currentEvents, setCurrentEvents] = useState<EventView[]>([]);
  const [profileComplete, setProfileComplete] = useState(false);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    Promise.all([getCurrentEvents(), hasCompleteProfile()]).then(([events, complete]) => {
      setCurrentEvents(events);
      setProfileComplete(complete);
      setLoading(false);
    });
  }, []);

  const hero = (
    <HomeHero
      firstName={me.firstName}
      lastName={me.lastName}
      newAccount={NEW_ACCOUNT}
      note="Meet the people at your event who share your skills, interests and networking goals."
    />
  );
  if (loading) {
    return (
      <AppShell role="ATTENDEE">
        {hero}
        <div className="mt-8">
          <LoadingState />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell role="ATTENDEE">
      {hero}

      <div className="mt-8">
        {!profileComplete && <ProfileNotice />}
        <SectionTitle>Your events</SectionTitle>
        {currentEvents.length > 0 ? (
          <>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {currentEvents.map((view) => (
                <CurrentEventCard key={view.event.eventId} view={view} />
              ))}
            </div>
            <p className="mt-3 text-[14px] text-page-muted">
              You can be registered for up to three events at a time.
            </p>
          </>
        ) : (
          <EmptyState
            icon={CalendarSearch}
            title="You're not registered for an event"
            action={
              <Link to="/events" className={buttonClasses("primary", "md")}>
                Browse events
              </Link>
            }
          >
            Register for an event to see who you should meet there.
          </EmptyState>
        )}
      </div>
    </AppShell>
  );
}
