// Who is logged in. The server knows it from the session cookie (UC1); the pages read it from here.
// main.tsx asks the server once when LinkUp opens (the cookie stays after a reload), Log In sets it,
// and Log out clears it.

import type { Users } from "@/types";

/** The logged-in user (Table 12 without passwordHash), or null when nobody is logged in. */
export let CURRENT_USER: Users | null = null;
/** True for a log in from the confirmation link (a new account), so the home page says "Welcome"
 *  instead of "Welcome back". */
export let NEW_ACCOUNT = false;

/** When LinkUp opens: GET /api/me answers the user of the session cookie, or 401 when there is none. */
export async function loadSession() {
  const response = await fetch("/api/me");
  if (response.ok) CURRENT_USER = (await response.json()).user;
}

/** UC1 step 7: the user is logged in; the caller then opens the home page of their role. */
export function startSession(user: Users, newAccount: boolean) {
  CURRENT_USER = user;
  NEW_ACCOUNT = newAccount;
}

/** Log out: the server clears the session cookie. */
export async function endSession() {
  await fetch("/api/logout", { method: "POST" });
  CURRENT_USER = null;
}

/** The home page of each role (UC1: "the correct home page based on their role"). */
export function homeOf(user: Pick<Users, "role">) {
  return user.role === "ATTENDEE" ? "/" : "/organizer";
}
