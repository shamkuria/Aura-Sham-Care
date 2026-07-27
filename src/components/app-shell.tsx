import { useState } from "react";
import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { LayoutDashboard, ClipboardList, LineChart, CalendarDays, BookHeart, MessageSquareHeart, Users, ShieldCheck, LogOut, LifeBuoy, Menu } from "lucide-react";
import type { ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSession, useProfile, useRole, type AppRole } from "@/lib/use-auth";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";

type NavItem = { to: string; label: string; icon: React.ComponentType<{ className?: string }>; roles: AppRole[] };

const NAV: NavItem[] = [
  { to: "/counselor", label: "Counselor Portal", icon: Users, roles: ["counselor"] },
  { to: "/admin", label: "Admin Portal", icon: ShieldCheck, roles: ["admin"] },
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["student"] },
  { to: "/assessment", label: "Assessment", icon: ClipboardList, roles: ["student"] },
  { to: "/mood", label: "Mood History", icon: LineChart, roles: ["student"] },
  { to: "/appointments", label: "Appointments", icon: CalendarDays, roles: ["student"] },
  { to: "/resources", label: "Resources", icon: BookHeart, roles: ["student"] },
  { to: "/feedback", label: "Feedback", icon: MessageSquareHeart, roles: ["student"] },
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
  const [mobileOpen, setMobileOpen] = useState(false);

  const items = NAV.filter((i) => {
    if (!role) return i.roles.includes("student");
    return i.roles.includes(role);
  });

  // Top 4 items for bottom bar
  const bottomBarItems = items.slice(0, 4);

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="flex min-h-dvh bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex fixed inset-y-0 left-0 w-64 flex-col border-r border-border p-6 bg-surface/50 backdrop-blur-sm z-20">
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

      {/* Main Container */}
      <div className="flex-1 md:ml-64 flex flex-col min-w-0 pb-16 md:pb-0">
        {/* Sticky Header */}
        <header className="h-16 border-b border-border flex items-center justify-between px-4 md:px-8 bg-surface/80 sticky top-0 backdrop-blur-md z-30">
          <div className="flex items-center gap-3 min-w-0">
            {/* Mobile Sheet Trigger */}
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden shrink-0">
                  <Menu className="size-5" />
                  <span className="sr-only">Toggle mobile menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 p-6 flex flex-col justify-between">
                <div>
                  <SheetHeader className="text-left mb-6">
                    <div className="flex items-center gap-3">
                      <div className="size-8 rounded-lg bg-primary grid place-items-center">
                        <div className="size-3 rounded-full bg-primary-foreground/40" />
                      </div>
                      <SheetTitle className="text-lg font-bold">Aura Care</SheetTitle>
                    </div>
                  </SheetHeader>

                  <nav className="space-y-1">
                    {items.map((item) => {
                      const active = currentPath === item.to || currentPath.startsWith(item.to + "/");
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          onClick={() => setMobileOpen(false)}
                          className={cn(
                            "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors",
                            active
                              ? "bg-primary/10 text-primary font-semibold"
                              : "text-muted-foreground hover:bg-accent",
                          )}
                        >
                          <Icon className="size-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </Link>
                      );
                    })}
                  </nav>
                </div>

                <div className="space-y-4 pt-6 border-t border-border">
                  <div className="p-3 rounded-xl bg-accent">
                    <div className="flex items-center gap-2 mb-1">
                      <LifeBuoy className="size-3 text-primary/70" />
                      <p className="text-[11px] font-mono uppercase tracking-wider text-primary/70">Crisis Support</p>
                    </div>
                    <p className="text-xs text-primary/80 leading-relaxed">
                      Call <span className="font-semibold">1199</span> — Kenya Red Cross
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setMobileOpen(false);
                      signOut();
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2.5 rounded-lg text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors font-medium"
                  >
                    <LogOut className="size-4" /> Sign out
                  </button>
                </div>
              </SheetContent>
            </Sheet>

            <span className="text-[10px] font-mono py-1 px-2 border border-primary/20 rounded text-primary uppercase tracking-widest shrink-0">
              Confidential
            </span>
            {title && <h2 className="hidden sm:block text-sm text-muted-foreground truncate">{title}</h2>}
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-medium leading-tight truncate max-w-[120px] sm:max-w-none">{profile?.full_name || "Loading…"}</p>
              <p className="text-[10px] text-muted-foreground capitalize">{role ?? ""}</p>
            </div>
            <div className="size-9 rounded-full bg-primary/10 border border-border grid place-items-center text-primary font-medium text-sm shrink-0">
              {initials(profile?.full_name)}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="p-4 md:p-8 max-w-6xl mx-auto w-full animate-fade-up flex-1">{children}</div>

        {/* Sticky Mobile Bottom Navigation Bar */}
        <nav className="md:hidden fixed bottom-0 inset-x-0 bg-background/95 backdrop-blur-md border-t border-border flex items-center justify-around py-2 px-1 z-40 shadow-lg">
          {bottomBarItems.map((item) => {
            const active = currentPath === item.to || currentPath.startsWith(item.to + "/");
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex flex-col items-center gap-1 py-1 px-2 rounded-lg text-[10px] font-medium transition-colors w-full text-center",
                  active ? "text-primary font-semibold" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className={cn("size-5", active && "scale-110")} />
                <span className="truncate max-w-[64px]">{item.label}</span>
              </Link>
            );
          })}
          <button
            onClick={() => setMobileOpen(true)}
            className="flex flex-col items-center gap-1 py-1 px-2 rounded-lg text-[10px] font-medium text-muted-foreground hover:text-foreground w-full text-center"
          >
            <Menu className="size-5" />
            <span>More</span>
          </button>
        </nav>
      </div>
    </div>
  );
}

