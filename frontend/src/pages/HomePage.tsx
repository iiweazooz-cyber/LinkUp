import { CalendarSearch } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { getCurrentEvent, hasCompleteProfile, getUser } from "@/api/store";
import { CURRENT_ATTENDEE_ID, NEW_ACCOUNT } from "@/api/session";
import { useReviewStage } from "@/lib/review";
import { AppShell } from "@/components/linkup/AppShell";
import { EmptyState } from "@/components/linkup/EmptyState";
import { CurrentEventCard, ProfileNotice } from "@/components/linkup/events";
import { HomeHero } from "@/components/linkup/HomeHero";
import { SectionTitle } from "@/components/linkup/page-controls";
import { buttonClasses } from "@/components/ui/button";

/** Attendee home (UC1 lands here). It shows your current event, the way into its
 *  connection suggestions (UC5 step 1). One active event at a time (1.7.4). */
/** Opens fresh when the review state (?state=...) changes, so its data matches the state. */
export function HomePage() {
  const [params] = useSearchParams();
  return <HomePageContent key={params.get("state") ?? ""} />;
}

function HomePageContent() {
  const state = useReviewStage(); // "before" | "noprofile" for review screenshots
  const me = getUser(CURRENT_ATTENDEE_ID);
  const current = getCurrentEvent(CURRENT_ATTENDEE_ID);

  return (
    <AppShell role="ATTENDEE">
      <HomeHero
        firstName={me.firstName}
        lastName={me.lastName}
        newAccount={NEW_ACCOUNT || state === "noprofile"} // "noprofile" shows a first-time attendee
        note="Meet the people at your event who share your skills, interests and networking goals."
      />

      <div className="mt-8">
        {!hasCompleteProfile(CURRENT_ATTENDEE_ID) && <ProfileNotice />}
        <SectionTitle>Your event</SectionTitle>
        {current ? (
          <>
            <CurrentEventCard view={current} />
            <p className="mt-3 text-[14px] text-page-muted">
              You can register for your next event after this one ends.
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
