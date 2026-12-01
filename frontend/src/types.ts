// The types the pages and the server share, named exactly as the LinkUp data dictionary (Tables 12, 20, 23).

export type Role = "ATTENDEE" | "EVENT_ORGANIZER";
export type RequestStatus = "PENDING" | "ACCEPTED" | "REJECTED";

/** Table 12. passwordHash and emailVerified are never sent to the frontend. */
export interface Users {
  userId: number;
  firstName: string;
  lastName: string;
  email: string;
  role: Role;
}

/** Table 20. eventDate is YYYY-MM-DD, times are HH:MM (24 h); link is the event's own web page, or "" if none. */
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
  link: string;
}
