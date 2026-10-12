import * as Menu from "@radix-ui/react-dropdown-menu";
import { ChevronDown, ChevronLeft, LogOut } from "lucide-react";
import type { ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { users, CURRENT_ATTENDEE_ID, CURRENT_ORGANIZER_ID } from "@/mocks/data";
import { pendingIncomingCount } from "@/api/store";
import type { Role } from "@/types";
import { cn, initials } from "@/lib/format";
import { useDesign } from "@/lib/design";
import { LogoMark } from "./LogoMark";

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <LogoMark size={34} />
      <span className="font-display text-[23px] font-bold tracking-[-0.02em] text-ink">LinkUp</span>
    </span>
  );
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

export function AppShell({ role, header, children }: { role: Role; header?: PageHeader; children: ReactNode }) {
  const userId = role === "ATTENDEE" ? CURRENT_ATTENDEE_ID : CURRENT_ORGANIZER_ID;
  const user = users.find((u) => u.userId === userId)!;
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const design = useDesign();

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
    <div className={cn("min-h-screen", design === "c" && "bg-[#f3f1ff]")}>
      <div className={cn("relative", `hero-${design}`)}>
        {/* Navigation bar */}
        <header className={cn("relative", design === "c" ? "border-b border-line" : "border-b border-white/60")}>
          <div className="mx-auto flex h-[68px] max-w-[1184px] items-center px-8">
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
                      active ? "text-ink" : "text-body/80 hover:text-ink",
                    )}
                  >
                    {item.label}
                    {!!item.count && (
                      <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1.5 text-[11px] font-bold text-white">
                        {item.count}
                      </span>
                    )}
                    {active && (
                      <span
                        aria-hidden
                        className="absolute inset-x-3 bottom-0 h-[3px] rounded-t-full bg-linear-to-r from-sky via-violet to-pink"
                      />
                    )}
                  </NavLink>
                );
              })}
            </nav>

            <Menu.Root>
              <Menu.Trigger className="ml-auto flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-left hover:bg-white/60">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-linear-to-br from-sky to-violet font-display text-[14px] font-bold text-white">
                  {initials(user.firstName, user.lastName)}
                </span>
                <span className="leading-tight">
                  <span className="block text-[14px] font-semibold text-ink">
                    {user.firstName} {user.lastName}
                  </span>
                  <span className="block text-[12px] text-muted">{role === "ATTENDEE" ? "Attendee" : "Event Organizer"}</span>
                </span>
                <ChevronDown size={16} className="text-muted" aria-hidden />
              </Menu.Trigger>
              <Menu.Portal>
                <Menu.Content
                  align="end"
                  sideOffset={6}
                  className="z-50 min-w-44 rounded-xl border border-line bg-surface p-1 shadow-[0_12px_32px_-8px_rgba(40,30,110,0.25)]"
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
          <div className="relative mx-auto flex max-w-[1184px] items-end justify-between gap-8 px-8 pb-8 pt-6">
            <div>
              {header.back && (
                <Link
                  to={header.back.to}
                  className="mb-2 inline-flex items-center gap-1 text-[14px] font-semibold text-body/80 hover:text-ink"
                >
                  <ChevronLeft size={16} aria-hidden /> {header.back.label}
                </Link>
              )}
              <h1 className="font-display text-[34px] font-bold leading-[42px] tracking-[-0.02em]">{header.title}</h1>
              {header.meta && <div className="mt-3">{header.meta}</div>}
            </div>
            {header.aside && <div className="text-right text-[14px] leading-[21px] text-body">{header.aside}</div>}
          </div>
        )}
        {design === "c" && <div aria-hidden className="h-1 bg-linear-to-r from-sky via-violet to-pink" />}
      </div>

      <main className="mx-auto w-full max-w-[1184px] px-8 pb-14 pt-6">{children}</main>
    </div>
  );
}
