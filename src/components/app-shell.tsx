import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { LayoutDashboard, ClipboardList, LineChart, CalendarDays, BookHeart, MessageSquareHeart, Users, ShieldCheck, LogOut, LifeBuoy } from "lucide-react";
import type { ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSession, useProfile, useRole, type AppRole } from "@/lib/use-auth";
import { cn } from "@/lib/utils";

type NavItem = { to: string; label: string; icon: React.ComponentType<{ className?: string }>; roles: AppRole[] };

const NAV: NavItem[] = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["student", "counselor", "admin"] },
  { to: "/assessment", label: "Assessment", icon: ClipboardList, roles: ["student"] },
  { to: "/mood", label: "Mood History", icon: LineChart, roles: ["student"] },
  { to: "/appointments", label: "Appointments", icon: CalendarDays, roles: ["student", "counselor"] },
  { to: "/resources", label: "Resources", icon: BookHeart, roles: ["student", "counselor", "admin"] },
  { to: "/feedback", label: "Feedback", icon: MessageSquareHeart, roles: ["student"] },
  { to: "/counselor", label: "Counselor Portal", icon: Users, roles: ["counselor"] },
  { to: "/admin", label: "Admin", icon: ShieldCheck, roles: ["admin"] },
];

function initials(name?: string | null) {
  if (!name) return "··";
  return name.split(" ").map((s) => s[0]).slice(0, 2).join("").toUpperCase();
}

export function AppShell({ children, title }: { children: ReactNode; title?: string }) {
  const { user } = useSession();
  const { data: profile } = useProfile(user?.id);
  const { data: role } = useRole(user?.id);
  const currentPath = useRouterState({ select: (r) => r.location.pathname });
  const navigate = useNavigate();

  const items = NAV.filter((i) => {
    if (!role) return i.roles.includes("student");
    return i.roles.includes(role);
  });

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="flex min-h-dvh bg-background text-foreground">
      {/* Sidebar */}
      <aside className="hidden md:flex fixed inset-y-0 left-0 w-64 flex-col border-r border-border p-6 bg-surface/50 backdrop-blur-sm">
        <Link to="/dashboard" className="flex items-center gap-3 mb-10">
          <div className="size-8 rounded-lg bg-primary grid place-items-center">
            <div className="size-3 rounded-full bg-primary-foreground/40" />
          </div>
          <span className="text-lg font-semibold tracking-tight">Aura Care</span>
        </Link>

        <nav className="flex-1 space-y-1">
          {items.map((item) => {
            const active = currentPath === item.to || currentPath.startsWith(item.to + "/");
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
                  active
                    ? "bg-primary/5 text-primary font-medium"
                    : "text-muted-foreground hover:bg-black/5",
                )}
              >
                <Icon className="size-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto space-y-3">
          <div className="p-3 rounded-xl bg-accent">
            <div className="flex items-center gap-2 mb-1">
              <LifeBuoy className="size-3 text-primary/70" />
              <p className="text-[11px] font-mono uppercase tracking-wider text-primary/70">Crisis Support</p>
            </div>
            <p className="text-xs text-primary/80 leading-relaxed">
              In crisis? Call <span className="font-semibold">1199</span> — Kenya Red Cross emergency support.
            </p>
          </div>
          <button
            onClick={signOut}
            className="flex w-full items-center gap-2 px-3 py-2 rounded-md text-sm text-muted-foreground hover:bg-black/5 transition-colors"
          >
            <LogOut className="size-4" /> Sign out
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 md:ml-64">
        <header className="h-16 border-b border-border flex items-center justify-between px-4 md:px-8 bg-surface/30 sticky top-0 backdrop-blur-md z-10">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-[10px] font-mono py-1 px-2 border border-primary/20 rounded text-primary uppercase tracking-widest shrink-0">
              Confidential
            </span>
            {title && <h2 className="hidden sm:block text-sm text-muted-foreground truncate">{title}</h2>}
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-medium leading-tight">{profile?.full_name || "Loading…"}</p>
              <p className="text-[10px] text-muted-foreground capitalize">{role ?? ""}</p>
            </div>
            <div className="size-9 rounded-full bg-primary/10 border border-border grid place-items-center text-primary font-medium text-sm">
              {initials(profile?.full_name)}
            </div>
          </div>
        </header>

        <div className="p-4 md:p-8 max-w-6xl mx-auto animate-fade-up">{children}</div>
      </div>
    </div>
  );
}
