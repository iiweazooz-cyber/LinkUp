import { MailCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  logIn,
  logInFormErrors,
  type LogInField,
  type LogInForm,
} from "@/api/store";
import { homeOf, startSession } from "@/api/session";
import { AuthLayout } from "@/components/linkup/AuthLayout";
import {
  authButtonClasses,
  FieldError,
  fieldClasses,
  FormRow,
  PasswordInput,
  SwitchLine,
} from "@/components/linkup/form";

/** UC1 Sign Up and Log In, Log In scenario (Figures 8 and 18): email and password; the system
 *  checks them and opens the home page of the user's role. Incomplete details or wrong
 *  credentials show an error and the user tries again (alternative flow). Opened from the link
 *  in the confirmation email, the log in also confirms the email; an email that is not
 *  confirmed yet gets a new link instead (3.5.2). */
export function LogInPage() {
  const navigate = useNavigate();
  // Sign Up opens this page with the new user's email; the link in the confirmation email opens it with its token
  const checkEmail = (useLocation().state as { checkEmail?: string } | null)?.checkEmail;
  const token = useSearchParams()[0].get("token");
  // The right password for an email that is not confirmed yet (403): the server sent a new link
  const [unconfirmed, setUnconfirmed] = useState(false);
  const notice = unconfirmed ? "Confirm your email first. We sent you a new link." : openingNotice(checkEmail, token);
  const [form, setForm] = useState<LogInForm>({ email: "", password: "" });
  const [tried, setTried] = useState(false);
  // Wrong email or password: one message for both, so nobody can find out which accounts exist.
  const [wrong, setWrong] = useState(false);
  const [jumpTo, setJumpTo] = useState<{ id: string } | null>(null);
  useEffect(() => {
    if (jumpTo) document.getElementById(jumpTo.id)?.focus();
  }, [jumpTo]);

  const errors = tried ? logInFormErrors(form) : {};
  const set = (field: LogInField) => (e: { target: { value: string } }) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setWrong(false);
  };
  const describedBy = (field: LogInField) =>
    [errors[field] && `login-${field}-error`, wrong && "login-wrong"]
      .filter(Boolean)
      .join(" ") || undefined;

  async function submit() {
    const result = await logIn(form, token);
    if (result.ok) {
      // A log in from the confirmation link is a new account's first: the home page says "Welcome"
      startSession(result.user, token !== null);
      navigate(homeOf(result.user)); // UC1 step 7
      return;
    }
    if ("errors" in result) {
      setTried(true);
      setJumpTo({ id: result.errors.email ? "login-email" : "login-password" });
    } else if ("unconfirmed" in result) {
      setUnconfirmed(true);
    } else {
      setWrong(true);
      setJumpTo({ id: "login-password" });
    }
  }

  return (
    <AuthLayout title="Log in">
      {/* Always on the page (hidden while empty), so a screen reader also reads a notice that appears after Log in */}
      <p
        role="status"
        className="mb-6 flex items-start gap-2.5 rounded-xl bg-pill-bg px-4 py-3 text-[14px] leading-[21px] text-page-ink ring-1 ring-inset ring-pill-line empty:hidden"
      >
        {notice !== "" && (
          <>
            <MailCheck size={18} className="mt-0.5 shrink-0 text-pill-icon" aria-hidden />
            {notice}
          </>
        )}
      </p>
      <form
        noValidate
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <FormRow title="Email" htmlFor="login-email">
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            maxLength={100}
            value={form.email}
            onChange={set("email")}
            aria-invalid={!!errors.email || wrong}
            aria-describedby={describedBy("email")}
            className={fieldClasses(!!errors.email || wrong)}
          />
          {errors.email && (
            <p className="mt-2 text-[13px]">
              <FieldError id="login-email-error">{errors.email}</FieldError>
            </p>
          )}
        </FormRow>

        <FormRow title="Password" htmlFor="login-password">
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            maxLength={128}
            value={form.password}
            onChange={set("password")}
            invalid={!!errors.password || wrong}
            aria-describedby={describedBy("password")}
          />
          {errors.password && (
            <p className="mt-2 text-[13px]">
              <FieldError id="login-password-error">
                {errors.password}
              </FieldError>
            </p>
          )}
          <p role="alert" className="mt-2 text-[13px] empty:hidden">
            {wrong && (
              <FieldError id="login-wrong">
                The email or password is incorrect.
              </FieldError>
            )}
          </p>
        </FormRow>

        <button type="submit" className={authButtonClasses}>
          Log in
        </button>
        <SwitchLine>
          Don't have an account?{" "}
          <Link
            to="/signup"
            className="font-bold text-pill-icon underline-offset-2 hover:underline"
          >
            Sign up
          </Link>
        </SwitchLine>
      </form>
    </AuthLayout>
  );
}

/** What Log in says when it opens: after Sign Up, or from the link in the confirmation email (UC1). */
function openingNotice(checkEmail: string | undefined, token: string | null) {
  if (token !== null) return "Log in to confirm your email.";
  if (checkEmail) return `Check your email. We sent a confirmation link to ${checkEmail}. Open it, then log in.`;
  return "";
}
