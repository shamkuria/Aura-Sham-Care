import { useEffect, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type AppRole = "student" | "counselor" | "admin";

export function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      setReady(true);
    });
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  return { session, user: session?.user as User | undefined, ready };
}

export function useProfile(userId: string | undefined) {
  return useQuery({
    queryKey: ["profile", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, email, program, avatar_url")
        .eq("id", userId!)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

export function useRole(userId: string | undefined) {
  return useQuery({
    queryKey: ["role", userId],
    enabled: !!userId,
    queryFn: async (): Promise<AppRole> => {
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId!)
        .order("role")
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      if (data?.role) {
        return data.role as AppRole;
      }

      const { data: userData } = await supabase.auth.getUser();
      const metadataRole = (userData.user?.user_metadata?.role ?? userData.user?.app_metadata?.role ?? "") as
        | AppRole
        | undefined;

      const fallbackRole: AppRole = metadataRole && metadataRole !== "student" ? metadataRole : "student";

      if (fallbackRole !== "student") {
        try {
          await (supabase.rpc as any)("set_user_role", { _user_id: userId!, _role: fallbackRole });
        } catch {
          // Ignore sync failures and fall back to the metadata role for UI access.
        }
      }

      return fallbackRole;
    },
  });
}
