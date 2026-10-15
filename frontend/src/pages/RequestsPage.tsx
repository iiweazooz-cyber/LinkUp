import { Check, Contact, Inbox, UserPlus } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { getCurrentEvent, getIncomingRequests, respondToRequest, type IncomingRequestView } from "@/api/store";
import { CURRENT_ATTENDEE_ID } from "@/mocks/data";
import { formatDateLong, percent } from "@/lib/format";
import { useReviewStage } from "@/lib/review";
import { AppShell } from "@/components/linkup/AppShell";
import { ProfileRows } from "@/components/linkup/AttendeeBadge";
import { Avatar, StatePill } from "@/components/linkup/bits";
import { EmptyState } from "@/components/linkup/EmptyState";
import { cardClasses } from "@/components/linkup/events";
import { SectionTitle } from "@/components/linkup/page-controls";
import { Button, buttonClasses } from "@/components/ui/button";
import { ConfirmDialog, DialogClose } from "@/components/ui/dialog";

/** UC7 Respond to Connection Requests: the requests waiting for your answer.
 *  An accepted request shows the contact information in place (UC7 step 4) until you leave the page;
 *  after that, your connections are in the networking summary (UC8). A rejected request is recorded
 *  (status REJECTED) and leaves the page. Requests you sent are part of the networking summary. */
export function RequestsPage() {
  const [params] = useSearchParams();
  return <RequestsPageContent key={params.get("state") ?? ""} />;
}

type Answer = "ACCEPTED" | "REJECTED";

function RequestsPageContent() {
  useReviewStage(); // "noprofile": a new attendee with no requests
  const [items, setItems] = useState(() => getIncomingRequests(CURRENT_ATTENDEE_ID).filter((r) => r.status === "PENDING"));
  // An answer can't be undone, so it is confirmed once (like Register and Send request).
  const [pending, setPending] = useState<{ request: IncomingRequestView; status: Answer } | null>(null);

  function answer() {
    if (!pending) return;
    const { request: r, status } = pending;
    setPending(null);
    respondToRequest(CURRENT_ATTENDEE_ID, r.requestId, status);
    const name = `${r.person.firstName} ${r.person.lastName}`;
    if (status === "ACCEPTED") {
      const updated = getIncomingRequests(CURRENT_ATTENDEE_ID).find((x) => x.requestId === r.requestId)!;
      setItems((list) => list.map((x) => (x.requestId === r.requestId ? updated : x)));
      toast.success("Request accepted", { description: `You and ${name} can now see each other's contact information.` });
    } else {
      setItems((list) => list.filter((x) => x.requestId !== r.requestId));
      toast.success("Request rejected", { description: `${name} won't see your contact information.` });
    }
  }

  // One group per event, in the order the requests arrived.
  const groups = items.reduce<{ event: IncomingRequestView["event"]; requests: IncomingRequestView[] }[]>((acc, r) => {
    const g = acc.find((x) => x.event.eventId === r.event.eventId);
    if (g) g.requests.push(r);
    else acc.push({ event: r.event, requests: [r] });
    return acc;
  }, []);

  return (
    <AppShell
      role="ATTENDEE"
      header={{
        title: "Connection requests",
        note: "People at your event who want to connect with you. If you accept, you both see each other's contact information.",
      }}
    >
      {groups.length === 0 ? (
        <NoRequests />
      ) : (
        groups.map(({ event, requests }) => (
          <section key={event.eventId} aria-label={`Requests from ${event.name}`} className="mb-10 last:mb-0">
            <SectionTitle aside={<span className="text-[14px] text-page-muted">{formatDateLong(event.eventDate)}</span>}>
              {event.name}
            </SectionTitle>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {requests.map((r) => (
                <RequestCard key={r.requestId} request={r} onAnswer={(request, status) => setPending({ request, status })} />
              ))}
            </div>
          </section>
        ))
      )}

      <ConfirmDialog
        open={!!pending}
        onOpenChange={(o) => !o && setPending(null)}
        title={
          pending
            ? `${pending.status === "ACCEPTED" ? "Accept" : "Reject"} ${pending.request.person.firstName} ${pending.request.person.lastName}'s request?`
            : ""
        }
        description={pending?.status === "ACCEPTED" ? "You'll both see each other's contact information." : "You can't undo this."}
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary">Cancel</Button>
            </DialogClose>
            <Button onClick={answer}>{pending?.status === "REJECTED" ? "Reject" : "Accept"}</Button>
          </>
        }
      />
    </AppShell>
  );
}

