import { CalendarX2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { getPublishedEvents, hasCompleteProfile, registerForEvent, type EventView } from "@/api/store";
import { matchesSearch } from "@/lib/search";
import { AppShell } from "@/components/linkup/AppShell";
import { EmptyState, LoadingState } from "@/components/linkup/EmptyState";
import { EventCard, ProfileNotice } from "@/components/linkup/events";
import { NoResults, SearchBox, SegmentTabs } from "@/components/linkup/page-controls";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, DialogClose } from "@/components/ui/dialog";

/** UC4 Register for Event: the list of published events (the "event list page" in 3.5.1),
 *  with event search and filtering (MoSCoW: Should Have). Up to three events at a time (1.7.4). */
export function EventsPage() {
  // From the server: the published events (null until they arrive) and whether your profile is complete
  const [events, setEvents] = useState<EventView[] | null>(null);
  const [profileComplete, setProfileComplete] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [target, setTarget] = useState<EventView | null>(null);
  useEffect(() => {
    Promise.all([getPublishedEvents(), hasCompleteProfile()]).then(([list, complete]) => {
      setEvents(list);
      setProfileComplete(complete);
    });
  }, []);

  const header = { title: "Events", note: "Upcoming events, soonest first." };
  if (!events) {
    return (
      <AppShell role="ATTENDEE" header={header}>
        <LoadingState />
      </AppShell>
    );
  }

  // Categories in the order they first appear (soonest event first).
  const categories = [...new Set(events.map((v) => v.event.category))];
  // Search anywhere in the event name (src/lib/search.ts).
  const matchesQuery = (v: EventView) => matchesSearch(v.event.name, query);
  const shown = events.filter((v) => (category === "all" || v.event.category === category) && matchesQuery(v));
  const tabs = [
    { key: "all", label: "All", count: events.filter(matchesQuery).length },
    ...categories.map((c) => ({ key: c, label: c, count: events.filter((v) => v.event.category === c && matchesQuery(v)).length })),
  ];

  async function confirmRegister() {
    if (!target) return;
    setTarget(null); // the dialog closes before the request is sent, so a double click registers once
    const result = await registerForEvent(target.event.eventId);
    if (result === "REGISTERED") toast.success("Registered", { description: `You're registered for ${target.event.name}.` });
    if (result === "FULL") toast.error("Registration is not possible", { description: "This event has reached its capacity." });
    setEvents(await getPublishedEvents());
  }

  return (
    <AppShell role="ATTENDEE" header={header}>
      {!profileComplete && <ProfileNotice />}

      {events.length === 0 ? (
        <EmptyState icon={CalendarX2} title="No events are open for registration">
          New events appear here as soon as organizers publish them.
        </EmptyState>
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <SearchBox value={query} onChange={setQuery} placeholder="Search by event name" className="w-full sm:w-80" />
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
              Try another event name.
            </NoResults>
          )}
        </>
      )}

      <ConfirmDialog
        open={!!target}
        onOpenChange={(o) => !o && setTarget(null)}
        title={target ? `Register for ${target.event.name}?` : ""}
        description="You can be registered for up to three events at a time."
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
