import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — Aura Care" },
      { name: "description", content: "Sign in or create a student account on Aura Care to access your confidential mental health portal." },
      { property: "og:title", content: "Sign in — Aura Care" },
      { property: "og:description", content: "Sign in or create a student account on Aura Care." },
    ],
  }),
  component: AuthPage,
});

const signInSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(6, "At least 6 characters"),
});

const signUpSchema = signInSchema.extend({
  full_name: z.string().trim().min(2, "Enter your name").max(80),
});

function AuthPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"tabs" | "forgot">("tabs");
  const [activeTab, setActiveTab] = useState<"signin" | "signup">("signin");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/dashboard", replace: true });
    });
  }, [navigate]);

  async function handleSignIn(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = signInSchema.safeParse({ email: fd.get("email"), password: fd.get("password") });
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
      if (error) {
        throw error;
      }
      if (!data.session) {
        throw new Error("Unable to create a session for this account.");
      }
      toast.success("Welcome back.");
      navigate({ to: "/dashboard", replace: true });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Unable to sign in right now.";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSignUp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = signUpSchema.safeParse({
      email: fd.get("email"),
      password: fd.get("password"),
      full_name: fd.get("full_name"),
    });
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          emailRedirectTo: `${window.location.origin}/dashboard`,
          data: { full_name: parsed.data.full_name },
        },
      });
      if (error) {
        throw error;
      }
      if (!data.session) {
        toast.success("Account created. Please check your email to confirm your account.");
        setActiveTab("signin");
        return;
      }
      toast.success("Student account created. Signing you in…");
      navigate({ to: "/dashboard", replace: true });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Unable to create the account right now.";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  async function handleForgot(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email") || "").trim();
    if (!z.string().email().safeParse(email).success) return toast.error("Enter a valid email");
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("If an account exists, a reset link is on the way.");
    setMode("tabs");
  }

  return (
    <div className="min-h-dvh grid md:grid-cols-2 bg-background text-foreground">
      <div className="hidden md:flex flex-col justify-between p-10 bg-primary text-primary-foreground">
        <Link to="/" className="inline-flex items-center gap-2 text-sm opacity-80 hover:opacity-100">
          <ArrowLeft className="size-4" /> Back
        </Link>
        <div>
          <span className="text-[11px] font-mono uppercase tracking-[0.2em] opacity-60">Aura Care</span>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight max-w-sm text-balance">
            Your wellbeing, held with care and confidentiality.
          </h1>
          <p className="mt-4 text-primary-foreground/70 max-w-sm text-sm leading-relaxed">
            Students sign up freely. Counselors and administrators are provisioned by campus staff.
          </p>
        </div>
        <p className="text-xs text-primary-foreground/60">In crisis, call 1199 — Kenya Red Cross emergency support.</p>
      </div>

      <div className="flex items-center justify-center p-6 md:p-10">
        <div className="w-full max-w-sm animate-fade-up">
          <Link to="/" className="md:hidden inline-flex items-center gap-2 text-sm text-muted-foreground mb-6">
            <ArrowLeft className="size-4" /> Back
          </Link>

          {mode === "forgot" ? (
            <form onSubmit={handleForgot} className="space-y-4">
              <div>
                <h2 className="text-xl font-semibold">Reset your password</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Enter your email and we'll send you a link to set a new password.
                </p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="fp-email">Email</Label>
                <Input id="fp-email" name="email" type="email" autoComplete="email" required />
              </div>
              <Button type="submit" disabled={loading} className="w-full">
                {loading ? "Sending…" : "Send reset link"}
              </Button>
              <button
                type="button"
                onClick={() => setMode("tabs")}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                ← Back to sign in
              </button>
            </form>
          ) : (
            <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as "signin" | "signup")}> 
              <TabsList className="w-full grid grid-cols-2">
                <TabsTrigger value="signin">Sign in</TabsTrigger>
                <TabsTrigger value="signup">Create student account</TabsTrigger>
              </TabsList>

              <TabsContent value="signin" className="mt-6">
                <form onSubmit={handleSignIn} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="in-email">Email</Label>
                    <Input id="in-email" name="email" type="email" autoComplete="email" required />
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="in-password">Password</Label>
                      <button
                        type="button"
                        onClick={() => setMode("forgot")}
                        className="text-xs text-muted-foreground hover:text-foreground"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <Input id="in-password" name="password" type="password" autoComplete="current-password" required />
                  </div>
                  <Button type="submit" disabled={loading} className="w-full">
                    {loading ? "Signing in…" : "Sign in"}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="signup" className="mt-6">
                <form onSubmit={handleSignUp} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="up-name">Full name</Label>
                    <Input id="up-name" name="full_name" type="text" required />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="up-email">Email</Label>
                    <Input id="up-email" name="email" type="email" autoComplete="email" required />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="up-password">Password</Label>
                    <Input id="up-password" name="password" type="password" autoComplete="new-password" required minLength={6} />
                  </div>
                  <Button type="submit" disabled={loading} className="w-full">
                    {loading ? "Creating…" : "Create student account"}
                  </Button>
                  <p className="text-[11px] text-muted-foreground text-center">
                    Counselor and administrator accounts are provisioned by campus staff — students only here.
                  </p>
                </form>
              </TabsContent>
            </Tabs>
          )}
        </div>
      </div>
    </div>
  );
}
