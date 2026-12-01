import type { Request, Response } from "express";
import type { Event, RequestStatus } from "../../frontend/src/types.ts";
import { pool } from "./db.ts";
import { id, requireLogIn } from "./auth.ts";
import { EVENT_COLUMNS, hasEnded } from "./events.ts";
import type { PersonView, SharedItems } from "./matching.ts";
import { calculateSimilarity, readAttendees, sharedItems } from "./matching.ts";
import type { ContactInformation } from "./profile.ts";
import { getContactInformation } from "./profile.ts";

// A request sent to this attendee, as the Requests page shows it (IncomingRequestView in store.ts)
export interface IncomingRequestView {
  requestId: number;
  status: RequestStatus;
  event: Event;
  similarityScore: number;
  person: PersonView;
  shared: SharedItems;
  contactInformation: ContactInformation | null;
}

// Attendee.sendConnectionRequest() (Figure 23): the ConnectionRequest is created from the attendee's own suggestion
export async function sendConnectionRequest(request: Request, response: Response) {
  const user = await requireLogIn(request, response, "ATTENDEE");
  if (!user) return;
  const suggestionId = id(request.params.suggestionId);
  // The suggestion's event, only if the logged-in attendee is the suggestion's attendee: the sender (Table 23)
  const result = await pool.query(
    `SELECT ${EVENT_COLUMNS}
     FROM "ConnectionSuggestion" JOIN "Event" USING ("eventId")
     WHERE "suggestionId" = $1 AND "attendeeId" = $2`,
    [suggestionId, user.userId],
  );
  // Not found: no such suggestion, someone else's suggestion, or one at an event that has ended (1.7.4)
  if (result.rows.length === 0 || hasEnded(result.rows[0])) {
    response.status(404).json({ ok: false });
    return;
  }
  // One request per suggestion (UNIQUE suggestionId): sending again answers its status and changes nothing
  const existing = await pool.query(
    'SELECT "status" FROM "ConnectionRequest" WHERE "suggestionId" = $1',
    [suggestionId],
  );
  if (existing.rows.length > 0) {
    response.json(existing.rows[0].status);
    return;
  }
  // Figure 23: the request starts PENDING, the DEFAULT of the status column (Table 23)
  const created = await pool.query(
    'INSERT INTO "ConnectionRequest" ("suggestionId") VALUES ($1) RETURNING "status"',
    [suggestionId],
  );
  response.json(created.rows[0].status);
}

// ConnectionRequest.canRevealContactInformation() (Figure 24): only an accepted request reveals it (3.5.2)
export function canRevealContactInformation(status: RequestStatus) {
  return status === "ACCEPTED";
}

// UC7 steps 1 and 2: the requests sent to this attendee, oldest first
export async function getIncomingRequests(request: Request, response: Response) {
  const user = await requireLogIn(request, response, "ATTENDEE");
  if (!user) return;
  // The recipient is the suggestion's suggestedAttendeeId, the sender its attendeeId (Table 23)
  const result = await pool.query(
    `SELECT "requestId", "status", "attendeeId" AS "senderId", ${EVENT_COLUMNS}
     FROM "ConnectionRequest" JOIN "ConnectionSuggestion" USING ("suggestionId") JOIN "Event" USING ("eventId")
     WHERE "suggestedAttendeeId" = $1
     ORDER BY "requestId"`,
    [user.userId],
  );
  const senderIds = result.rows.map((row) => row.senderId);
  const attendees = await readAttendees([user.userId, ...senderIds]);
  // Contact information is read only for the senders of accepted requests
  const accepted = result.rows.filter((row) => canRevealContactInformation(row.status));
  const contacts = await getContactInformation(accepted.map((row) => row.senderId));
  const me = attendees[user.userId].person;
  const requests: IncomingRequestView[] = result.rows.map((row) => {
    // requestId, status and senderId are not columns of Event; the other columns are the event
    const { requestId, status, senderId, ...event } = row;
    const person = attendees[senderId].person;
    return {
      requestId,
      status,
      event,
      // Worked out now from both profiles, as on the Suggestions page, so a profile change shows at once
      similarityScore: calculateSimilarity(attendees[senderId].vectors, attendees[user.userId].vectors),
      person,
      shared: sharedItems(me, person),
      contactInformation: canRevealContactInformation(status) ? contacts[senderId] : null,
    };
  });
  response.json(requests);
}

// The number on the Requests menu item: the requests sent to this attendee that wait for an answer
export async function pendingIncomingCount(request: Request, response: Response) {
  const user = await requireLogIn(request, response, "ATTENDEE");
  if (!user) return;
  const result = await pool.query(
    `SELECT COUNT(*)::int AS "count" FROM "ConnectionRequest" JOIN "ConnectionSuggestion" USING ("suggestionId")
     WHERE "suggestedAttendeeId" = $1 AND "status" = 'PENDING'`,
    [user.userId],
  );
  response.json(result.rows[0].count);
}

// UC7 step 3 (Figure 24): only the recipient answers, and an answer is final
async function answerRequest(request: Request, response: Response, answer: "ACCEPTED" | "REJECTED") {
  const user = await requireLogIn(request, response, "ATTENDEE");
  if (!user) return;
  const requestId = id(request.params.requestId);
  // The request, only if the logged-in attendee is its recipient: the suggestion's suggestedAttendeeId (Table 23)
  const found = await pool.query(
    `SELECT "requestId" FROM "ConnectionRequest" JOIN "ConnectionSuggestion" USING ("suggestionId")
     WHERE "requestId" = $1 AND "suggestedAttendeeId" = $2`,
    [requestId, user.userId],
  );
  if (found.rows.length === 0) {
    response.status(404).json({ ok: false });
    return;
  }
  // ConnectionRequest.accept() or reject(): only a PENDING request changes, so an answered one stays as it is
  await pool.query(
    `UPDATE "ConnectionRequest" SET "status" = $1 WHERE "requestId" = $2 AND "status" = 'PENDING'`,
    [answer, requestId],
  );
  // The stored status: this answer, or the earlier one if the request was already answered
  const stored = await pool.query('SELECT "status" FROM "ConnectionRequest" WHERE "requestId" = $1', [requestId]);
  response.json(stored.rows[0].status);
}

// Attendee.acceptRequest() (Figure 24)
export async function acceptRequest(request: Request, response: Response) {
  await answerRequest(request, response, "ACCEPTED");
}

// Attendee.rejectRequest() (Figure 24)
export async function rejectRequest(request: Request, response: Response) {
  await answerRequest(request, response, "REJECTED");
}
