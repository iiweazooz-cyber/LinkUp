// Sample data for the 4.3 prototype. The same data seeds the database in Chapter 5,
// so every screen shows numbers that agree with each other.
// Names and contact details are fictional (example.com addresses only).

import type {
  ConnectionRequest,
  Event,
  EventRegistration,
  Interest,
  NetworkingGoal,
  ProfessionalProfile,
  ProfileGoal,
  ProfileInterest,
  ProfileSkill,
  RequestStatus,
  Skill,
  Users,
} from "@/types";

/* ---------- Seeded lists (Tables 14 to 16) ---------- */

const skillNames = [
  "Python", "Java", "JavaScript", "SQL", "Data Analysis", "Machine Learning",
  "Deep Learning", "Statistics", "Research Writing", "Power BI", "UI/UX Design",
  "Figma", "Web Development", "Mobile Development", "Cloud Computing", "DevOps",
  "Cybersecurity", "Network Administration", "Business Analysis", "Project Management",
  "Digital Marketing", "Public Speaking", "Blockchain", "Embedded Systems",
];
const interestNames = [
  "Artificial Intelligence", "Healthcare Technology", "FinTech", "EdTech", "Startups",
  "Cybersecurity", "Data Privacy", "Cloud & Infrastructure", "Product Design",
  "Robotics", "Sustainability", "Smart Cities", "E-commerce", "Gaming",
];
// Goals are written so that two people with the same goal are a good match.
const goalNames = [
  "Career opportunities", "Research collaboration", "Project partnership",
  "Startup co-founding", "Knowledge exchange", "Industry networking", "Mentorship",
];

export const skills: Skill[] = skillNames.map((skillName, i) => ({ skillId: i + 1, skillName }));
export const interests: Interest[] = interestNames.map((interestName, i) => ({ interestId: i + 1, interestName }));
export const networkingGoals: NetworkingGoal[] = goalNames.map((goalName, i) => ({ goalId: i + 1, goalName }));

const skillId = (n: string) => skills.find((s) => s.skillName === n)!.skillId;
const interestId = (n: string) => interests.find((s) => s.interestName === n)!.interestId;
const goalId = (n: string) => networkingGoals.find((s) => s.goalName === n)!.goalId;

/* ---------- Users and profiles (Tables 12, 13, 17 to 19) ---------- */

export const users: Users[] = [];
export const professionalProfiles: ProfessionalProfile[] = [];
export const profileSkills: ProfileSkill[] = [];
export const profileInterests: ProfileInterest[] = [];
export const profileGoals: ProfileGoal[] = [];

function addAttendee(
  userId: number,
  firstName: string,
  lastName: string,
  p: { skills: string[]; interests: string[]; goals: string[] },
) {
  const email = `${firstName}.${lastName}`.toLowerCase().replace(/[^a-z.]/g, "") + "@example.com";
  users.push({ userId, firstName, lastName, email, role: "ATTENDEE" });
  const profileId = userId;
  professionalProfiles.push({ profileId, userId, contactInformation: `${email}` });
  p.skills.forEach((n) => profileSkills.push({ profileId, skillId: skillId(n) }));
  p.interests.forEach((n) => profileInterests.push({ profileId, interestId: interestId(n) }));
  p.goals.forEach((n) => profileGoals.push({ profileId, goalId: goalId(n) }));
}

/** The demo attendee: logged in when the prototype opens, and the one the review states change. */
export const DEMO_ATTENDEE_ID = 1;

