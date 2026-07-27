import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { supabase } from "@/integrations/supabase/client";
import { useSession, useRole } from "@/lib/use-auth";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { format, addDays } from "date-fns";
import { CalendarClock, User } from "lucide-react";

export const Route = createFileRoute("/_authenticated/appointments")({
  component: AppointmentsPage,
});

function AppointmentsPage() {
  const { user } = useSession();
  const { data: role } = useRole(user?.id);
  const qc = useQueryClient();
  const [selectedCounselor, setSelectedCounselor] = useState<string | null>(null);
  const [when, setWhen] = useState<string>(format(addDays(new Date(), 1), "yyyy-MM-dd'T'10:00"));
  const [reason, setReason] = useState("");

  const { data: counselors = [] } = useQuery({
    queryKey: ["counselors"],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await (supabase.rpc as any)("get_available_counselors");
      if (error) throw error;
      return (data || []) as Array<{ id: string; full_name: string | null; program: string | null; email: string | null }>;
    },
  });

  const { data: mine = [] } = useQuery({
    queryKey: ["appointments", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data: rawAppts, error: aErr } = await supabase
        .from("appointments")
        .select("id, scheduled_at, status, reason, counselor_id, student_id")
        .order("scheduled_at", { ascending: true });
      if (aErr) throw aErr;

      const { data: profiles, error: pErr } = await supabase
        .from("profiles")
        .select("id, full_name, email, program");
      if (pErr) throw pErr;

      const profileMap = new Map((profiles || []).map((p) => [p.id, p]));

      return (rawAppts || []).map((a) => ({
        ...a,
        student: profileMap.get(a.student_id) || { full_name: "Student" },
        counselor: profileMap.get(a.counselor_id) || { full_name: "Counselor" },
      }));
    },
  });

  const book = useMutation({
    mutationFn: async () => {
      if (!selectedCounselor) throw new Error("Choose a counselor.");
      const { error } = await supabase.from("appointments").insert({
        student_id: user!.id,
        counselor_id: selectedCounselor,
        scheduled_at: new Date(when).toISOString(),
        reason: reason.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Session requested.");
      setSelectedCounselor(null);
      setReason("");
      qc.invalidateQueries({ queryKey: ["appointments"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const update = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("appointments").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["appointments"] }),
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <AppShell title="Appointments">
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Appointments</h1>
          <p className="text-muted-foreground mt-2 max-w-xl">
            {role === "counselor"
              ? "Manage upcoming and requested sessions with your students."
              : "Choose a counselor and request a time. They'll confirm shortly."}
          </p>
        </div>

        {role === "student" && (
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-3">
              <h2 className="text-sm font-medium">Available counselors</h2>
              {counselors.length === 0 && (
                <div className="p-6 bg-surface rounded-2xl ring-1 ring-black/5 text-sm text-muted-foreground">
                  No counselors are currently available. Ask the campus counseling team to provision a counselor account or refresh the page after they sign in.
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {counselors.map((c: any) => {
                  const selected = selectedCounselor === c.id;
                  return (
                    <button
                      key={c.id}
                      onClick={() => setSelectedCounselor(c.id)}
                      className={`text-left p-5 rounded-2xl border transition-colors ${
                        selected ? "border-primary bg-accent" : "border-border bg-surface hover:bg-accent"
                      }`}
                    >
                      <div className="size-10 rounded-full bg-primary/10 grid place-items-center text-primary mb-3">
                        <User className="size-5" />
                      </div>
                      <p className="font-medium">{c.full_name || "Counselor"}</p>
                      <p className="text-xs text-muted-foreground mt-1">{c.program || "Campus counseling"}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-surface ring-1 ring-black/5 rounded-2xl p-6 space-y-4 h-fit">
              <h2 className="text-sm font-medium">Request a session</h2>
              <div className="space-y-1.5">
                <Label htmlFor="when">Preferred time</Label>
                <Input id="when" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reason">What would you like to talk about? (optional)</Label>
                <Textarea id="reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={3} maxLength={400} />
              </div>
              <Button onClick={() => book.mutate()} disabled={!selectedCounselor || book.isPending} className="w-full">
                {book.isPending ? "Requesting…" : "Request session"}
              </Button>
            </div>
          </section>
        )}

        <section className="space-y-3">
          <h2 className="text-sm font-medium">
            {role === "counselor" ? "Your calendar" : "Your sessions"}
          </h2>
          {mine.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing scheduled yet.</p>
          ) : (
            <div className="divide-y divide-border rounded-2xl border border-border bg-surface">
              {mine.map((a: any) => (
                <div key={a.id} className="p-5 flex flex-wrap items-center gap-4 justify-between">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="size-10 rounded-lg bg-accent grid place-items-center text-primary">
                      <CalendarClock className="size-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium truncate">
                        {format(new Date(a.scheduled_at), "EEE, MMM d · p")}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {role === "counselor"
                          ? `with ${a.student?.full_name ?? "student"}`
                          : `with ${a.counselor?.full_name || counselors.find((c: any) => c.id === a.counselor_id)?.full_name || "Counselor"}`}
                        {a.reason && ` · ${a.reason}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-mono uppercase tracking-widest px-2 py-1 rounded ${
                      a.status === "confirmed" ? "bg-primary/10 text-primary" :
                      a.status === "requested" ? "bg-accent text-accent-foreground" :
                      a.status === "completed" ? "bg-muted text-muted-foreground" :
                      "bg-destructive/10 text-destructive"
                    }`}>
                      {a.status}
                    </span>
                    {role === "counselor" && a.status === "requested" && (
                      <Button size="sm" onClick={() => update.mutate({ id: a.id, status: "confirmed" })}>Confirm</Button>
                    )}
                    {role === "counselor" && a.status === "confirmed" && (
                      <Button size="sm" variant="outline" onClick={() => update.mutate({ id: a.id, status: "completed" })}>Mark done</Button>
                    )}
                    {a.status !== "cancelled" && a.status !== "completed" && (
                      <Button size="sm" variant="ghost" onClick={() => update.mutate({ id: a.id, status: "cancelled" })}>Cancel</Button>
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
