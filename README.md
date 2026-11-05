# LinkUp

LinkUp is an AI-supported networking system for professional events (IMSIU CCIS graduation project by
Abdulaziz bin Fahad bin Zaid and Haitham Ahmad Alharbi, supervised by Prof. Hatem Ibrahim).

This folder is the whole system: the pages (`frontend`), the server (`backend`) and the database files
(`backend/db`). The pages are the interfaces of Section 4.3; they get their data from the server, which keeps
it in a PostgreSQL database.

## What you need (once)

1. **Node.js 24 LTS** from https://nodejs.org (choose version 24, not the newer one offered first).
2. **PostgreSQL 18** from https://www.postgresql.org/download/windows (the EDB installer, newest 18.x) with
   pgAdmin 4 and the Command Line Tools. Write down the password you choose for `postgres`. Then add
   `C:\Program Files\PostgreSQL\18\bin` to your Path, so `psql --version` works in a new terminal.
3. **VS Code**. Open this **LinkUp** folder (File > Open Folder) and accept the recommended extensions.

On Windows, if npm says "running scripts is disabled on this system", run this once in the terminal, type Y,
then run the npm command again: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`

## Set up the database (once)

1. Create the app's own database user and the database (`psql` asks for the `postgres` password):

   ```
   psql -U postgres -h localhost
   CREATE ROLE linkup_app LOGIN PASSWORD 'choose-a-password';
   CREATE DATABASE linkup OWNER linkup_app ENCODING 'UTF8' TEMPLATE template0;
   \q
   ```

2. Create the file `backend/.env` (it is never uploaded to GitHub) with these three lines, using your password
   (letters and digits only, so it fits in the address) and a secret of your own:

   ```
   DATABASE_URL=postgres://linkup_app:choose-a-password@localhost:5432/linkup
   SESSION_SECRET=paste-a-long-random-text-here
   PORT=3000
   ```

   To make a secret: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

3. In a terminal: `cd backend`, `npm install`, then `npm run db:reset` (it creates the tables, Tables 12 to
   23, and fills them with the sample data).

## Run it

Use two terminals (Terminal > New Terminal):

```
cd backend
npm run dev
```

```
cd frontend
npm install
npm run dev
```

Then open **http://localhost:5173**. `npm install` is needed only the first time. To stop, press Ctrl+C in
each terminal. The server must run for the pages to work.

To try it as one address, as when it is hosted: run `npm run build` in `frontend`; the server then also
serves the pages at **http://localhost:3000**.

## Log in

Every sample account uses the password **linkup2026**.

| Account | Email | Opens on |
|---|---|---|
| Attendee | faisal.alotaibi@example.com | the attendee home |
| Event organizer | nasser.alfaraj@example.com | the organizer home |

You can also sign up as a new attendee or organizer. Everything is kept in the database. `npm run db:reset`
(in `backend`) puts back the sample data; `npm test` does the same when it ends. Never run them against the
hosted database.

## The pages

| Page | Address (after http://localhost:5173) | File in `frontend/src/pages` | Use case | Screenshots |
|---|---|---|---|---|
| Log in | `/#/login` | `LogInPage.tsx` | UC1 | 01 to 03 |
| Sign up | `/#/signup` | `SignUpPage.tsx` | UC1 | 04 to 09 |
| My profile | `/#/profile` | `ProfilePage.tsx` | UC2 | 10 to 14 |
| Organizer home | `/#/organizer` | `OrganizerHomePage.tsx` | UC1 (home), UC3 step 1 | 15, 20, 21 |
| Create event | `/#/organizer/new` | `CreateEventPage.tsx` | UC3 | 16 to 19 |
| Attendee home | `/#/` | `HomePage.tsx` | UC1 (home), way into UC5 | 22, 30, 31 |
| Events | `/#/events` | `EventsPage.tsx` | UC4 (and the end of UC3) | 20b, 23 to 29 |
| Connection suggestions | `/#/events/1/suggestions` | `SuggestionsPage.tsx` | UC5, UC6 | 32 to 40 |
| Connection requests | `/#/requests` | `RequestsPage.tsx` | UC7 | 41 to 46 |
| Networking summary | `/#/summary` | `SummaryPage.tsx` | UC8 | 47, 48 |
| Page not found | any other address | `NotFoundPage.tsx` | none | 51 |

Every page except Log in, Sign up and Page not found needs a logged-in user of its role: without one it opens
Log in, and the other role's pages open your own home. The screenshots (in `report/screenshots`, with a PDF
of all of them) were taken from the 4.3 prototype, with the sample data's earlier dates.

## The figures for Section 4.3

`report/figures` has the 12 report figures, Figure 27 to Figure 38, and
`LinkUp-4.3-print-proof.pdf`, which shows them at their real size in the report (15.3 cm wide). Print one
page of it at 100% to check that the small labels are readable.

