import * as Menu from "@radix-ui/react-dropdown-menu";
import { ChevronDown, Link2, LogOut } from "lucide-react";
import type { ReactNode } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { users, CURRENT_ATTENDEE_ID, CURRENT_ORGANIZER_ID } from "@/mocks/data";
import { pendingIncomingCount } from "@/api/store";
import type { Role } from "@/types";
import { cn } from "@/lib/format";
import { Avatar } from "./bits";

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <span className="grid h-8 w-8 place-items-center rounded-[9px] bg-brand text-white">
        <Link2 size={18} strokeWidth={2.5} aria-hidden />
      </span>
      <span className="font-display text-[21px] font-bold tracking-tight text-ink">LinkUp</span>
    </span>
  );
}

interface NavItem {
  to: string;
  label: string;
  count?: number;
  match?: (path: string) => boolean;
}

export function AppShell({ role, children }: { role: Role; children: ReactNode }) {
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
      <header className="sticky top-0 z-30 border-b border-line bg-surface">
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
                    "relative flex items-center gap-2 px-3 text-[14px] font-semibold transition-colors",
                    active ? "text-brand" : "text-body hover:text-ink",
                  )}
                >
                  {item.label}
                  {!!item.count && (
                    <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1.5 text-[11px] font-bold text-white">
                      {item.count}
                    </span>
                  )}
                  {active && <span aria-hidden className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-brand" />}
                </NavLink>
              );
            })}
          </nav>

          <Menu.Root>
            <Menu.Trigger className="ml-auto flex items-center gap-2.5 rounded-[10px] px-2 py-1.5 text-left hover:bg-canvas">
              <Avatar firstName={user.firstName} lastName={user.lastName} size={32} />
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
      <main className="mx-auto w-full max-w-[1184px] px-8 py-8">{children}</main>
    </div>
  );
}
