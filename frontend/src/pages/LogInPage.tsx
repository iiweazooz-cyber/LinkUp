import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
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
 *  credentials show an error and the user tries again (alternative flow). */
export function LogInPage() {
  const navigate = useNavigate();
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
    const result = await logIn(form);
    if (result.ok) {
      startSession(result.user, false);
      navigate(homeOf(result.user)); // UC1 step 7
      return;
    }
    if ("errors" in result) {
      setTried(true);
      setJumpTo({ id: result.errors.email ? "login-email" : "login-password" });
    } else {
      setWrong(true);
      setJumpTo({ id: "login-password" });
    }
  }

  return (
    <AuthLayout
      title="Log in"
      note="Use the email and password of your LinkUp account."
    >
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
