import * as Menu from "@radix-ui/react-dropdown-menu";
import {
  CalendarDays,
  CalendarPlus,
  ChartColumn,
  ChevronDown,
  ChevronLeft,
  House,
  Inbox,
  LogOut,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { users, CURRENT_ATTENDEE_ID, CURRENT_ORGANIZER_ID } from "@/mocks/data";
import { pendingIncomingCount } from "@/api/store";
import type { Role } from "@/types";
import { cn, initials } from "@/lib/format";
import { useDesign, useLayout } from "@/lib/design";

/** The LinkUp logo (L and U mark with the name), in the colours of the palette. */
export function Logo() {
  const design = useDesign();
  return <img src={`./logo-${design}.svg`} alt="LinkUp" className="h-[36px] w-auto" />;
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

function navItems(role: Role, userId: number): NavItem[] {
  return role === "ATTENDEE"
    ? [
        { to: "/", label: "Home", icon: House, match: (p) => p === "/" || p.startsWith("/events") },
        { to: "/profile", label: "Profile", icon: UserRound },
        { to: "/requests", label: "Requests", icon: Inbox, count: pendingIncomingCount(userId) },
        { to: "/summary", label: "Networking summary", icon: ChartColumn },
      ]
    : [
        { to: "/organizer", label: "My events", icon: CalendarDays },
        { to: "/organizer/new", label: "Create event", icon: CalendarPlus },
      ];
}

function Badge({ count }: { count: number }) {
  return (
    <span className="grid h-5 min-w-5 place-items-center rounded-full bg-nav-accent px-1.5 text-[11px] font-bold text-on-nav-accent">
      {count}
    </span>
  );
}

function UserAvatar({ firstName, lastName }: { firstName: string; lastName: string }) {
  return (
    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-nav-accent font-display text-[14px] font-bold text-on-nav-accent">
      {initials(firstName, lastName)}
    </span>
  );
}

function Heading({ header, className }: { header: PageHeader; className?: string }) {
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
      <h1 className="font-display text-[32px] font-bold leading-[40px] tracking-[-0.01em] text-page-ink">{header.title}</h1>
      {header.meta && <div className="mt-3">{header.meta}</div>}
      {header.note && <p className="mt-3 text-[14px] text-page-muted">{header.note}</p>}
    </div>
  );
}

export function AppShell({ role, header, children }: { role: Role; header?: PageHeader; children: ReactNode }) {
  const userId = role === "ATTENDEE" ? CURRENT_ATTENDEE_ID : CURRENT_ORGANIZER_ID;
  const user = users.find((u) => u.userId === userId)!;
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const design = useDesign();
  const layout = useLayout();
  const items = navItems(role, userId);
  const roleLabel = role === "ATTENDEE" ? "Attendee" : "Event Organizer";
  const isActive = (item: NavItem) => (item.match ? item.match(pathname) : pathname === item.to);

  // The palette lives on <html>, so dialogs and toasts (outside this tree) follow it too.
  useEffect(() => {
    document.documentElement.dataset.design = design;
  }, [design]);

  if (layout === "side") {
    return (
      <div className="min-h-screen">
        {/* Menu on the left */}
        <aside className="fixed inset-y-0 left-0 z-30 flex w-[248px] flex-col bg-bar px-4 pb-5 pt-6">
          <div className="px-2">
            <Logo />
          </div>
          <nav aria-label="Main" className="mt-9 flex flex-col gap-1">
            {items.map((item) => {
              const active = isActive(item);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={cn(
                    "relative flex h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-semibold transition-colors",
                    active ? "bg-white/10 text-white" : "text-white/70 hover:bg-white/5 hover:text-white",
                  )}
                >
                  {active && <span aria-hidden className="absolute -left-4 top-2 bottom-2 w-1 rounded-r-full bg-nav-accent" />}
                  <item.icon size={19} strokeWidth={2} className={active ? "text-nav-accent" : undefined} aria-hidden />
                  <span className="flex-1">{item.label}</span>
                  {!!item.count && <Badge count={item.count} />}
                </NavLink>
              );
            })}
          </nav>

          <div className="mt-auto flex items-center gap-3 rounded-xl border border-white/10 px-3 py-3">
            <UserAvatar firstName={user.firstName} lastName={user.lastName} />
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-[14px] font-semibold text-white">
                {user.firstName} {user.lastName}
              </span>
              <span className="block text-[12px] text-white/70">{roleLabel}</span>
            </span>
            <button
              type="button"
              onClick={() => navigate("/login")}
              aria-label="Log out"
              className="grid h-8 w-8 place-items-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white"
            >
              <LogOut size={17} aria-hidden />
            </button>
          </div>
        </aside>

        <div className="pl-[248px]">
          {header && <Heading header={header} className="max-w-[1100px] px-8 pt-8" />}
          <main className="w-full max-w-[1100px] px-8 pb-14 pt-6">{children}</main>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Menu bar on top */}
      <header className="bg-bar">
        <div className="mx-auto flex h-16 max-w-[1184px] items-center px-8">
          <Logo />
          <nav aria-label="Main" className="ml-10 flex h-full items-stretch gap-1">
            {items.map((item) => {
              const active = isActive(item);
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
                  {!!item.count && <Badge count={item.count} />}
                  {active && <span aria-hidden className="absolute inset-x-3 bottom-0 h-[3px] rounded-t-full bg-nav-accent" />}
                </NavLink>
              );
            })}
          </nav>

          <Menu.Root>
            <Menu.Trigger className="ml-auto flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-left hover:bg-white/10">
              <UserAvatar firstName={user.firstName} lastName={user.lastName} />
              <span className="leading-tight">
                <span className="block text-[14px] font-semibold text-white">
                  {user.firstName} {user.lastName}
                </span>
                <span className="block text-[12px] text-white/70">{roleLabel}</span>
              </span>
              <ChevronDown size={16} className="text-white/70" aria-hidden />
            </Menu.Trigger>
            <Menu.Portal>
              <Menu.Content
                align="end"
                sideOffset={6}
                className="z-50 min-w-44 rounded-xl border border-line bg-surface p-1 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.35)]"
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

      {header && <Heading header={header} className="mx-auto max-w-[1184px] px-8 pt-7" />}
      <main className="mx-auto w-full max-w-[1184px] px-8 pb-14 pt-6">{children}</main>
    </div>
  );
}
