// Types named exactly as the LinkUp data dictionary (Tables 12 to 23).
// Never rename a type or field here without changing the report first.

export type Role = "ATTENDEE" | "EVENT_ORGANIZER";
export type RequestStatus = "PENDING" | "ACCEPTED" | "REJECTED";

/** Table 12. passwordHash is never sent to the frontend. */
export interface Users {
  userId: number;
  firstName: string;
  lastName: string;
  email: string;
  role: Role;
}

/** Table 13 */
export interface ProfessionalProfile {
  profileId: number;
  userId: number;
  contactInformation: string;
}

/** Tables 14 to 16 */
export interface Skill {
  skillId: number;
  skillName: string;
}
export interface Interest {
  interestId: number;
  interestName: string;
}
export interface NetworkingGoal {
  goalId: number;
  goalName: string;
}

/** Tables 17 to 19 */
export interface ProfileSkill {
  profileId: number;
  skillId: number;
}
export interface ProfileInterest {
  profileId: number;
  interestId: number;
}
export interface ProfileGoal {
  profileId: number;
  goalId: number;
}

/** Table 20. eventDate is YYYY-MM-DD, times are HH:MM (24 h). */
export interface Event {
  eventId: number;
  organizerId: number;
  name: string;
  category: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  location: string;
  capacity: number;
  published: boolean;
}

/** Table 21 */
export interface EventRegistration {
  registrationId: number;
  attendeeId: number;
  eventId: number;
  confirmed: boolean;
}

/** Table 22. similarityScore is 0 to 1 with 4 decimals, DECIMAL(7,4). */
export interface ConnectionSuggestion {
  suggestionId: number;
  attendeeId: number;
  suggestedAttendeeId: number;
  eventId: number;
  similarityScore: number;
}

/** Table 23 */
export interface ConnectionRequest {
  requestId: number;
  suggestionId: number;
  status: RequestStatus;
}
