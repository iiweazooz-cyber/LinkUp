import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface Props {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
  action?: ReactNode;
}

/** While a page waits for the server: one quiet line where its content will be. */
export function LoadingState() {
  return (
    <p role="status" className="rounded-xl bg-surface px-4 py-3 text-[14px] text-muted">
      Loading…
    </p>
  );
}

/** Empty states invite the next step: icon, one-line title, one sentence, one action. */
export function EmptyState({ icon: Icon, title, children, action }: Props) {
  return (
    <div className="rounded-2xl border border-line bg-surface px-8 py-16 text-center">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-chip text-muted">
        <Icon size={26} aria-hidden />
      </span>
      <h2 className="mt-4 font-display text-[20px] font-semibold leading-7">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-[15px] text-body">{children}</p>
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}
