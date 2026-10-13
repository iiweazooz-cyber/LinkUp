import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { getPublishedEvents, hasCompleteProfile, registerForEvent, type EventView } from "@/api/store";
import { CURRENT_ATTENDEE_ID } from "@/mocks/data";
import { formatDate, formatTime } from "@/lib/format";
import { AppShell } from "@/components/linkup/AppShell";
import { EventCard, ProfileNotice } from "@/components/linkup/events";
import { NoResults, SearchBox, SegmentTabs } from "@/components/linkup/page-controls";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, DialogClose } from "@/components/ui/dialog";

/** UC4 Register for Event: the list of published events (the "event list page" in 3.5.1),
 *  with event search and filtering (MoSCoW: Should Have). */
export function EventsPage() {
  const [params] = useSearchParams();
  const forced = params.get("state"); // "noprofile" for review screenshots
  const profileComplete = forced !== "noprofile" && hasCompleteProfile(CURRENT_ATTENDEE_ID);

  // A first-time attendee (no profile yet) has no registrations either.
  const load = () =>
    getPublishedEvents(CURRENT_ATTENDEE_ID).map((v) => (forced === "noprofile" ? { ...v, isRegistered: false } : v));
  const [events, setEvents] = useState(load);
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
    ...categories.map((c) => ({
      key: c,
      label: c,
      count: events.filter((v) => v.event.category === c && matchesQuery(v)).length,
    })),
  ];

  function confirmRegister() {
    if (!target) return;
    const result = registerForEvent(CURRENT_ATTENDEE_ID, target.event.eventId);
    const name = target.event.name;
    if (result === "REGISTERED") {
      toast.success("Registered", {
        description: `You're registered for ${name}. You can now see your connection suggestions for it.`,
      });
    } else if (result === "FULL") {
      toast.error("Registration is not possible", { description: `${name} has reached its capacity.` });
    }
    setEvents(load());
    setTarget(null);
  }

  const e = target?.event;

  return (
    <AppShell
      role="ATTENDEE"
      header={{
        title: "Events",
        note: `${events.length} published events, soonest first. Register for an event to get connection suggestions for the people attending it.`,
      }}
    >
      {!profileComplete && <ProfileNotice />}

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
          Try another name or place, or clear the search to see all events.
        </NoResults>
      )}

      <ConfirmDialog
        open={!!target}
        onOpenChange={(o) => !o && setTarget(null)}
        title={e ? `Register for ${e.name}?` : ""}
        description={
          e
            ? `${formatDate(e.eventDate)}, ${formatTime(e.startTime)} to ${formatTime(e.endTime)}, at ${e.location}. After you register, you get connection suggestions for the people attending this event.`
            : ""
        }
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
