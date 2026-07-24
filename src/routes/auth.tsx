import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — Aura Care" },
      { name: "description", content: "Sign in or create an account on Aura Care to access your confidential mental health portal." },
      { property: "og:title", content: "Sign in — Aura Care" },
      { property: "og:description", content: "Sign in or create an account on Aura Care." },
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
  role: z.enum(["student", "counselor"]),
});

function AuthPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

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
    const { error } = await supabase.auth.signInWithPassword(parsed.data);
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Welcome back.");
    navigate({ to: "/dashboard", replace: true });
  }

  async function handleSignUp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = signUpSchema.safeParse({
      email: fd.get("email"),
      password: fd.get("password"),
      full_name: fd.get("full_name"),
      role: fd.get("role"),
    });
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: `${window.location.origin}/dashboard`,
        data: { full_name: parsed.data.full_name, role: parsed.data.role },
      },
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Account created. Signing you in…");
    navigate({ to: "/dashboard", replace: true });
  }

  return (
    <div className="min-h-dvh grid md:grid-cols-2 bg-background text-foreground">
      {/* Left panel */}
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
            A shared space for students, counselors, and campus admins to support one another —
            built on privacy-first principles.
          </p>
        </div>
        <p className="text-xs text-primary-foreground/60">
          In crisis, call or text 988 — 24/7 support.
        </p>
      </div>

      {/* Right panel */}
      <div className="flex items-center justify-center p-6 md:p-10">
        <div className="w-full max-w-sm animate-fade-up">
          <Link to="/" className="md:hidden inline-flex items-center gap-2 text-sm text-muted-foreground mb-6">
            <ArrowLeft className="size-4" /> Back
          </Link>

          <Tabs defaultValue="signin">
            <TabsList className="w-full grid grid-cols-2">
              <TabsTrigger value="signin">Sign in</TabsTrigger>
              <TabsTrigger value="signup">Create account</TabsTrigger>
            </TabsList>

            <TabsContent value="signin" className="mt-6">
              <form onSubmit={handleSignIn} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="in-email">Email</Label>
                  <Input id="in-email" name="email" type="email" autoComplete="email" required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="in-password">Password</Label>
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
                <div className="space-y-2">
                  <Label>I'm signing up as</Label>
                  <RadioGroup name="role" defaultValue="student" className="grid grid-cols-2 gap-2">
                    <label className="flex items-center gap-2 p-3 rounded-md border border-border cursor-pointer hover:bg-accent has-[:checked]:border-primary has-[:checked]:bg-accent">
                      <RadioGroupItem value="student" /> <span className="text-sm">Student</span>
                    </label>
                    <label className="flex items-center gap-2 p-3 rounded-md border border-border cursor-pointer hover:bg-accent has-[:checked]:border-primary has-[:checked]:bg-accent">
                      <RadioGroupItem value="counselor" /> <span className="text-sm">Counselor</span>
                    </label>
                  </RadioGroup>
                  <p className="text-[11px] text-muted-foreground">
                    Admin roles are assigned by campus staff.
                  </p>
                </div>
                <Button type="submit" disabled={loading} className="w-full">
                  {loading ? "Creating…" : "Create account"}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
