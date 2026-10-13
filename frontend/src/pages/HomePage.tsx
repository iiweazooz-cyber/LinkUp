import { CalendarSearch } from "lucide-react";
import { Link } from "react-router-dom";
import { getCurrentEvent, hasCompleteProfile } from "@/api/store";
import { CURRENT_ATTENDEE_ID, TODAY, users } from "@/mocks/data";
import { useReviewStage } from "@/lib/review";
import { AppShell } from "@/components/linkup/AppShell";
import { EmptyState } from "@/components/linkup/EmptyState";
import { CurrentEventTicket, ProfileNotice } from "@/components/linkup/events";
import { SectionTitle } from "@/components/linkup/page-controls";
import { buttonClasses } from "@/components/ui/button";

const DAY = 24 * 60 * 60 * 1000;
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);

/** Attendee home (UC1 lands here). It shows your current event, the way into its
 *  connection suggestions (UC5 step 1). One active event at a time (1.7.4). */
export function HomePage() {
  useReviewStage(); // "before" | "noprofile" for review screenshots
  const me = users.find((u) => u.userId === CURRENT_ATTENDEE_ID)!;
  const current = getCurrentEvent(CURRENT_ATTENDEE_ID);

  return (
    <AppShell role="ATTENDEE" header={{ title: `Welcome back, ${me.firstName}` }}>
      {!hasCompleteProfile(CURRENT_ATTENDEE_ID) && <ProfileNotice />}

      <SectionTitle>Your event</SectionTitle>
      {current ? (
        <>
          <CurrentEventTicket view={current} daysToGo={daysBetween(TODAY, current.event.eventDate)} />
          <p className="mt-3 text-[14px] text-page-muted">You can register for your next event after this one ends.</p>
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
    </AppShell>
  );
}
