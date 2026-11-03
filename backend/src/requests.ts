import type { Request, Response } from "express";
import { pool } from "./db.ts";
import { id, requireLogIn } from "./auth.ts";
import { EVENT_COLUMNS, hasEnded } from "./events.ts";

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
