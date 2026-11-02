import { test, after } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { app } from "./app.ts";
import { pool } from "./db.ts";

const server = app.listen(0);
await once(server, "listening");
const { port } = server.address() as AddressInfo;

after(async () => {
  server.close();
  await pool.end();
});

const faisal = {
  userId: 1,
  firstName: "Faisal",
  lastName: "Alotaibi",
  email: "faisal.alotaibi@example.com",
  role: "ATTENDEE",
};
const nasser = {
  userId: 268,
  firstName: "Nasser",
  lastName: "Alfaraj",
  email: "nasser.alfaraj@example.com",
  role: "EVENT_ORGANIZER",
};
const faisalLogIn = { email: "faisal.alotaibi@example.com", password: "linkup2026" };
const emptySignUpErrors = {
  role: "Choose Attendee or Event Organizer.",
  firstName: "Add your first name.",
  lastName: "Add your last name.",
  email: "Add your email.",
  password: "Add a password.",
};

// Sends a JSON body, as the pages will
function post(path: string, body: object, cookie = "") {
  return fetch(`http://localhost:${port}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify(body),
  });
}

function getMe(cookie = "") {
  return fetch(`http://localhost:${port}/api/me`, { headers: { Cookie: cookie } });
}

// The part of Set-Cookie that a browser keeps and sends back: "session=<value>"
function sessionCookie(response: Response) {
  return response.headers.getSetCookie()[0].split(";")[0];
}

test("Faisal and Nasser log in with linkup2026 and get their roles", async () => {
  const response = await post("/api/login", faisalLogIn);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, user: faisal });
  // Signed by cookie-parser ("s:" is sent as s%3A), holds userId 1, and lasts 8 hours (28800 seconds)
  const setCookie = response.headers.getSetCookie()[0];
  assert.ok(setCookie.startsWith("session=s%3A1."));
  assert.ok(setCookie.includes("Max-Age=28800"));
  assert.ok(setCookie.includes("HttpOnly"));
  assert.ok(setCookie.includes("SameSite=Lax"));

  const organizer = await post("/api/login", { email: "nasser.alfaraj@example.com", password: "linkup2026" });
  assert.equal(organizer.status, 200);
  assert.deepEqual(await organizer.json(), { ok: true, user: nasser });
});

test("an email in capitals with spaces still logs in", async () => {
  const response = await post("/api/login", { email: "  FAISAL.ALOTAIBI@EXAMPLE.COM ", password: "linkup2026" });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, user: faisal });
});

test("a wrong password and an unknown email get the same 401 answer", async () => {
  const wrongPassword = await post("/api/login", { email: "faisal.alotaibi@example.com", password: "linkup2025" });
  assert.equal(wrongPassword.status, 401);
  assert.deepEqual(await wrongPassword.json(), { ok: false, invalid: true });

  const unknownEmail = await post("/api/login", { email: "nobody@example.com", password: "linkup2026" });
  assert.equal(unknownEmail.status, 401);
  assert.deepEqual(await unknownEmail.json(), { ok: false, invalid: true });
});

test("empty and badly formatted fields get the store.ts messages", async () => {
  const emptyLogIn = await post("/api/login", { email: " ", password: "" });
  assert.equal(emptyLogIn.status, 400);
  assert.deepEqual(await emptyLogIn.json(), {
    ok: false,
    errors: { email: "Enter your email.", password: "Enter your password." },
  });

  const badLogIn = await post("/api/login", { email: "faisal.alotaibi", password: "linkup2026" });
  assert.equal(badLogIn.status, 400);
  assert.deepEqual(await badLogIn.json(), {
    ok: false,
    errors: { email: "Enter an email address like name@example.com." },
  });

  const emptySignUp = await post("/api/signup", { role: "", firstName: " ", lastName: "", email: "", password: "" });
  assert.equal(emptySignUp.status, 400);
  assert.deepEqual(await emptySignUp.json(), { ok: false, errors: emptySignUpErrors });

  const badSignUp = await post("/api/signup", {
    role: "ADMIN",
    firstName: "New",
    lastName: "Attendee",
    email: "new.attendee@example",
    password: "a new password",
  });
  assert.equal(badSignUp.status, 400);
  assert.deepEqual(await badSignUp.json(), {
    ok: false,
    errors: {
      role: "Choose Attendee or Event Organizer.",
      email: "Enter an email address like name@example.com.",
    },
  });
});

