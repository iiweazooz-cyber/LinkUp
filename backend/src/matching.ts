// MatchingService (Figure 16). The formula, as the text of Figure 22 gives it (section 4.1.3): for each of the
// three categories (skills, interests and networking goals), the similarity of two attendees' sets A and B is the
// cosine similarity |A ∩ B| / √(|A| × |B|), from 0 when they share nothing to 1 when the sets are identical. The
// similarityScore is the average of the three values, stored with four decimal places (DECIMAL(7,4) in Table 22)
// and shown as a percentage; only attendees with a score above 0 are suggested.

import type { Request, Response } from "express";
import type { RequestStatus } from "../../frontend/src/types.ts";
import { pool } from "./db.ts";
import { id, requireLogIn } from "./auth.ts";
import { EVENT_COLUMNS, hasEnded } from "./events.ts";
import type { ContactInformation } from "./profile.ts";
import { getContactInformation } from "./profile.ts";

// Matching settings (report section 3.5.6): equal weights, kept in one place
const MATCHING_WEIGHTS = { skills: 1 / 3, interests: 1 / 3, goals: 1 / 3 };

// One attendee's profile as the three lists of IDs that the score compares
interface ProfileVectors {
  skillIds: number[];
  interestIds: number[];
  goalIds: number[];
}

// The cosine similarity of two lists of IDs, A and B (section 4.1.3): |A ∩ B| / √(|A| × |B|)
function cosine(a: number[], b: number[]): number {
  // An empty list shares nothing, and the division below would divide by 0
  if (a.length === 0 || b.length === 0) return 0;
  // |A ∩ B|: how many IDs of a are also in b
  let shared = 0;
  for (const item of a) {
    if (b.includes(item)) shared += 1;
  }
  return shared / Math.sqrt(a.length * b.length);
}

// The three parts of the score, one per category (0 to 1)
interface CategoryScores {
  skills: number;
  interests: number;
  goals: number;
}

function categoryScores(profileA: ProfileVectors, profileB: ProfileVectors): CategoryScores {
  return {
    skills: cosine(profileA.skillIds, profileB.skillIds),
    interests: cosine(profileA.interestIds, profileB.interestIds),
    goals: cosine(profileA.goalIds, profileB.goalIds),
  };
}

function calculateSimilarity(profileA: ProfileVectors, profileB: ProfileVectors): number {
  const scores = categoryScores(profileA, profileB);
  // Each score times its weight (1/3 each): the average of the three, as in section 4.1.3
  const score =
    MATCHING_WEIGHTS.skills * scores.skills +
    MATCHING_WEIGHTS.interests * scores.interests +
    MATCHING_WEIGHTS.goals * scores.goals;
  // Four decimal places, as DECIMAL(7,4) stores it (Table 22)
  return Math.round(score * 10000) / 10000;
}

interface RankedMatch {
  suggestedAttendeeId: number;
  similarityScore: number;
  rank: number; // derived (Figure 16 "/rank"), never stored
}

// The Suggestions page's types, as in store.ts (PersonView and SharedItems also on the Requests page)
export interface PersonView {
  userId: number;
  firstName: string;
  lastName: string;
  skills: string[];
  interests: string[];
  networkingGoals: string[];
}

export interface SharedItems {
  skills: string[];
  interests: string[];
  networkingGoals: string[];
  total: number;
}

type SuggestionAction =
  | { kind: "none" }
  | { kind: "sent"; status: RequestStatus }
  | { kind: "received"; status: RequestStatus };

export interface SuggestionView {
  suggestionId: number;
  rank: number;
  similarityScore: number;
  person: PersonView;
  shared: SharedItems;
  action: SuggestionAction;
  contactInformation: ContactInformation | null;
}

// An attendee registered for the event: the badge, with no contactInformation, which only an accepted request
// reveals (3.5.2), and the IDs that the score compares
interface Attendee {
  person: PersonView;
  vectors: ProfileVectors;
}

