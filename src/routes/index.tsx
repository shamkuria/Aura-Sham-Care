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
    <div className="min-h-dvh bg-background text-foreground flex flex-col">
      {/* Full-bleed hero banner covering header to hero without white space gaps */}
      <div className="relative w-full bg-slate-950 text-white overflow-hidden border-b border-border/20">
        <img
          src="/kenyan-students.png"
          alt="Kenyan university students representing diverse cultural heritage and modern campus life"
          className="absolute inset-0 w-full h-full object-cover filter brightness-[0.88] contrast-[1.05] scale-100 transition-transform duration-1000"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/50 to-black/30" />

        {/* Floating Header */}
        <header className="relative z-20 max-w-7xl mx-auto flex items-center justify-between px-6 py-6">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-xl bg-emerald-500/90 grid place-items-center shadow-lg shadow-emerald-900/30">
              <div className="size-3.5 rounded-full bg-white" />
            </div>
            <span className="text-xl font-bold tracking-tight text-white drop-shadow">Aura Care</span>
          </div>
          <Link
            to="/auth"
            className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-300 hover:text-white bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-2 rounded-full backdrop-blur-md transition-all"
          >
            Sign in <ArrowRight className="size-4" />
          </Link>
        </header>

        {/* Hero Content */}
        <main className="relative z-10 max-w-7xl mx-auto px-6 pt-12 pb-24 animate-fade-up">
          <div className="max-w-3xl">
            <span className="text-xs font-mono uppercase tracking-[0.25em] text-emerald-300 font-bold bg-emerald-950/80 border border-emerald-500/40 px-3.5 py-1.5 rounded-full inline-block mb-5 shadow-sm">
              Kenyan University Mental Health Sanctuary
            </span>
            <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.1] drop-shadow-lg">
              A quieter place to check in on how you're really doing.
            </h1>
            <p className="mt-6 text-lg sm:text-xl text-stone-200 leading-relaxed font-normal text-pretty drop-shadow">
              A dedicated sanctuary connecting Kenyan university students, campus counselors, and administrators in a unified, safe space — empowering mental wellness, peer support, and crisis care tailored for campus life across Kenya.
            </p>

            <div className="mt-10 flex flex-wrap gap-4">
              <Link
                to="/auth"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-7 py-4 text-base font-semibold text-white shadow-xl shadow-emerald-950/40 transition-all hover:scale-105"
              >
                Create your account <ArrowRight className="size-5" />
              </Link>
              <Link
                to="/auth"
                className="inline-flex items-center rounded-xl border border-white/30 bg-white/10 backdrop-blur-md px-7 py-4 text-base font-semibold text-white hover:bg-white/20 transition-all hover:scale-105"
              >
                I already have one
              </Link>
            </div>
          </div>
        </main>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-12 w-full space-y-16">
        {/* Second Image Feature Banner: Modern Continental Student Life */}
        <section className="relative rounded-3xl overflow-hidden shadow-xl border border-border bg-card grid md:grid-cols-12 gap-8 items-center p-6 sm:p-8">
          <div className="md:col-span-7 space-y-4">
            <span className="text-xs font-mono uppercase tracking-widest text-primary font-bold bg-primary/10 px-3 py-1 rounded-full inline-block">
              Modern Continental Campus Excellence
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-foreground">
              Empowering a new generation of African scholars.
            </h2>
            <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
              Bringing together modern university leadership, peer study networks, and culturally tuned mental health tools designed to foster resilience, academic success, and community support across African campuses.
            </p>
            <div className="pt-2 flex items-center gap-6 text-xs sm:text-sm font-medium text-foreground/80">
              <div className="flex items-center gap-2">
                <div className="size-2 rounded-full bg-emerald-500" />
                <span>100% Confidential</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="size-2 rounded-full bg-emerald-500" />
                <span>Peer & Professional Support</span>
              </div>
            </div>
          </div>
          <div className="md:col-span-5 relative group overflow-hidden rounded-2xl border border-border/80 shadow-md">
            <img
              src="/kenyan-students-continental.png"
              alt="Modern continental African university students collaborating on campus"
              className="w-full h-[280px] sm:h-[320px] object-cover filter brightness-[0.92] contrast-[1.05] transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent p-4 flex flex-col justify-end">
              <span className="text-xs font-medium text-white/90 drop-shadow">
                Student collaboration & peer support networks
              </span>
            </div>
          </div>
        </section>

        {/* Features Section with subtle ambient background */}
        <section className="relative rounded-3xl overflow-hidden p-6 sm:p-10 border border-border/60 shadow-lg">
          <img
            src="/campus-counseling-ambiance.png"
            alt="Warm ambient university counseling space atmosphere"
            className="absolute inset-0 w-full h-full object-cover filter brightness-[0.25] opacity-40 blur-[2px]"
          />
          <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" />

          <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: Sparkles, title: "Daily mood check-ins", copy: "A gentle daily prompt with 14-day history so you can see the pattern, not just the day." },
              { icon: HeartHandshake, title: "Counseling, on your terms", copy: "Browse counselors, request a session, and message your care team without leaving the app." },
              { icon: ShieldCheck, title: "Private by design", copy: "Session notes are visible only to your counselor. Aggregate trends never expose individuals." },
            ].map(({ icon: Icon, title, copy }) => (
              <div key={title} className="p-6 rounded-2xl bg-surface/90 backdrop-blur-md border border-border/80 shadow-sm">
                <div className="size-10 rounded-lg bg-accent text-primary grid place-items-center mb-4">
                  <Icon className="size-5" />
                </div>
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{copy}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <footer className="max-w-6xl mx-auto px-6 py-8 text-xs text-muted-foreground border-t border-border">
        In crisis? Call <span className="font-medium text-foreground">1199</span> — Kenya Red Cross emergency support.
      </footer>
    </div>
  );
}
