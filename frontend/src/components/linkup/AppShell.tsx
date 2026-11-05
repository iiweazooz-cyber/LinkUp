import * as Menu from "@radix-ui/react-dropdown-menu";
import {
  CalendarPlus,
  CalendarSearch,
  ChartColumn,
  ChevronDown,
  ChevronLeft,
  House,
  Inbox,
  LogOut,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { CURRENT_USER, endSession } from "@/api/session";
import { pendingIncomingCount } from "@/api/store";
import type { Role } from "@/types";
import { cn, initials } from "@/lib/format";
import { usePageTitle } from "@/lib/title";
import { CountPill } from "./bits";

/** The LinkUp logo (L and U mark with the name). */
export function Logo() {
  return (
    <img src="./logo.svg" alt="LinkUp" className="h-8 w-auto sm:h-[36px]" />
  );
}

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  count?: number;
  match?: (path: string) => boolean;
}

/** The page heading, the same on every page. */
export interface PageHeader {
  title: string;
  back?: { to: string; label: string };
  meta?: ReactNode;
  note?: ReactNode;
}

function navItems(role: Role, pendingCount: number): NavItem[] {
  return role === "ATTENDEE"
    ? [
        // Home is also active on an event's suggestions, which are opened from Home.
        {
          to: "/",
          label: "Home",
          icon: House,
          match: (p) => p === "/" || /^\/events\/\d+/.test(p),
        },
        {
          to: "/events",
          label: "Events",
          icon: CalendarSearch,
          match: (p) => p === "/events",
        },
        {
          to: "/requests",
          label: "Requests",
          icon: Inbox,
          count: pendingCount,
        },
        { to: "/summary", label: "Networking summary", icon: ChartColumn },
      ]
    : [
        // The organizer's home page (UC1) is the event management section of UC3 step 1.
        { to: "/organizer", label: "Home", icon: House },
        { to: "/organizer/new", label: "Create event", icon: CalendarPlus },
      ];
}

function Badge({ count }: { count: number }) {
  return (
    <CountPill className="bg-nav-accent text-on-nav-accent">
      <span>
        <span className="sr-only"> </span>
        {count}
        <span className="sr-only"> waiting</span>
      </span>
    </CountPill>
  );
}

function UserAvatar({
  firstName,
  lastName,
}: {
  firstName: string;
  lastName: string;
}) {
  return (
    <span
      aria-hidden
      className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-nav-accent font-display text-[14px] font-bold text-on-nav-accent"
    >
      {initials(firstName, lastName)}
    </span>
  );
}

function Heading({
  header,
  className,
}: {
  header: PageHeader;
  className?: string;
}) {
  return (
    <div className={className}>
      {header.back && (
        <Link
          to={header.back.to}
          className="mb-2 inline-flex items-center gap-1 text-[14px] font-semibold text-page-muted hover:text-page-ink"
        >
          <ChevronLeft size={16} aria-hidden /> {header.back.label}
        </Link>
      )}
      <h1 className="font-display text-[32px] font-bold leading-[40px] tracking-[-0.01em] text-page-ink">
        {header.title}
      </h1>
      {header.meta && <div className="mt-3">{header.meta}</div>}
      {header.note && (
        <p className="mt-3 text-[14px] text-page-muted">{header.note}</p>
      )}
    </div>
  );
}

