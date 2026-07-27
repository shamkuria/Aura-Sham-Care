import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { supabase } from "@/integrations/supabase/client";
import { useSession, useProfile, useRole } from "@/lib/use-auth";
import { format, subDays, startOfDay } from "date-fns";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { ClipboardList, CalendarPlus, BookHeart, ArrowRight } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: DashboardPage,
});

const MOODS = [
  { value: 1, emoji: "😔", label: "Low" },
  { value: 2, emoji: "😐", label: "Okay" },
  { value: 3, emoji: "🙂", label: "Good" },
  { value: 4, emoji: "😊", label: "Great" },
  { value: 5, emoji: "✨", label: "Radiant" },
];

function DashboardPage() {
  const { user } = useSession();
  const { data: profile } = useProfile(user?.id);
  const { data: role } = useRole(user?.id);
  const navigate = useNavigate();
  const qc = useQueryClient();

  useEffect(() => {
    if (role === "counselor") {
      navigate({ to: "/counselor", replace: true });
    } else if (role === "admin") {
      navigate({ to: "/admin", replace: true });
    }
  }, [role, navigate]);

  const since = startOfDay(subDays(new Date(), 13)).toISOString();

  const { data: moods = [] } = useQuery({
    queryKey: ["moods14", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("mood_entries")
        .select("id, mood, logged_at")
        .gte("logged_at", since)
        .order("logged_at", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const { data: nextAppt } = useQuery({
    queryKey: ["next-appt", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data: raw, error } = await supabase
        .from("appointments")
        .select("id, scheduled_at, status, counselor_id")
        .gte("scheduled_at", new Date().toISOString())
        .order("scheduled_at", { ascending: true })
        .limit(1)
        .maybeSingle();
      if (error && error.code !== "PGRST116") throw error;
      if (!raw) return null;

      const { data: counselorProfile } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", raw.counselor_id)
        .maybeSingle();

      return {
        ...raw,
        profiles: counselorProfile || { full_name: "Counselor" },
      };
    },
  });

  const { data: resources = [] } = useQuery({
    queryKey: ["dashboard-resources"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("resources")
        .select("id, title, category, read_time_minutes")
        .eq("is_emergency", false)
        .limit(3);
      if (error) throw error;
      return data;
    },
  });

  const logMood = useMutation({
    mutationFn: async (mood: number) => {
      const { error } = await supabase.from("mood_entries").insert({ mood, user_id: user!.id });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Mood logged. Thanks for checking in.");
      qc.invalidateQueries({ queryKey: ["moods14"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // Build 14-day chart series (average mood per day)
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = startOfDay(subDays(new Date(), 13 - i));
    const dayMoods = moods.filter((m) => startOfDay(new Date(m.logged_at)).getTime() === d.getTime());
    const avg = dayMoods.length ? dayMoods.reduce((s, x) => s + x.mood, 0) / dayMoods.length : null;
    return { date: format(d, "MMM d"), day: format(d, "EEE"), mood: avg };
  });

  const firstName = profile?.full_name?.split(" ")[0] || "there";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <AppShell title="Dashboard">
      <div className="space-y-8">
        {/* Greeting + mood check-in */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-2">
            <h1 className="text-3xl font-semibold tracking-tight">
              {greeting}, {firstName}.
            </h1>
            <p className="text-muted-foreground max-w-md">
              Take a moment to center yourself. How are you feeling in this space today?
            </p>
          </div>
          <div className="bg-surface ring-1 ring-black/5 rounded-2xl p-6 flex flex-col justify-between">
            <p className="text-sm font-medium mb-4">Today's mood check-in</p>
            <div className="flex justify-between gap-1">
              {MOODS.map((m) => (
                <button
                  key={m.value}
                  onClick={() => logMood.mutate(m.value)}
                  disabled={logMood.isPending}
                  aria-label={m.label}
                  className="size-10 rounded-full bg-muted border border-border hover:bg-accent hover:border-primary/20 transition-colors grid place-items-center text-lg disabled:opacity-50"
                >
                  {m.emoji}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Chart + next appointment */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-surface ring-1 ring-black/5 rounded-2xl p-6 md:p-8">
            <div className="flex justify-between items-center mb-6">
              <h2 className="font-semibold">14-Day Mood Reflection</h2>
              <div className="text-[11px] font-mono text-muted-foreground uppercase tracking-widest">
                {format(subDays(new Date(), 13), "MMM d")} — {format(new Date(), "MMM d")}
              </div>
            </div>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={days} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="moodFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(162 45% 30%)" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="hsl(162 45% 30%)" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="2 4" stroke="hsl(162 45% 12% / 0.06)" vertical={false} />
                  <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "hsl(210 15% 45%)" }} />
                  <YAxis domain={[1, 5]} tickCount={5} tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "hsl(210 15% 45%)" }} />
                  <Tooltip contentStyle={{ background: "hsl(0 0% 100%)", border: "1px solid hsl(162 45% 12% / 0.1)", borderRadius: 8, fontSize: 12 }} />
                  <Area type="monotone" dataKey="mood" stroke="hsl(162 45% 30%)" strokeWidth={2} fill="url(#moodFill)" connectNulls />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <Link
            to="/appointments"
            className="bg-primary text-primary-foreground rounded-2xl p-8 flex flex-col group hover:opacity-95 transition-opacity"
          >
            <div className="mb-auto">
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] opacity-60">
                {nextAppt ? "Next Session" : "No upcoming session"}
              </span>
              <h3 className="text-2xl font-medium mt-2 tracking-tight">
                {nextAppt ? format(new Date(nextAppt.scheduled_at), "EEE, MMM d 'at' p") : "Book your first"}
              </h3>
              <p className="text-primary-foreground/70 text-sm mt-1">
                {nextAppt
                  ? `with ${(nextAppt as any).profiles?.full_name ?? "your counselor"}`
                  : "Take the first step — sessions are confidential."}
              </p>
            </div>
            <div className="mt-8 flex items-center justify-between">
              <span className="text-xs font-medium opacity-80">Manage appointments</span>
              <div className="size-8 rounded-full border border-primary-foreground/20 grid place-items-center group-hover:translate-x-1 transition-transform">
                <ArrowRight className="size-4" />
              </div>
            </div>
          </Link>
        </section>

        {/* Quick actions */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { to: "/assessment", label: "Assessment", sub: "5 min check-up", icon: ClipboardList },
            { to: "/appointments", label: "Book session", sub: "Find availability", icon: CalendarPlus },
            { to: "/resources", label: "Resources", sub: "Coping tools & articles", icon: BookHeart },
          ].map(({ to, label, sub, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="p-4 bg-surface ring-1 ring-black/5 rounded-xl hover:ring-primary/30 transition-all flex items-center gap-3"
            >
              <div className="size-10 bg-accent rounded-lg grid place-items-center text-primary">
                <Icon className="size-5" />
              </div>
              <div className="text-left">
                <p className="text-sm font-medium">{label}</p>
                <p className="text-[11px] text-muted-foreground">{sub}</p>
              </div>
            </Link>
          ))}
        </section>

        {/* Recommended resources */}
        <section className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-semibold">Recommended for you</h2>
            <Link to="/resources" className="text-xs text-primary font-medium hover:underline">
              View all
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {resources.map((r) => (
              <Link
                key={r.id}
                to="/resources"
                className="group block bg-surface ring-1 ring-black/5 rounded-xl p-5 hover:ring-primary/30 transition-all"
              >
                <div className="aspect-video rounded-lg bg-gradient-to-br from-accent to-secondary mb-4 grid place-items-center">
                  <BookHeart className="size-6 text-primary/40" />
                </div>
                <p className="text-sm font-medium leading-snug group-hover:text-primary transition-colors">
                  {r.title}
                </p>
                <p className="text-[11px] text-muted-foreground mt-1">
                  {r.read_time_minutes ? `${r.read_time_minutes} min read` : ""} • {r.category}
                </p>
              </Link>
            ))}
          </div>
        </section>

        {role !== "student" && (
          <div className="p-4 rounded-xl bg-accent text-sm text-accent-foreground">
            You're signed in as <span className="font-medium capitalize">{role}</span>.
            Head to your{" "}
            <Link to={role === "admin" ? "/admin" : "/counselor"} className="underline">
              {role} portal
            </Link>{" "}
            for role-specific tools.
          </div>
        )}
      </div>
    </AppShell>
  );
}
