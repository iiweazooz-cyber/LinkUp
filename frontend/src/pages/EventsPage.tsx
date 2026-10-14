import { CalendarCheck, CalendarX2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { getCurrentEvent, getPublishedEvents, hasCompleteProfile, registerForEvent, type EventView } from "@/api/store";
import { CURRENT_ATTENDEE_ID } from "@/mocks/data";
import { dayOfMonth, monthShort } from "@/lib/format";
import { useReviewStage } from "@/lib/review";
import { AppShell } from "@/components/linkup/AppShell";
import { EmptyState } from "@/components/linkup/EmptyState";
import { EventCard, PageNotice, ProfileNotice } from "@/components/linkup/events";
import { NoResults, SearchBox, SegmentTabs } from "@/components/linkup/page-controls";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, DialogClose } from "@/components/ui/dialog";

/** UC4 Register for Event: the list of published events (the "event list page" in 3.5.1),
 *  with event search and filtering (MoSCoW: Should Have). One active event at a time (1.7.4). */
/** Opens fresh when the review state (?state=...) changes, so its data matches the state. */
export function EventsPage() {
  const [params] = useSearchParams();
  return <EventsPageContent key={params.get("state") ?? ""} />;
}

function EventsPageContent() {
  const state = useReviewStage(); // "before" | "noprofile" | "noevents" for review screenshots
  const profileComplete = hasCompleteProfile(CURRENT_ATTENDEE_ID);

  const load = () => (state === "noevents" ? [] : getPublishedEvents(CURRENT_ATTENDEE_ID));
  const [events, setEvents] = useState(load);
  const [current, setCurrent] = useState(() => getCurrentEvent(CURRENT_ATTENDEE_ID));
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [target, setTarget] = useState<EventView | null>(null);

  // Categories in the order they first appear (soonest event first).
  const categories = useMemo(() => [...new Set(events.map((v) => v.event.category))], [events]);
  const q = query.trim().toLowerCase();
  const matchesQuery = (v: EventView) =>
    !q || v.event.name.toLowerCase().includes(q) || v.event.location.toLowerCase().includes(q);
  const shown = events.filter((v) => (category === "all" || v.event.category === category) && matchesQuery(v));
  const tabs = [
    { key: "all", label: "All", count: events.filter(matchesQuery).length },
    ...categories.map((c) => ({ key: c, label: c, count: events.filter((v) => v.event.category === c && matchesQuery(v)).length })),
  ];

  function confirmRegister() {
    if (!target) return;
    const result = registerForEvent(CURRENT_ATTENDEE_ID, target.event.eventId);
    if (result === "REGISTERED") toast.success("Registered", { description: `You're registered for ${target.event.name}.` });
    if (result === "FULL") toast.error("Registration is not possible", { description: "This event has reached its capacity." });
    setEvents(load());
    setCurrent(getCurrentEvent(CURRENT_ATTENDEE_ID));
    setTarget(null);
  }

  return (
    <AppShell role="ATTENDEE" header={{ title: "Events", note: "Upcoming events, soonest first." }}>
      {!profileComplete && <ProfileNotice />}
      {profileComplete && current && (
        <PageNotice icon={CalendarCheck} title={`You're registered for ${current.event.name}`}>
          LinkUp works with one event at a time. You can register for another event after this one ends on{" "}
          {dayOfMonth(current.event.eventDate)} {monthShort(current.event.eventDate)}.
        </PageNotice>
      )}

      {events.length === 0 ? (
        <EmptyState icon={CalendarX2} title="No events are open for registration">
          New events appear here as soon as organizers publish them.
        </EmptyState>
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <SearchBox value={query} onChange={setQuery} placeholder="Search by event name or place" className="w-full sm:w-80" />
            <SegmentTabs label="Category" options={tabs} value={category} onChange={setCategory} />
          </div>
          {shown.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {shown.map((v) => (
                <EventCard key={v.event.eventId} view={v} canRegister={profileComplete} onRegister={setTarget} />
              ))}
            </div>
          ) : (
            <NoResults
              title="No events match your search"
              onClear={() => {
                setQuery("");
                setCategory("all");
              }}
            >
              Try another name or place.
            </NoResults>
          )}
        </>
      )}

      <ConfirmDialog
        open={!!target}
        onOpenChange={(o) => !o && setTarget(null)}
        title={target ? `Register for ${target.event.name}?` : ""}
        description="You can register for one event at a time."
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary">Cancel</Button>
            </DialogClose>
            <Button onClick={confirmRegister}>Register</Button>
          </>
        }
      />
    </AppShell>
  );
}