/** One request, in the same badge shape as a suggestion, so you can review the person (UC7 step 2). */
function RequestCard({ request, onAnswer }: { request: IncomingRequestView; onAnswer: (r: IncomingRequestView, status: Answer) => void }) {
  const { person, shared, status, contactInformation } = request;
  const pct = percent(request.similarityScore);
  const accepted = status === "ACCEPTED";
  const name = `${person.firstName} ${person.lastName}`;

  return (
    <article className={`flex h-full flex-col ${cardClasses}`}>
      {/* Band: what this is, and how well you match */}
      <div className="flex h-12 items-center justify-between gap-3 bg-band px-5">
        <span className="flex items-center gap-2 text-[14px] font-semibold text-band-fg">
          {accepted ? <Check size={16} strokeWidth={2.75} aria-hidden /> : <UserPlus size={16} aria-hidden />}
          {accepted ? "Connected" : "Wants to connect"}
        </span>
        <span className="text-[16px] font-bold tabular-nums text-band-fg">
          {pct}% <span className="text-[13px] font-medium text-band-muted">match</span>
        </span>
      </div>
      <div
        className="h-1.5 bg-track"
        role="meter"
        aria-label={`Match score ${pct} percent`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        <div className="meter-fill h-full rounded-r-full bg-meter" style={{ width: `${pct}%` }} />
      </div>

      <div className="flex-1 px-5 pb-5 pt-4">
        <div className="flex items-center gap-3">
          <Avatar firstName={person.firstName} lastName={person.lastName} size={48} />
          <h3 className="min-w-0 truncate font-display text-[20px] font-bold leading-[26px]">{name}</h3>
        </div>
        <ProfileRows person={person} shared={shared} />

        {/* UC7 step 4: after accepting, the contact information appears here */}
        {accepted && contactInformation && (
          <div className="mt-5 rounded-xl bg-accepted-bg px-4 py-3">
            <p className="flex items-center gap-2 text-[13px] font-semibold text-accepted-fg">
              <Contact size={15} aria-hidden />
              Contact information
            </p>
            <p className="mt-1 break-words text-[15px] font-semibold text-ink">{contactInformation}</p>
          </div>
        )}
      </div>

      <footer className="flex h-[72px] items-center gap-3 border-t border-line px-5">
        {accepted ? (
          <>
            <StatePill tone="accepted" icon={Check}>
              Accepted
            </StatePill>
            <Link to="/summary" className={`ml-auto ${buttonClasses("soft", "sm")}`}>
              Networking summary
            </Link>
          </>
        ) : (
          <>
            <Button variant="secondary" className="flex-1" onClick={() => onAnswer(request, "REJECTED")} aria-label={`Reject ${name}`}>
              Reject
            </Button>
            <Button className="flex-1" onClick={() => onAnswer(request, "ACCEPTED")} aria-label={`Accept ${name}`}>
              Accept
            </Button>
          </>
        )}
      </footer>
    </article>
  );
}

/** Nothing waiting for an answer (or no requests yet). */
function NoRequests() {
  const current = getCurrentEvent(CURRENT_ATTENDEE_ID);
  return (
    <EmptyState
      icon={Inbox}
      title="No requests waiting for you"
      action={
        current ? (
          <Link to={`/events/${current.event.eventId}/suggestions`} className={buttonClasses("primary", "md")}>
            View suggestions
          </Link>
        ) : (
          <Link to="/events" className={buttonClasses("primary", "md")}>
            Browse events
          </Link>
        )
      }
    >
      When someone at your event sends you a request, it appears here.
    </EmptyState>
  );
}
