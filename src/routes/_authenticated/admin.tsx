import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  const [counselorEmail, setCounselorEmail] = useState("");
  const [counselorName, setCounselorName] = useState("");

  const changeRole = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: AppRole }) => {
      const { error } = await supabase.rpc("set_user_role", { _user_id: userId, _role: role });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Role updated");
      qc.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (e: any) => toast.error(e.message ?? "Could not update role"),
  });


  const provisionCounselorMutation = useMutation({
    mutationFn: async ({ email, fullName }: { email: string; fullName: string }) => {
      // Generate a temporary password for the counselor
      const tempPassword = Array.from(globalThis.crypto.getRandomValues(new Uint8Array(12)))
        .map((value) => value.toString(16).padStart(2, "0"))
        .join("")
        .slice(0, 16);

      // Call the database RPC directly — no service role key or emails needed
      const { data, error } = await supabase.rpc("provision_counselor_account", {
        _email: email,
        _full_name: fullName || email.split("@")[0],
        _password: tempPassword,
      });

      if (error) throw error;
      const alreadyExisted = (data as any)?.already_existed;
      return { password: alreadyExisted ? null : tempPassword, alreadyExisted };
    },
    onSuccess: (result) => {
      if (result.alreadyExisted) {
        toast.success("User already existed — their role has been updated to counselor.");
      } else {
        toast.success(
          `Counselor account created. They can sign in with the temporary password: ${result.password}`,
        );
      }
      qc.invalidateQueries({ queryKey: ["admin-users"] });
      setCounselorEmail("");
      setCounselorName("");
    },
    onError: (e: any) => toast.error(e.message ?? "Could not provision counselor"),
  });

  const { data: users = [] } = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_roles")
        .select("user_id, role, profiles:profiles!user_roles_user_id_fkey(full_name, email, created_at)");
      if (error) {
        console.warn("Unable to load admin users", error);
        return [];
      }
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
      if (error) {
        console.warn("Unable to load mood data", error);
        return [];
      }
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
      if (error) {
        console.warn("Unable to load assessment data", error);
        return [];
      }
      return data;
    },
  });

  const { data: appts = [] } = useQuery({
    queryKey: ["admin-appts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("appointments")
        .select("status, scheduled_at");
      if (error) {
        console.warn("Unable to load appointments", error);
        return [];
      }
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
                Add counselors directly and promote existing users to counselor or administrator.
              </p>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              provisionCounselorMutation.mutate({ email: counselorEmail, fullName: counselorName });
            }}
            className="rounded-2xl border border-border bg-surface p-4 flex flex-col gap-3 md:flex-row md:items-end"
          >
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="counselor-name">Counselor name</Label>
              <Input
                id="counselor-name"
                value={counselorName}
                onChange={(e) => setCounselorName(e.target.value)}
                placeholder="Alex Morgan"
              />
            </div>
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="counselor-email">Email</Label>
              <Input
                id="counselor-email"
                type="email"
                value={counselorEmail}
                onChange={(e) => setCounselorEmail(e.target.value)}
                placeholder="counselor@campus.edu"
                required
              />
            </div>
            <Button type="submit" disabled={provisionCounselorMutation.isPending}>
              {provisionCounselorMutation.isPending ? "Provisioning…" : "Add counselor"}
            </Button>
          </form>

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
