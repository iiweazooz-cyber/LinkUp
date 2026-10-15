import { AlertCircle, UserRoundPen } from "lucide-react";
import { useId, useRef, useState, type ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import {
  getProfileForm,
  hasCompleteProfile,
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
import { Avatar } from "@/components/linkup/bits";
import { cardClasses, CategoryChip, PageNotice } from "@/components/linkup/events";
import { MultiSelect } from "@/components/linkup/MultiSelect";
import { Button } from "@/components/ui/button";

/** UC2 Manage Professional Profile: contact information and the skills, interests and
 *  networking goals the matching compares (Tables 13 to 19). One form in one card. */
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
  const invalid = (f: ProfileField) => shownErrors.includes(f);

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

      <article className={cardClasses}>
        {/* Who you are: from sign up, not edited here (UC2 covers the professional profile only) */}
        <header className="flex flex-wrap items-center gap-4 bg-band px-6 py-5">
          <Avatar firstName={me.firstName} lastName={me.lastName} size={64} />
          <div className="min-w-0 flex-1">
            <h2 className="truncate font-display text-[22px] font-bold leading-7 text-ink">
              {me.firstName} {me.lastName}
            </h2>
            <p className="truncate text-[14px] text-body">{me.email}</p>
          </div>
          <CategoryChip>Attendee</CategoryChip>
        </header>

        <FormRow title="Contact information" hint="How people you connect with can reach you." htmlFor="contact">
          <input
            id="contact"
            value={form.contactInformation}
            maxLength={MAX_CONTACT}
            onChange={(e) => setForm((f) => ({ ...f, contactInformation: e.target.value }))}
            placeholder="Your email, phone number or LinkedIn link"
            aria-invalid={invalid("contactInformation")}
            aria-describedby="contact-help"
            className={cn(
              "h-11 w-full rounded-xl bg-track px-3.5 text-[15px] text-ink ring-1 ring-inset placeholder:text-muted focus:outline-none focus:ring-2",
              invalid("contactInformation") ? "ring-danger-line focus:ring-danger-line" : "ring-field-line focus:ring-meter",
            )}
          />
          <div id="contact-help" className="mt-2 flex items-start justify-between gap-4 text-[13px]">
            {invalid("contactInformation") ? (
              <FieldError>Add your contact information.</FieldError>
            ) : (
              <span className="text-muted">Shared only with people whose connection request you accept, or who accept yours.</span>
            )}
            <span className="shrink-0 tabular-nums text-muted">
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

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-band px-6 py-4">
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
        </footer>
      </article>
    </AppShell>
  );
}

/** One row of the form: the title and a short hint on the left, the field on the right. */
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
    <section
      aria-labelledby={titleId}
      className="grid gap-3 border-t border-line px-6 py-6 md:grid-cols-[220px_minmax(0,1fr)] md:gap-8"
    >
      <div>
        <Title id={titleId} htmlFor={htmlFor} className="block font-display text-[16px] font-bold text-ink">
          {title}
        </Title>
        <p className="mt-1 text-[14px] leading-[21px] text-muted">{hint}</p>
      </div>
      <div className="max-w-[680px]">{children}</div>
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
  tone: "skill" | "interest" | "goal";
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
    <span className="inline-flex items-center gap-1.5 font-semibold text-danger">
      <AlertCircle size={15} aria-hidden />
      {children}
    </span>
  );
}
