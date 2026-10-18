# LinkUp: front-end prototype

LinkUp is an AI-supported networking system for professional events (IMSIU CCIS graduation project by
Abdulaziz bin Fahad bin Zaid and Haitham Ahmad Alharbi, supervised by Prof. Hatem Ibrahim).

This folder is the coded prototype of the interfaces in Section 4.3: all ten screens, working with sample
data. There is no database yet; the backend comes in Chapter 5 and replaces only `frontend/src/api` and
`frontend/src/mocks`. The pages stay as they are.

## Open and run it

1. Install **Node.js** (the LTS version from https://nodejs.org, version 22 or newer).
2. Open this **LinkUp** folder in VS Code (File > Open Folder). Accept the recommended extensions if asked.
3. Open a terminal (Terminal > New Terminal) and run:

   ```
   cd frontend
   npm install
   npm run dev
   ```

4. Open the address it prints, usually **http://localhost:5173**.

`npm install` is needed only the first time. To stop the app, press Ctrl+C in the terminal.

On Windows, if npm says "running scripts is disabled on this system", run this once in the terminal, type Y,
then run `npm install` again: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`

## Log in

Every sample account uses the password **linkup2026**.

| Account | Email | Opens on |
|---|---|---|
| Attendee | faisal.alotaibi@example.com | the attendee home |
| Event organizer | nasser.alfaraj@example.com | the organizer home |

You can also sign up as a new attendee or organizer. Everything you add is kept until the page is reloaded
(there is no database yet). For review, every page can also be opened directly without logging in.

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

The screenshots (in `report/screenshots`, with a PDF of all of them) show every page, alternative flow and
state.

## The figures for Section 4.3

`report/figures` has the 12 report figures, Figure 27 to Figure 38, and
`LinkUp-4.3-print-proof.pdf`, which shows them at their real size in the report (15.3 cm wide). Print one
page of it at 100% to check that the small labels are readable.

To take a figure again yourself:

1. Run the app (above) and open it in Chrome or Edge.
2. Press F12, then Ctrl+Shift+M. Choose Dimensions: Responsive, width **1024**, and the height below.
3. In the ⋮ menu of that bar, choose Add device pixel ratio and set it to **2.0**.
4. Open the address, do the steps, wait 2 seconds, then ⋮ > **Capture screenshot** (not "full size").
   Press F5 between figures to reset the sample data.

| Figure | Address | Height | Steps |
|---|---|---|---|
| 27 Sign up | `/#/signup` | 901 | Click Attendee; type Lina, Alharbi, lina.alharbi@example.com, lina-pass-1 |
| 28 Log in | `/#/login` | 768 | Type faisal.alotaibi@example.com and linkup2026 |
| 29 Attendee home | `/#/` | 768 | None |
| 30 My profile | `/#/profile` | 1005 | None |
| 31 Organizer home | `/#/organizer` | 865 | None |
| 32 Create event | `/#/organizer/new` | 924 | Cloud Computing Meetup, Meetup, 16 December 2026, 6:00 PM to 9:00 PM, KACST Hall, Riyadh, 60 |
| 33 Register | `/#/events?state=before` | 1295 | Register on Data & AI Career Forum |
| 34 Registered | `/#/events?state=before` | 1295 | Register, then Register in the dialog; capture while the message shows |
| 35 Suggestions | `/#/events/1/suggestions` | 1161 | None |
| 36 Send request | `/#/events/1/suggestions` | 1161 | Scroll to the bottom; Send request on Noura Alshehri |
| 37 Requests | `/#/requests` | 1315 | Accept on Omar Alharbi, then Accept; capture while the message shows |
| 38 Summary | `/#/summary` | 1218 | None |

## Review states

Add one of these to an address to show a state for screenshots, for example `/#/events?state=before`:

- `?state=before`: the attendee before registering for the current event (Register is available).
- `?state=noprofile`: a first-time attendee with an empty profile.
- `?state=noevents`: no events open for registration.
- On the suggestions page only: `?state=empty` (no relevant suggestions) and `?state=loading`.

## Where things are

```
LinkUp/
  README.md             this guide
  report/               pictures for the report (in the zip only: not part of the app, not uploaded to GitHub)
    figures/            Figures 27 to 38 for Section 4.3 and the print proof
    screenshots/        all 52 screenshots and their PDF
  frontend/             the app
    src/                the code we wrote for LinkUp (below)
    public/             the logo and the browser tab icon
    index.html          the page the browser loads first
    package.json        the libraries the app uses (React, Tailwind, ...) and its commands (dev, build)
    package-lock.json   the exact versions of those libraries (written by npm, never edit it)
    tsconfig.json       TypeScript settings
    vite.config.ts      settings for Vite, the tool that runs and builds the app
    node_modules/       the libraries, downloaded by npm install (never edit, never upload)
  .vscode/              VS Code settings: the recommended extensions
  .gitignore            what Git leaves out (node_modules, dist, report)

frontend/src/
  pages/                one file per page (the table above)
  components/linkup/    shared pieces: menu bar and page frame (AppShell), welcome banner (HomeHero),
                        "nothing here yet" box (EmptyState), event and suggestion cards, form parts,
                        the log in and sign up layout
  components/ui/        buttons and the confirm dialog
  api/store.ts          every action the pages use (later each one calls the backend)
  api/session.ts        who is logged in
  services/matching.ts  the matching: MatchingService in Figure 16
  mocks/data.ts         the sample data (Tables 12 to 23)
  lib/                  small helpers: dates (format), the search rule (search), page titles (title),
                        review states (review)
  App.tsx               the list of pages and their addresses
  main.tsx              starts the app
  index.css             colours, fonts and the two animations
  types.ts              the data dictionary as code types
```

Other commands, run inside `frontend`: `npm run build` checks the code and builds the site into `dist`,
and `npm run preview` serves that build.
