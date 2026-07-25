import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { supabase } from "@/integrations/supabase/client";
import { format, subDays, startOfDay } from "date-fns";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { toast } from "sonner";
import type { Database } from "@/integrations/supabase/types";

type AppRole = Database["public"]["Enums"]["app_role"];

export const Route = createFileRoute("/_authenticated/admin")({
  component: AdminPage,
});

function AdminPage() {
  const since = startOfDay(subDays(new Date(), 29)).toISOString();
  const qc = useQueryClient();

  const changeRole = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: AppRole }) => {
      // Replace the user's role row(s) with the chosen role.
      const { error: delErr } = await supabase.from("user_roles").delete().eq("user_id", userId);
      if (delErr) throw delErr;
      const { error: insErr } = await supabase.from("user_roles").insert({ user_id: userId, role });
      if (insErr) throw insErr;
    },
    onSuccess: () => {
      toast.success("Role updated");
      qc.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (e: any) => toast.error(e.message ?? "Could not update role"),
  });


  const { data: users = [] } = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_roles")
        .select("user_id, role, profiles:profiles!user_roles_user_id_fkey(full_name, email, created_at)");
      if (error) throw error;
      return data;
    },
  });

  const { data: moods = [] } = useQuery({
    queryKey: ["admin-moods"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("mood_entries")
        .select("mood, logged_at")
        .gte("logged_at", since);
      if (error) throw error;
      return data;
    },
  });

  const { data: assessments = [] } = useQuery({
    queryKey: ["admin-assess"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("assessments")
        .select("severity, created_at")
        .gte("created_at", since);
      if (error) throw error;
      return data;
    },
  });

  const { data: appts = [] } = useQuery({
    queryKey: ["admin-appts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("appointments")
        .select("status, scheduled_at");
      if (error) throw error;
      return data;
    },
  });

  const students = users.filter((u: any) => u.role === "student").length;
  const counselors = users.filter((u: any) => u.role === "counselor").length;
  const admins = users.filter((u: any) => u.role === "admin").length;

  // Aggregate mood by day (anonymized)
  const dayBuckets = Array.from({ length: 14 }, (_, i) => {
    const d = startOfDay(subDays(new Date(), 13 - i));
    const dayMoods = moods.filter((m) => startOfDay(new Date(m.logged_at)).getTime() === d.getTime());
    return {
      date: format(d, "MMM d"),
      entries: dayMoods.length,
      avg: dayMoods.length ? +(dayMoods.reduce((s, x) => s + x.mood, 0) / dayMoods.length).toFixed(2) : 0,
    };
  });

  const severities = ["Minimal", "Mild", "Moderate", "Moderately severe", "Severe"];
  const severityCounts = severities.map((label) => ({
    label,
    count: assessments.filter((a) => a.severity === label).length,
  }));

  return (
    <AppShell title="Admin">
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Platform overview</h1>
          <p className="text-muted-foreground mt-2 max-w-xl">
            Anonymized trends and platform usage. Individual identities are never shown here.
          </p>
        </div>

        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Stat label="Students" value={students} />
          <Stat label="Counselors" value={counselors} />
          <Stat label="Admins" value={admins} />
          <Stat label="Total sessions" value={appts.length} />
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-surface ring-1 ring-black/5 rounded-2xl p-6">
            <h2 className="font-semibold mb-4">Mood check-ins (last 14 days)</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dayBuckets} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="2 4" stroke="hsl(162 45% 12% / 0.06)" vertical={false} />
                  <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "hsl(210 15% 45%)" }} interval={1} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "hsl(210 15% 45%)" }} allowDecimals={false} />
                  <Tooltip contentStyle={{ background: "hsl(0 0% 100%)", border: "1px solid hsl(162 45% 12% / 0.1)", borderRadius: 8, fontSize: 12 }} />
                  <Bar dataKey="entries" fill="hsl(162 45% 30%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-surface ring-1 ring-black/5 rounded-2xl p-6">
            <h2 className="font-semibold mb-4">Assessment severity distribution</h2>
            <div className="space-y-3 mt-6">
              {severityCounts.map((s) => {
                const total = severityCounts.reduce((sum, x) => sum + x.count, 0) || 1;
                const pct = (s.count / total) * 100;
                return (
                  <div key={s.label}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span>{s.label}</span>
                      <span className="text-muted-foreground">{s.count}</span>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-semibold">User management</h2>
              <p className="text-sm text-muted-foreground">
                Promote students to counselor or administrator. Only admins can change roles.
              </p>
            </div>
          </div>
          <div className="rounded-2xl border border-border bg-surface overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="text-left px-5 py-3 font-medium">Name</th>
                  <th className="text-left px-5 py-3 font-medium">Email</th>
                  <th className="text-left px-5 py-3 font-medium">Joined</th>
                  <th className="text-left px-5 py-3 font-medium">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {users.map((u: any) => (
                  <tr key={`${u.user_id}-${u.role}`}>
                    <td className="px-5 py-3">{u.profiles?.full_name || "—"}</td>
                    <td className="px-5 py-3 text-muted-foreground">{u.profiles?.email || "—"}</td>
                    <td className="px-5 py-3 text-muted-foreground">
                      {u.profiles?.created_at ? format(new Date(u.profiles.created_at), "MMM d, yyyy") : "—"}
                    </td>
                    <td className="px-5 py-3">
                      <select
                        value={u.role}
                        disabled={changeRole.isPending}
                        onChange={(e) => {
                          const next = e.target.value as AppRole;
                          if (next === u.role) return;
                          if (!confirm(`Change ${u.profiles?.full_name || "this user"} to ${next}?`)) return;
                          changeRole.mutate({ userId: u.user_id, role: next });
                        }}
                        className="text-xs font-mono uppercase tracking-widest bg-accent text-accent-foreground rounded px-2 py-1 border border-transparent focus:border-primary outline-none"
                      >
                        <option value="student">student</option>
                        <option value="counselor">counselor</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AppShell>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-surface ring-1 ring-black/5 rounded-2xl p-6">
      <p className="text-[11px] font-mono uppercase tracking-widest text-muted-foreground">{label}</p>
      <p className="text-3xl font-semibold tracking-tight mt-2">{value}</p>
    </div>
  );
}