// The attendees with these userIds, by userId, with their names and IDs in ID order. Four queries for all of them
// instead of four for each one: each query waits for the database, and the list can be as long as an event's capacity
export async function readAttendees(userIds: number[]) {
  const attendees: Record<number, Attendee> = {};
  const users = await pool.query(
    'SELECT "userId", "firstName", "lastName" FROM "Users" WHERE "userId" = ANY($1)',
    [userIds],
  );
  for (const user of users.rows) {
    attendees[user.userId] = {
      person: { ...user, skills: [], interests: [], networkingGoals: [] },
      vectors: { skillIds: [], interestIds: [], goalIds: [] },
    };
  }
  const skills = await pool.query(
    `SELECT "userId", "skillId", "skillName"
     FROM "ProfileSkill" JOIN "Skill" USING ("skillId") JOIN "ProfessionalProfile" USING ("profileId")
     WHERE "userId" = ANY($1)
     ORDER BY "skillId"`,
    [userIds],
  );
  for (const row of skills.rows) {
    attendees[row.userId].person.skills.push(row.skillName);
    attendees[row.userId].vectors.skillIds.push(row.skillId);
  }
  const interests = await pool.query(
    `SELECT "userId", "interestId", "interestName"
     FROM "ProfileInterest" JOIN "Interest" USING ("interestId") JOIN "ProfessionalProfile" USING ("profileId")
     WHERE "userId" = ANY($1)
     ORDER BY "interestId"`,
    [userIds],
  );
  for (const row of interests.rows) {
    attendees[row.userId].person.interests.push(row.interestName);
    attendees[row.userId].vectors.interestIds.push(row.interestId);
  }
  const goals = await pool.query(
    `SELECT "userId", "goalId", "goalName"
     FROM "ProfileGoal" JOIN "NetworkingGoal" USING ("goalId") JOIN "ProfessionalProfile" USING ("profileId")
     WHERE "userId" = ANY($1)
     ORDER BY "goalId"`,
    [userIds],
  );
  for (const row of goals.rows) {
    attendees[row.userId].person.networkingGoals.push(row.goalName);
    attendees[row.userId].vectors.goalIds.push(row.goalId);
  }
  return attendees;
}

// Every attendee registered for the event: the four queries of readAttendees read the same userIds, so someone who
// registers in between is simply not part of this load
async function readRegisteredAttendees(eventId: number) {
  const registrations = await pool.query(
    'SELECT "attendeeId" FROM "EventRegistration" WHERE "eventId" = $1 AND "confirmed" = TRUE',
    [eventId],
  );
  return readAttendees(registrations.rows.map((row) => row.attendeeId));
}

// MatchingService.generateRankedSuggestions() (Figure 22): the attendee's profile compared with the profile of
// every other attendee registered for the event
function generateRankedSuggestions(attendeeId: number, attendees: Record<number, Attendee>) {
  const profile = attendees[attendeeId].vectors;
  const matches: RankedMatch[] = [];
  for (const other of Object.values(attendees)) {
    if (other.person.userId === attendeeId) continue;
    const similarityScore = calculateSimilarity(profile, other.vectors);
    // Only scores above 0 are suggested; the rank stays 0 until the list is sorted
    if (similarityScore > 0) {
      matches.push({ suggestedAttendeeId: other.person.userId, similarityScore, rank: 0 });
    }
  }
  // Highest score first; for the same score, the lower userId first (a negative answer puts first before second)
  matches.sort((first, second) => {
    if (first.similarityScore !== second.similarityScore) return second.similarityScore - first.similarityScore;
    return first.suggestedAttendeeId - second.suggestedAttendeeId;
  });
  // The rank is the position in the sorted list
  let rank = 1;
  for (const match of matches) {
    match.rank = rank;
    rank += 1;
  }
  return matches;
}

// The names that are in both lists, in the order of the first
function both(first: string[], second: string[]) {
  const shared: string[] = [];
  for (const name of first) {
    if (second.includes(name)) shared.push(name);
  }
  return shared;
}

// What the two profiles have in common, per category: the tags the badge shows in colour
export function sharedItems(me: PersonView, other: PersonView): SharedItems {
  const skills = both(other.skills, me.skills);
  const interests = both(other.interests, me.interests);
  const networkingGoals = both(other.networkingGoals, me.networkingGoals);
  return { skills, interests, networkingGoals, total: skills.length + interests.length + networkingGoals.length };
}

