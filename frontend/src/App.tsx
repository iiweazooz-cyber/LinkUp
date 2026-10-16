import { Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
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

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/events/:eventId/suggestions" element={<SuggestionsPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/requests" element={<RequestsPage />} />
        <Route path="/summary" element={<SummaryPage />} />
        <Route path="/login" element={<LogInPage />} />
        <Route path="/signup" element={<SignUpPage />} />
        <Route path="/organizer" element={<OrganizerHomePage />} />
        <Route path="/organizer/new" element={<CreateEventPage />} />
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
