// Mock API for the prototype. In Chapter 5 each function here calls the FastAPI
// backend instead, with the same name and return shape, so the pages don't change.

import type { ConnectionSuggestion, Event, RequestStatus } from "@/types";
import {
  connectionRequests,
  events,
  eventRegistrations,
  interests,
  networkingGoals,
  professionalProfiles,
  requestSeeds,
  skills,
  users,
} from "@/mocks/data";
import {
  calculateSimilarity,
  categoryScores,
  generateRankedSuggestions,
  profileVectors,
  type CategoryScores,
} from "@/services/matching";

/* ---------- ConnectionSuggestion rows (Table 22) ---------- */

const connectionSuggestions: ConnectionSuggestion[] = [];
let nextSuggestionId = 1;
let nextRequestId = 1;

function upsertSuggestion(attendeeId: number, suggestedAttendeeId: number, eventId: number, similarityScore: number) {
  const existing = connectionSuggestions.find(
    (s) => s.attendeeId === attendeeId && s.suggestedAttendeeId === suggestedAttendeeId && s.eventId === eventId,
  );
  if (existing) {
    existing.similarityScore = similarityScore;
    return existing;
  }
  const row = { suggestionId: nextSuggestionId++, attendeeId, suggestedAttendeeId, eventId, similarityScore };
  connectionSuggestions.push(row);
  return row;
}

// Create the suggestion behind every seeded request, then the request itself.
for (const seed of requestSeeds) {
  const score = calculateSimilarity(profileVectors(seed.senderId), profileVectors(seed.recipientId));
  const suggestion = upsertSuggestion(seed.senderId, seed.recipientId, seed.eventId, score);
  connectionRequests.push({ requestId: nextRequestId++, suggestionId: suggestion.suggestionId, status: seed.status });
}

/* ---------- View helpers ---------- */

export interface PersonView {
  userId: number;
  firstName: string;
  lastName: string;
  skills: string[];
  interests: string[];
  networkingGoals: string[];
}

export function personView(userId: number): PersonView {
  const u = users.find((x) => x.userId === userId)!;
  const v = profileVectors(userId);
  return {
    userId,
    firstName: u.firstName,
    lastName: u.lastName,
    skills: v.skillIds.map((id) => skills.find((s) => s.skillId === id)!.skillName),
    interests: v.interestIds.map((id) => interests.find((s) => s.interestId === id)!.interestName),
    networkingGoals: v.goalIds.map((id) => networkingGoals.find((s) => s.goalId === id)!.goalName),
  };
}

export function getEvent(eventId: number): Event | undefined {
  return events.find((e) => e.eventId === eventId);
}

export function registeredCount(eventId: number): number {
  return eventRegistrations.filter((r) => r.eventId === eventId).length;
}

export function getContactInformation(userId: number): string {
  return professionalProfiles.find((p) => p.userId === userId)?.contactInformation ?? "";
}

/* ---------- UC5: View Connection Suggestions ---------- */

export type SuggestionAction =
  | { kind: "none" }
  | { kind: "sent"; status: RequestStatus }
  | { kind: "received"; status: RequestStatus };

/** What the two profiles have in common, per category (shown in colour on the badge). */
export interface SharedItems {
  skills: string[];
  interests: string[];
  networkingGoals: string[];
  total: number;
}

export interface SuggestionView {
  suggestionId: number;
  rank: number;
  similarityScore: number;
  person: PersonView;
  shared: SharedItems;
  /** Per-category part of the score (computed, not stored). */
  breakdown: CategoryScores;
  action: SuggestionAction;
}

function sharedItems(me: PersonView, other: PersonView): SharedItems {
  const both = (a: string[], b: string[]) => a.filter((x) => b.includes(x));
  const skills = both(other.skills, me.skills);
  const interests = both(other.interests, me.interests);
  const networkingGoals = both(other.networkingGoals, me.networkingGoals);
  return { skills, interests, networkingGoals, total: skills.length + interests.length + networkingGoals.length };
}

function requestBetween(senderId: number, recipientId: number, eventId: number) {
  const s = connectionSuggestions.find(
    (x) => x.attendeeId === senderId && x.suggestedAttendeeId === recipientId && x.eventId === eventId,
  );
  return s ? connectionRequests.find((r) => r.suggestionId === s.suggestionId) : undefined;
}

export function getSuggestions(attendeeId: number, eventId: number): SuggestionView[] {
  const me = personView(attendeeId);
  const myVectors = profileVectors(attendeeId);
  return generateRankedSuggestions(attendeeId, eventId).map((m) => {
    const row = upsertSuggestion(attendeeId, m.suggestedAttendeeId, eventId, m.similarityScore);
    const sent = requestBetween(attendeeId, m.suggestedAttendeeId, eventId);
    const received = requestBetween(m.suggestedAttendeeId, attendeeId, eventId);
    const action: SuggestionAction = sent
      ? { kind: "sent", status: sent.status }
      : received
        ? { kind: "received", status: received.status }
        : { kind: "none" };
    return {
      suggestionId: row.suggestionId,
      rank: m.rank,
      similarityScore: row.similarityScore,
      person: personView(m.suggestedAttendeeId),
      shared: sharedItems(me, personView(m.suggestedAttendeeId)),
      breakdown: categoryScores(myVectors, profileVectors(m.suggestedAttendeeId)),
      action,
    };
  });
}

/* ---------- UC6: Send Connection Request ---------- */

export function sendConnectionRequest(suggestionId: number): RequestStatus {
  const existing = connectionRequests.find((r) => r.suggestionId === suggestionId);
  if (existing) return existing.status; // one request per suggestion (UNIQUE suggestionId)
  connectionRequests.push({ requestId: nextRequestId++, suggestionId, status: "PENDING" });
  return "PENDING";
}

export function pendingIncomingCount(attendeeId: number): number {
  return connectionRequests.filter((r) => {
    const s = connectionSuggestions.find((x) => x.suggestionId === r.suggestionId);
    return s?.suggestedAttendeeId === attendeeId && r.status === "PENDING";
  }).length;
}
