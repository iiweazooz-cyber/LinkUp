import { AlertCircle } from "lucide-react";
import { useId, useRef, useState, type ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import {
  getProfileForm,
  missingProfileFields,
  profileOptions,
  saveProfile,
  type ProfileField,
  type ProfileForm,
} from "@/api/store";
import { CURRENT_ATTENDEE_ID, users } from "@/mocks/data";
import { cn } from "@/lib/format";
import { useReviewStage } from "@/lib/review";
import { AppShell } from "@/components/linkup/AppShell";
import { Avatar, type ChipTone } from "@/components/linkup/bits";
import { MultiSelect } from "@/components/linkup/MultiSelect";
import { pageButtonClasses } from "@/components/linkup/page-controls";

/** UC2 Manage Professional Profile: contact information and the skills, interests and
 *  networking goals the matching compares (Tables 13 to 19). One form on one white sheet:
 *  navy cards are for things (events, people), white sheets are for forms. */
export function ProfilePage() {
  const [params] = useSearchParams();
  return <ProfilePageContent key={params.get("state") ?? ""} />;
}

const MAX_CONTACT = 255; // ProfessionalProfile.contactInformation VARCHAR(255)

const sameIds = (a: number[], b: number[]) =>
  a.length === b.length && [...a].sort().join() === [...b].sort().join();
const sameForm = (a: ProfileForm, b: ProfileForm) =>
  a.contactInformation.trim() === b.contactInformation.trim() &&
  sameIds(a.skillIds, b.skillIds) &&
  sameIds(a.interestIds, b.interestIds) &&
  sameIds(a.goalIds, b.goalIds);

function ProfilePageContent() {
  useReviewStage(); // "noprofile" shows a first-time attendee (empty form)
  const navigate = useNavigate();
  const me = users.find((u) => u.userId === CURRENT_ATTENDEE_ID)!;
  const options = profileOptions();

  const [saved, setSaved] = useState<ProfileForm>(() =>
    getProfileForm(CURRENT_ATTENDEE_ID),
  );
  const [form, setForm] = useState<ProfileForm>(saved);
  const [errors, setErrors] = useState<ProfileField[]>([]);
  const errorRef = useRef<HTMLDivElement>(null);

  const dirty = !sameForm(form, saved);
  // Once the attendee has tried to save, a field's error clears as soon as it is fixed.
  const shownErrors = errors.filter((f) =>
    missingProfileFields(form).includes(f),
  );
  const invalid = (f: ProfileField) => shownErrors.includes(f);

  function save() {
    const result = saveProfile(CURRENT_ATTENDEE_ID, form);
    if (!result.ok) {
      setErrors(result.missing);
      requestAnimationFrame(() =>
        errorRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        }),
      );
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
      toast.success("Profile saved", {
        description: "Your next suggestions use your updated profile.",
      });
    }
  }

  return (
    <AppShell
      role="ATTENDEE"
      narrow
      header={{
        title: "My profile",
        note: "LinkUp compares your skills, interests and networking goals with the other attendees at your event.",
      }}
    >
      {shownErrors.length > 0 && (
        <div
          ref={errorRef}
          role="alert"
          className="mb-6 flex items-center gap-3 rounded-2xl bg-error-tint px-6 py-4 ring-1 ring-inset ring-error/25"
        >
          <AlertCircle size={22} className="shrink-0 text-error" aria-hidden />
          <p className="text-[15px] text-page-ink">
            <span className="font-bold">Your profile wasn't saved.</span>{" "}
            Complete the highlighted{" "}
            {shownErrors.length === 1 ? "part" : "parts"} and save again.
          </p>
        </div>
      )}

      <article className="overflow-hidden rounded-2xl border border-pill-line bg-paper shadow-[0_1px_3px_rgba(18,23,34,0.06)]">
        {/* Who you are: from sign up, not edited here (UC2 covers the professional profile only).
            Initials, not a photo: the Users table has no photo column. */}
        <header className="flex flex-wrap items-center gap-4 border-b border-pill-line px-8 py-6">
          <Avatar
            firstName={me.firstName}
            lastName={me.lastName}
            size={64}
            className="bg-canvas text-pill-icon"
          />
          <div className="min-w-0 flex-1">
            <h2 className="truncate font-display text-[22px] font-bold leading-7 text-page-ink">
              {me.firstName} {me.lastName}
            </h2>
            <p className="truncate text-[14px] text-page-muted">{me.email}</p>
          </div>
          <span className="inline-flex h-7 items-center rounded-full bg-canvas px-2.5 text-[13px] font-semibold text-page-muted">
            Attendee
          </span>
        </header>

        <div className="space-y-7 px-8 py-7">
          <FormRow
            title="Contact information"
            hint="How people you connect with can reach you."
            htmlFor="contact"
          >
            <input
              id="contact"
              value={form.contactInformation}
              maxLength={MAX_CONTACT}
              onChange={(e) =>
                setForm((f) => ({ ...f, contactInformation: e.target.value }))
              }
              placeholder="Your email, phone number or LinkedIn link"
              aria-invalid={invalid("contactInformation")}
              aria-describedby="contact-help"
              className={cn(
                "h-11 w-full rounded-xl bg-paper px-3.5 text-[15px] text-page-ink ring-inset placeholder:text-placeholder focus:outline-none focus:ring-2",
                invalid("contactInformation")
                  ? "ring-2 ring-error focus:ring-error"
                  : "ring-1 ring-field-line focus:ring-pill-icon",
              )}
            />
            <div
              id="contact-help"
              className="mt-2 flex items-start justify-between gap-4 text-[13px]"
            >
              {invalid("contactInformation") ? (
                <FieldError>Add your contact information.</FieldError>
              ) : (
                <span className="text-page-muted">
                  Shared only with people whose connection request you accept,
                  or who accept yours.
                </span>
              )}
              <span className="shrink-0 tabular-nums text-page-muted">
                {form.contactInformation.length}/{MAX_CONTACT}
              </span>
            </div>
          </FormRow>

          <ChoiceRow
            title="Skills"
            hint="The skills you have."
            noun="skills"
            error="Choose at least one skill."
            tone="skill"
            options={options.skills}
            selected={form.skillIds}
            invalid={invalid("skillIds")}
            onChange={(ids) => setForm((f) => ({ ...f, skillIds: ids }))}
          />
          <ChoiceRow
            title="Interests"
            hint="The topics you are interested in."
            noun="interests"
            error="Choose at least one interest."
            tone="interest"
            options={options.interests}
            selected={form.interestIds}
            invalid={invalid("interestIds")}
            onChange={(ids) => setForm((f) => ({ ...f, interestIds: ids }))}
          />
          <ChoiceRow
            title="Networking goals"
            hint="What you want from networking at events."
            noun="networking goals"
            error="Choose at least one networking goal."
            tone="goal"
            options={options.goals}
            selected={form.goalIds}
            invalid={invalid("goalIds")}
            onChange={(ids) => setForm((f) => ({ ...f, goalIds: ids }))}
          />
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-pill-line bg-pill-bg px-8 py-4">
          <p className="text-[14px] text-page-muted" aria-live="polite">
            {dirty ? "You have unsaved changes." : "No unsaved changes."}
          </p>
          <div className="flex items-center gap-3">
            {dirty && (
              <button
                type="button"
                onClick={() => {
                  setForm(saved);
                  setErrors([]);
                }}
                className="inline-flex h-10 items-center rounded-xl bg-paper px-4 text-[14px] font-bold text-page-ink ring-1 ring-inset ring-field-line transition-colors hover:bg-canvas"
              >
                Discard changes
              </button>
            )}
            <button
              type="button"
              onClick={save}
              className={pageButtonClasses("min-w-[140px]")}
            >
              Save profile
            </button>
          </div>
        </footer>
      </article>
    </AppShell>
  );
}

