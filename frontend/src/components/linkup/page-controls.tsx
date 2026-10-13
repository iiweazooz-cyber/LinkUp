// Controls that sit on the page itself (not on a navy card): search, tabs, buttons, headings.

import { Search, X } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/format";

export function SearchBox({
  value,
  onChange,
  placeholder,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  className?: string;
}) {
  return (
    <label className={cn("relative block", className)}>
      <span className="sr-only">{placeholder}</span>
      <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-pill-icon" aria-hidden />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-11 w-full rounded-xl bg-pill-bg pl-9 pr-9 text-[14px] text-pill-fg ring-1 ring-inset ring-pill-line placeholder:text-page-muted focus:outline-none focus:ring-2 focus:ring-pill-icon"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-lg text-page-muted hover:bg-canvas hover:text-page-ink"
        >
          <X size={16} aria-hidden />
        </button>
      )}
    </label>
  );
}

export interface TabOption<T extends string> {
  key: T;
  label: string;
  count: number;
}

/** Segmented tabs on the page. The active tab is navy, like the menu bar. */
export function SegmentTabs<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: TabOption<T>[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div role="tablist" aria-label={label} className="flex flex-wrap gap-1 rounded-xl bg-pill-bg p-1 ring-1 ring-inset ring-pill-line">
      {options.map((t) => {
        const active = value === t.key;
        return (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.key)}
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded-lg px-3 text-[14px] font-semibold transition-colors",
              active ? "bg-bar text-nav-fg" : "text-page-muted hover:text-page-ink",
            )}
          >
            {t.label}
            <span
              className={cn(
                "grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[12px] font-bold leading-none tabular-nums",
                active ? "bg-nav-accent text-on-nav-accent" : "bg-canvas text-page-muted",
              )}
            >
              {t.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** A button that sits on the page itself: navy like the menu bar. */
export function PageButton({ className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={pageButtonClasses(className)} {...rest} />;
}

export function pageButtonClasses(className?: string) {
  return cn(
    "inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-bar px-4 text-[14px] font-bold text-nav-fg transition-colors hover:brightness-125",
    className,
  );
}

/** Shown when a search or filter hides everything. */
export function NoResults({ title, children, onClear }: { title: string; children: ReactNode; onClear: () => void }) {
  return (
    <div className="rounded-2xl border border-dashed border-pill-line px-6 py-12 text-center">
      <p className="font-display text-[18px] font-bold text-page-ink">{title}</p>
      <p className="mt-1 text-[14px] text-page-muted">{children}</p>
      <PageButton onClick={onClear} className="mt-4 h-9 px-3.5">
        Clear search
      </PageButton>
    </div>
  );
}

/** A heading on the page (outside the cards). */
export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <h2 className="font-display text-[20px] font-bold leading-7 text-page-ink">{children}</h2>
      {aside}
    </div>
  );
}
