# LinkUp: instructions for Claude Code

LinkUp is our graduation project (IMSIU, Information Systems, IS1483 GP2, 1st semester 2026-27). Attendees of
an event get ranked connection suggestions by shared skills, interests and networking goals, then send and
answer connection requests. Organizers create and publish events. Team: Abdulaziz and Haitham.
Supervisor: Prof. Hatem Ibrahim.

## The report is the specification
- docs/report-extract.md holds the parts of the GP2 report the code must follow: scope 1.7.4, use cases UC1 to
  UC8 (3.4), non-functional requirements (3.5), the sequence diagram texts with the matching formula (4.1.3)
  and the data dictionary (4.2, Tables 12 to 23).
- Build exactly what they say: no extra features, fields, pages, columns or packages. If the report is unclear
  or silent, stop and ask us. Do not decide it in code.
- Keep it simple. We must be able to explain every file and every line at the discussion.
- The matching is content-based cosine similarity. Nothing is trained: never call it "machine learning".

## Repository
- frontend/: React 19, Vite 8, TypeScript, Tailwind CSS 4. The UI is frozen; Figures 27 to 38 of the report
  show it. Do not change layout, text, colours or components.
  - The pages get data only from src/api/store.ts and src/api/session.ts. src/mocks/data.ts is the sample data.
    src/services/matching.ts is the MatchingService of Figure 16.
  - The comment at the top of store.ts that mentions FastAPI is out of date: the backend is Node.js.
- backend/: Node.js 24 LTS and TypeScript server (to be built). backend/db/ holds schema.sql, seed.sql, verify.sql.
- docs/: the report extract. report/: figures and screenshots (gitignored).

## Database: PostgreSQL 18 (backend/db/)
- schema.sql is Tables 12 to 23 exactly. Never add, rename or remove a table, column or constraint: that would
  change Figure 26 and the data dictionary. Ask first.
- Names are camelCase inside double quotes: SELECT "firstName" FROM "Users" WHERE "userId" = $1.
  Unquoted, PostgreSQL reads them in lower case and the query fails.
- IDs always come from the database (SERIAL PRIMARY KEY: an INT the database numbers itself), in seed.sql too:
  rows are numbered 1, 2, 3, ... in the order they are inserted. Never write an ID value in an INSERT.
- seed.sql was made from src/mocks/data.ts; do not edit it by hand. Users 1 to 15 are the named attendees
  (Faisal is 1), 16 to 267 the other attendees, 268 to 272 the organizers; an attendee's profileId equals their
  userId. (data.ts still numbers organizers 20 to 24 and the other attendees 100 and up: the database is right.)
  Two differences from data.ts: the other attendees' emails carry their userId, because data.ts repeats 60
  addresses and email is UNIQUE; and the five upcoming events are six weeks later (same weekdays), so they are
  still upcoming during testing and the discussion (Data & AI Career Forum: 29 December 2026).
- Every sample account's password is linkup2026: attendee faisal.alotaibi@example.com, organizer
  nasser.alfaraj@example.com.
- Queries go through `pg` (node-postgres) with parameters ($1, $2, ...). Never put user input into SQL text.
- Read a list with a fixed number of queries (JOIN or IN), not one query for each row: on the hosted database
  every query waits for the network, and 3.5.1 promises suggestions within 5 seconds.
- What node-postgres returns (tested on PostgreSQL 18.6): DATE becomes a JS Date and shows the previous day on
  our UTC+3 laptops, so db.ts calls pg.types.setTypeParser(pg.types.builtins.DATE, (value) => value) and dates stay "YYYY-MM-DD";
  TIME comes as "HH:MM:SS" and the pages expect "HH:MM" (use to_char("startTime", 'HH24:MI')); COUNT(*) comes
  as a string, so write COUNT(*)::int; DECIMAL comes as a string, so use Number().
- Riyadh is UTC+3 all year: nowInRiyadh() and hasEnded(event) in events.ts are the only clock, with no time
  functions in SQL. An event has ended when its eventDate and endTime are before now in Riyadh (1.7.4).

## Server (backend/)
- Packages: express 5, pg, argon2, cookie-parser. Dev only: typescript ~5.9 (the same as frontend/),
  @types/node, @types/express, @types/pg, @types/cookie-parser. Nothing else without asking us.
