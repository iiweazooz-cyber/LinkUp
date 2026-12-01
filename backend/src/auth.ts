import { createHmac, timingSafeEqual } from "node:crypto";
import argon2 from "argon2";
import type { Request, Response } from "express";
import { createTransport } from "nodemailer";
import type { Role, Users } from "../../frontend/src/types.ts";
import { pool } from "./db.ts";

// OWASP ASVS 5.0, 6.2.1 and 6.2.5: at least 8 characters, no rules about character types
const MIN_PASSWORD = 8;
// The maxLength of the password field on the pages
const MAX_PASSWORD = 128;
// Table 12: firstName and lastName VARCHAR(50), email VARCHAR(100)
const MAX_NAME = 50;
const MAX_EMAIL = 100;
// The email format, also for the contact email on My profile (profile.ts)
export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// 8 hours in milliseconds
const SESSION_DURATION = 8 * 60 * 60 * 1000;
// A confirmation link works for 24 hours (OWASP: such links must expire)
const LINK_DURATION = 24 * 60 * 60 * 1000;
// SERIAL IDs are INTs: from 1 to 2147483647
const MAX_ID = 2147483647;

// The confirmation emails go out from LinkUp's Gmail account through Gmail's SMTP server, with an App Password.
// GMAIL_USER and GMAIL_APP_PASSWORD are only in Render's Environment; without them (a laptop, the tests) the link
// is printed in the terminal instead
const mailer =
  process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD
    ? createTransport({
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD },
      })
    : undefined;

