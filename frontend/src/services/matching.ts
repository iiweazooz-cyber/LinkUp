// MatchingService (Figure 16). v1 formula, to be confirmed in the report (Figure 22 paragraph):
// similarityScore = average of the cosine similarities of the two attendees'
// skills, interests and networking goals. Cosine of two sets = shared / sqrt(|A| x |B|).
// The result is 0 to 1, rounded to 4 decimals to match DECIMAL(7,4).

import {
  eventRegistrations,
  profileGoals,
  profileInterests,
  profileSkills,
  professionalProfiles,
} from "@/mocks/data";

/** Matching settings (report section 3.5.6): equal weights, kept in one place. */
export const MATCHING_WEIGHTS = { skills: 1 / 3, interests: 1 / 3, goals: 1 / 3 };

export interface ProfileVectors {
  skillIds: number[];
  interestIds: number[];
  goalIds: number[];
}

export function profileVectors(userId: number): ProfileVectors {
  const profile = professionalProfiles.find((p) => p.userId === userId);
  if (!profile) return { skillIds: [], interestIds: [], goalIds: [] };
  const id = profile.profileId;
  return {
    skillIds: profileSkills.filter((r) => r.profileId === id).map((r) => r.skillId),
    interestIds: profileInterests.filter((r) => r.profileId === id).map((r) => r.interestId),
    goalIds: profileGoals.filter((r) => r.profileId === id).map((r) => r.goalId),
  };
}

function cosine(a: number[], b: number[]): number {
  if (a.length === 0 || b.length === 0) return 0;
  const inB = new Set(b);
  const shared = a.filter((x) => inB.has(x)).length;
  return shared / Math.sqrt(a.length * b.length);
}

/** The three parts of the score, one per category (0 to 1). Used to show how the score is made. */
export interface CategoryScores {
  skills: number;
  interests: number;
  goals: number;
}

export function categoryScores(profileA: ProfileVectors, profileB: ProfileVectors): CategoryScores {
  return {
    skills: cosine(profileA.skillIds, profileB.skillIds),
    interests: cosine(profileA.interestIds, profileB.interestIds),
    goals: cosine(profileA.goalIds, profileB.goalIds),
  };
}

export function calculateSimilarity(profileA: ProfileVectors, profileB: ProfileVectors): number {
  const w = MATCHING_WEIGHTS;
  const c = categoryScores(profileA, profileB);
  const score = w.skills * c.skills + w.interests * c.interests + w.goals * c.goals;
  return Math.round(score * 10000) / 10000;
}

export interface RankedMatch {
  suggestedAttendeeId: number;
  similarityScore: number;
  rank: number; // derived (Figure 16 "/rank"), never stored
}

/** Compares the attendee with every other attendee registered in the same event.
 *  Only relevant matches (score above 0) are returned, highest score first. */
export function generateRankedSuggestions(attendeeId: number, eventId: number): RankedMatch[] {
  const me = profileVectors(attendeeId);
  return eventRegistrations
    .filter((r) => r.eventId === eventId && r.attendeeId !== attendeeId)
    .map((r) => ({
      suggestedAttendeeId: r.attendeeId,
      similarityScore: calculateSimilarity(me, profileVectors(r.attendeeId)),
    }))
    .filter((m) => m.similarityScore > 0)
    .sort((a, b) => b.similarityScore - a.similarityScore || a.suggestedAttendeeId - b.suggestedAttendeeId)
    .map((m, i) => ({ ...m, rank: i + 1 }));
}