addAttendee(1, "Faisal", "Alotaibi", {
  skills: ["Python", "Data Analysis", "Machine Learning", "SQL"],
  interests: ["Artificial Intelligence", "Healthcare Technology", "Startups"],
  goals: ["Career opportunities", "Research collaboration"],
});
addAttendee(2, "Sara", "Alqahtani", {
  skills: ["Python", "Machine Learning", "Statistics", "Research Writing"],
  interests: ["Artificial Intelligence", "Healthcare Technology", "Data Privacy"],
  goals: ["Research collaboration", "Knowledge exchange"],
});
addAttendee(3, "Omar", "Alharbi", {
  skills: ["SQL", "Data Analysis", "Power BI"],
  interests: ["FinTech", "Artificial Intelligence", "Startups"],
  goals: ["Career opportunities", "Industry networking"],
});
addAttendee(4, "Noura", "Alshehri", {
  skills: ["UI/UX Design", "Figma", "Web Development"],
  interests: ["Product Design", "EdTech", "Startups"],
  goals: ["Project partnership", "Startup co-founding"],
});
addAttendee(5, "Khalid", "Almutairi", {
  skills: ["Cloud Computing", "DevOps", "Python"],
  interests: ["Cloud & Infrastructure", "Cybersecurity"],
  goals: ["Career opportunities", "Knowledge exchange"],
});
addAttendee(6, "Reem", "Aldosari", {
  skills: ["Machine Learning", "Deep Learning", "Python", "Data Analysis"],
  interests: ["Artificial Intelligence", "Healthcare Technology", "Robotics"],
  goals: ["Research collaboration", "Career opportunities"],
});
addAttendee(7, "Yousef", "Alghamdi", {
  skills: ["Digital Marketing", "Public Speaking"],
  interests: ["E-commerce", "Gaming"],
  goals: ["Industry networking"],
});
addAttendee(8, "Lama", "Alsubaie", {
  skills: ["Statistics", "Research Writing", "SQL"],
  interests: ["Healthcare Technology", "Data Privacy", "Sustainability"],
  goals: ["Research collaboration", "Mentorship"],
});
addAttendee(9, "Hessa", "Alrashid", {
  skills: ["Cybersecurity", "Python", "Network Administration"],
  interests: ["Cybersecurity", "Data Privacy", "Artificial Intelligence"],
  goals: ["Knowledge exchange", "Career opportunities"],
});
addAttendee(10, "Majed", "Alanazi", {
  skills: ["Cybersecurity", "Cloud Computing", "SQL"],
  interests: ["Cybersecurity", "Cloud & Infrastructure"],
  goals: ["Career opportunities", "Project partnership"],
});
addAttendee(11, "Turki", "Alshammari", {
  skills: ["Network Administration", "Cybersecurity"],
  interests: ["Cybersecurity", "Smart Cities"],
  goals: ["Industry networking", "Career opportunities"],
});
addAttendee(12, "Abeer", "Alzahrani", {
  skills: ["Cybersecurity", "Data Analysis", "Statistics"],
  interests: ["Data Privacy", "Artificial Intelligence"],
  goals: ["Research collaboration"],
});

// Attendees of the events Faisal has not joined yet, so registering for them gives suggestions.
addAttendee(13, "Bader", "Alshahrani", {
  skills: ["Python", "Data Analysis", "Business Analysis"],
  interests: ["Startups", "FinTech", "Artificial Intelligence"],
  goals: ["Startup co-founding", "Career opportunities"],
});
addAttendee(14, "Wejdan", "Almalki", {
  skills: ["Project Management", "Data Analysis"],
  interests: ["Startups", "E-commerce"],
  goals: ["Industry networking", "Career opportunities"],
});
addAttendee(15, "Nada", "Alqahtani", {
  skills: ["Machine Learning", "Python", "Statistics"],
  interests: ["Healthcare Technology", "Artificial Intelligence"],
  goals: ["Research collaboration"],
});

// Other registered attendees. Their profiles share nothing with Faisal,
// so they never appear in his suggestions (score 0 = not relevant).
const fillerFirst = ["Ahmed", "Mohammed", "Abdullah", "Fahad", "Saud", "Nawaf", "Bandar", "Rakan", "Ziyad", "Hamad",
  "Maha", "Dana", "Ghada", "Shahad", "Wejdan", "Rawan", "Jood", "Asma", "Hind", "Lulwa"];
const fillerLast = ["Alqahtani", "Alshahrani", "Alzahrani", "Alghamdi", "Alharthi", "Alenezi", "Alsulami", "Alamri",
  "Albalawi", "Aljohani", "Almalki", "Alrasheed"];
const fillerProfiles = [
  { skills: ["Digital Marketing", "Public Speaking"], interests: ["E-commerce"], goals: ["Industry networking"] },
  { skills: ["Mobile Development", "Blockchain"], interests: ["Gaming", "Smart Cities"], goals: ["Startup co-founding"] },
  { skills: ["Embedded Systems"], interests: ["Smart Cities"], goals: ["Industry networking"] },
];
let nextFiller = 100;
function addFillers(count: number): number[] {
  const ids: number[] = [];
  for (let i = 0; i < count; i++) {
    const id = nextFiller++;
    const n = id - 100;
    addAttendee(id, fillerFirst[n % fillerFirst.length], fillerLast[(n * 7) % fillerLast.length], fillerProfiles[n % 3]);
    ids.push(id);
  }
  return ids;
}

// Organizers (no profile: they don't network). In the sample data each has one upcoming event.
const organizer = (userId: number, firstName: string, lastName: string) =>
  users.push({ userId, firstName, lastName, email: `${firstName}.${lastName}@example.com`.toLowerCase(), role: "EVENT_ORGANIZER" });
organizer(20, "Nasser", "Alfaraj");
organizer(21, "Mona", "Alqarni");
organizer(22, "Saad", "Alenezi");
organizer(23, "Huda", "Alsalem");
organizer(24, "Yazeed", "Albaqami");
/** The demo organizer: logged in when the prototype opens. */
export const DEMO_ORGANIZER_ID = 20;

/** Prototype only: every sample account logs in with this password (e.g. faisal.alotaibi@example.com,
 *  nasser.alfaraj@example.com). The backend stores an Argon2id hash in Users.passwordHash instead (3.5.2). */
