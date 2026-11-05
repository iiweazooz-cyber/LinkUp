import { CalendarPlus, Check, UsersRound, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  EMPTY_SIGN_UP,
  MIN_PASSWORD,
  signUp,
  signUpFormErrors,
  type SignUpField,
  type SignUpForm,
} from "@/api/store";
import { homeOf, startSession } from "@/api/session";
import type { Role } from "@/types";
import { cn } from "@/lib/format";
import { AuthLayout } from "@/components/linkup/AuthLayout";
import {
  authButtonClasses,
  FieldError,
  fieldClasses,
  FormRow,
  PasswordInput,
  SwitchLine,
} from "@/components/linkup/form";

/** UC1 Sign Up and Log In, Sign Up scenario (Figures 7 and 17): the user selects a role, then
 *  enters first name, last name, email and password. Valid and complete details create an
 *  Attendee or an EventOrganizer and open that role's home page; otherwise each field says
 *  what to correct (alternative flow). Fields follow Table 12. */
export function SignUpPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState<SignUpForm>(EMPTY_SIGN_UP);
  const [tried, setTried] = useState(false);
  // True while the account is being created, so a double click creates one account
  const [sending, setSending] = useState(false);
  const [jumpTo, setJumpTo] = useState<{ field: SignUpField } | null>(null);
  useEffect(() => {
    if (!jumpTo) return;
    const el = document.getElementById(FIELD_ID[jumpTo.field]);
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [jumpTo]);

  const errors = tried ? signUpFormErrors(form) : {};
  const set = (field: SignUpField) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));
  const field = (name: Exclude<SignUpField, "role" | "password">) => ({
    id: FIELD_ID[name],
    value: form[name],
    onChange: set(name),
    "aria-invalid": !!errors[name],
    "aria-describedby": errors[name] ? `${FIELD_ID[name]}-error` : undefined,
    className: fieldClasses(!!errors[name]),
  });
  const error = (name: SignUpField) =>
    errors[name] && (
      <p className="mt-2 text-[13px]">
        <FieldError id={`${FIELD_ID[name]}-error`}>{errors[name]}</FieldError>
      </p>
    );

  async function submit() {
    setSending(true);
    const result = await signUp(form);
    setSending(false);
    if (result.ok) {
      startSession(result.user, true);
      navigate(homeOf(result.user)); // UC1 step 7
      return;
    }
    setTried(true);
    const first = FIELD_ORDER.find((f) => result.errors[f]);
    if (first) setJumpTo({ field: first });
  }

  return (
    <AuthLayout
      title="Sign up"
      note="Create your LinkUp account. All fields are required."
    >
      <form
        noValidate
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        {/* UC1 step 3: the role comes first */}
        <fieldset
          aria-describedby={errors.role ? `${FIELD_ID.role}-error` : undefined}
        >
          <legend className="block font-display text-[16px] font-bold leading-6 text-page-ink">
            Role
          </legend>
          <p className="mb-2.5 text-[14px] leading-[21px] text-page-muted">
            Choose how you'll use LinkUp.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {ROLES.map((r, i) => (
              <RoleOption
                key={r.role}
                {...r}
                id={i === 0 ? FIELD_ID.role : undefined}
                checked={form.role === r.role}
                invalid={!!errors.role}
                onChange={() => setForm((f) => ({ ...f, role: r.role }))}
              />
            ))}
          </div>
          {error("role")}
        </fieldset>

        <div className="grid gap-x-4 gap-y-6 sm:grid-cols-2">
          <FormRow title="First name" htmlFor={FIELD_ID.firstName}>
            <input
              {...field("firstName")}
              autoComplete="given-name"
              maxLength={50}
            />
            {error("firstName")}
          </FormRow>
          <FormRow title="Last name" htmlFor={FIELD_ID.lastName}>
            <input
              {...field("lastName")}
              autoComplete="family-name"
              maxLength={50}
            />
            {error("lastName")}
          </FormRow>
        </div>

        <FormRow
          title="Email"
          hint="You'll use it to log in."
          htmlFor={FIELD_ID.email}
        >
          <input
            {...field("email")}
            type="email"
            autoComplete="email"
            maxLength={100}
          />
          {error("email")}
        </FormRow>

        <FormRow
          title="Password"
          hint={`At least ${MIN_PASSWORD} characters.`}
          htmlFor={FIELD_ID.password}
        >
          <PasswordInput
            id={FIELD_ID.password}
            autoComplete="new-password"
            maxLength={128}
            value={form.password}
            onChange={set("password")}
            invalid={!!errors.password}
            aria-describedby={
              errors.password ? `${FIELD_ID.password}-error` : undefined
            }
          />
          {error("password")}
        </FormRow>

        <button type="submit" disabled={sending} className={authButtonClasses}>
          Sign up
        </button>
        <SwitchLine>
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-bold text-pill-icon underline-offset-2 hover:underline"
          >
            Log in
          </Link>
        </SwitchLine>
      </form>
    </AuthLayout>
  );
}

/** Fields in page order, and the id of each one's input (a failed sign up moves to the first error). */
const FIELD_ID: Record<SignUpField, string> = {
  role: "signup-role",
  firstName: "signup-first-name",
  lastName: "signup-last-name",
  email: "signup-email",
  password: "signup-password",
};
const FIELD_ORDER = Object.keys(FIELD_ID) as SignUpField[];

/** The two roles of Table 12 (role: ATTENDEE or EVENT_ORGANIZER), with what each can do. */
const ROLES: { role: Role; title: string; text: string; icon: LucideIcon }[] = [
  {
    role: "ATTENDEE",
    title: "Attendee",
    text: "Register for events and get connection suggestions.",
    icon: UsersRound,
  },
  {
    role: "EVENT_ORGANIZER",
    title: "Event Organizer",
    text: "Create events and publish them for attendees.",
    icon: CalendarPlus,
  },
];

function RoleOption({
  id,
  title,
  text,
  icon: Icon,
  checked,
  invalid,
  onChange,
}: {
  id?: string;
  title: string;
  text: string;
  icon: LucideIcon;
  checked: boolean;
  invalid: boolean;
  onChange: () => void;
}) {
  return (
    <label
      className={cn(
        "relative flex cursor-pointer flex-col gap-3 rounded-xl bg-paper p-4 ring-inset transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-pill-icon",
        checked
          ? "bg-pill-bg ring-2 ring-pill-icon"
          : invalid
            ? "ring-2 ring-error"
            : "ring-1 ring-field-line hover:bg-pill-bg",
      )}
    >
      <input
        type="radio"
        name="role"
        id={id}
        checked={checked}
        onChange={onChange}
        className="sr-only"
      />
      <span
        className={cn(
          "grid h-10 w-10 shrink-0 place-items-center rounded-lg",
          checked ? "bg-pill-icon text-white" : "bg-canvas text-pill-icon",
        )}
      >
        <Icon size={20} aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block font-display text-[16px] font-bold leading-6 text-page-ink">
          {title}
        </span>
        <span className="mt-0.5 block text-[14px] leading-[20px] text-page-muted">
          {text}
        </span>
      </span>
      {checked && (
        <span
          className="absolute right-3 top-3 grid h-5 w-5 place-items-center rounded-full bg-pill-icon text-white"
          aria-hidden
        >
          <Check size={13} strokeWidth={3} />
        </span>
      )}
    </label>
  );
}