test("a missing or non-text field gets the same messages", async () => {
  // No body at all, as curl or Postman could send
  const noBody = await fetch(`http://localhost:${port}/api/signup`, { method: "POST" });
  assert.equal(noBody.status, 400);
  assert.deepEqual(await noBody.json(), { ok: false, errors: emptySignUpErrors });

  const notText = await post("/api/login", { email: ["faisal.alotaibi@example.com"], password: 20262026 });
  assert.equal(notText.status, 400);
  assert.deepEqual(await notText.json(), {
    ok: false,
    errors: { email: "Enter your email.", password: "Enter your password." },
  });
});

test("sign up creates the account, logs the new user in, and the new user can log in again", async () => {
  const response = await post("/api/signup", {
    role: "ATTENDEE",
    firstName: " New ",
    lastName: "Attendee",
    email: " New.Attendee@Example.com ",
    password: "a new password",
  });
  assert.equal(response.status, 200);
  const stored = await pool.query('SELECT "userId", "passwordHash" FROM "Users" WHERE "email" = $1', [
    "new.attendee@example.com",
  ]);
  const newAttendee = {
    userId: stored.rows[0].userId,
    firstName: "New",
    lastName: "Attendee",
    email: "new.attendee@example.com",
    role: "ATTENDEE",
  };
  assert.deepEqual(await response.json(), { ok: true, user: newAttendee });
  // Only the Argon2id hash is stored, with the OWASP settings
  assert.ok(stored.rows[0].passwordHash.startsWith("$argon2id$v=19$m=19456,p=1,t=2$"));

  // Signing up also logged the new user in
  const me = await getMe(sessionCookie(response));
  assert.equal(me.status, 200);
  assert.deepEqual(await me.json(), { ok: true, user: newAttendee });

  const logInAgain = await post("/api/login", { email: "new.attendee@example.com", password: "a new password" });
  assert.equal(logInAgain.status, 200);
  assert.deepEqual(await logInAgain.json(), { ok: true, user: newAttendee });
});

test("sign up refuses a used email, a 7-character password and a 51-character first name", async () => {
  const response = await post("/api/signup", {
    role: "ATTENDEE",
    firstName: "F".repeat(51),
    lastName: "Alotaibi",
    email: "Faisal.Alotaibi@Example.com",
    password: "1234567",
  });
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    ok: false,
    errors: {
      firstName: "Use at most 50 characters.",
      email: "An account with this email already exists. Log in instead.",
      password: "Use at least 8 characters.",
    },
  });

  const tooLong = await post("/api/signup", {
    role: "EVENT_ORGANIZER",
    firstName: "New",
    lastName: "L".repeat(51),
    // 101 characters
    email: "a".repeat(89) + "@example.com",
    password: "p".repeat(129),
  });
  assert.equal(tooLong.status, 400);
  assert.deepEqual(await tooLong.json(), {
    ok: false,
    errors: {
      lastName: "Use at most 50 characters.",
      email: "Use at most 100 characters.",
      password: "Use at most 128 characters.",
    },
  });
});

test("/api/me works with the cookie and gives 401 without it and with a changed cookie", async () => {
  const cookie = sessionCookie(await post("/api/login", faisalLogIn));
  const me = await getMe(cookie);
  assert.equal(me.status, 200);
  assert.deepEqual(await me.json(), { ok: true, user: faisal });

  const noCookie = await getMe();
  assert.equal(noCookie.status, 401);
  assert.deepEqual(await noCookie.json(), { ok: false, invalid: true });

  // userId 1 changed to 2: the signature no longer matches
  const changedCookie = cookie.replace("session=s%3A1.", "session=s%3A2.");
  assert.notEqual(changedCookie, cookie);
  const changed = await getMe(changedCookie);
  assert.equal(changed.status, 401);

  // Written by hand, without a signature
  const handWritten = await getMe("session=1.9999999999999");
  assert.equal(handWritten.status, 401);
});

test("after log out, /api/me gives 401", async () => {
  const cookie = sessionCookie(await post("/api/login", faisalLogIn));
  const loggedOut = await post("/api/logout", {}, cookie);
  assert.equal(loggedOut.status, 200);
  assert.deepEqual(await loggedOut.json(), { ok: true });
  // The answer tells the browser to delete the cookie: empty, and expired in 1970
  const setCookie = loggedOut.headers.getSetCookie()[0];
  assert.ok(setCookie.startsWith("session=;"));
  assert.ok(setCookie.includes("Expires=Thu, 01 Jan 1970 00:00:00 GMT"));
  const me = await getMe(sessionCookie(loggedOut));
  assert.equal(me.status, 401);

  // Log out also needs a logged-in user
  const notLoggedIn = await post("/api/logout", {});
  assert.equal(notLoggedIn.status, 401);
});
