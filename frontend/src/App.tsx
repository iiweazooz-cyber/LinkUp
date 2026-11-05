import type { ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import { CURRENT_USER, homeOf } from "@/api/session";
import type { Role } from "@/types";
import { CreateEventPage } from "@/pages/CreateEventPage";
import { EventsPage } from "@/pages/EventsPage";
import { HomePage } from "@/pages/HomePage";
import { LogInPage } from "@/pages/LogInPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { OrganizerHomePage } from "@/pages/OrganizerHomePage";
import { ProfilePage } from "@/pages/ProfilePage";
import { RequestsPage } from "@/pages/RequestsPage";
import { SignUpPage } from "@/pages/SignUpPage";
import { SummaryPage } from "@/pages/SummaryPage";
import { SuggestionsPage } from "@/pages/SuggestionsPage";

/** A page of one role (3.5.2): someone not logged in goes to Log in, the other role to its own home page. */
function ForRole({ role, children }: { role: Role; children: ReactNode }) {
  if (!CURRENT_USER) return <Navigate to="/login" replace />;
  if (CURRENT_USER.role !== role) return <Navigate to={homeOf(CURRENT_USER)} replace />;
  return children;
}

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<ForRole role="ATTENDEE"><HomePage /></ForRole>} />
        <Route path="/events" element={<ForRole role="ATTENDEE"><EventsPage /></ForRole>} />
        <Route path="/events/:eventId/suggestions" element={<ForRole role="ATTENDEE"><SuggestionsPage /></ForRole>} />
        <Route path="/profile" element={<ForRole role="ATTENDEE"><ProfilePage /></ForRole>} />
        <Route path="/requests" element={<ForRole role="ATTENDEE"><RequestsPage /></ForRole>} />
        <Route path="/summary" element={<ForRole role="ATTENDEE"><SummaryPage /></ForRole>} />
        <Route path="/login" element={<LogInPage />} />
        <Route path="/signup" element={<SignUpPage />} />
        <Route path="/organizer" element={<ForRole role="EVENT_ORGANIZER"><OrganizerHomePage /></ForRole>} />
        <Route path="/organizer/new" element={<ForRole role="EVENT_ORGANIZER"><CreateEventPage /></ForRole>} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: "var(--color-surface)",
            border: "1px solid var(--color-line)",
            color: "var(--color-ink)",
            fontFamily: '"Figtree Variable", sans-serif',
            borderRadius: 12,
          },
        }}
      />
    </>
  );
}
