import { CalendarDays, CalendarX2, Clock3, MapPin, UsersRound, type LucideIcon } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { eventView, getEvent, getSuggestions, hasEnded, isRegisteredFor, sendConnectionRequest, type SuggestionView } from "@/api/store";
import { CURRENT_ATTENDEE_ID } from "@/api/session";
import { formatDateLong, formatTime } from "@/lib/format";
import { AppShell } from "@/components/linkup/AppShell";
import { AttendeeBadge } from "@/components/linkup/AttendeeBadge";
import { EmptyState } from "@/components/linkup/EmptyState";
import { Button, buttonClasses } from "@/components/ui/button";
import { ConfirmDialog, DialogClose } from "@/components/ui/dialog";

/** UC5 View Connection Suggestions, with UC6 Send Connection Request. */
export function SuggestionsPage() {
  const eventId = Number(useParams().eventId);
  const [params] = useSearchParams();
  const forced = params.get("state"); // "loading" | "empty" for review screenshots
  const event = getEvent(eventId);
  // Suggestions are for your current event only: registered (UC5 precondition) and not over (1.7.4).
  const ended = !!event && hasEnded(event);
  const registered = isRegisteredFor(CURRENT_ATTENDEE_ID, eventId) && !ended;

  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<SuggestionView[]>([]);
  const [target, setTarget] = useState<SuggestionView | null>(null);

  useEffect(() => {
    if (forced === "loading" || !registered) return;
    const t = setTimeout(() => {
      setItems(forced === "empty" ? [] : getSuggestions(CURRENT_ATTENDEE_ID, eventId));
      setLoading(false);
    }, 450);
    return () => clearTimeout(t);
  }, [eventId, forced, registered]);

  function confirmSend() {
    if (!target) return;
    sendConnectionRequest(target.suggestionId);
    setItems((list) =>
      list.map((s) =>
        s.suggestionId === target.suggestionId ? { ...s, action: { kind: "sent", status: "PENDING" } } : s,
      ),
    );
    toast.success("Request sent", {
      description: `${target.person.firstName} ${target.person.lastName} can now accept or reject it.`,
    });
    setTarget(null);
  }

  if (!event) {
    return (
      <AppShell role="ATTENDEE" header={{ title: "Connection suggestions", back: { to: "/", label: "Home" } }}>
        <EmptyState
          icon={CalendarX2}
          title="This event doesn't exist"
          action={
            <Link to="/events" className={buttonClasses("primary", "md")}>
              Browse events
            </Link>
          }
        >
          Check the link, or choose an event from the event list.
        </EmptyState>
      </AppShell>
    );
  }

  return (
    <AppShell
      role="ATTENDEE"
      header={{
        title: "Connection suggestions",
        back: { to: "/", label: "Home" },
        meta: (
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-8 items-center rounded-full bg-pill-bg px-3 text-[14px] font-bold text-pill-fg ring-1 ring-inset ring-pill-line">
              {event.name}
            </span>
            <MetaPill icon={CalendarDays}>{formatDateLong(event.eventDate)}</MetaPill>
            <MetaPill icon={Clock3}>
              {formatTime(event.startTime)} to {formatTime(event.endTime)}
            </MetaPill>
            <MetaPill icon={MapPin}>{event.location}</MetaPill>
          </div>
        ),
        note:
          registered && !loading && items.length > 0
            ? `${items.length} attendees from this event, ranked by shared skills, interests and networking goals. Coloured tags are the ones you share with them.`
            : undefined,
      }}
    >
      {ended ? (
        <EmptyState
          icon={CalendarX2}
          title="This event has ended"
          action={
            <Link to="/summary" className={buttonClasses("primary", "md")}>
              Networking summary
            </Link>
          }
        >
          Suggestions are open while an event is your current one. Your connections from it are in your networking summary.
        </EmptyState>
      ) : !registered ? (
        <EmptyState
          icon={CalendarX2}
          title="You're not registered for this event"
          action={
            <Link to="/events" className={buttonClasses("primary", "md")}>
              Browse events
            </Link>
          }
        >
          Suggestions are only shown to attendees registered for the same event. Register first to see who you should meet.
        </EmptyState>
      ) : loading ? (
        <LoadingBadges />
      ) : items.length === 0 ? (
        <EmptyState
          icon={UsersRound}
          title="No relevant suggestions yet"
          action={
            <Link to="/profile" className={buttonClasses("primary", "md")}>
              Update profile
            </Link>
          }
        >
          {/* A new event where you are the only attendee so far: say so, instead of blaming the profile */}
          {eventView(eventId, CURRENT_ATTENDEE_ID).registeredCount <= 1
            ? "No one else has registered for this event yet. Check back as attendees register, and keep your profile up to date to improve future suggestions."
            : "Add more skills, interests or networking goals to your profile to improve future suggestions."}
        </EmptyState>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {items.map((s) => (
            <AttendeeBadge key={s.suggestionId} suggestion={s} onSend={setTarget} />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!target}
        onOpenChange={(o) => !o && setTarget(null)}
        title={target ? `Send a connection request to ${target.person.firstName} ${target.person.lastName}?` : ""}
        description={target ? `Your contact information is shared only if ${target.person.firstName} accepts.` : ""}
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary">Cancel</Button>
            </DialogClose>
            <Button onClick={confirmSend}>Send request</Button>
          </>
        }
      />
    </AppShell>
  );
}

function LoadingBadges() {
  return (
    <div>
      <p className="mb-4 rounded-xl bg-surface px-4 py-3 text-[14px] text-muted">Finding attendees with shared skills, interests and networking goals</p>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <div key={i} className="overflow-hidden rounded-2xl border border-line bg-surface">
            <div className="h-12 animate-pulse bg-band" />
            <div className="space-y-4 p-5">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 animate-pulse rounded-full bg-chip" />
                <div className="h-5 w-40 animate-pulse rounded bg-chip" />
              </div>
              {[0, 1, 2].map((r) => (
                <div key={r} className="space-y-2">
                  <div className="h-3 w-16 animate-pulse rounded bg-chip" />
                  <div className="flex gap-1.5">
                    <div className="h-7 w-20 animate-pulse rounded-full bg-chip" />
                    <div className="h-7 w-24 animate-pulse rounded-full bg-chip" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MetaPill({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-pill-bg px-3 text-[14px] font-medium text-pill-fg ring-1 ring-inset ring-pill-line">
      <Icon size={15} className="text-pill-icon" aria-hidden />
      {children}
    </span>
  );
}
