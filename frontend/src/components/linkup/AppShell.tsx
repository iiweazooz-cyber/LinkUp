import * as Menu from "@radix-ui/react-dropdown-menu";
import { ChevronDown, ChevronLeft, LogOut } from "lucide-react";
import type { ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { users, CURRENT_ATTENDEE_ID, CURRENT_ORGANIZER_ID } from "@/mocks/data";
import { pendingIncomingCount } from "@/api/store";
import type { Role } from "@/types";
import { cn, initials } from "@/lib/format";
import { useDesign } from "@/lib/design";

/** The LinkUp logo: the L and U mark with the name. White version for coloured backgrounds. */
export function Logo({ white = false }: { white?: boolean }) {
  return <img src={white ? "./logo-lockup-white.svg" : "./logo-lockup.svg"} alt="LinkUp" className="h-[38px] w-auto" />;
}

interface NavItem {
  to: string;
  label: string;
  count?: number;
  match?: (path: string) => boolean;
}

/** The page heading at the top of every page. */
export interface PageHeader {
  title: string;
  back?: { to: string; label: string };
  meta?: ReactNode;
  aside?: ReactNode;
}

/** Decoration for the header: a dot grid that fades in from the right, and two soft circles. */
function HeroPattern({ white }: { white: boolean }) {
  const c = white ? "white" : "#2B59F0";
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full">
      <defs>
        <pattern id="hero-dots" width="22" height="22" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.4" fill={c} fillOpacity={white ? 0.18 : 0.12} />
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
      <circle cx="88%" cy="-10%" r="230" fill={white ? "white" : "#19C3E0"} fillOpacity={white ? 0.08 : 0.08} />
      <circle cx="99%" cy="80%" r="150" fill={white ? "white" : "#2B59F0"} fillOpacity={white ? 0.07 : 0.05} />
    </svg>
  );
}

/** Wave edge at the bottom of the bright header (design B). */
function Wave() {
  return (
    <svg aria-hidden viewBox="0 0 1440 60" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[46px] w-full">
      <path d="M0 34 C 240 70 480 0 720 26 C 960 52 1200 6 1440 30 V60 H0 Z" fill="#ffffff" fillOpacity="0.22" />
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
  const onBlue = design === "b";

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
    <div className={cn("min-h-screen", `page-${design}`)}>
      <div className={cn("relative overflow-hidden", `hero-${design}`)}>
        {design !== "c" && <HeroPattern white={onBlue} />}

        {/* Navigation bar */}
        <header
          className={cn(
            "relative",
            design === "c" ? "border-b border-white/80 bg-white/55 backdrop-blur-md" : onBlue ? "border-b border-white/20" : "border-b border-white/80",
          )}
        >
          <div className="mx-auto flex h-[68px] max-w-[1184px] items-center px-8">
            <Logo white={onBlue} />
            <nav aria-label="Main" className="ml-10 flex h-full items-stretch gap-1">
              {items.map((item) => {
                const active = item.match ? item.match(pathname) : pathname === item.to;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={cn(
                      "relative flex items-center gap-2 px-3 text-[15px] font-semibold transition-colors",
                      onBlue
                        ? active
                          ? "text-white"
                          : "text-white/80 hover:text-white"
                        : active
                          ? "text-ink"
                          : "text-body/80 hover:text-ink",
                    )}
                  >
                    {item.label}
                    {!!item.count && (
                      <span
                        className={cn(
                          "grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-bold",
                          onBlue ? "bg-white text-brand-dark" : "bg-brand text-white",
                        )}
                      >
                        {item.count}
                      </span>
                    )}
                    {active && (
                      <span
                        aria-hidden
                        className={cn(
                          "absolute inset-x-3 bottom-0 h-[3px] rounded-t-full",
                          onBlue ? "bg-white" : "bg-linear-to-r from-brand to-cyan",
                        )}
                      />
                    )}
                  </NavLink>
                );
              })}
            </nav>

            <Menu.Root>
              <Menu.Trigger
                className={cn("ml-auto flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-left", onBlue ? "hover:bg-white/15" : "hover:bg-white/70")}
              >
                <span
                  className={cn(
                    "grid h-9 w-9 place-items-center rounded-full font-display text-[14px] font-bold",
                    onBlue ? "bg-white text-brand-dark" : "bg-linear-to-br from-brand to-cyan text-white",
                  )}
                >
                  {initials(user.firstName, user.lastName)}
                </span>
                <span className="leading-tight">
                  <span className={cn("block text-[14px] font-semibold", onBlue ? "text-white" : "text-ink")}>
                    {user.firstName} {user.lastName}
                  </span>
                  <span className={cn("block text-[12px]", onBlue ? "text-white/80" : "text-muted")}>
                    {role === "ATTENDEE" ? "Attendee" : "Event Organizer"}
                  </span>
                </span>
                <ChevronDown size={16} className={onBlue ? "text-white/80" : "text-muted"} aria-hidden />
              </Menu.Trigger>
              <Menu.Portal>
                <Menu.Content
                  align="end"
                  sideOffset={6}
                  className="z-50 min-w-44 rounded-xl border border-line bg-surface p-1 shadow-[0_12px_32px_-8px_rgba(23,32,51,0.25)]"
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
          <div className={cn("relative mx-auto flex max-w-[1184px] items-end justify-between gap-8 px-8 pt-6", onBlue ? "pb-16" : "pb-8")}>
            <div className="min-w-0 flex-1">
              {header.back && (
                <Link
                  to={header.back.to}
                  className={cn(
                    "mb-2 inline-flex items-center gap-1 text-[14px] font-semibold",
                    onBlue ? "text-white/85 hover:text-white" : "text-body/80 hover:text-ink",
                  )}
                >
                  <ChevronLeft size={16} aria-hidden /> {header.back.label}
                </Link>
              )}
              <h1 className={cn("font-display text-[34px] font-bold leading-[42px] tracking-[-0.01em]", onBlue && "text-white")}>
                {header.title}
              </h1>
              {header.meta && <div className="mt-3">{header.meta}</div>}
            </div>
            {header.aside && (
              <div className="w-[300px] shrink-0 rounded-2xl bg-white/85 px-4 py-3 text-[14px] leading-[21px] text-body shadow-[0_8px_24px_-16px_rgba(23,32,51,0.4)] ring-1 ring-white">
                {header.aside}
              </div>
            )}
          </div>
        )}
        {onBlue && <Wave />}
      </div>

      <main className={cn("mx-auto w-full max-w-[1184px] px-8 pb-14", onBlue ? "pt-3" : "pt-6")}>{children}</main>
    </div>
  );
}