export const DEMO_PASSWORD = "linkup2026";

/** The prototype's "today". Fixed, so every screenshot shows the same dates and states. */
export const TODAY = "2026-10-14";

/* ---------- Events and registrations (Tables 20, 21) ----------
   LinkUp supports one active event at a time (1.7.4): an attendee is registered for at most
   one event that has not ended yet. Faisal's current event is the Data & AI Career Forum;
   the Cybersecurity Meetup is a past event he attended (it appears in his networking summary). */

export const events: Event[] = [
  { eventId: 1, organizerId: 20, name: "Data & AI Career Forum", category: "Conference", eventDate: "2026-11-17",
    startTime: "09:00", endTime: "14:00", location: "IMSIU Conference Hall, Riyadh", capacity: 120, published: true },
  { eventId: 2, organizerId: 21, name: "UX Design Workshop", category: "Workshop", eventDate: "2026-11-26",
    startTime: "16:00", endTime: "19:00", location: "CCIS Building, Room 2.14, IMSIU", capacity: 30, published: true },
  { eventId: 3, organizerId: 21, name: "Cybersecurity Meetup", category: "Meetup", eventDate: "2026-09-23",
    startTime: "18:00", endTime: "21:00", location: "Riyadh Tech Hub", capacity: 60, published: true },
  { eventId: 4, organizerId: 22, name: "Startup Pitch Exhibition", category: "Exhibition", eventDate: "2026-12-13",
    startTime: "10:00", endTime: "17:00", location: "Riyadh Exhibition Centre, Hall C", capacity: 200, published: true },
  { eventId: 5, organizerId: 23, name: "HealthTech Innovation Summit", category: "Conference", eventDate: "2026-12-21",
    startTime: "09:30", endTime: "15:30", location: "King Fahad Cultural Centre, Riyadh", capacity: 150, published: true },
  { eventId: 6, organizerId: 24, name: "Python Developers Meetup", category: "Meetup", eventDate: "2027-01-14",
    startTime: "19:00", endTime: "21:30", location: "Riyadh Tech Hub", capacity: 80, published: true },
  { eventId: 7, organizerId: 20, name: "Machine Learning Bootcamp", category: "Workshop", eventDate: "2026-09-08",
    startTime: "10:00", endTime: "15:00", location: "IMSIU Conference Hall, Riyadh", capacity: 50, published: true },
];

export const eventRegistrations: EventRegistration[] = [];
let nextRegistration = 1;
function register(eventId: number, attendeeIds: number[]) {
  attendeeIds.forEach((attendeeId) =>
    eventRegistrations.push({ registrationId: nextRegistration++, attendeeId, eventId, confirmed: true }),
  );
}
register(3, [1, 9, 10, 11, 12, ...addFillers(30)]); // past event: 35 attended
register(1, [1, 2, 3, 4, 5, 6, 7, 8, ...addFillers(70)]); // 78 of 120
register(2, addFillers(30)); // 30 of 30: full
register(4, [13, 14, ...addFillers(10)]); // 12 of 200
register(5, [15, ...addFillers(45)]); // 46 of 150
register(6, addFillers(21)); // 21 of 80
register(7, addFillers(46)); // past event of Nasser (the organizer in the prototype): 46 of 50

/* ---------- Connection requests (Table 23) ----------
   Each request belongs to a suggestion: its attendee is the sender and its
   suggested attendee is the recipient. The suggestion rows are created by the
   matching service, so requests are declared here by sender and recipient. */

export interface RequestSeed {
  senderId: number;
  recipientId: number;
  eventId: number;
  status: RequestStatus;
}
export const requestSeeds: RequestSeed[] = [
  { senderId: 1, recipientId: 2, eventId: 1, status: "PENDING" }, // Faisal to Sara
  { senderId: 1, recipientId: 6, eventId: 1, status: "ACCEPTED" }, // Faisal to Reem
  { senderId: 1, recipientId: 12, eventId: 3, status: "REJECTED" }, // Faisal to Abeer
  { senderId: 3, recipientId: 1, eventId: 1, status: "PENDING" }, // Omar to Faisal
  { senderId: 8, recipientId: 1, eventId: 1, status: "PENDING" }, // Lama to Faisal
  { senderId: 5, recipientId: 1, eventId: 1, status: "PENDING" }, // Khalid to Faisal
  { senderId: 9, recipientId: 1, eventId: 3, status: "ACCEPTED" }, // Hessa to Faisal (past event, answered)
  { senderId: 10, recipientId: 1, eventId: 3, status: "ACCEPTED" }, // Majed to Faisal
  { senderId: 11, recipientId: 1, eventId: 3, status: "REJECTED" }, // Turki to Faisal
];

export const connectionRequests: ConnectionRequest[] = [];
