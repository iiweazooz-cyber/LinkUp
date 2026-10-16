// Form pieces shared by every form page (My profile, Create event, and later Log In and Sign Up):
// a white sheet in one narrow column, labels above fields, errors under the field.

import { AlertCircle } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/format";

/** The white sheet a form sits on. */
export const sheetClasses = "overflow-hidden rounded-2xl border border-pill-line bg-paper shadow-[0_1px_3px_rgba(18,23,34,0.06)]";

/** A text, date, time, number or select field. Red edge when invalid, blue ring on focus. */
export function fieldClasses(invalid: boolean, className?: string) {
  return cn(
    "h-11 w-full rounded-xl bg-paper px-3.5 text-[15px] text-page-ink ring-inset placeholder:text-placeholder focus:outline-none focus:ring-2",
    invalid ? "ring-2 ring-error focus:ring-error" : "ring-1 ring-field-line focus:ring-pill-icon",
    className,
  );
}

/** The quiet button next to the main one (Discard changes, Cancel). */
export function lightButtonClasses(className?: string) {
  return cn(
    "inline-flex h-10 items-center justify-center rounded-xl bg-paper px-4 text-[14px] font-bold text-page-ink ring-1 ring-inset ring-field-line transition-colors hover:bg-canvas",
    className,
  );
}

/** One field of a form: the title and an optional short hint above, the field below.
 *  Every field runs the full width of its column, so all edges line up. */
export function FormRow({
  title,
  hint,
  htmlFor,
  titleId,
  children,
}: {
  title: string;
  hint?: string;
  htmlFor?: string;
  titleId?: string;
  children: ReactNode;
}) {
  const Title = htmlFor ? "label" : "h3";
  return (
    <section aria-labelledby={titleId}>
      <Title id={titleId} htmlFor={htmlFor} className={cn("block font-display text-[16px] font-bold leading-6 text-page-ink", !hint && "mb-2.5")}>
        {title}
      </Title>
      {hint && <p className="mb-2.5 text-[14px] leading-[21px] text-page-muted">{hint}</p>}
      {children}
    </section>
  );
}

/** The red message under a field: what is wrong and how to fix it (3.5.3 Error Messages). */
export function FieldError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <span id={id} className="inline-flex items-center gap-1.5 font-semibold text-error">
      <AlertCircle size={15} aria-hidden />
      {children}
    </span>
  );
}
