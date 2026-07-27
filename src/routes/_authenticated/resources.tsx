import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { supabase } from "@/integrations/supabase/client";
import { LifeBuoy, BookHeart, Phone, Clock, ArrowRight, X, Sparkles, HeartPulse, ExternalLink } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/resources")({
  component: ResourcesPage,
});

interface ResourceItem {
  id: string;
  title: string;
  category: string;
  description: string;
  read_time_minutes?: number | null;
  is_emergency?: boolean;
  content?: string;
  phone_number?: string;
}

const DEFAULT_RESOURCES: ResourceItem[] = [
  {
    id: "em-1",
    title: "Kenya Red Cross Emergency Helpline",
    category: "Emergency Support",
    description: "24/7 Toll-Free Emergency response for mental health crises, trauma, and medical support across Kenya.",
    is_emergency: true,
    phone_number: "1199",
    content: "If you or a fellow student is experiencing an immediate emergency, mental breakdown, or severe crisis, call 1199 immediately. The Red Cross team provides nationwide ambulance services, psychological first aid, and emergency dispatch.",
  },
  {
    id: "em-2",
    title: "Campus Security & Medical Support",
    category: "Emergency Support",
    description: "Direct lines for campus security and student welfare administrators available 24/7.",
    is_emergency: true,
    phone_number: "0794424861",
    content: "For immediate campus security intervention, hostel emergencies, or urgent medical transport, dial 0794424861 or 0791010554. Campus officers and welfare staff are ready to assist.",
  },
  {
    id: "art-1",
    title: "The 5-4-3-2-1 Grounding Technique for Panic & Anxiety",
    category: "Coping Tools",
    read_time_minutes: 3,
    description: "A fast sensory exercise to calm your nervous system when feeling overwhelmed by assignments or panic.",
    content: `When panic strikes or thoughts spin out of control, anchor yourself back to the present moment using your 5 senses:

1. 5 things you can SEE around you (e.g. your desk, a tree outside, your pen).
2. 4 things you can TOUCH (e.g. the texture of your jeans, cool air on your skin).
3. 3 things you can HEAR (e.g. distant traffic, laptop fan, birds).
4. 2 things you can SMELL (e.g. coffee, rain outside).
5. 1 thing you can TASTE (e.g. mint, water).

Take deep, slow breaths in for 4 seconds and out for 6 seconds as you move through each step.`,
  },
  {
    id: "art-2",
    title: "Navigating CATs & Exam Stress in University",
    category: "Academic Stress",
    read_time_minutes: 5,
    description: "Practical time-boxing, revision schedules, and mindset shifts to conquer exam season without burnout.",
    content: `Exam periods bring intense pressure. Here is how to keep your momentum without sacrificing your mental health:

- **Chunk your study time**: Work in 25-minute focused blocks (Pomodoro technique) followed by 5-minute movement breaks.
- **Prioritize Sleep over All-Nighters**: Memory consolidation happens during REM sleep. Pulling all-nighters reduces retention by up to 40%.
- **Study in Pairs**: Discussing complex concepts with classmates reduces isolation and clarifies confusing topics.
- **Reach out early**: If you feel behind, speak with your campus counselor or department coordinator before exam week starts.`,
  },
  {
    id: "art-3",
    title: "Sleep Hygiene for Night-Owl Students",
    category: "Mind & Body",
    read_time_minutes: 4,
    description: "How to fix broken sleep cycles and wake up refreshed even with late-night study routines.",
    content: `Irregular sleep hours impact mood regulation, immune health, and academic performance.

Key steps for better sleep:
- Stop screen time 30 minutes before sleep or turn on eye-comfort warm mode.
- Avoid caffeine or heavy energy drinks after 5:00 PM.
- Keep your sleeping area cool and dark.
- If you cannot sleep after 20 minutes in bed, get up and read a physical book in dim light until drowsy.`,
  },
  {
    id: "art-4",
    title: "Building Strong Campus Social Connections",
    category: "Relationships",
    read_time_minutes: 4,
    description: "Overcoming loneliness and finding your tribe in campus clubs, study groups, and student associations.",
    content: `University can feel overwhelming and lonely at first. Connection is one of the strongest protective factors for mental health.

- Join at least one student club or sports group aligned with your passion.
- Attend campus wellness workshops and peer support circles.
- Be honest with trusted peers when you are having a tough week — chances are they feel the same way!`,
  },
];

function ResourcesPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [activeResource, setActiveResource] = useState<ResourceItem | null>(null);

  const { data: dbResources = [] } = useQuery({
    queryKey: ["resources"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("resources")
        .select("id, title, category, description, read_time_minutes, is_emergency")
        .order("is_emergency", { ascending: false })
        .order("created_at", { ascending: true });
      if (error || !data || data.length === 0) return [];
      return data;
    },
  });

  const combinedResources: ResourceItem[] = dbResources.length > 0
    ? dbResources.map((item) => ({
        ...item,
        content: item.description,
      }))
    : DEFAULT_RESOURCES;

  const categories = ["All", "Emergency Support", "Coping Tools", "Academic Stress", "Mind & Body", "Relationships"];

  const filteredResources = selectedCategory === "All"
    ? combinedResources
    : combinedResources.filter((r) => r.category === selectedCategory || (selectedCategory === "Emergency Support" && r.is_emergency));

  const emergency = combinedResources.filter((r) => r.is_emergency);
  const articles = filteredResources.filter((r) => !r.is_emergency);

  return (
    <AppShell title="Resources">
      <div className="space-y-8 animate-fade-up max-w-6xl mx-auto">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary/80 bg-primary/10 px-3 py-1 rounded-full font-semibold">
              Student Wellness Hub
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mt-3">Curated Care & Coping Resources</h1>
          <p className="text-muted-foreground mt-2 max-w-2xl text-base leading-relaxed">
            Explore interactive guides, grounding exercises, exam coping strategies, and 24/7 crisis support lines designed specifically for university life.
          </p>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2 border-b border-border/60 pb-4">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 text-xs font-semibold rounded-full transition-all ${
                selectedCategory === cat
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-surface text-muted-foreground hover:bg-accent hover:text-foreground border border-border/50"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Emergency Section */}
        {(selectedCategory === "All" || selectedCategory === "Emergency Support") && (
          <section className="space-y-4">
            <div className="flex items-center gap-2 text-destructive font-semibold">
              <LifeBuoy className="size-5 text-red-500 animate-pulse" />
              <h2 className="text-lg font-bold text-foreground">Urgent & Emergency Contacts</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {emergency.map((r) => (
                <div
                  key={r.id}
                  onClick={() => setActiveResource(r)}
                  className="p-6 rounded-2xl bg-gradient-to-br from-red-600 via-red-700 to-rose-900 text-white shadow-lg hover:shadow-red-900/30 hover:scale-[1.01] transition-all cursor-pointer relative group"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Phone className="size-4 text-red-200" />
                      <span className="text-[10px] font-mono uppercase tracking-widest bg-white/20 px-2.5 py-0.5 rounded-full font-bold">
                        24/7 Emergency Line
                      </span>
                    </div>
                    <ArrowRight className="size-4 text-white/70 group-hover:translate-x-1 transition-transform" />
                  </div>
                  <h3 className="text-xl font-bold">{r.title}</h3>
                  <p className="text-sm text-red-100/90 mt-2 leading-relaxed">{r.description}</p>
                  {r.phone_number && (
                    <div className="mt-4 pt-3 border-t border-white/20 flex items-center justify-between">
                      <span className="text-xs font-medium text-red-100">Tap to dial now:</span>
                      <a
                        href={`tel:${r.phone_number}`}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1.5 bg-white text-red-700 px-3.5 py-1.5 rounded-lg text-xs font-bold shadow hover:bg-red-50 transition-colors"
                      >
                        <Phone className="size-3.5" /> Call {r.phone_number}
                      </a>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Regular Articles Section */}
        <section className="space-y-4 pt-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold tracking-tight">Interactive Articles & Self-Care Tools</h2>
            <span className="text-xs text-muted-foreground font-mono">{articles.length} guides available</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {articles.map((r) => (
              <article
                key={r.id}
                onClick={() => setActiveResource(r)}
                className="group p-5 rounded-2xl bg-surface border border-border/60 hover:border-primary/40 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-video rounded-xl bg-gradient-to-br from-emerald-500/10 via-primary/10 to-accent/30 mb-4 grid place-items-center relative overflow-hidden group-hover:from-emerald-500/20 transition-all">
                    <BookHeart className="size-8 text-primary/70 group-hover:scale-110 transition-transform" />
                    <span className="absolute top-2 right-2 text-[10px] font-mono bg-background/80 backdrop-blur-md px-2 py-0.5 rounded-md font-semibold text-foreground/80 border border-border/50">
                      {r.category}
                    </span>
                  </div>
                  <h3 className="font-semibold text-lg leading-snug text-foreground group-hover:text-primary transition-colors">
                    {r.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-2 leading-relaxed line-clamp-3">
                    {r.description}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-border/40 flex items-center justify-between text-xs text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Clock className="size-3.5" />
                    <span>{r.read_time_minutes || 4} min read</span>
                  </div>
                  <span className="font-semibold text-primary inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                    Read guide <ArrowRight className="size-3.5" />
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>

      {/* Full Article / Resource Reader Modal */}
      <Dialog open={!!activeResource} onOpenChange={(open) => !open && setActiveResource(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl p-6 sm:p-8">
          {activeResource && (
            <div className="space-y-6">
              <DialogHeader className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-mono uppercase tracking-wider px-3 py-1 rounded-full font-bold ${
                    activeResource.is_emergency
                      ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
                      : "bg-primary/10 text-primary"
                  }`}>
                    {activeResource.category}
                  </span>
                  {activeResource.read_time_minutes && (
                    <span className="text-xs text-muted-foreground flex items-center gap-1 font-mono">
                      <Clock className="size-3.5" /> {activeResource.read_time_minutes} min read
                    </span>
                  )}
                </div>
                <DialogTitle className="text-2xl font-bold leading-snug text-foreground">
                  {activeResource.title}
                </DialogTitle>
                <DialogDescription className="text-sm text-muted-foreground">
                  {activeResource.description}
                </DialogDescription>
              </DialogHeader>

              {activeResource.phone_number && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 dark:bg-red-950/40 dark:border-red-900/60 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-red-800 dark:text-red-200">24/7 Immediate Helpline</p>
                    <p className="text-lg font-mono font-bold text-red-700 dark:text-red-300">{activeResource.phone_number}</p>
                  </div>
                  <a
                    href={`tel:${activeResource.phone_number}`}
                    className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-xs font-bold shadow"
                  >
                    <Phone className="size-4" /> Call Now
                  </a>
                </div>
              )}

              <div className="prose prose-sm dark:prose-invert max-w-none text-foreground/90 leading-relaxed whitespace-pre-line border-t border-border/60 pt-4">
                {activeResource.content}
              </div>

              <div className="pt-4 border-t border-border flex justify-end gap-2">
                <Button variant="outline" onClick={() => setActiveResource(null)}>
                  Close Guide
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

