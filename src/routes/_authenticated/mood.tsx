import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/lib/use-auth";
import { format, subDays, startOfDay } from "date-fns";
import { ResponsiveContainer, AreaChart, Area, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { toast } from "sonner";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/mood")({
  component: MoodPage,
});

const MOODS = [
  { value: 1, emoji: "😔", label: "Low" },
  { value: 2, emoji: "😐", label: "Okay" },
  { value: 3, emoji: "🙂", label: "Good" },
  { value: 4, emoji: "😊", label: "Great" },
  { value: 5, emoji: "✨", label: "Radiant" },
];

function MoodPage() {
  const { user } = useSession();
  const qc = useQueryClient();
  const [mood, setMood] = useState<number | null>(null);
  const [note, setNote] = useState("");

  const [timeRange, setTimeRange] = useState<7 | 14 | 30>(14);
  const since = startOfDay(subDays(new Date(), 29)).toISOString();

  const { data: entries = [] } = useQuery({
    queryKey: ["moods30", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("mood_entries")
        .select("id, mood, note, logged_at")
        .gte("logged_at", since)
        .order("logged_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const log = useMutation({
    mutationFn: async () => {
      if (!mood) throw new Error("Pick a mood first.");
      const { error } = await supabase.from("mood_entries").insert({
        user_id: user!.id,
        mood,
        note: note.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Mood logged.");
      setMood(null);
      setNote("");
      qc.invalidateQueries({ queryKey: ["moods30"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // Calculate dynamic chart data based on time range
  const chartData = Array.from({ length: timeRange }, (_, i) => {
    const d = startOfDay(subDays(new Date(), timeRange - 1 - i));
    const day = entries.filter((e) => startOfDay(new Date(e.logged_at)).getTime() === d.getTime());
    const avg = day.length ? +(day.reduce((s, x) => s + x.mood, 0) / day.length).toFixed(1) : null;
    return {
      date: format(d, timeRange === 7 ? "EEE, MMM d" : "MMM d"),
      mood: avg,
      count: day.length,
    };
  });

  // Smart Analytics Metrics
  const loggedDays = chartData.filter((d) => d.mood !== null);
  const avgMood = loggedDays.length
    ? +(loggedDays.reduce((sum, d) => sum + (d.mood || 0), 0) / loggedDays.length).toFixed(1)
    : 0;

  let momentumText = "Start tracking to see your emotional trend.";
  let momentumColor = "text-muted-foreground";
  if (loggedDays.length >= 3) {
    const recent = loggedDays.slice(-3);
    const recentAvg = recent.reduce((sum, d) => sum + (d.mood || 0), 0) / recent.length;
    if (recentAvg >= 3.8) {
      momentumText = "Positive momentum! You're feeling radiant and steady.";
      momentumColor = "text-emerald-500 font-semibold";
    } else if (recentAvg >= 2.8) {
      momentumText = "Balanced trend. Keeping a calm and steady pace.";
      momentumColor = "text-primary font-semibold";
    } else {
      momentumText = "Gentle care needed. Consider taking a breather or connecting with a counselor.";
      momentumColor = "text-amber-500 font-semibold";
    }
  }

  return (
    <AppShell title="Mood tracker">
      <div className="space-y-8 animate-fade-up">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary/80 bg-primary/10 px-3 py-1 rounded-full font-semibold">
            Personal Analytics
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mt-3">Emotional Wellbeing Tracker</h1>
          <p className="text-muted-foreground mt-2 max-w-xl">
            Log how you're feeling and visualize your unique emotional rhythm over time.
          </p>
        </div>

        {/* Log Mood Card */}
        <div className="bg-surface border border-border/80 rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
          <p className="text-base font-semibold text-foreground">How are you feeling right now?</p>
          <div className="flex gap-2.5 flex-wrap">
            {MOODS.map((m) => (
              <button
                key={m.value}
                onClick={() => setMood(m.value)}
                className={`px-4 py-3 rounded-2xl border transition-all flex items-center gap-2.5 shadow-sm ${
                  mood === m.value
                    ? "bg-primary text-primary-foreground border-primary scale-105 shadow-md font-semibold"
                    : "bg-background border-border/70 hover:bg-accent hover:border-primary/40 text-foreground"
                }`}
              >
                <span className="text-xl">{m.emoji}</span>
                <span className="text-sm">{m.label}</span>
              </button>
            ))}
          </div>
          <Textarea
            placeholder="Optional — what's on your mind today? (e.g. exams, sleep, friends)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={500}
            rows={3}
            className="rounded-xl resize-none"
          />
          <div className="flex justify-end">
            <Button onClick={() => log.mutate()} disabled={!mood || log.isPending} className="rounded-xl px-6">
              {log.isPending ? "Saving…" : "Log mood entry"}
            </Button>
          </div>
        </div>

        {/* Smart Interactive Analytics Section */}
        <div className="bg-surface border border-border/80 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-foreground">Mood Rhythm & Insights</h2>
              <p className="text-xs text-muted-foreground mt-1">
                Average Mood: <span className="font-bold text-foreground font-mono">{avgMood} / 5.0</span> over last {timeRange} days
              </p>
            </div>

            {/* Time Horizon Filter */}
            <div className="flex items-center gap-1 bg-muted p-1 rounded-xl border border-border/50 self-start sm:self-auto">
              {[7, 14, 30].map((days) => (
                <button
                  key={days}
                  onClick={() => setTimeRange(days as 7 | 14 | 30)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                    timeRange === days
                      ? "bg-background text-foreground shadow-sm border border-border/60"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {days}D
                </button>
              ))}
            </div>
          </div>

          {/* Smart Momentum Banner */}
          <div className="p-4 rounded-2xl bg-accent/40 border border-border/50 text-xs sm:text-sm flex items-center justify-between">
            <span>✨ <span className="font-medium text-foreground">Insight:</span> <span className={momentumColor}>{momentumText}</span></span>
            <span className="text-[11px] font-mono text-muted-foreground hidden md:inline">{loggedDays.length} logs recorded</span>
          </div>

          {/* Area Chart */}
          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="moodGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(162, 70%, 38%)" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="hsl(162, 70%, 38%)" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border) / 0.4)" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                  interval={timeRange === 30 ? 4 : 0}
                />
                <YAxis
                  domain={[1, 5]}
                  ticks={[1, 2, 3, 4, 5]}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload || !payload.length) return null;
                    const val = payload[0].value;
                    if (val === null || val === undefined) return null;
                    const mObj = MOODS.find((x) => Math.round(Number(val)) === x.value);
                    return (
                      <div className="p-3 rounded-xl bg-background border border-border shadow-xl text-xs space-y-1">
                        <p className="font-semibold text-foreground">{label}</p>
                        <p className="text-primary font-bold flex items-center gap-1.5 text-sm">
                          <span>{mObj?.emoji}</span> {mObj?.label} ({val} / 5)
                        </p>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="mood"
                  stroke="hsl(162, 70%, 38%)"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#moodGradient)"
                  dot={{ r: 4, fill: "hsl(162, 70%, 38%)", strokeWidth: 2, stroke: "#fff" }}
                  activeDot={{ r: 7, strokeWidth: 2, stroke: "#fff" }}
                  connectNulls
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="font-semibold">Recent entries</h3>
          {entries.length === 0 ? (
            <p className="text-sm text-muted-foreground">No entries yet. Log one above.</p>
          ) : (
            <div className="divide-y divide-border rounded-2xl border border-border bg-surface">
              {entries.slice(0, 10).map((e) => {
                const m = MOODS.find((x) => x.value === e.mood);
                return (
                  <div key={e.id} className="px-5 py-4 flex items-start gap-4">
                    <div className="text-2xl">{m?.emoji}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{m?.label}</p>
                      <p className="text-xs text-muted-foreground">{format(new Date(e.logged_at), "MMM d, yyyy · p")}</p>
                      {e.note && <p className="text-sm mt-1 text-foreground/80">{e.note}</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
