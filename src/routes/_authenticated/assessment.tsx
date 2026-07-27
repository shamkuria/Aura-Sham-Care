import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AppShell } from "@/components/app-shell";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/lib/use-auth";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { format } from "date-fns";

export const Route = createFileRoute("/_authenticated/assessment")({
  component: AssessmentPage,
});

// GAD-2 + PHQ-2 style short screener (educational, not diagnostic).
const QUESTIONS = [
  "Little interest or pleasure in doing things",
  "Feeling down, depressed, or hopeless",
  "Feeling nervous, anxious, or on edge",
  "Not being able to stop or control worrying",
  "Trouble falling or staying asleep",
  "Feeling tired or having little energy",
  "Feeling overwhelmed by coursework",
];

const OPTIONS = [
  { label: "Not at all", value: 0 },
  { label: "Several days", value: 1 },
  { label: "More than half the days", value: 2 },
  { label: "Nearly every day", value: 3 },
];

function scoreSeverity(score: number) {
  if (score <= 4) return { label: "Minimal", copy: "You're doing well. Keep gentle daily habits — sleep, sunlight, movement." };
  if (score <= 9) return { label: "Mild", copy: "Some symptoms to notice. Consider journaling or a resource from the hub this week." };
  if (score <= 14) return { label: "Moderate", copy: "Consider booking a session with a counselor to talk things through." };
  if (score <= 19) return { label: "Moderately severe", copy: "We recommend scheduling a counseling session soon." };
  return { label: "Severe", copy: "Please reach out today. Call 1199 for Kenya Red Cross emergency support or book a same-day session." };
}

function AssessmentPage() {
  const { user } = useSession();
  const qc = useQueryClient();
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [result, setResult] = useState<{ score: number; severity: ReturnType<typeof scoreSeverity> } | null>(null);

  const { data: history = [] } = useQuery({
    queryKey: ["assessments", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("assessments")
        .select("id, score, severity, created_at")
        .order("created_at", { ascending: false })
        .limit(5);
      if (error) throw error;
      return data;
    },
  });

  const save = useMutation({
    mutationFn: async (payload: { score: number; severity: string; answers: Record<number, number> }) => {
      const { error } = await supabase.from("assessments").insert({
        user_id: user!.id,
        score: payload.score,
        severity: payload.severity,
        answers: payload.answers,
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["assessments"] }),
    onError: (e: Error) => toast.error(e.message),
  });

  function submit() {
    if (Object.keys(answers).length < QUESTIONS.length) return toast.error("Please answer every question.");
    const score = Object.values(answers).reduce((s, v) => s + v, 0);
    const severity = scoreSeverity(score);
    setResult({ score, severity });
    save.mutate({ score, severity: severity.label, answers });
  }

  function reset() {
    setAnswers({});
    setResult(null);
  }

  return (
    <AppShell title="Self-assessment">
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Wellbeing check-in</h1>
          <p className="text-muted-foreground mt-2 max-w-xl">
            Over the last <span className="font-medium">two weeks</span>, how often have you been bothered by
            the following? This isn't a diagnosis — it's a gentle reflection tool.
          </p>
        </div>

        {!result ? (
          <div className="space-y-4">
            {QUESTIONS.map((q, i) => (
              <div key={i} className="bg-surface ring-1 ring-black/5 rounded-2xl p-6">
                <p className="text-sm font-medium mb-4">{i + 1}. {q}</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {OPTIONS.map((o) => {
                    const selected = answers[i] === o.value;
                    return (
                      <button
                        key={o.value}
                        onClick={() => setAnswers((a) => ({ ...a, [i]: o.value }))}
                        className={`text-left rounded-md px-3 py-2 text-sm border transition-colors ${
                          selected
                            ? "border-primary bg-accent text-primary font-medium"
                            : "border-border hover:bg-accent"
                        }`}
                      >
                        {o.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            <div className="flex justify-end">
              <Button onClick={submit} disabled={save.isPending}>
                {save.isPending ? "Saving…" : "See my result"}
              </Button>
            </div>
          </div>
        ) : (
          <div className="bg-surface ring-1 ring-black/5 rounded-2xl p-8 space-y-4">
            <span className="text-[11px] font-mono uppercase tracking-widest text-primary/70">Result</span>
            <h2 className="text-3xl font-semibold tracking-tight">
              {result.severity.label} <span className="text-muted-foreground text-xl">· score {result.score}/{QUESTIONS.length * 3}</span>
            </h2>
            <p className="text-muted-foreground max-w-xl">{result.severity.copy}</p>
            <div className="flex gap-3 pt-2">
              <Button onClick={reset} variant="outline">Retake</Button>
              <Button asChild><a href="/appointments">Book a session</a></Button>
            </div>
          </div>
        )}

        {history.length > 0 && (
          <section className="space-y-3">
            <h3 className="font-semibold">Recent results</h3>
            <div className="divide-y divide-border rounded-2xl border border-border bg-surface">
              {history.map((h) => (
                <div key={h.id} className="flex items-center justify-between px-5 py-3 text-sm">
                  <span className="text-muted-foreground">{format(new Date(h.created_at), "MMM d, yyyy · p")}</span>
                  <span className="font-medium">{h.severity} · {h.score}</span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}
