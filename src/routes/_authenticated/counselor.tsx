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
      const { data, error } = await supabase
        .from("appointments")
        .select("id, scheduled_at, status, student_id, reason, student:profiles!appointments_student_id_fkey(id, full_name, program)")
        .eq("counselor_id", user!.id)
        .order("scheduled_at", { ascending: true });
      if (error) throw error;
      return data;
    },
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

  const upcoming = (appts as any[]).filter((a) => a.status !== "completed" && a.status !== "cancelled");

  return (
    <AppShell title="Counselor portal">
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Counselor portal</h1>
          <p className="text-muted-foreground mt-2 max-w-xl">
            Your assigned students, upcoming sessions, and confidential notes.
          </p>
        </div>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard label="Assigned students" value={students.length} />
          <StatCard label="Upcoming sessions" value={upcoming.length} />
          <StatCard label="Awaiting confirmation" value={upcoming.filter((a) => a.status === "requested").length} />
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-[minmax(0,300px)_1fr] gap-6">
          <div className="space-y-3">
            <h2 className="text-sm font-medium">Students</h2>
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
                      <p className="text-[11px] text-muted-foreground truncate">{s.program || "Undergraduate"}</p>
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
          <h2 className="text-sm font-medium">Upcoming sessions</h2>
          {upcoming.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing scheduled.</p>
          ) : (
            <div className="divide-y divide-border rounded-2xl border border-border bg-surface">
              {upcoming.map((a: any) => (
                <div key={a.id} className="p-5 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-medium">{format(new Date(a.scheduled_at), "EEE, MMM d · p")}</p>
                    <p className="text-xs text-muted-foreground">
                      with {a.student?.full_name ?? "student"}{a.reason && ` · ${a.reason}`}
                    </p>
                  </div>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-primary bg-primary/10 rounded px-2 py-1">
                    {a.status}
                  </span>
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
