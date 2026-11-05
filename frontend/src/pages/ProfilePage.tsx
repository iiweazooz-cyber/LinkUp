import { useEffect, useId, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  EMPTY_PROFILE_FORM,
  getProfileForm,
  missingProfileFields,
  profileOptions,
  saveProfile,
  type ProfileField,
  type ProfileForm,
  type ProfileOptions,
} from "@/api/store";
import { CURRENT_USER } from "@/api/session";
import { AppShell } from "@/components/linkup/AppShell";
import { Avatar, type ChipTone } from "@/components/linkup/bits";
import { LoadingState } from "@/components/linkup/EmptyState";
import { MultiSelect } from "@/components/linkup/MultiSelect";
import { pageButtonClasses } from "@/components/linkup/page-controls";
import { FieldError, fieldClasses, FormRow, lightButtonClasses, sheetClasses } from "@/components/linkup/form";

/** Fields in page order, and the element that takes focus when that field is missing. */
const FIELD_ORDER: ProfileField[] = [
  "contactInformation",
  "skillIds",
  "interestIds",
  "goalIds",
];
const FIELD_ID: Record<ProfileField, string> = {
  contactInformation: "contact",
  skillIds: "skills-field",
  interestIds: "interests-field",
  goalIds: "goals-field",
};

const MAX_CONTACT = 255; // ProfessionalProfile.contactInformation VARCHAR(255)

const sameIds = (a: number[], b: number[]) =>
  a.length === b.length && [...a].sort().join() === [...b].sort().join();
const sameForm = (a: ProfileForm, b: ProfileForm) =>
  a.contactInformation.trim() === b.contactInformation.trim() &&
  sameIds(a.skillIds, b.skillIds) &&
  sameIds(a.interestIds, b.interestIds) &&
  sameIds(a.goalIds, b.goalIds);

/** UC2 Manage Professional Profile: contact information and the skills, interests and
 *  networking goals the matching compares (Tables 13 to 19). One form on one white sheet:
 *  navy cards are for things (events, people), white sheets are for forms. */
export function ProfilePage() {
  const navigate = useNavigate();
  const me = CURRENT_USER!;
  // From the server: the lists to choose from and the saved profile
  const [options, setOptions] = useState<ProfileOptions>({ skills: [], interests: [], goals: [] });
  const [saved, setSaved] = useState<ProfileForm>(EMPTY_PROFILE_FORM);
  const [form, setForm] = useState<ProfileForm>(EMPTY_PROFILE_FORM);
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState<ProfileField[]>([]);
  // True while the profile is being saved, so a double click saves once
  const [sending, setSending] = useState(false);
  useEffect(() => {
    Promise.all([profileOptions(), getProfileForm()]).then(([lists, profile]) => {
      setOptions(lists);
      setSaved(profile);
      setForm(profile);
      setLoading(false);
    });
  }, []);
  // After a failed save: the field to move to, set once the red messages are on screen.
  const [jumpTo, setJumpTo] = useState<{ field: ProfileField } | null>(null);
  useEffect(() => {
    if (!jumpTo) return;
    const el = document.getElementById(FIELD_ID[jumpTo.field]);
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [jumpTo]);

  const dirty = !sameForm(form, saved);
  // Once the attendee has tried to save, a field's error clears as soon as it is fixed.
  const shownErrors = errors.filter((f) =>
    missingProfileFields(form).includes(f),
  );
  const invalid = (f: ProfileField) => shownErrors.includes(f);

  async function save() {
    setSending(true);
    const result = await saveProfile(form);
    setSending(false);
    if (!result.ok) {
      setErrors(result.missing);
      // No banner: take the attendee straight to the first missing field (it is red, with its message under it).
      const first = FIELD_ORDER.find((f) => result.missing.includes(f));
      if (first) setJumpTo({ field: first });
      return;
    }
    setErrors([]);
    const next = await getProfileForm();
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

  const header = {
    title: "My profile",
    note: "LinkUp compares your skills, interests and networking goals with the other attendees at your event.",
  };
  if (loading) {
    return (
      <AppShell role="ATTENDEE" narrow header={header}>
        <LoadingState />
      </AppShell>
    );
  }

  return (
    <AppShell role="ATTENDEE" narrow header={header}>
      <article className={sheetClasses}>
        {/* Whose profile this is: initials and name only (from sign up, not edited here).
            No login email (it is not part of UC2 and would be confused with the contact information),
            no role (the top bar shows it), no photo (the Users table has no photo column). */}
        <header className="flex items-center gap-4 border-b border-pill-line px-8 py-6">
          <Avatar
            firstName={me.firstName}
            lastName={me.lastName}
            size={64}
            className="bg-canvas text-pill-icon"
          />
          <h2 className="min-w-0 truncate font-display text-[22px] font-bold leading-7 text-page-ink">
            {me.firstName} {me.lastName}
          </h2>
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
              className={fieldClasses(invalid("contactInformation"))}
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
            fieldId={FIELD_ID.skillIds}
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
            fieldId={FIELD_ID.interestIds}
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
            fieldId={FIELD_ID.goalIds}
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
                className={lightButtonClasses()}
              >
                Discard changes
              </button>
            )}
            <button
              type="button"
              onClick={save}
              disabled={sending}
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

function ChoiceRow({
  title,
  hint,
  noun,
  error,
  tone,
  options,
  selected,
  invalid,
  fieldId,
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
  /** id of the dropdown button, so a failed save can move focus to it */
  fieldId: string;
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
        triggerId={fieldId}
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
