import type { Request, Response } from "express";
import type { Event, RequestStatus } from "../../frontend/src/types.ts";
import { pool } from "./db.ts";
import { requireLogIn } from "./auth.ts";
import { EVENT_COLUMNS, hasEnded } from "./events.ts";
import type { PersonView } from "./matching.ts";
import { readAttendees } from "./matching.ts";
import type { ContactInformation } from "./profile.ts";
import { getContactInformation } from "./profile.ts";
import { canRevealContactInformation } from "./requests.ts";

// The Networking summary page's types, as in store.ts
export interface SummaryEvent {
  event: Event;
  organizerName: string;
  ended: boolean;
}

export interface SummaryRequest {
  requestId: number;
  status: RequestStatus;
  event: Event;
  person: PersonView;
}

export interface SummaryConnection {
  requestId: number;
  event: Event;
  person: PersonView;
  contactInformation: ContactInformation;
}

// NetworkingSummary.getRegisteredEvents() (Figure 25): the current events first, then the past events, latest first
async function getRegisteredEvents(attendeeId: number): Promise<SummaryEvent[]> {
  const result = await pool.query(
    `SELECT ${EVENT_COLUMNS}, "Users"."firstName" || ' ' || "Users"."lastName" AS "organizerName"
     FROM "EventRegistration" JOIN "Event" USING ("eventId") JOIN "Users" ON "Users"."userId" = "Event"."organizerId"
     WHERE "attendeeId" = $1 AND "confirmed" = TRUE
     ORDER BY "eventDate" DESC, "startTime" DESC`,
    [attendeeId],
  );
  const views = result.rows.map((row) => {
    // organizerName is not a column of Event; the other columns are the event
    const { organizerName, ...event } = row;
    return { event, organizerName, ended: hasEnded(event) };
  });
  // The rows come latest first, so each part stays latest first
  return [...views.filter((view) => !view.ended), ...views.filter((view) => view.ended)];
}

// UC8 (Figure 25): calculated from EventRegistration and ConnectionRequest records each time; nothing is stored (4.2.1)
export async function viewNetworkingSummary(request: Request, response: Response) {
  const user = await requireLogIn(request, response, "ATTENDEE");
  if (!user) return;
  const registeredEvents = await getRegisteredEvents(user.userId);
  // The requests this attendee sent or received, the latest event's first: the sender is the suggestion's
  // attendeeId, the recipient its suggestedAttendeeId (Table 23)
  const result = await pool.query(
    `SELECT "requestId", "status", "attendeeId", "suggestedAttendeeId", ${EVENT_COLUMNS}
     FROM "ConnectionRequest" JOIN "ConnectionSuggestion" USING ("suggestionId") JOIN "Event" USING ("eventId")
     WHERE "attendeeId" = $1 OR "suggestedAttendeeId" = $1
     ORDER BY "eventDate" DESC, "requestId"`,
    [user.userId],
  );
  const rows = result.rows.map((row) => {
    // requestId, status, attendeeId and suggestedAttendeeId are not columns of Event; the other columns are the event
    const { requestId, status, attendeeId, suggestedAttendeeId, ...event } = row;
    const sent = attendeeId === user.userId;
    // The other attendee: the recipient of a request this attendee sent, the sender of one they received
    const otherId = sent ? suggestedAttendeeId : attendeeId;
    return { requestId, status, event, sent, otherId };
  });
  const attendees = await readAttendees(rows.map((row) => row.otherId));
  // Contact information is read only for accepted requests (3.5.2)
  const accepted = rows.filter((row) => canRevealContactInformation(row.status));
  const contacts = await getContactInformation(accepted.map((row) => row.otherId));

  // NetworkingSummary.getSentRequests()
  const sentRequests: SummaryRequest[] = rows
    .filter((row) => row.sent)
    .map((row) => ({
      requestId: row.requestId,
      status: row.status,
      event: row.event,
      person: attendees[row.otherId].person,
    }));
  // NetworkingSummary.getAcceptedConnections(): accepted requests in both directions
  const acceptedConnections: SummaryConnection[] = accepted.map((row) => ({
    requestId: row.requestId,
    event: row.event,
    person: attendees[row.otherId].person,
    contactInformation: contacts[row.otherId],
  }));

  response.json({
    registeredEvents,
    sentRequests,
    acceptedConnections,
    // NetworkingSummary.isEmpty(): UC8 alternative flow
    isEmpty: registeredEvents.length === 0 && sentRequests.length === 0 && acceptedConnections.length === 0,
  });
}
