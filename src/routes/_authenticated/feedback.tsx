import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AppShell } from "@/components/app-shell";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/lib/use-auth";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

export const Route = createFileRoute("/_authenticated/feedback")({
  component: FeedbackPage,
});

function FeedbackPage() {
  const { user } = useSession();
  const qc = useQueryClient();
  const [rating, setRating] = useState(0);
  const [apptId, setApptId] = useState<string>("");
  const [comment, setComment] = useState("");

  const { data: appts = [] } = useQuery({
    queryKey: ["completed-appts", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("appointments")
        .select("id, scheduled_at, counselor_id, counselor:profiles!appointments_counselor_id_fkey(full_name)")
        .eq("student_id", user!.id)
        .in("status", ["completed", "confirmed"])
        .order("scheduled_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: prior = [] } = useQuery({
    queryKey: ["feedback-mine", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("feedback")
        .select("id, rating, comment, created_at")
        .order("created_at", { ascending: false })
        .limit(10);
      if (error) throw error;
      return data;
    },
  });

  const submit = useMutation({
    mutationFn: async () => {
      if (!rating) throw new Error("Please choose a rating.");
      const appt = appts.find((a) => a.id === apptId);
      const { error } = await supabase.from("feedback").insert({
        student_id: user!.id,
        counselor_id: appt?.counselor_id ?? null,
        appointment_id: appt?.id ?? null,
        rating,
        comment: comment.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Thanks — your feedback helps us improve care.");
      setRating(0);
      setComment("");
      setApptId("");
      qc.invalidateQueries({ queryKey: ["feedback-mine"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <AppShell title="Feedback">
      <div className="space-y-8 max-w-2xl">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Share feedback</h1>
          <p className="text-muted-foreground mt-2">
            How did your last session feel? Your rating is shared only with your care team.
          </p>
        </div>

        <div className="bg-surface ring-1 ring-black/5 rounded-2xl p-6 space-y-5">
          {appts.length > 0 && (
            <div className="space-y-1.5">
              <Label htmlFor="appt">Which session?</Label>
              <select
                id="appt"
                className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                value={apptId}
                onChange={(e) => setApptId(e.target.value)}
              >
                <option value="">General feedback</option>
                {appts.map((a: any) => (
                  <option key={a.id} value={a.id}>
                    {format(new Date(a.scheduled_at), "MMM d · p")} — {a.counselor?.full_name ?? "counselor"}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-2">
            <Label>Rating</Label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  aria-label={`${n} star${n > 1 ? "s" : ""}`}
                  className="p-1"
                >
                  <Star
                    className={`size-8 transition-colors ${
                      n <= rating ? "fill-primary text-primary" : "text-muted-foreground/40"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="comment">Comment (optional)</Label>
            <Textarea id="comment" value={comment} onChange={(e) => setComment(e.target.value)} rows={4} maxLength={800} />
          </div>

          <Button onClick={() => submit.mutate()} disabled={submit.isPending}>
            {submit.isPending ? "Sending…" : "Send feedback"}
          </Button>
        </div>

        {prior.length > 0 && (
          <section className="space-y-3">
            <h3 className="font-semibold">Your recent feedback</h3>
            <div className="divide-y divide-border rounded-2xl border border-border bg-surface">
              {prior.map((f) => (
                <div key={f.id} className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex gap-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`size-4 ${i < f.rating ? "fill-primary text-primary" : "text-muted-foreground/30"}`} />
                      ))}
                    </div>
                    <span className="text-xs text-muted-foreground">{format(new Date(f.created_at), "MMM d, yyyy")}</span>
                  </div>
                  {f.comment && <p className="text-sm text-foreground/80 mt-2">{f.comment}</p>}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}