/** The signed-in part of the menu bar: the role's menu and the account menu. */
function UserBar({ role, answers }: { role: Role; answers: number }) {
  const user = CURRENT_USER!;
  const { pathname } = useLocation();
  const navigate = useNavigate();
  // The number on Requests (UC7): read when a page opens, and again after each answer on the Requests page
  const [pendingCount, setPendingCount] = useState(0);
  useEffect(() => {
    if (role === "ATTENDEE") pendingIncomingCount().then(setPendingCount);
  }, [role, answers]);
  const items = navItems(role, pendingCount);
  const roleLabel = role === "ATTENDEE" ? "Attendee" : "Event Organizer";
  const isActive = (item: NavItem) => (item.match ? item.match(pathname) : pathname === item.to);

  return (
    <>
      <nav
        aria-label="Main"
        className="ml-3 flex h-full items-stretch sm:ml-9 sm:gap-1.5"
      >
        {items.map((item) => {
          const active = isActive(item);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={cn(
                "relative flex items-center gap-2 px-1.5 text-[15px] font-semibold transition-colors sm:px-3",
                active ? "text-nav-fg" : "text-nav-muted hover:text-nav-fg",
              )}
            >
              <item.icon
                size={18}
                strokeWidth={2}
                className={active ? "text-nav-accent" : undefined}
                aria-hidden
              />
              <span className="sr-only lg:not-sr-only">{item.label}</span>
              {!!item.count && <Badge count={item.count} />}
              {active && (
                <span
                  aria-hidden
                  className="absolute inset-x-1.5 bottom-0 sm:inset-x-3 h-[3px] rounded-t-full bg-nav-accent"
                />
              )}
            </NavLink>
          );
        })}
      </nav>

      <Menu.Root>
        <Menu.Trigger
          className={cn(
            "ml-auto flex items-center gap-2.5 rounded-xl py-1.5 text-left hover:bg-nav-hover md:px-2",
            pathname === "/profile" && "md:bg-nav-hover",
          )}
        >
          <UserAvatar firstName={user.firstName} lastName={user.lastName} />
          <span className="sr-only leading-tight md:not-sr-only md:block">
            <span className="block text-[14px] font-semibold text-nav-fg">
              {user.firstName} {user.lastName}
            </span>
            <span className="block text-[12px] text-nav-muted">
              {roleLabel}
            </span>
          </span>
          <span className="sr-only">, account menu</span>
          <ChevronDown
            size={16}
            className="hidden text-nav-muted md:block"
            aria-hidden
          />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Content
            align="end"
            sideOffset={6}
            className="z-50 min-w-44 rounded-xl border border-line bg-surface p-1 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.35)]"
          >
            {role === "ATTENDEE" && (
              <Menu.Item
                onSelect={() => navigate("/profile")}
                className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-[14px] font-medium text-ink outline-none data-[highlighted]:bg-chip"
              >
                <UserRound size={16} aria-hidden /> My profile
              </Menu.Item>
            )}
            <Menu.Item
              onSelect={() => endSession().then(() => navigate("/login"))}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-[14px] font-medium text-ink outline-none data-[highlighted]:bg-chip"
            >
              <LogOut size={16} aria-hidden /> Log out
            </Menu.Item>
          </Menu.Content>
        </Menu.Portal>
      </Menu.Root>
    </>
  );
}

export function AppShell({
  role,
  header,
  narrow = false,
  answers = 0,
  children,
}: {
  role: Role;
  header?: PageHeader;
  /** Forms use one narrow column (720px of content), centred, like most websites' form pages. */
  narrow?: boolean;
  /** The Requests page counts your answers, so the number on Requests is read again after each one. */
  answers?: number;
  children: ReactNode;
}) {
  const column = narrow ? "max-w-[784px]" : "max-w-[1184px]";
  usePageTitle(header?.title ?? "Home"); // the two home pages have a welcome banner instead of a heading

  return (
    <div className="min-h-screen">
      {/* Menu bar on top: full width, logo at the left edge and the account at the right edge */}
      <header className="border-b border-bar-line bg-bar">
        <div className="flex h-16 items-center px-4 sm:px-8">
          <Logo />
          <UserBar role={role} answers={answers} />
        </div>
      </header>

      {header && (
        <Heading
          header={header}
          className={cn("mx-auto px-4 pt-7 sm:px-8", column)}
        />
      )}
      <main className={cn("mx-auto w-full px-4 pb-14 pt-6 sm:px-8", column)}>
        {children}
      </main>
    </div>
  );
}