interface SignUpForm {
  role: string;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

interface LogInForm {
  email: string;
  password: string;
}

// A field that is missing or not text counts as empty
export function text(value: unknown) {
  return typeof value === "string" ? value : "";
}

// A path ID that is not a whole number from 1 to 2147483647 ("abc", "1.5") becomes 0, which matches no row;
// PostgreSQL would refuse it with an error
export function id(value: unknown) {
  const number = Number(value);
  if (Number.isInteger(number) && number >= 1 && number <= MAX_ID) return number;
  return 0;
}

function logInFormErrors(form: LogInForm) {
  const errors: Partial<Record<keyof LogInForm, string>> = {};
  if (!form.email) errors.email = "Enter your email.";
  else if (!EMAIL.test(form.email)) errors.email = "Enter an email address like name@example.com.";
  if (!form.password) errors.password = "Enter your password.";
  return errors;
}

async function signUpFormErrors(form: SignUpForm) {
  const errors: Partial<Record<keyof SignUpForm, string>> = {};
  if (form.role !== "ATTENDEE" && form.role !== "EVENT_ORGANIZER") errors.role = "Choose Attendee or Event Organizer.";
  if (!form.firstName) errors.firstName = "Add your first name.";
  else if (form.firstName.length > MAX_NAME) errors.firstName = `Use at most ${MAX_NAME} characters.`;
  if (!form.lastName) errors.lastName = "Add your last name.";
  else if (form.lastName.length > MAX_NAME) errors.lastName = `Use at most ${MAX_NAME} characters.`;
  if (!form.email) errors.email = "Add your email.";
  else if (!EMAIL.test(form.email)) errors.email = "Enter an email address like name@example.com.";
  else if (form.email.length > MAX_EMAIL) errors.email = `Use at most ${MAX_EMAIL} characters.`;
  else if (await findByEmail(form.email)) errors.email = "An account with this email already exists. Log in instead.";
  if (!form.password) errors.password = "Add a password.";
  else if (form.password.length < MIN_PASSWORD) errors.password = `Use at least ${MIN_PASSWORD} characters.`;
  else if (form.password.length > MAX_PASSWORD) errors.password = `Use at most ${MAX_PASSWORD} characters.`;
  return errors;
}

async function findByEmail(email: string): Promise<Users | undefined> {
  const result = await pool.query(
    'SELECT "userId", "firstName", "lastName", "email", "role" FROM "Users" WHERE "email" = $1',
    [email],
  );
  return result.rows[0];
}

// User.authenticate(password) in Figure 16; the only place that reads passwordHash
async function authenticate(user: Users, password: string) {
  const result = await pool.query('SELECT "passwordHash" FROM "Users" WHERE "userId" = $1', [user.userId]);
  return argon2.verify(result.rows[0].passwordHash, password);
}

function startSession(response: Response, userId: number) {
  const expiry = Date.now() + SESSION_DURATION;
  response.cookie("session", `${userId}.${expiry}`, {
    signed: true,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_DURATION,
  });
}

async function sessionUser(request: Request): Promise<Users | undefined> {
  const session = request.signedCookies.session;
  // undefined: there is no cookie; false: someone changed it
  if (!session) return undefined;
  const [userId, expiry] = session.split(".");
  if (Number(expiry) < Date.now()) return undefined;
  const result = await pool.query(
    'SELECT "userId", "firstName", "lastName", "email", "role" FROM "Users" WHERE "userId" = $1',
    [userId],
  );
  return result.rows[0];
}

// Used by every route of UC2 to UC8 (3.5.2): returns the user, or answers 401 or 403
export async function requireLogIn(request: Request, response: Response, role: Role): Promise<Users | undefined> {
  const user = await sessionUser(request);
  if (!user) {
    response.status(401).json({ ok: false, invalid: true });
    return undefined;
  }
  if (user.role !== role) {
    response.status(403).json({ ok: false });
    return undefined;
  }
  return user;
}

// The signature of a confirmation link. "verify-email." keeps it from ever matching the session cookie's
// signature, which signs "userId.expiry" with the same secret
function linkSignature(userId: number, expiry: number) {
  return createHmac("sha256", process.env.SESSION_SECRET!)
    .update(`verify-email.${userId}.${expiry}`)
    .digest("base64url");
}

// The token in a confirmation link: userId.expiry.signature, valid for 24 hours (exported for the tests)
export function emailToken(userId: number, now = Date.now()) {
  const expiry = now + LINK_DURATION;
  return `${userId}.${expiry}.${linkSignature(userId, expiry)}`;
}

// The userId of a token that nobody changed and that has not expired; 0 for any other token
function tokenUserId(token: string) {
  const [userId, expiry, signature = ""] = token.split(".");
  const expected = Buffer.from(linkSignature(Number(userId), Number(expiry)));
  const given = Buffer.from(signature);
  // timingSafeEqual takes the same time however many characters match; it needs two equal lengths
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return 0;
  if (Number(expiry) < Date.now()) return 0;
  return id(userId);
}

// UC1: emails the user the link to confirm their email, or prints it when no Gmail account is set. The link opens
// Log in with the token after "#": a browser never sends that part to the server, so only a log in sends the token
async function sendConfirmationLink(user: Users) {
  const link = `${process.env.APP_URL ?? "http://localhost:5173"}/#/login?token=${emailToken(user.userId)}`;
  if (!mailer) {
    console.log(`Confirmation link for ${user.email}: ${link}`);
    return;
  }
  await mailer.sendMail({
    from: `LinkUp <${process.env.GMAIL_USER}>`,
    to: user.email,
    subject: "Confirm your LinkUp email",
    text: [
      `Hello ${user.firstName},`,
      "",
      "To confirm your email, open this link and log in to LinkUp:",
      link,
      "",
      "The link works for 24 hours. If you didn't sign up for LinkUp, you can ignore this email.",
    ].join("\n"),
  });
}

export async function signUp(request: Request, response: Response) {
  // Express 5 leaves body undefined when the request has no JSON body
  const body = request.body ?? {};
  const form: SignUpForm = {
    role: text(body.role),
    firstName: text(body.firstName).trim(),
    lastName: text(body.lastName).trim(),
    email: text(body.email).trim().toLowerCase(),
    password: text(body.password),
  };
  const errors = await signUpFormErrors(form);
  if (Object.keys(errors).length > 0) {
    response.status(400).json({ ok: false, errors });
    return;
  }
  // Only the Argon2id hash is stored (3.5.2), with the OWASP minimum settings, as in seed.sql
  const passwordHash = await argon2.hash(form.password, {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });
  const result = await pool.query(
    `INSERT INTO "Users" ("firstName", "lastName", "email", "passwordHash", "role")
     VALUES ($1, $2, $3, $4, $5)
     RETURNING "userId", "firstName", "lastName", "email", "role"`,
    [form.firstName, form.lastName, form.email, passwordHash, form.role],
  );
  const user: Users = result.rows[0];
  // The account starts unconfirmed (emailVerified FALSE): no session until the email is confirmed (3.5.2)
  await sendConfirmationLink(user);
  response.json({ ok: true });
}

export async function logIn(request: Request, response: Response) {
  const body = request.body ?? {};
  const form: LogInForm = {
    email: text(body.email).trim().toLowerCase(),
    password: text(body.password),
  };
  const errors = logInFormErrors(form);
  if (Object.keys(errors).length > 0) {
    response.status(400).json({ ok: false, errors });
    return;
  }
  const user = await findByEmail(form.email);
  // A wrong email and a wrong password get the same answer, so the Log In page can't be used to find out who has an account
  if (!user || !(await authenticate(user, form.password))) {
    response.status(401).json({ ok: false, invalid: true });
    return;
  }
  // The email is confirmed by the first log in that has both the right password and the token of an emailed
  // link: the link proves the inbox is the user's, the password proves the account is (3.5.2)
  const account = await pool.query('SELECT "emailVerified" FROM "Users" WHERE "userId" = $1', [user.userId]);
  if (!account.rows[0].emailVerified) {
    // No token, another user's, a changed one or an expired one: no session, and a new link instead
    if (tokenUserId(text(body.token)) !== user.userId) {
      await sendConfirmationLink(user);
      response.status(403).json({ ok: false, unconfirmed: true });
      return;
    }
    await pool.query('UPDATE "Users" SET "emailVerified" = TRUE WHERE "userId" = $1', [user.userId]);
  }
  startSession(response, user.userId);
  response.json({ ok: true, user });
}

export async function logOut(request: Request, response: Response) {
  const user = await sessionUser(request);
  if (!user) {
    response.status(401).json({ ok: false, invalid: true });
    return;
  }
  response.clearCookie("session");
  response.json({ ok: true });
}

export async function getCurrentUser(request: Request, response: Response) {
  const user = await sessionUser(request);
  if (!user) {
    response.status(401).json({ ok: false, invalid: true });
    return;
  }
  response.json({ ok: true, user });
}
