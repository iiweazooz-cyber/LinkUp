import { AlertCircle, Check, Plus, UserRoundPen, type LucideIcon } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import {
  getProfileForm,
  hasCompleteProfile,
  missingProfileFields,
  profileOptions,
  saveProfile,
  type Option,
  type ProfileField,
  type ProfileForm,
} from "@/api/store";
import { CURRENT_ATTENDEE_ID, users } from "@/mocks/data";
import { cn } from "@/lib/format";
import { useReviewStage } from "@/lib/review";
import { AppShell } from "@/components/linkup/AppShell";
import { Avatar, type ChipTone } from "@/components/linkup/bits";
import { cardClasses, CategoryChip, PageNotice } from "@/components/linkup/events";
import { Button } from "@/components/ui/button";

/** UC2 Manage Professional Profile: contact information and the skills, interests and
 *  networking goals the matching compares (Tables 13 to 19). */
export function ProfilePage() {
  const [params] = useSearchParams();
  return <ProfilePageContent key={params.get("state") ?? ""} />;
}

const MAX_CONTACT = 255; // ProfessionalProfile.contactInformation VARCHAR(255)

const sameIds = (a: number[], b: number[]) => a.length === b.length && [...a].sort().join() === [...b].sort().join();
const sameForm = (a: ProfileForm, b: ProfileForm) =>
  a.contactInformation.trim() === b.contactInformation.trim() &&
  sameIds(a.skillIds, b.skillIds) &&
  sameIds(a.interestIds, b.interestIds) &&
  sameIds(a.goalIds, b.goalIds);

function ProfilePageContent() {
  useReviewStage(); // "noprofile" shows a first-time attendee
  const navigate = useNavigate();
  const me = users.find((u) => u.userId === CURRENT_ATTENDEE_ID)!;
  const options = profileOptions();

  const [saved, setSaved] = useState<ProfileForm>(() => getProfileForm(CURRENT_ATTENDEE_ID));
  const [form, setForm] = useState<ProfileForm>(saved);
  const [errors, setErrors] = useState<ProfileField[]>([]);
  const [firstTime] = useState(() => !hasCompleteProfile(CURRENT_ATTENDEE_ID));
  const errorRef = useRef<HTMLDivElement>(null);

  const dirty = !sameForm(form, saved);
  // Once the attendee has tried to save, a field's error clears as soon as it is fixed.
  const shownErrors = errors.filter((f) => missingProfileFields(form).includes(f));

  function toggle(field: "skillIds" | "interestIds" | "goalIds", id: number) {
    setForm((f) => ({ ...f, [field]: f[field].includes(id) ? f[field].filter((x) => x !== id) : [...f[field], id] }));
  }

  function save() {
    const result = saveProfile(CURRENT_ATTENDEE_ID, form);
    if (!result.ok) {
      setErrors(result.missing);
      requestAnimationFrame(() => errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }));
      return;
    }
    setErrors([]);
    const next = getProfileForm(CURRENT_ATTENDEE_ID);
    setSaved(next);
    setForm(next);
    if (!result.wasComplete) {
      toast.success("Profile saved", {
        description: "You can now register for an event.",
        action: { label: "Browse events", onClick: () => navigate("/events") },
      });
    } else {
      toast.success("Profile saved", { description: "Your next suggestions use your updated profile." });
    }
  }

  return (
    <AppShell
      role="ATTENDEE"
      header={{
        title: "My profile",
        note: "LinkUp compares your skills, interests and networking goals with the other attendees at your event.",
      }}
    >
      {firstTime && !hasCompleteProfile(CURRENT_ATTENDEE_ID) && (
        <PageNotice icon={UserRoundPen} title="Welcome to LinkUp">
          Fill in all four parts below, then save. You need a complete profile to register for events.
        </PageNotice>
      )}

      {shownErrors.length > 0 && (
        <div
          ref={errorRef}
          role="alert"
          className="mb-6 flex items-center gap-3 rounded-2xl bg-error-tint px-5 py-4 ring-1 ring-inset ring-error/25"
        >
          <AlertCircle size={22} className="shrink-0 text-error" aria-hidden />
          <p className="text-[15px] text-page-ink">
            <span className="font-bold">Your profile wasn't saved.</span> Complete the highlighted{" "}
            {shownErrors.length === 1 ? "part" : "parts"} and save again.
          </p>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* Account: from sign up, not edited here */}
        <article className={cardClasses}>
          <SectionBand title="Account" />
          <div className="flex items-center gap-4 px-6 py-5">
            <Avatar firstName={me.firstName} lastName={me.lastName} size={64} />
            <div className="min-w-0">
              <h2 className="truncate font-display text-[22px] font-bold leading-7 text-ink">
                {me.firstName} {me.lastName}
              </h2>
              <p className="truncate text-[14px] text-body">{me.email}</p>
              <div className="mt-2">
                <CategoryChip>Attendee</CategoryChip>
              </div>
            </div>
          </div>
        </article>

        {/* Contact information: shared only after a request is accepted */}
        <article className={cn(cardClasses, shownErrors.includes("contactInformation") && "border-danger-line")}>
          <SectionBand title="Contact information" />
          <div className="px-6 py-5">
            <label htmlFor="contact" className="text-[14px] font-semibold text-ink">
              How should your connections reach you?
            </label>
            <input
              id="contact"
              value={form.contactInformation}
              maxLength={MAX_CONTACT}
              onChange={(e) => setForm((f) => ({ ...f, contactInformation: e.target.value }))}
              placeholder="Your email, phone number or LinkedIn link"
              aria-invalid={shownErrors.includes("contactInformation")}
              aria-describedby="contact-help"
              className={cn(
                "mt-2 h-11 w-full rounded-xl bg-track px-3.5 text-[15px] text-ink ring-1 ring-inset placeholder:text-muted focus:outline-none focus:ring-2",
                shownErrors.includes("contactInformation") ? "ring-danger-line focus:ring-danger-line" : "ring-line focus:ring-meter",
              )}
            />
            <div id="contact-help" className="mt-2 flex items-start justify-between gap-4 text-[13px]">
              {shownErrors.includes("contactInformation") ? (
                <FieldError>Add your contact information.</FieldError>
              ) : (
                <span className="text-muted">Shared only with people whose connection request you accept, or who accept yours.</span>
              )}
              <span className="shrink-0 tabular-nums text-muted">
                {form.contactInformation.length}/{MAX_CONTACT}
              </span>
            </div>
          </div>
        </article>
      </div>

      <div className="mt-5 space-y-5">
        <ChoiceSection
          title="Skills"
          hint="Choose the skills you have."
          error="Choose at least one skill."
          tone="skill"
          options={options.skills}
          selected={form.skillIds}
          invalid={shownErrors.includes("skillIds")}
          onToggle={(id) => toggle("skillIds", id)}
        />
        <ChoiceSection
          title="Interests"
          hint="Choose the topics you are interested in."
          error="Choose at least one interest."
          tone="interest"
          options={options.interests}
          selected={form.interestIds}
          invalid={shownErrors.includes("interestIds")}
          onToggle={(id) => toggle("interestIds", id)}
        />
        <ChoiceSection
          title="Networking goals"
          hint="Choose what you want from networking at events."
          error="Choose at least one networking goal."
          tone="goal"
          options={options.goals}
          selected={form.goalIds}
          invalid={shownErrors.includes("goalIds")}
          onToggle={(id) => toggle("goalIds", id)}
        />
      </div>

      {/* Save bar: stays at the bottom of the screen while the form is longer than the window */}
      <div
        className={cn(
          "sticky bottom-4 z-20 mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-card-edge bg-surface px-6 py-4 shadow-[0_12px_32px_-12px_rgba(0,0,0,0.45)]",
        )}
      >
        <p className="text-[14px] text-body" aria-live="polite">
          {dirty ? "You have unsaved changes." : "No unsaved changes."}
        </p>
        <div className="flex items-center gap-3">
          {dirty && (
            <Button
              variant="secondary"
              onClick={() => {
                setForm(saved);
                setErrors([]);
              }}
            >
              Discard changes
            </Button>
          )}
          <Button className="min-w-[140px]" onClick={save}>
            Save profile
          </Button>
        </div>
      </div>
    </AppShell>
  );
}

