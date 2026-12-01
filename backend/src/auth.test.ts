import { test, after } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { app } from "./app.ts";
import { pool } from "./db.ts";
import { emailToken } from "./auth.ts";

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

// Sends a JSON body, as the pages do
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

async function userIdOf(email: string): Promise<number> {
  return (await pool.query('SELECT "userId" FROM "Users" WHERE "email" = $1', [email])).rows[0].userId;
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

test("sign up creates an unconfirmed account and no session; log in without the link gives 403", async () => {
  const response = await post("/api/signup", {
    role: "ATTENDEE",
    firstName: " New ",
    lastName: "Attendee",
    email: " New.Attendee@Example.com ",
    password: "a new password",
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
  // No session cookie: the account is used only after its email is confirmed (3.5.2)
  assert.deepEqual(response.headers.getSetCookie(), []);
  const stored = await pool.query(
    'SELECT "firstName", "lastName", "role", "passwordHash", "emailVerified" FROM "Users" WHERE "email" = $1',
    ["new.attendee@example.com"],
  );
  assert.equal(stored.rows.length, 1);
  assert.equal(stored.rows[0].firstName, "New");
  assert.equal(stored.rows[0].lastName, "Attendee");
  assert.equal(stored.rows[0].role, "ATTENDEE");
  assert.equal(stored.rows[0].emailVerified, false);
  // Only the Argon2id hash is stored, with the OWASP settings
  assert.ok(stored.rows[0].passwordHash.startsWith("$argon2id$v=19$m=19456,p=1,t=2$"));

  // The right password without the link's token: 403, no session, and the server sends a new link
  const early = await post("/api/login", { email: "new.attendee@example.com", password: "a new password" });
  assert.equal(early.status, 403);
  assert.deepEqual(await early.json(), { ok: false, unconfirmed: true });
  assert.deepEqual(early.headers.getSetCookie(), []);
  // A wrong password gets the same 401 as before, so it says nothing about the account
  const wrong = await post("/api/login", { email: "new.attendee@example.com", password: "a wrong password" });
  assert.equal(wrong.status, 401);
  assert.deepEqual(await wrong.json(), { ok: false, invalid: true });
});

test("log in with the emailed link's token confirms the email; later log ins need no token", async () => {
  const userId = await userIdOf("new.attendee@example.com");
  const newAttendee = {
    userId,
    firstName: "New",
    lastName: "Attendee",
    email: "new.attendee@example.com",
    role: "ATTENDEE",
  };
  const confirming = await post("/api/login", {
    email: "new.attendee@example.com",
    password: "a new password",
    token: emailToken(userId),
  });
  assert.equal(confirming.status, 200);
  assert.deepEqual(await confirming.json(), { ok: true, user: newAttendee });
  const me = await getMe(sessionCookie(confirming));
  assert.equal(me.status, 200);
  assert.deepEqual(await me.json(), { ok: true, user: newAttendee });
  const stored = await pool.query('SELECT "emailVerified" FROM "Users" WHERE "userId" = $1', [userId]);
  assert.equal(stored.rows[0].emailVerified, true);

  // Once confirmed, the token is not needed, and any token is ignored
  const later = await post("/api/login", { email: "new.attendee@example.com", password: "a new password" });
  assert.equal(later.status, 200);
  assert.deepEqual(await later.json(), { ok: true, user: newAttendee });
  const oldLink = await post("/api/login", {
    email: "new.attendee@example.com",
    password: "a new password",
    token: "changed",
  });
  assert.equal(oldLink.status, 200);
});

test("only the account's own unchanged token, within 24 hours and with the right password, confirms it", async () => {
  await post("/api/signup", {
    role: "EVENT_ORGANIZER",
    firstName: "Link",
    lastName: "Tester",
    email: "link.tester@example.com",
    password: "a new password",
  });
  const userId = await userIdOf("link.tester@example.com");
  const [, expiry, signature] = emailToken(userId).split(".");
  const refused = [
    // Faisal's token, a changed userId, a changed expiry, a link made 25 hours ago, and no token
    emailToken(1),
    `${userId - 1}.${expiry}.${signature}`,
    `${userId}.${Number(expiry) + 1}.${signature}`,
    emailToken(userId, Date.now() - 25 * 60 * 60 * 1000),
    "",
  ];
  for (const token of refused) {
    const response = await post("/api/login", { email: "link.tester@example.com", password: "a new password", token });
    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), { ok: false, unconfirmed: true });
  }
  // The right token with a wrong password
  const wrongPassword = await post("/api/login", {
    email: "link.tester@example.com",
    password: "a wrong password",
    token: emailToken(userId),
  });
  assert.equal(wrongPassword.status, 401);
  const stored = await pool.query('SELECT "emailVerified" FROM "Users" WHERE "userId" = $1', [userId]);
  assert.equal(stored.rows[0].emailVerified, false);

  // The token made into a session cookie (cookie-parser's "s:", and base64 instead of base64url) is refused:
  // "verify-email." in the signed text makes the two signatures differ
  const base64 = Buffer.from(signature, "base64url").toString("base64").replace(/=+$/, "");
  const asCookie = await getMe(`session=${encodeURIComponent(`s:${userId}.${expiry}.${base64}`)}`);
  assert.equal(asCookie.status, 401);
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
