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
| Events | `/#/events` | `EventsPage.tsx` | UC4 | 23 to 29 |
| Connection suggestions | `/#/events/1/suggestions` | `SuggestionsPage.tsx` | UC5, UC6 | 32 to 40 |
| Connection requests | `/#/requests` | `RequestsPage.tsx` | UC7 | 41 to 46 |
| Networking summary | `/#/summary` | `SummaryPage.tsx` | UC8 | 47, 48 |
| Page not found | any other address | `NotFoundPage.tsx` | none | 51 |

The screenshots (in the `screens` folder that comes with this zip, with a PDF of all of them) show every
page, alternative flow and state.

## Review states

Add one of these to an address to show a state for screenshots, for example `/#/events?state=before`:

- `?state=before`: the attendee before registering for the current event (Register is available).
- `?state=noprofile`: a first-time attendee with an empty profile.
- `?state=noevents`: no events open for registration.
- On the suggestions page only: `?state=empty` (no relevant suggestions) and `?state=loading`.

## Where things are

```
frontend/src/
  pages/                one file per page (the table above)
  components/linkup/    shared pieces: menu bar (AppShell), event and suggestion cards, form parts,
                        the log in and sign up layout
  components/ui/        buttons and the confirm dialog
  api/store.ts          every action the pages use (later each one calls the backend)
  api/session.ts        who is logged in
  services/matching.ts  the matching: MatchingService in Figure 16
  mocks/data.ts         the sample data (Tables 12 to 23)
  types.ts              the data dictionary as code types
  index.css             colours, fonts and the two animations
  lib/                  small helpers: dates, page titles, review states
```

Other commands, run inside `frontend`: `npm run build` checks the code and builds the site into `dist`,
and `npm run preview` serves that build.
