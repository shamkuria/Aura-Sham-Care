import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { format, subDays, startOfDay } from "date-fns";
import { ResponsiveContainer, ComposedChart, BarChart, Bar, Line, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";
import { toast } from "sonner";
import type { Database } from "@/integrations/supabase/types";

import { Download, KeyRound, ShieldAlert } from "lucide-react";

type AppRole = Database["public"]["Enums"]["app_role"];

export const Route = createFileRoute("/_authenticated/admin")({
  component: AdminPage,
});

function exportToCSV(
  data: Array<{ user_id: string; role: string; profiles?: any }>,
  filterRole: "student" | "counselor" | "all",
  filename: string
) {
  const filtered = data.filter((u) => (filterRole === "all" ? true : u.role === filterRole));

  const headers = ["User ID", "Full Name", "Email", "Role", "Program / Details", "Joined Date"];
  const rows = filtered.map((u) => [
    `"${u.user_id}"`,
    `"${(u.profiles?.full_name || "").replace(/"/g, '""')}"`,
    `"${(u.profiles?.email || "").replace(/"/g, '""')}"`,
    `"${u.role}"`,
    `"${(u.profiles?.program || "").replace(/"/g, '""')}"`,
    `"${u.profiles?.created_at ? format(new Date(u.profiles.created_at), "yyyy-MM-dd HH:mm:ss") : ""}"`,
  ]);

  const csvContent = [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  toast.success(`Downloaded ${filename}`);
}

function AdminPage() {
  const since = startOfDay(subDays(new Date(), 29)).toISOString();
  const qc = useQueryClient();
  const [counselorEmail, setCounselorEmail] = useState("");
  const [counselorName, setCounselorName] = useState("");

  const changeRole = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: AppRole }) => {
      const { error } = await (supabase.rpc as any)("set_user_role", { _user_id: userId, _role: role });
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
      const tempPassword = Array.from(globalThis.crypto.getRandomValues(new Uint8Array(12)))
        .map((value) => value.toString(16).padStart(2, "0"))
        .join("")
        .slice(0, 16);

      const { data, error } = await (supabase.rpc as any)("provision_counselor_account", {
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
          `Counselor account created. Temporary password: ${result.password}`,
        );
      }
      qc.invalidateQueries({ queryKey: ["admin-users"] });
      setCounselorEmail("");
      setCounselorName("");
    },
    onError: (e: any) => toast.error(e.message ?? "Could not provision counselor"),
  });

  // Query ALL registered profiles & left join user_roles
  const { data: users = [] } = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => {
      const { data: profiles, error: pErr } = await supabase
        .from("profiles")
        .select("id, full_name, email, program, created_at")
        .order("created_at", { ascending: false });
      if (pErr) {
        console.warn("Unable to load profiles", pErr);
        return [];
      }

      const { data: roles, error: rErr } = await supabase
        .from("user_roles")
        .select("user_id, role");
      if (rErr) {
        console.warn("Unable to load roles", rErr);
      }

      const roleMap = new Map((roles || []).map((r) => [r.user_id, r.role]));

      return (profiles || []).map((p) => ({
        user_id: p.id,
        role: (roleMap.get(p.id) || "student") as AppRole,
        profiles: p,
      }));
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
  const SEVERITY_COLORS = ["#10b981", "#3b82f6", "#f59e0b", "#f97316", "#ef4444"];

  const severityCounts = severities.map((label, idx) => ({
    name: label,
    value: assessments.filter((a) => a.severity === label).length,
    color: SEVERITY_COLORS[idx],
  }));

  const totalAssessments = severityCounts.reduce((sum, x) => sum + x.value, 0);

  async function handleAdminPasswordReset(targetEmail?: string, targetName?: string) {
    if (!targetEmail) return toast.error("User email is not available.");
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(targetEmail, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      toast.success(`Password reset recovery link dispatched to ${targetEmail} (${targetName || "User"})`);
    } catch (err: any) {
      toast.error(err?.message || "Unable to dispatch password reset request.");
    }
  }

  return (
    <AppShell title="Admin">
      <div className="space-y-8 animate-fade-up">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary/80 bg-primary/10 px-3 py-1 rounded-full font-semibold">
            Executive Command Center
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mt-3">Platform Intelligence & Operations</h1>
          <p className="text-muted-foreground mt-2 max-w-xl">
            Real-time user roster tracking, clinical severity distributions, and counselor provisioning.
          </p>
        </div>

        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Stat label="Total Students" value={students} />
          <Stat label="Active Counselors" value={counselors} />
          <Stat label="System Admins" value={admins} />
          <Stat label="Total sessions" value={appts.length} />
        </section>

        {/* Smart Charts Section */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Dual-Axis Composed Check-in Volume & Average Mood Trend */}
          <div className="lg:col-span-7 bg-surface border border-border/80 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold tracking-tight text-foreground">14-Day Check-in Volume & Mood Trend</h2>
                <p className="text-xs text-muted-foreground">Daily entry count overlaid with average student mood score</p>
              </div>
              <span className="text-[10px] font-mono bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-2.5 py-1 rounded-full font-bold">
                Realtime Data
              </span>
            </div>

            <div className="h-72 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={dayBuckets} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border) / 0.4)" vertical={false} />
                  <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                  <YAxis yAxisId="left" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} allowDecimals={false} />
                  <YAxis yAxisId="right" orientation="right" domain={[1, 5]} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (!active || !payload || !payload.length) return null;
                      const entriesVal = payload[0]?.value ?? 0;
                      const avgVal = payload[1]?.value ?? 0;
                      return (
                        <div className="p-3 rounded-xl bg-background border border-border shadow-xl text-xs space-y-1">
                          <p className="font-bold text-foreground">{label}</p>
                          <p className="text-primary font-medium">📥 Entries: <span className="font-mono font-bold">{entriesVal}</span></p>
                          <p className="text-emerald-500 font-medium">✨ Avg Mood: <span className="font-mono font-bold">{avgVal} / 5</span></p>
                        </div>
                      );
                    }}
                  />
                  <Bar yAxisId="left" dataKey="entries" fill="hsl(162, 70%, 38%)" radius={[6, 6, 0, 0]} maxBarSize={32} />
                  <Line yAxisId="right" type="monotone" dataKey="avg" stroke="#3b82f6" strokeWidth={3} dot={{ r: 3, fill: "#3b82f6" }} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Donut Severity Distribution Chart */}
          <div className="lg:col-span-5 bg-surface border border-border/80 rounded-3xl p-6 shadow-sm flex flex-col justify-between space-y-4">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-foreground">Screening Severity Index</h2>
              <p className="text-xs text-muted-foreground">Distribution of student GAD-2 / PHQ-2 severity scores</p>
            </div>

            {totalAssessments === 0 ? (
              <div className="h-56 grid place-items-center text-xs text-muted-foreground bg-muted/30 rounded-2xl border border-dashed border-border">
                No assessment records in window
              </div>
            ) : (
              <div className="h-52 w-full relative grid place-items-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={severityCounts}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={75}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {severityCounts.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload.length) return null;
                        const data = payload[0];
                        return (
                          <div className="p-2.5 rounded-xl bg-background border border-border shadow-lg text-xs">
                            <span className="font-bold" style={{ color: data.payload.color }}>
                              {data.name}: {data.value} students
                            </span>
                          </div>
                        );
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-2xl font-extrabold font-mono text-foreground">{totalAssessments}</span>
                  <span className="text-[10px] text-muted-foreground font-mono uppercase tracking-wider">Screenings</span>
                </div>
              </div>
            )}

            {/* Severity Legend Pills */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border/50">
              {severityCounts.map((s) => (
                <div key={s.name} className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-muted/40 border border-border/40">
                  <div className="flex items-center gap-1.5 truncate">
                    <div className="size-2 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                    <span className="truncate text-muted-foreground">{s.name}</span>
                  </div>
                  <span className="font-mono font-bold text-foreground shrink-0">{s.value}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="font-semibold text-lg">System Users Roster & Registration Log ({users.length})</h2>
              <p className="text-sm text-muted-foreground">
                All registered students, counselors, and administrators in the system. Automatically records new sign-ups.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="text-xs"
                onClick={() => exportToCSV(users, "student", "students_log.csv")}
              >
                <Download className="size-3.5 mr-1" /> Students Log (CSV)
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-xs"
                onClick={() => exportToCSV(users, "counselor", "counselors_log.csv")}
              >
                <Download className="size-3.5 mr-1" /> Counselors Log (CSV)
              </Button>
              <Button
                size="sm"
                className="text-xs"
                onClick={() => exportToCSV(users, "all", "system_users_roster.csv")}
              >
                <Download className="size-3.5 mr-1" /> Export Full Roster
              </Button>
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
                  <th className="text-left px-5 py-3 font-medium">Program / Details</th>
                  <th className="text-left px-5 py-3 font-medium">Role</th>
                  <th className="text-left px-5 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {users.map((u: any) => (
                  <tr key={`${u.user_id}-${u.role}`}>
                    <td className="px-5 py-3 font-medium">{u.profiles?.full_name || "—"}</td>
                    <td className="px-5 py-3 text-muted-foreground">{u.profiles?.email || "—"}</td>
                    <td className="px-5 py-3 text-muted-foreground">
                      {u.profiles?.created_at ? format(new Date(u.profiles.created_at), "MMM d, yyyy · p") : "—"}
                    </td>
                    <td className="px-5 py-3 text-muted-foreground">{u.profiles?.program || "Student Account"}</td>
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
                    <td className="px-5 py-3">
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-xs"
                        onClick={() => handleAdminPasswordReset(u.profiles?.email, u.profiles?.full_name)}
                      >
                        <KeyRound className="size-3.5 mr-1 text-primary" /> Reset Password
                      </Button>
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
