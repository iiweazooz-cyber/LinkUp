# LinkUp

LinkUp is an AI-supported networking system for professional events: the IMSIU CCIS graduation project of
Group 1, Section 071 (IS1483, 1st semester 2026-27), by Abdulaziz bin Fahad bin Zaid and Haitham Ahmad
Alharbi, supervised by Prof. Hatem Bahig.

The code is also on GitHub at https://github.com/iiweazooz-cyber/LinkUp, and the system runs online at
https://linkup-g7hl.onrender.com with the same sample accounts (see Log in below).

This folder is the whole system: the pages (`frontend`), the server (`backend`) and the database files
(`backend/db`). The pages are the interfaces of Section 4.3; they get their data from the server, which keeps
it in a PostgreSQL database.

## What you need (once)

1. **Node.js 24 LTS** from https://nodejs.org (choose version 24, not the newer one offered first).
2. **PostgreSQL 18** from https://www.postgresql.org/download/windows (the EDB installer, newest 18.x) with
   pgAdmin 4 and the Command Line Tools. Write down the password you choose for `postgres`. Then add
   `C:\Program Files\PostgreSQL\18\bin` to your Path, so `psql --version` works in a new terminal.
3. **VS Code**. Open this **LinkUp** folder (File > Open Folder).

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

You can also sign up as a new attendee or organizer. A new account confirms its email first (UC1): on a
laptop the server sends no email and prints the confirmation link in its terminal instead; open the link, then
log in. The link opens http://localhost:5173; to have it open the one address http://localhost:3000 instead,
add the line `APP_URL=http://localhost:3000` to `backend/.env`. Everything is kept in the database.
`npm run db:reset` (in `backend`) puts back the sample data; `npm test` does the same when it ends. Never run
them against the hosted database.

The hosted server emails the link from LinkUp's Gmail account: Render's Environment has GMAIL_USER,
GMAIL_APP_PASSWORD (a Gmail App Password) and APP_URL (the site's address). Keep the two Gmail lines out of
`backend/.env`, so `npm test` never sends email.

## The pages

| Page | Address (after http://localhost:5173) | File in `frontend/src/pages` | Use case |
|---|---|---|---|
| Log in | `/#/login` | `LogInPage.tsx` | UC1 |
| Sign up | `/#/signup` | `SignUpPage.tsx` | UC1 |
| My profile | `/#/profile` | `ProfilePage.tsx` | UC2 |
| Organizer home | `/#/organizer` | `OrganizerHomePage.tsx` | UC1 (home), UC3 step 1 |
| Create event | `/#/organizer/new` | `CreateEventPage.tsx` | UC3 |
| Attendee home | `/#/` | `HomePage.tsx` | UC1 (home), way into UC5 |
| Events | `/#/events` | `EventsPage.tsx` | UC4 (and the end of UC3) |
| Connection suggestions | `/#/events/1/suggestions` | `SuggestionsPage.tsx` | UC5, UC6 |
| Connection requests | `/#/requests` | `RequestsPage.tsx` | UC7 |
| Networking summary | `/#/summary` | `SummaryPage.tsx` | UC8 |
| Page not found | any other address | `NotFoundPage.tsx` | none |

Every page except Log in, Sign up and Page not found needs a logged-in user of its role: without one it opens
Log in, and the other role's pages open your own home.

## Where things are

```
LinkUp/
  README.md             this guide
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
    package.json        the server's libraries (express, pg, argon2, cookie-parser, nodemailer) and its commands
    .env                your database address and secret (you create it; never uploaded)
  .gitignore            what Git leaves out (node_modules, dist, .env)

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