- Node.js 24 runs the TypeScript files directly (node src/server.ts): no build step and no dist folder.
  So: "type": "module" in package.json; imports end in .ts; types are imported with `import type`; no enum,
  namespace or constructor parameter properties (use the union types in frontend/src/types.ts).
  tsconfig: noEmit, allowImportingTsExtensions, erasableSyntaxOnly, verbatimModuleSyntax (the settings the Node.js
  TypeScript documentation recommends for running .ts files directly).
- npm scripts: dev = node --watch --env-file=.env src/server.ts; start = node src/server.ts;
  check = tsc --noEmit; db:reset = node --env-file=.env src/reset.ts (runs db/schema.sql, then db/seed.sql);
  test = npm run db:reset && node --env-file=.env --test "src/**/*.test.ts" && npm run db:reset (the database
  holds only the sample data after the tests too, ready for a demo).
- backend/.env (never committed): DATABASE_URL, SESSION_SECRET, PORT=3000.
- Files: server.ts starts the app; app.ts sets up Express and the routes; db.ts is the pool; reset.ts (reads
  db/schema.sql, then db/seed.sql, by their paths from the backend folder, where npm runs the scripts);
  one file per part of the design: auth.ts (UC1), profile.ts (UC2), events.ts (UC3, UC4), matching.ts (UC5),
  requests.ts (UC6, UC7), summary.ts (UC8); tests next to them as *.test.ts.
- An /api endpoint for each page action, with the result shapes of src/api/store.ts; several store.ts functions
  can share one endpoint. In production the same server also serves frontend/dist: one address, no CORS.
- Name functions after the operations in Figure 16: authenticate, createEvent, validateRequiredDetails, publish,
  hasAvailableCapacity, registerForEvent, updateProfile, validateRequiredFields, getContactInformation,
  calculateSimilarity, generateRankedSuggestions, sendConnectionRequest, acceptRequest, rejectRequest,
  canRevealContactInformation, viewNetworkingSummary.
- Checking input: plain TypeScript functions with the same rules and messages as src/api/store.ts
  (the 4.3 figures show those messages). No validation library.
- Path IDs go through id() in auth.ts: anything that is not an INT from 1 to 2147483647 becomes 0, which matches
  no row.
- Passwords: argon2.hash with type argon2id, memoryCost 19456, timeCost 2, parallelism 1 (the OWASP minimum,
  as in seed.sql); argon2.verify to log in. Only the hash is stored (3.5.2).
- Login: after a correct password, set a cookie named session whose value is "<userId>.<expiry time in ms>",
  signed by cookie-parser with SESSION_SECRET: httpOnly, sameSite "lax", secure in production, maxAge 8 hours.
  Each request reads req.signedCookies.session (false if someone changed it), checks the expiry and loads the
  user from the database. No session table (Figure 26 has none). Every route except sign up and log in needs
  a logged-in user (3.5.2); attendee routes need role ATTENDEE, organizer routes EVENT_ORGANIZER. The user always
  comes from the cookie, never from the request body.

### Rules per use case (src/api/store.ts already behaves like this; the server must give the same results)
- UC1: first and last name 1 to 50 characters; email trimmed, in lower case, valid, at most 100 characters and
  unique; password at least 8 characters with no other rules (OWASP ASVS 5.0, 6.2.1 and 6.2.5). A wrong email and a wrong
  password get the same answer: "The email or password is incorrect."
- UC2: contactInformation 1 to 255 characters; at least one skill, one interest and one goal, chosen only from
  the Skill, Interest and NetworkingGoal rows. Save the profile and its three lists in one transaction.
- UC3: organizers only. Name 1 to 100 characters (trimmed); category one of Conference, Workshop, Meetup,
  Exhibition; date not before today in Riyadh; endTime after startTime; location 1 to 150 characters (trimmed);
  capacity a whole number from 1 to 2147483647. Insert with published = TRUE. No edit or delete: no use case
  covers them.
- UC4: refuse with PROFILE_INCOMPLETE, ALREADY_REGISTERED, HAS_ACTIVE_EVENT (already registered for an event
  that has not ended, 1.7.4) or FULL. The capacity check and the insert run in one transaction that first locks
  the Event row (SELECT ... FOR UPDATE), so two attendees cannot take the last place at the same time.
  Insert confirmed = TRUE.