/** One field of the form: the title and a short hint above, the field below.
 *  Every field runs the full width of the sheet, so all edges line up. */
function FormRow({
  title,
  hint,
  htmlFor,
  titleId,
  children,
}: {
  title: string;
  hint: string;
  htmlFor?: string;
  titleId?: string;
  children: ReactNode;
}) {
  const Title = htmlFor ? "label" : "h3";
  return (
    <section aria-labelledby={titleId}>
      <Title
        id={titleId}
        htmlFor={htmlFor}
        className="block font-display text-[16px] font-bold leading-6 text-page-ink"
      >
        {title}
      </Title>
      <p className="mb-2.5 text-[14px] leading-[21px] text-page-muted">
        {hint}
      </p>
      {children}
    </section>
  );
}

function ChoiceRow({
  title,
  hint,
  noun,
  error,
  tone,
  options,
  selected,
  invalid,
  onChange,
}: {
  title: string;
  hint: string;
  noun: string;
  error: string;
  tone: ChipTone;
  options: { id: number; name: string }[];
  selected: number[];
  invalid: boolean;
  onChange: (ids: number[]) => void;
}) {
  const id = useId();
  return (
    <FormRow title={title} hint={hint} titleId={`${id}-title`}>
      <MultiSelect
        label={title}
        noun={noun}
        tone={tone}
        options={options}
        selected={selected}
        invalid={invalid}
        describedBy={invalid ? `${id}-error` : undefined}
        onChange={onChange}
      />
      {invalid && (
        <p id={`${id}-error`} className="mt-2 text-[13px]">
          <FieldError>{error}</FieldError>
        </p>
      )}
    </FormRow>
  );
}

function FieldError({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 font-semibold text-error">
      <AlertCircle size={15} aria-hidden />
      {children}
    </span>
  );
}