To take a figure again yourself:

1. Run the app (above), open it in Chrome or Edge and log in with the account in the table (none for 27, 28).
2. Press F12, then Ctrl+Shift+M. Choose Dimensions: Responsive, width **1024**, and the height below.
3. In the ⋮ menu of that bar, choose Add device pixel ratio and set it to **2.0**.
4. Open the address, do the steps, wait 2 seconds, then ⋮ > **Capture screenshot** (not "full size").
   Between figures, run `npm run db:reset` in `backend` to put back the sample data, then reload the page.

| Figure | Account | Address | Height | Steps |
|---|---|---|---|---|
| 27 Sign up | none | `/#/signup` | 901 | Click Attendee; type Lina, Alharbi, lina.alharbi@example.com, lina-pass-1 |
| 28 Log in | none | `/#/login` | 768 | Type faisal.alotaibi@example.com and linkup2026 |
| 29 Attendee home | Faisal | `/#/` | 768 | None |
| 30 My profile | Faisal | `/#/profile` | 1005 | None |
| 31 Organizer home | Nasser | `/#/organizer` | 865 | None |
| 32 Create event | Nasser | `/#/organizer/new` | 924 | Cloud Computing Meetup, Meetup, 16 December 2026, 6:00 PM to 9:00 PM, KACST Hall, Riyadh, 60 |
| 33 Register | Faisal | `/#/events` | 1295 | First, in pgAdmin's Query Tool: `DELETE FROM "EventRegistration" WHERE "attendeeId" = 1 AND "eventId" = 1;` then Register on Data & AI Career Forum |
| 34 Registered | Faisal | `/#/events` | 1295 | As 33, then Register in the dialog; capture while the message shows |
| 35 Suggestions | Faisal | `/#/events/1/suggestions` | 1161 | None |
| 36 Send request | Faisal | `/#/events/1/suggestions` | 1161 | Scroll to the bottom; Send request on Noura Alshehri |
| 37 Requests | Faisal | `/#/requests` | 1315 | Accept on Omar Alharbi, then Accept; capture while the message shows |
| 38 Summary | Faisal | `/#/summary` | 1218 | None |

## Where things are

```
LinkUp/
  README.md             this guide
  CLAUDE.md             the instructions we give Claude Code (the AI coding tool we use)
  docs/                 the parts of the report the code follows (report-extract.md)
  report/               pictures for the report (in the zip only: not part of the app, not uploaded to GitHub)
    figures/            Figures 27 to 38 for Section 4.3 and the print proof
    screenshots/        all 52 screenshots of the 4.3 prototype and their PDF
  frontend/             the pages
    src/                the code we wrote for the pages (below)
    public/             the logo and the browser tab icon
    index.html          the page the browser loads first
    package.json        the libraries the pages use (React, Tailwind, ...) and the commands (dev, build)
    package-lock.json   the exact versions of those libraries (written by npm, never edit it)
    tsconfig.json       TypeScript settings
    vite.config.ts      settings for Vite, the tool that runs and builds the pages
    node_modules/       the libraries, downloaded by npm install (never edit, never upload)
  backend/              the server
    src/                one file per part of the design: auth.ts (UC1), profile.ts (UC2), events.ts (UC3,
                        UC4), matching.ts (UC5), requests.ts (UC6, UC7), summary.ts (UC8), each with its
                        tests (*.test.ts); app.ts lists the /api addresses, server.ts starts the server,
                        db.ts connects to the database, reset.ts runs db:reset
    db/                 schema.sql (the tables), seed.sql (the sample data), verify.sql (checks)
    package.json        the server's libraries (express, pg, argon2, cookie-parser) and its commands
    .env                your database address and secret (you create it; never uploaded)
  .vscode/              VS Code settings: the recommended extensions
  .gitignore            what Git leaves out (node_modules, dist, .env, report)

frontend/src/
  pages/                one file per page (the table above)
  components/linkup/    shared pieces: menu bar and page frame (AppShell), welcome banner (HomeHero),
                        "nothing here yet" and "Loading" boxes (EmptyState), event and suggestion cards,
                        form parts, the log in and sign up layout
  components/ui/        buttons and the confirm dialog
  api/store.ts          every action the pages use: each one calls the server's /api
  api/session.ts        who is logged in
  lib/                  small helpers: dates (format), the search rule (search), page titles (title)
  App.tsx               the list of pages and their addresses
  main.tsx              starts the app
  index.css             colours, fonts and the two animations
  types.ts              the types the pages and the server share (Users, Event, Role, RequestStatus)
```

Other commands: in `frontend`, `npm run build` checks the code and builds the pages into `dist`, and
`npm run preview` serves that build; in `backend`, `npm run check` checks the code and `npm test` runs the
tests (it needs the database and resets it).