- UC5: only for an event the attendee is registered for and that has not ended. Move cosine, categoryScores,
  calculateSimilarity and MATCHING_WEIGHTS from src/services/matching.ts unchanged (MATCHING_WEIGHTS stays the
  one place for the weights, 3.5.6). readRegisteredAttendees reads who is registered for the event, then
  readAttendees reads their names, skills, interests and goals with four queries (UC7 and UC8 use it too). Keep
  scores above 0, highest first. Store each shown suggestion with one INSERT ... ON CONFLICT ("attendeeId",
  "suggestedAttendeeId", "eventId") DO UPDATE, so two loads of the page at the same moment cannot insert the same
  row.
- UC6: only from a suggestion whose attendeeId is the logged-in attendee, for an event that has not ended.
  One request per suggestion (UNIQUE suggestionId). It starts PENDING.
- UC7: only the recipient (the suggestion's suggestedAttendeeId) can answer, only while the request is PENDING:
  ACCEPTED or REJECTED. Answers are final.
- UC8: registered events (current first, then past, latest first), sent requests with their status, accepted
  connections in both directions with contact information, and the three NetworkingSummary counts (Figure 16).
- Privacy (3.5.2): contactInformation is sent only for accepted connections (UC7 after accepting, and UC8).
  A profile is shown only to attendees registered for the same event.

### Test vectors (the sample data the 4.3 figures show)
- Faisal (userId 1) at Data & AI Career Forum (eventId 1): Reem 0.8056 (81%), Omar 0.5813 (58%),
  Sara 0.5556 (56%), Lama 0.3740 (37%), Khalid 0.2629 (26%), Noura 0.1111 (11%), and nobody else.
- Faisal's networking summary: 2 registered events, 3 sent requests, 3 accepted connections.
- Faisal's pending requests: Omar, Lama and Khalid, at eventId 1. UX Design Workshop (eventId 2) is full (30/30).
- The sample's upcoming events stay upcoming until 29 December 2026, so tests use the real date.
- Tests use node:test and fetch: start the app on port 0, send requests, check the answers.

## Connecting the frontend (after the server works)
- Replace the bodies of the functions in src/api/store.ts and src/api/session.ts with calls to /api. Keep their
  names and return shapes. The pages call them synchronously today, so each page needs a loading state, and it
  must look exactly the same once the data has arrived.
- getCurrentEvent() uses GET /api/events (the event with isRegistered) and hasCompleteProfile() uses
  GET /api/profile; remove spotsLeft from EventView; CreateEventPage shows the server's errors (for example the
  capacity limit); EventsPage and SuggestionsPage close the confirm dialog before they send the registration or
  the request, so a double click sends once.
- SuggestionsPage gets { event, ended, registered, registeredCount, suggestions } from
  GET /api/events/:eventId/suggestions; frontend/src/services/matching.ts is then no longer needed.
- RequestsPage gets IncomingRequestView[] from GET /api/requests and answers with POST
  /api/requests/:requestId/accept or /reject; the number on AppShell's Requests item comes from
  GET /api/requests/pending-count; SummaryPage gets the summary from GET /api/summary.
- Remove the review-state code (useReviewStage, setReviewStage, the hidden rows) and the fixed TODAY.
- Vite dev proxy: /api to http://localhost:3000.
- Every page must still match Figures 27 to 38.

## Hosting (later)
- Database: Neon, Postgres 18. In DATABASE_URL, write sslmode=verify-full instead of sslmode=require
  (keep channel_binding=require); pg warns about "require".
- Server: Render web service with NODE_VERSION=24 (5.1 states Node.js 24), DATABASE_URL, SESSION_SECRET and
  NODE_ENV=production.

## How the code should look
- Simple code we can explain line by line: plain functions and plain SQL. No classes, no extra layers, wrappers
  or helper files beyond the files listed above. Readable over short: no clever one-liners.
- Comments only where a line is not obvious: one short line in plain English. No comment banners, no comment
  block on every function, no emojis.
- Names come from the report (Figure 16 operations, the column names of Tables 12 to 23), in full English words.
  Named constants instead of magic numbers (pg.types.builtins.DATE, not 1082).
- Only the checks the use cases and this file ask for; nothing added "just in case".
- One short log line when the server starts; no other logging.

## How we work
- One use case at a time, plan first. We read the plan before you write code.
- Every change comes with tests that use the test vectors. Run npm run check and npm test before saying it works.
- Small commits whose message names the use case, for example "UC4: register for event with capacity lock".
- Explain what you did in short, plain English.
