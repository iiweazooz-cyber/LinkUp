// Who is logged in. The prototype opens with the two demo accounts logged in, so every page
// can be opened directly for review: Faisal Alotaibi (attendee) and Nasser Alfaraj (organizer).
// Log In and Sign Up (UC1) change it. In the backend it comes from the login session cookie.
// Pages read the logged-in user only from here, never from the sample data.

import type { Users } from "@/types";
import { DEMO_ATTENDEE_ID, DEMO_ORGANIZER_ID } from "@/mocks/data";

export let CURRENT_ATTENDEE_ID = DEMO_ATTENDEE_ID;
export let CURRENT_ORGANIZER_ID = DEMO_ORGANIZER_ID;
/** True right after Sign Up, so the home page says "Welcome" instead of "Welcome back". */
export let NEW_ACCOUNT = false;

/** UC1 step 7: the user is logged in; the caller then opens the home page of their role. */
export function startSession(user: Users, newAccount: boolean) {
  if (user.role === "ATTENDEE") CURRENT_ATTENDEE_ID = user.userId;
  else CURRENT_ORGANIZER_ID = user.userId;
  NEW_ACCOUNT = newAccount;
}

/** The home page of each role (UC1: "the correct home page based on their role"). */
export function homeOf(user: Users) {
  return user.role === "ATTENDEE" ? "/" : "/organizer";
}
