import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { supabase } from "@/integrations/supabase/client";
import { LifeBuoy, BookHeart, Phone } from "lucide-react";

export const Route = createFileRoute("/_authenticated/resources")({
  component: ResourcesPage,
});

function ResourcesPage() {
  const { data = [] } = useQuery({
    queryKey: ["resources"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("resources")
        .select("id, title, category, description, read_time_minutes, is_emergency")
        .order("is_emergency", { ascending: false })
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const emergency = data.filter((r) => r.is_emergency);
  const articles = data.filter((r) => !r.is_emergency);

  return (
    <AppShell title="Resources">
      <div className="space-y-10">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Resource hub</h1>
          <p className="text-muted-foreground mt-2 max-w-xl">
            Articles, coping tools, and emergency contacts — curated for university life.
          </p>
        </div>

        {emergency.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <LifeBuoy className="size-4 text-primary" />
              <h2 className="font-semibold">If you need help right now</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {emergency.map((r) => (
                <div key={r.id} className="p-6 rounded-2xl bg-primary text-primary-foreground">
                  <div className="flex items-center gap-2 mb-3">
                    <Phone className="size-4" />
                    <span className="text-[10px] font-mono uppercase tracking-widest opacity-70">Emergency</span>
                  </div>
                  <h3 className="text-lg font-semibold">{r.title}</h3>
                  <p className="text-sm text-primary-foreground/80 mt-2">{r.description}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="space-y-3">
          <h2 className="font-semibold">Reading & tools</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {articles.map((r) => (
              <article key={r.id} className="p-5 rounded-2xl bg-surface ring-1 ring-black/5 hover:ring-primary/30 transition-all">
                <div className="aspect-video rounded-lg bg-gradient-to-br from-accent to-secondary mb-4 grid place-items-center">
                  <BookHeart className="size-6 text-primary/40" />
                </div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-primary/70">{r.category}</span>
                <h3 className="font-medium mt-1 leading-snug">{r.title}</h3>
                <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{r.description}</p>
                {r.read_time_minutes && (
                  <p className="text-[11px] text-muted-foreground mt-3">{r.read_time_minutes} min read</p>
                )}
              </article>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
