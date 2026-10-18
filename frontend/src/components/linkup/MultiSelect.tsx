import * as Popover from "@radix-ui/react-popover";
import { Check, ChevronDown, Plus, Search, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import type { Option } from "@/api/store";
import { cn } from "@/lib/format";
import { matchesSearch } from "@/lib/search";
import { pageButtonClasses } from "./page-controls";
import type { ChipTone } from "./bits";

// Light versions of the category colours, for the white form sheet.
const toneClasses: Record<ChipTone, string> = {
  skill: "bg-skill-soft text-skill-ink",
  interest: "bg-interest-soft text-interest-ink",
  goal: "bg-goal-soft text-goal-ink",
};

/** A dropdown for choosing several items from a fixed list (no free text, so matching
 *  always compares the same seeded items). Chosen items show as tags in the field. */
export function MultiSelect({
  label,
  noun,
  tone,
  options,
  selected,
  invalid = false,
  describedBy,
  triggerId,
  onChange,
}: {
  /** Name of the list for screen readers, e.g. "Skills". */
  label: string;
  /** Plural noun used in the text, e.g. "skills": "Add skills", "Search skills". */
  noun: string;
  tone: ChipTone;
  options: Option[];
  selected: number[];
  invalid?: boolean;
  describedBy?: string;
  /** id for the "Add …" button, so the page can move focus to this field. */
  triggerId?: string;
  onChange: (ids: number[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);

  /** Open below the field, like a normal dropdown: if the window has too little room under
   *  the field, scroll the page up first (as far as it can go). */
  function openList() {
    const r = fieldRef.current?.getBoundingClientRect();
    const need = 360; // search + list + footer
    if (r && window.innerHeight - r.bottom < need) {
      window.scrollBy({ top: Math.min(need - (window.innerHeight - r.bottom), r.top - 96), behavior: "instant" });
    }
    setOpen(true);
  }

  const chosen = selected.map((id) => options.find((o) => o.id === id)).filter((o): o is Option => !!o);
  const shown = options.filter((o) => matchesSearch(o.name, query)); // the same search as the event list
  const optionId = (o: Option) => `${listId}-${o.id}`;

  const toggle = (id: number) => onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  function onKeyDown(e: KeyboardEvent) {
    const last = shown.length - 1;
    if (e.key === "ArrowDown") setActive((a) => Math.min(last, a + 1));
    else if (e.key === "ArrowUp") setActive((a) => Math.max(0, a - 1));
    else if (e.key === "Home") setActive(0);
    else if (e.key === "End") setActive(last);
    else if (e.key === "Enter" && shown[active]) toggle(shown[active].id);
    else return;
    e.preventDefault();
  }

  return (
    <Popover.Root
      open={open}
      onOpenChange={(o) => {
        if (o) return openList();
        setOpen(false);
        setQuery("");
        setActive(0);
      }}
    >
      <Popover.Anchor asChild>
        {/* The field: chosen tags, then the button that opens the list. A click on the empty part opens it too. */}
        <div
          ref={fieldRef}
          onClick={(e) => e.target === e.currentTarget && openList()}
          className={cn(
            "flex min-h-11 cursor-pointer flex-wrap items-center gap-1.5 rounded-xl bg-paper p-1.5 ring-inset",
            open ? "ring-2 ring-pill-icon" : invalid ? "ring-2 ring-error" : "ring-1 ring-field-line",
          )}
        >
          {chosen.map((o) => (
            <span key={o.id} className={cn("inline-flex h-8 items-center gap-0.5 rounded-full pl-3 pr-1 text-[14px] font-semibold", toneClasses[tone])}>
              {o.name}
              <button
                type="button"
                aria-label={`Remove ${o.name}`}
                onClick={() => toggle(o.id)}
                className="grid h-6 w-6 place-items-center rounded-full hover:bg-page-ink/10"
              >
                <X size={14} strokeWidth={2.5} aria-hidden />
              </button>
            </span>
          ))}
          <Popover.Trigger asChild>
            <button
              type="button"
              aria-haspopup="listbox"
              aria-invalid={invalid}
              id={triggerId}
              aria-describedby={describedBy}
              className="flex h-8 min-w-[160px] flex-1 items-center justify-between gap-2 rounded-lg px-2 text-[15px] font-medium text-placeholder hover:text-page-ink"
            >
              <span className="inline-flex items-center gap-1.5">
                <Plus size={16} aria-hidden />
                Add {noun}
              </span>
              <ChevronDown size={18} aria-hidden className={cn("transition-transform", open && "rotate-180")} />
            </button>
          </Popover.Trigger>
        </div>
      </Popover.Anchor>

      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          collisionPadding={16}
          className="z-50 w-[var(--radix-popover-trigger-width)] overflow-hidden rounded-xl border border-pill-line bg-paper shadow-[0_18px_40px_-12px_rgba(18,23,34,0.35)]"
        >
          <div className="flex items-center gap-2 border-b border-pill-line px-3.5">
            <Search size={17} className="shrink-0 text-pill-icon" aria-hidden />
            <input
              role="combobox"
              aria-expanded
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={shown[active] ? optionId(shown[active]) : undefined}
              aria-label={`Search ${noun}`}
              placeholder={`Search ${noun}`}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={onKeyDown}
              className="h-11 w-full bg-transparent text-[15px] text-page-ink placeholder:text-placeholder focus:outline-none"
            />
          </div>

          <ul id={listId} ref={listRef} role="listbox" aria-multiselectable aria-label={label} className="max-h-[216px] overflow-y-auto p-1.5">
            {shown.map((o, i) => {
              const on = selected.includes(o.id);
              return (
                <li
                  key={o.id}
                  id={optionId(o)}
                  role="option"
                  aria-selected={on}
                  data-index={i}
                  data-active={i === active || undefined}
                  onMouseMove={() => setActive(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => toggle(o.id)}
                  className="flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 text-[15px] text-page-ink data-[active]:bg-canvas"
                >
                  <span
                    aria-hidden
                    className={cn(
                      "grid h-5 w-5 shrink-0 place-items-center rounded-md",
                      on ? "bg-pill-icon text-paper" : "ring-1 ring-inset ring-field-line",
                    )}
                  >
                    {on && <Check size={14} strokeWidth={3} />}
                  </span>
                  {o.name}
                </li>
              );
            })}
          </ul>
          {shown.length === 0 && (
            <p className="px-4 pb-4 text-[14px] text-page-muted">
              No {noun} match “{query.trim()}”.
            </p>
          )}

          <div className="flex items-center justify-between border-t border-pill-line bg-pill-bg px-3.5 py-2.5">
            <span className="text-[14px] text-page-muted">
              <span className="font-bold tabular-nums text-page-ink">{selected.length}</span> selected
            </span>
            <Popover.Close className={pageButtonClasses("h-9 px-3.5")}>Done</Popover.Close>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