// Table 22: a new suggestion is inserted; one shown before keeps its suggestionId and gets the new score. One
// statement does both, so two loads of the page at the same moment cannot insert the same suggestion twice
async function upsertSuggestion(
  attendeeId: number,
  suggestedAttendeeId: number,
  eventId: number,
  similarityScore: number,
) {
  const result = await pool.query(
    `INSERT INTO "ConnectionSuggestion" ("attendeeId", "suggestedAttendeeId", "eventId", "similarityScore")
     VALUES ($1, $2, $3, $4)
     ON CONFLICT ("attendeeId", "suggestedAttendeeId", "eventId") DO UPDATE SET "similarityScore" = $4
     RETURNING "suggestionId"`,
    [attendeeId, suggestedAttendeeId, eventId, similarityScore],
  );
  return result.rows[0].suggestionId;
}

// UC5 steps 2 to 4: the ranked suggestions as the page shows them, each one stored
async function getSuggestions(attendeeId: number, eventId: number) {
  const attendees = await readRegisteredAttendees(eventId);
  // The requests at the event that this attendee sent or received: a request's sender is its suggestion's attendee
  const requests = await pool.query(
    `SELECT "attendeeId", "suggestedAttendeeId", "status"
     FROM "ConnectionRequest" JOIN "ConnectionSuggestion" USING ("suggestionId")
     WHERE "eventId" = $1 AND ("attendeeId" = $2 OR "suggestedAttendeeId" = $2)`,
    [eventId, attendeeId],
  );
  // Contact information is read only for the other attendee of an accepted request, sent or received (3.5.2)
  const accepted = requests.rows.filter((row) => row.status === "ACCEPTED");
  const contacts = await getContactInformation(
    accepted.map((row) => (row.attendeeId === attendeeId ? row.suggestedAttendeeId : row.attendeeId)),
  );
  const me = attendees[attendeeId].person;
  const suggestions: SuggestionView[] = [];
  for (const match of generateRankedSuggestions(attendeeId, attendees)) {
    const person = attendees[match.suggestedAttendeeId].person;
    const suggestionId = await upsertSuggestion(attendeeId, person.userId, eventId, match.similarityScore);
    const sent = requests.rows.find((row) => row.attendeeId === attendeeId && row.suggestedAttendeeId === person.userId);
    const received = requests.rows.find((row) => row.attendeeId === person.userId && row.suggestedAttendeeId === attendeeId);
    // The badge's footer: the request this attendee sent, else the one they received, else Send request
    let action: SuggestionAction;
    if (sent) {
      action = { kind: "sent", status: sent.status };
    } else if (received) {
      action = { kind: "received", status: received.status };
    } else {
      action = { kind: "none" };
    }
    suggestions.push({
      suggestionId,
      rank: match.rank,
      similarityScore: match.similarityScore,
      person,
      shared: sharedItems(me, person),
      action,
      // Shown on the badge only once its request is accepted, as on the Requests page
      contactInformation: action.kind !== "none" && action.status === "ACCEPTED" ? contacts[person.userId] : null,
    });
  }
  return suggestions;
}

// UC5 (Figure 22): one answer for the whole Suggestions page
export async function viewConnectionSuggestions(request: Request, response: Response) {
  const user = await requireLogIn(request, response, "ATTENDEE");
  if (!user) return;
  const eventId = id(request.params.eventId);
  const result = await pool.query(
    `SELECT ${EVENT_COLUMNS},
       (SELECT COUNT(*)::int FROM "EventRegistration"
        WHERE "EventRegistration"."eventId" = "Event"."eventId") AS "registeredCount"
     FROM "Event"
     WHERE "eventId" = $1`,
    [eventId],
  );
  // The page shows "This event doesn't exist"
  if (result.rows.length === 0) {
    response.json({ event: null, ended: false, registered: false, registeredCount: 0, suggestions: [] });
    return;
  }
  // registeredCount is counted, not stored; the other columns are the event
  const { registeredCount, ...event } = result.rows[0];
  const ended = hasEnded(event);
  const registration = await pool.query(
    `SELECT "registrationId" FROM "EventRegistration"
     WHERE "attendeeId" = $1 AND "eventId" = $2 AND "confirmed" = TRUE`,
    [user.userId, eventId],
  );
  const registered = registration.rows.length > 0;
  let suggestions: SuggestionView[] = [];
  // Profiles are shown only to attendees registered for the same event (3.5.2), until the event ends (1.7.4)
  if (registered && !ended) {
    suggestions = await getSuggestions(user.userId, eventId);
  }
  response.json({ event, ended, registered, registeredCount, suggestions });
}

// The Requests page (requests.ts) works out a request's score with the same formula
export { calculateSimilarity };