function SectionBand({ title, aside }: { title: string; aside?: ReactNode }) {
  return (
    <div className="flex h-12 items-center justify-between bg-band px-6">
      <h2 className="font-display text-[16px] font-bold text-ink">{title}</h2>
      {aside}
    </div>
  );
}

function FieldError({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 font-semibold text-danger">
      <AlertCircle size={15} aria-hidden />
      {children}
    </span>
  );
}

const selectedTone: Record<ChipTone, string> = {
  skill: "bg-skill-bg text-skill-fg",
  interest: "bg-interest-bg text-interest-fg",
  goal: "bg-goal-bg text-goal-fg",
};

/** A section of choices from a seeded list. Chosen tags take their category colour,
 *  the same colours the suggestion badges use. */
function ChoiceSection({
  title,
  hint,
  error,
  tone,
  options,
  selected,
  invalid,
  onToggle,
}: {
  title: string;
  hint: string;
  error: string;
  tone: ChipTone;
  options: Option[];
  selected: number[];
  invalid: boolean;
  onToggle: (id: number) => void;
}) {
  return (
    <section className={cn(cardClasses, invalid && "border-danger-line")} aria-label={title}>
      <SectionBand
        title={title}
        aside={
          <span className="text-[14px] font-bold tabular-nums text-band-fg">
            {selected.length} <span className="text-[13px] font-medium text-band-muted">selected</span>
          </span>
        }
      />
      <div className="px-6 py-5">
        <p className="mb-3 text-[14px]">
          {invalid ? <FieldError>{error}</FieldError> : <span className="text-muted">{hint}</span>}
        </p>
        <div className="flex flex-wrap gap-2">
          {options.map((o) => {
            const on = selected.includes(o.id);
            const Icon: LucideIcon = on ? Check : Plus;
            return (
              <button
                key={o.id}
                type="button"
                aria-pressed={on}
                onClick={() => onToggle(o.id)}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-semibold transition-colors",
                  on ? selectedTone[tone] : "bg-chip text-chip-fg hover:bg-band",
                )}
              >
                <Icon size={15} strokeWidth={2.5} aria-hidden />
                {o.name}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
