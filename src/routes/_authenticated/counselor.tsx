import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/lib/use-auth";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { format } from "date-fns";
import { User, FileText } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip } from "recharts";

export const Route = createFileRoute("/_authenticated/counselor")({
  component: CounselorPage,
});

function CounselorPage() {
  const { user } = useSession();
  const qc = useQueryClient();
  const [activeStudent, setActiveStudent] = useState<string | null>(null);
  const [noteText, setNoteText] = useState("");

  const { data: appts = [] } = useQuery({
    queryKey: ["counselor-appts", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data: rawAppts, error: aErr } = await supabase
        .from("appointments")
        .select("id, scheduled_at, status, student_id, counselor_id, reason")
        .eq("counselor_id", user!.id)
        .order("scheduled_at", { ascending: true });
      if (aErr) throw aErr;

      const { data: profiles, error: pErr } = await supabase
        .from("profiles")
        .select("id, full_name, email, program");
      if (pErr) throw pErr;

      const profileMap = new Map((profiles || []).map((p) => [p.id, p]));

      return (rawAppts || []).map((a) => ({
        ...a,
        student: profileMap.get(a.student_id) || { full_name: "Student", email: "", program: "" },
        counselor: profileMap.get(a.counselor_id) || { full_name: "Counselor", email: "", program: "" },
      }));
    },
  });

  const updateAppt = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("appointments").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Appointment status updated");
      qc.invalidateQueries({ queryKey: ["counselor-appts"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // Unique students from appointments = "assigned"
  const students = Array.from(
    new Map(
      (appts as any[]).map((a) => [a.student_id, { id: a.student_id, ...(a.student ?? {}) }])
    ).values()
  );

  const { data: notes = [] } = useQuery({
    queryKey: ["notes", user?.id, activeStudent],
    enabled: !!user?.id && !!activeStudent,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("session_notes")
        .select("id, content, created_at")
        .eq("student_id", activeStudent!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const addNote = useMutation({
    mutationFn: async () => {
      if (!activeStudent) throw new Error("Pick a student first.");
      if (!noteText.trim()) throw new Error("Note can't be empty.");
      const { error } = await supabase.from("session_notes").insert({
        counselor_id: user!.id,
        student_id: activeStudent,
        content: noteText.trim(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Note saved (confidential).");
      setNoteText("");
      qc.invalidateQueries({ queryKey: ["notes"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const requestedAppts = (appts as any[]).filter((a) => a.status === "requested");
  const upcoming = (appts as any[]).filter((a) => a.status !== "completed" && a.status !== "cancelled");

  // Clinical Status Analytics Data
  const statusCounts = [
    { name: "Requested", count: (appts as any[]).filter((a) => a.status === "requested").length, color: "#f59e0b" },
    { name: "Confirmed", count: (appts as any[]).filter((a) => a.status === "confirmed").length, color: "#10b981" },
    { name: "Completed", count: (appts as any[]).filter((a) => a.status === "completed").length, color: "#3b82f6" },
    { name: "Cancelled", count: (appts as any[]).filter((a) => a.status === "cancelled").length, color: "#ef4444" },
  ];

  return (
    <AppShell title="Counselor portal">
      <div className="space-y-8 animate-fade-up">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary/80 bg-primary/10 px-3 py-1 rounded-full font-semibold">
            Clinical Care Center
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mt-3">Counselor Portal & Caseload</h1>
          <p className="text-muted-foreground mt-2 max-w-xl">
            Review student session requests, manage upcoming appointments, and record confidential notes.
          </p>
        </div>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard label="Assigned students" value={students.length} />
          <StatCard label="Upcoming sessions" value={upcoming.length} />
          <StatCard label="Awaiting confirmation" value={requestedAppts.length} />
        </section>

        {/* Clinical Workload & Status Analytics */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-surface border border-border/80 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold tracking-tight text-foreground">Counseling Status Breakdown</h2>
                <p className="text-xs text-muted-foreground">Distribution of session requests across clinical statuses</p>
              </div>
              <span className="text-[10px] font-mono bg-primary/10 text-primary px-2.5 py-1 rounded-full font-bold">
                Caseload Metrics
              </span>
            </div>

            <div className="h-56 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusCounts} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} allowDecimals={false} />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null;
                      const item = payload[0];
                      return (
                        <div className="p-2.5 rounded-xl bg-background border border-border shadow-lg text-xs">
                          <span className="font-bold" style={{ color: item.payload.color }}>
                            {item.payload.name}: {item.value} appointments
                          </span>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={45}>
                    {statusCounts.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 bg-surface border border-border/80 rounded-3xl p-6 shadow-sm flex flex-col justify-between space-y-4">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-foreground">Session Status Overview</h2>
              <p className="text-xs text-muted-foreground">Proportional distribution of active appointments</p>
            </div>

            <div className="h-44 w-full relative grid place-items-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusCounts}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={68}
                    paddingAngle={3}
                    dataKey="count"
                  >
                    {statusCounts.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-2xl font-extrabold font-mono text-foreground">{appts.length}</span>
                <span className="text-[10px] text-muted-foreground font-mono uppercase tracking-wider">Total Visits</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border/50">
              {statusCounts.map((s) => (
                <div key={s.name} className="flex items-center justify-between text-xs px-2.5 py-1 rounded-lg bg-muted/40 border border-border/40">
                  <div className="flex items-center gap-1.5 truncate">
                    <div className="size-2 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                    <span className="truncate text-muted-foreground">{s.name}</span>
                  </div>
                  <span className="font-mono font-bold text-foreground shrink-0">{s.count}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Requested Appointments Section */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">Appointment requests ({requestedAppts.length})</h2>
              <p className="text-xs text-muted-foreground">Students who have requested a session with you</p>
            </div>
          </div>

          {requestedAppts.length === 0 ? (
            <div className="p-6 bg-surface rounded-2xl ring-1 ring-black/5 text-sm text-muted-foreground text-center">
              No pending appointment requests right now.
            </div>
          ) : (
            <div className="space-y-3">
              {requestedAppts.map((a: any) => (
                <div key={a.id} className="p-5 rounded-2xl border border-primary/20 bg-surface ring-1 ring-black/5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="size-10 rounded-full bg-primary/10 text-primary grid place-items-center font-medium">
                        <User className="size-5" />
                      </div>
                      <div>
                        <p className="font-semibold">{a.student?.full_name || "Student"}</p>
                        <p className="text-xs text-muted-foreground">
                          {a.student?.email || "No email listed"} {a.student?.program && `· ${a.student.program}`}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium">{format(new Date(a.scheduled_at), "EEE, MMM d, yyyy · p")}</p>
                      <span className="text-[10px] font-mono uppercase tracking-widest text-amber-600 bg-amber-500/10 px-2 py-0.5 rounded">
                        Requested
                      </span>
                    </div>
                  </div>

                  {a.reason && (
                    <div className="p-3 rounded-xl bg-accent text-xs text-foreground/80">
                      <span className="font-medium text-foreground">Topic: </span>
                      {a.reason}
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => updateAppt.mutate({ id: a.id, status: "cancelled" })}
                      disabled={updateAppt.isPending}
                    >
                      Decline
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => updateAppt.mutate({ id: a.id, status: "confirmed" })}
                      disabled={updateAppt.isPending}
                    >
                      Confirm Session
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-[minmax(0,300px)_1fr] gap-6">
          <div className="space-y-3">
            <h2 className="text-sm font-medium">Students ({students.length})</h2>
            {students.length === 0 && (
              <div className="p-4 bg-surface rounded-xl ring-1 ring-black/5 text-sm text-muted-foreground">
                Students appear here after they book a session with you.
              </div>
            )}
            <div className="space-y-1">
              {students.map((s: any) => {
                const active = activeStudent === s.id;
                return (
                  <button
                    key={s.id}
                    onClick={() => setActiveStudent(s.id)}
                    className={`w-full text-left flex items-center gap-3 p-3 rounded-lg transition-colors ${
                      active ? "bg-accent" : "hover:bg-black/5"
                    }`}
                  >
                    <div className="size-8 rounded-full bg-primary/10 text-primary grid place-items-center shrink-0">
                      <User className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{s.full_name || "Student"}</p>
                      <p className="text-[11px] text-muted-foreground truncate">{s.email || s.program || "Student Account"}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-6">
            {activeStudent ? (
              <>
                <div className="bg-surface ring-1 ring-black/5 rounded-2xl p-6 space-y-4">
                  <div className="flex items-center gap-2">
                    <FileText className="size-4 text-primary" />
                    <h3 className="font-semibold">New confidential note</h3>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="note">Note</Label>
                    <Textarea id="note" rows={4} value={noteText} onChange={(e) => setNoteText(e.target.value)} maxLength={2000} />
                  </div>
                  <Button onClick={() => addNote.mutate()} disabled={addNote.isPending}>
                    {addNote.isPending ? "Saving…" : "Save note"}
                  </Button>
                </div>

                <div className="space-y-3">
                  <h3 className="text-sm font-medium">Previous notes</h3>
                  {notes.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No notes yet.</p>
                  ) : (
                    <div className="divide-y divide-border rounded-2xl border border-border bg-surface">
                      {notes.map((n) => (
                        <div key={n.id} className="p-5">
                          <p className="text-[11px] font-mono text-muted-foreground uppercase tracking-widest">
                            {format(new Date(n.created_at), "MMM d, yyyy · p")}
                          </p>
                          <p className="text-sm mt-2 whitespace-pre-wrap">{n.content}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="bg-surface ring-1 ring-black/5 rounded-2xl p-10 text-center text-muted-foreground">
                Select a student to view and add confidential notes.
              </div>
            )}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-medium">All upcoming & confirmed sessions</h2>
          {upcoming.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing scheduled.</p>
          ) : (
            <div className="divide-y divide-border rounded-2xl border border-border bg-surface">
              {upcoming.map((a: any) => (
                <div key={a.id} className="p-5 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-medium">{format(new Date(a.scheduled_at), "EEE, MMM d · p")}</p>
                    <p className="text-xs text-muted-foreground">
                      with {a.student?.full_name ?? "student"}{a.student?.email && ` (${a.student.email})`}{a.reason && ` · ${a.reason}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-primary bg-primary/10 rounded px-2 py-1">
                      {a.status}
                    </span>
                    {a.status === "requested" && (
                      <Button size="sm" onClick={() => updateAppt.mutate({ id: a.id, status: "confirmed" })}>Confirm</Button>
                    )}
                    {a.status === "confirmed" && (
                      <Button size="sm" variant="outline" onClick={() => updateAppt.mutate({ id: a.id, status: "completed" })}>Mark done</Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-surface ring-1 ring-black/5 rounded-2xl p-6">
      <p className="text-[11px] font-mono uppercase tracking-widest text-muted-foreground">{label}</p>
      <p className="text-3xl font-semibold tracking-tight mt-2">{value}</p>
    </div>
  );
}
