import * as Menu from "@radix-ui/react-dropdown-menu";
import { ChevronDown, ChevronLeft, LogOut } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { users, CURRENT_ATTENDEE_ID, CURRENT_ORGANIZER_ID } from "@/mocks/data";
import { pendingIncomingCount } from "@/api/store";
import type { Role } from "@/types";
import { cn, initials } from "@/lib/format";
import { useDesign } from "@/lib/design";

/** The LinkUp logo (L and U mark with the name). The night version is for dark bars. */
export function Logo({ night = false }: { night?: boolean }) {
  return <img src={night ? "./logo-lockup-night.svg" : "./logo-lockup.svg"} alt="LinkUp" className="h-[36px] w-auto" />;
}

interface NavItem {
  to: string;
  label: string;
  count?: number;
  match?: (path: string) => boolean;
}

/** The page heading under the menu bar, the same on every page. */
export interface PageHeader {
  title: string;
  back?: { to: string; label: string };
  meta?: ReactNode;
  note?: ReactNode;
}

export function AppShell({ role, header, children }: { role: Role; header?: PageHeader; children: ReactNode }) {
  const userId = role === "ATTENDEE" ? CURRENT_ATTENDEE_ID : CURRENT_ORGANIZER_ID;
  const user = users.find((u) => u.userId === userId)!;
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const design = useDesign();
  const darkBar = design !== "b";

  // The colour set lives on <html>, so dialogs and toasts (outside this tree) follow it too.
  useEffect(() => {
    document.documentElement.dataset.design = design;
  }, [design]);

  const items: NavItem[] =
    role === "ATTENDEE"
      ? [
          { to: "/", label: "Home", match: (p) => p === "/" || p.startsWith("/events") },
          { to: "/profile", label: "Profile" },
          { to: "/requests", label: "Requests", count: pendingIncomingCount(userId) },
          { to: "/summary", label: "Networking summary" },
        ]
      : [
          { to: "/organizer", label: "My events" },
          { to: "/organizer/new", label: "Create event" },
        ];

  return (
    <div className="min-h-screen">
      {/* Menu bar */}
      <header className={`nav-${design}`}>
        <div className="mx-auto flex h-16 max-w-[1184px] items-center px-8">
          <Logo night={darkBar} />
          <nav aria-label="Main" className="ml-10 flex h-full items-stretch gap-1">
            {items.map((item) => {
              const active = item.match ? item.match(pathname) : pathname === item.to;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={cn(
                    "relative flex items-center gap-2 px-3 text-[15px] font-semibold transition-colors",
                    darkBar
                      ? active
                        ? "text-white"
                        : "text-white/70 hover:text-white"
                      : active
                        ? "text-ink"
                        : "text-muted hover:text-ink",
                  )}
                >
                  {item.label}
                  {!!item.count && (
                    <span
                      className={cn(
                        "grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-bold",
                        darkBar ? "bg-cyan text-[#0d0f12]" : "bg-brand text-white",
                      )}
                    >
                      {item.count}
                    </span>
                  )}
                  {active && (
                    <span
                      aria-hidden
                      className={cn("absolute inset-x-3 bottom-0 h-[3px] rounded-t-full", darkBar ? "bg-cyan" : "bg-brand")}
                    />
                  )}
                </NavLink>
              );
            })}
          </nav>

          <Menu.Root>
            <Menu.Trigger
              className={cn("ml-auto flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-left", darkBar ? "hover:bg-white/10" : "hover:bg-chip")}
            >
              <span className="grid h-9 w-9 place-items-center rounded-full bg-brand font-display text-[14px] font-bold text-white">
                {initials(user.firstName, user.lastName)}
              </span>
              <span className="leading-tight">
                <span className={cn("block text-[14px] font-semibold", darkBar ? "text-white" : "text-ink")}>
                  {user.firstName} {user.lastName}
                </span>
                <span className={cn("block text-[12px]", darkBar ? "text-white/60" : "text-muted")}>
                  {role === "ATTENDEE" ? "Attendee" : "Event Organizer"}
                </span>
              </span>
              <ChevronDown size={16} className={darkBar ? "text-white/60" : "text-muted"} aria-hidden />
            </Menu.Trigger>
            <Menu.Portal>
              <Menu.Content
                align="end"
                sideOffset={6}
                className="z-50 min-w-44 rounded-xl border border-line bg-surface p-1 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.25)]"
              >
                <Menu.Item
                  onSelect={() => navigate("/login")}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-[14px] font-medium text-ink outline-none data-[highlighted]:bg-chip"
                >
                  <LogOut size={16} aria-hidden /> Log out
                </Menu.Item>
              </Menu.Content>
            </Menu.Portal>
          </Menu.Root>
        </div>
      </header>

      {/* Page heading */}
      {header && (
        <section className={design === "a" ? "head-a" : undefined}>
          <div className="mx-auto max-w-[1184px] px-8 pb-6 pt-6">
            {header.back && (
              <Link to={header.back.to} className="mb-2 inline-flex items-center gap-1 text-[14px] font-semibold text-muted hover:text-ink">
                <ChevronLeft size={16} aria-hidden /> {header.back.label}
              </Link>
            )}
            <h1 className="font-display text-[32px] font-bold leading-[40px] tracking-[-0.01em]">{header.title}</h1>
            {header.meta && <div className="mt-3">{header.meta}</div>}
            {header.note && <div className="mt-3 text-[14px] text-muted">{header.note}</div>}
          </div>
        </section>
      )}

      <main className="mx-auto w-full max-w-[1184px] px-8 pb-14 pt-6">{children}</main>
    </div>
  );
}
