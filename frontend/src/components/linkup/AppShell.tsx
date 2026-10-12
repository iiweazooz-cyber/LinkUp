import * as Menu from "@radix-ui/react-dropdown-menu";
import { ChevronDown, ChevronLeft, LogOut } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { users, CURRENT_ATTENDEE_ID, CURRENT_ORGANIZER_ID } from "@/mocks/data";
import { pendingIncomingCount } from "@/api/store";
import type { Role } from "@/types";
import { cn, initials } from "@/lib/format";
import { useDesign } from "@/lib/design";

/** The LinkUp logo (L and U mark with the name), in the colours of the colour set. */
export function Logo() {
  const design = useDesign();
  return <img src={`./logo-${design}.svg`} alt="LinkUp" className="h-[36px] w-auto" />;
}

interface NavItem {
  to: string;
  label: string;
  count?: number;
  match?: (path: string) => boolean;
}

/** The page heading inside the dark header, the same on every page. */
export interface PageHeader {
  title: string;
  back?: { to: string; label: string };
  meta?: ReactNode;
  note?: ReactNode;
}

/** Wave edge between the dark header and the page. */
function Wave() {
  return (
    <svg aria-hidden viewBox="0 0 1440 60" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[44px] w-full">
      <path d="M0 34 C 240 70 480 0 720 26 C 960 52 1200 6 1440 30 V60 H0 Z" fill="var(--color-canvas)" fillOpacity="0.16" />
      <path d="M0 44 C 260 12 520 66 780 40 C 1040 14 1260 52 1440 38 V60 H0 Z" fill="var(--color-canvas)" />
    </svg>
  );
}

export function AppShell({ role, header, children }: { role: Role; header?: PageHeader; children: ReactNode }) {
  const userId = role === "ATTENDEE" ? CURRENT_ATTENDEE_ID : CURRENT_ORGANIZER_ID;
  const user = users.find((u) => u.userId === userId)!;
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const design = useDesign();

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
      <div className="relative bg-linear-to-br from-hero-from to-hero-to">
        {/* Menu bar */}
        <header className="relative border-b border-white/10">
          <div className="mx-auto flex h-16 max-w-[1184px] items-center px-8">
            <Logo />
            <nav aria-label="Main" className="ml-10 flex h-full items-stretch gap-1">
              {items.map((item) => {
                const active = item.match ? item.match(pathname) : pathname === item.to;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={cn(
                      "relative flex items-center gap-2 px-3 text-[15px] font-semibold transition-colors",
                      active ? "text-white" : "text-white/70 hover:text-white",
                    )}
                  >
                    {item.label}
                    {!!item.count && (
                      <span className="grid h-5 min-w-5 place-items-center rounded-full bg-nav-accent px-1.5 text-[11px] font-bold text-on-nav-accent">
                        {item.count}
                      </span>
                    )}
                    {active && <span aria-hidden className="absolute inset-x-3 bottom-0 h-[3px] rounded-t-full bg-nav-accent" />}
                  </NavLink>
                );
              })}
            </nav>

            <Menu.Root>
              <Menu.Trigger className="ml-auto flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-left hover:bg-white/10">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-nav-accent font-display text-[14px] font-bold text-on-nav-accent">
                  {initials(user.firstName, user.lastName)}
                </span>
                <span className="leading-tight">
                  <span className="block text-[14px] font-semibold text-white">
                    {user.firstName} {user.lastName}
                  </span>
                  <span className="block text-[12px] text-white/70">{role === "ATTENDEE" ? "Attendee" : "Event Organizer"}</span>
                </span>
                <ChevronDown size={16} className="text-white/70" aria-hidden />
              </Menu.Trigger>
              <Menu.Portal>
                <Menu.Content
                  align="end"
                  sideOffset={6}
                  className="z-50 min-w-44 rounded-xl border border-line bg-surface p-1 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.25)]"
                >
                  <Menu.Item
                    onSelect={() => navigate("/login")}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-[14px] font-medium text-ink outline-none data-[highlighted]:bg-canvas"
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
          <div className="relative mx-auto max-w-[1184px] px-8 pb-16 pt-6">
            {header.back && (
              <Link to={header.back.to} className="mb-2 inline-flex items-center gap-1 text-[14px] font-semibold text-white/75 hover:text-white">
                <ChevronLeft size={16} aria-hidden /> {header.back.label}
              </Link>
            )}
            <h1 className="font-display text-[34px] font-bold leading-[42px] tracking-[-0.01em] text-white">{header.title}</h1>
            {header.meta && <div className="mt-3">{header.meta}</div>}
            {header.note && <p className="mt-3 text-[14px] text-white/75">{header.note}</p>}
          </div>
        )}
        <Wave />
        {!header && <div className="h-10" />}
      </div>

      <main className="mx-auto w-full max-w-[1184px] px-8 pb-14 pt-3">{children}</main>
    </div>
  );
}
