import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ShieldCheck, HeartHandshake, Sparkles } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Aura Care — A calmer place to check in" },
      { name: "description", content: "Confidential mental health support, mood tracking, and counseling appointments for university students." },
      { property: "og:title", content: "Aura Care — A calmer place to check in" },
      { property: "og:description", content: "Confidential mental health support, mood tracking, and counseling for university students." },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="max-w-6xl mx-auto flex items-center justify-between px-6 py-6">
        <div className="flex items-center gap-3">
          <div className="size-8 rounded-lg bg-primary grid place-items-center">
            <div className="size-3 rounded-full bg-primary-foreground/40" />
          </div>
          <span className="text-lg font-semibold tracking-tight">Aura Care</span>
        </div>
        <Link
          to="/auth"
          className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:opacity-80"
        >
          Sign in <ArrowRight className="size-4" />
        </Link>
      </header>

      <main className="max-w-6xl mx-auto px-6 pt-16 pb-24 animate-fade-up">
        <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary/70">
          University Wellbeing Platform
        </span>
        <h1 className="mt-4 text-4xl sm:text-6xl font-semibold tracking-tight max-w-3xl text-balance">
          A quieter place to check in on how you're really doing.
        </h1>
        <p className="mt-6 text-lg text-muted-foreground max-w-xl text-pretty">
          Aura Care gives students, counselors, and campus admins a shared, confidential space
          for mental health tracking, screenings, and care — designed with the calm of a
          well-lit counseling office.
        </p>

        <div className="mt-10 flex flex-wrap gap-3">
          <Link
            to="/auth"
            className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Create your account <ArrowRight className="size-4" />
          </Link>
          <Link
            to="/auth"
            className="inline-flex items-center rounded-md border border-border bg-surface px-5 py-3 text-sm font-medium hover:bg-accent transition-colors"
          >
            I already have one
          </Link>
        </div>

        <section className="mt-24 grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { icon: Sparkles, title: "Daily mood check-ins", copy: "A gentle daily prompt with 14-day history so you can see the pattern, not just the day." },
            { icon: HeartHandshake, title: "Counseling, on your terms", copy: "Browse counselors, request a session, and message your care team without leaving the app." },
            { icon: ShieldCheck, title: "Private by design", copy: "Session notes are visible only to your counselor. Aggregate trends never expose individuals." },
          ].map(({ icon: Icon, title, copy }) => (
            <div key={title} className="p-6 rounded-2xl bg-surface ring-1 ring-black/5">
              <div className="size-10 rounded-lg bg-accent text-primary grid place-items-center mb-4">
                <Icon className="size-5" />
              </div>
              <h3 className="font-semibold">{title}</h3>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{copy}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="max-w-6xl mx-auto px-6 py-8 text-xs text-muted-foreground border-t border-border">
        In crisis? Call <span className="font-medium text-foreground">1199</span> — Kenya Red Cross emergency support.
      </footer>
    </div>
  );
}
