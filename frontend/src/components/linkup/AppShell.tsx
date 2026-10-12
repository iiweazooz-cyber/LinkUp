import * as Menu from "@radix-ui/react-dropdown-menu";
import { ChevronDown, ChevronLeft, LogOut } from "lucide-react";
import type { ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { users, CURRENT_ATTENDEE_ID, CURRENT_ORGANIZER_ID } from "@/mocks/data";
import { pendingIncomingCount } from "@/api/store";
import type { Role } from "@/types";
import { cn, initials } from "@/lib/format";
import { LogoMark } from "./LogoMark";

export function Logo({ onHero = false }: { onHero?: boolean }) {
  return (
    <span className="flex items-center gap-2">
      <LogoMark size={32} onHero={onHero} />
      <span className={cn("font-display text-[21px] font-bold tracking-tight", onHero ? "text-white" : "text-ink")}>
        LinkUp
      </span>
    </span>
  );
}

interface NavItem {
  to: string;
  label: string;
  count?: number;
  match?: (path: string) => boolean;
}

/** The page heading shown inside the colour band, the same on every page. */
export interface PageHeader {
  title: string;
  back?: { to: string; label: string };
  meta?: ReactNode;
  aside?: ReactNode;
}

/** Decoration for the blue header: a soft dot grid and two large faint circles. */
function HeroPattern() {
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full">
      <defs>
        <pattern id="hero-dots" width="22" height="22" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.4" fill="white" fillOpacity="0.16" />
        </pattern>
        <linearGradient id="hero-fade" x1="0" x2="1">
          <stop offset="0.35" stopColor="white" stopOpacity="0" />
          <stop offset="1" stopColor="white" stopOpacity="1" />
        </linearGradient>
        <mask id="hero-mask">
          <rect width="100%" height="100%" fill="url(#hero-fade)" />
        </mask>
      </defs>
      <rect width="100%" height="100%" fill="url(#hero-dots)" mask="url(#hero-mask)" />
      <circle cx="88%" cy="-10%" r="220" fill="white" fillOpacity="0.07" />
      <circle cx="98%" cy="85%" r="150" fill="white" fillOpacity="0.06" />
    </svg>
  );
}

export function AppShell({ role, header, children }: { role: Role; header?: PageHeader; children: ReactNode }) {
  const userId = role === "ATTENDEE" ? CURRENT_ATTENDEE_ID : CURRENT_ORGANIZER_ID;
  const user = users.find((u) => u.userId === userId)!;
  const { pathname } = useLocation();
  const navigate = useNavigate();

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
      <div className="relative overflow-hidden bg-linear-to-r from-hero-from to-hero-to">
        <HeroPattern />
        {/* Navigation bar */}
        <header className="relative border-b border-white/15">
          <div className="mx-auto flex h-16 max-w-[1184px] items-center px-8">
            <Logo onHero />
            <nav aria-label="Main" className="ml-10 flex h-full items-stretch gap-1">
              {items.map((item) => {
                const active = item.match ? item.match(pathname) : pathname === item.to;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={cn(
                      "relative flex items-center gap-2 px-3 text-[14px] font-semibold transition-colors",
                      active ? "text-white" : "text-white/75 hover:text-white",
                    )}
                  >
                    {item.label}
                    {!!item.count && (
                      <span className="grid h-5 min-w-5 place-items-center rounded-full bg-white px-1.5 text-[11px] font-bold text-brand-dark">
                        {item.count}
                      </span>
                    )}
                    {active && <span aria-hidden className="absolute inset-x-3 bottom-0 h-[3px] rounded-t-full bg-white" />}
                  </NavLink>
                );
              })}
            </nav>

            <Menu.Root>
              <Menu.Trigger className="ml-auto flex items-center gap-2.5 rounded-[10px] px-2 py-1.5 text-left hover:bg-white/15">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-white font-display text-[13px] font-bold text-brand-dark">
                  {initials(user.firstName, user.lastName)}
                </span>
                <span className="leading-tight">
                  <span className="block text-[14px] font-semibold text-white">
                    {user.firstName} {user.lastName}
                  </span>
                  <span className="block text-[12px] text-white/75">{role === "ATTENDEE" ? "Attendee" : "Event Organizer"}</span>
                </span>
                <ChevronDown size={16} className="text-white/70" aria-hidden />
              </Menu.Trigger>
              <Menu.Portal>
                <Menu.Content
                  align="end"
                  sideOffset={6}
                  className="z-50 min-w-44 rounded-xl border border-line bg-surface p-1 shadow-[0_12px_32px_-8px_rgba(22,33,43,0.25)]"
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

        {/* Page heading inside the band */}
        {header && (
          <div className="relative mx-auto flex max-w-[1184px] items-end justify-between gap-8 px-8 pb-20 pt-7">
            <div>
              {header.back && (
                <Link
                  to={header.back.to}
                  className="mb-3 inline-flex items-center gap-1 text-[14px] font-semibold text-white/80 hover:text-white"
                >
                  <ChevronLeft size={16} aria-hidden /> {header.back.label}
                </Link>
              )}
              <h1 className="font-display text-[30px] font-bold leading-[38px] text-white">{header.title}</h1>
              {header.meta && <div className="mt-2 text-[14px] text-white/90">{header.meta}</div>}
            </div>
            {header.aside && <div className="text-right text-[13px] leading-5 text-white/85">{header.aside}</div>}
          </div>
        )}
      </div>

      <main className={cn("mx-auto w-full max-w-[1184px] px-8 pb-12", header ? "-mt-12" : "pt-8")}>{children}</main>
    </div>
  );
}
