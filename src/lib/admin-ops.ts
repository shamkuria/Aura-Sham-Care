import { randomBytes } from "node:crypto";
import { createServerFn } from "@tanstack/react-start";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Database } from "@/integrations/supabase/types";

type AppRole = Database["public"]["Enums"]["app_role"];

const DEFAULT_ADMIN_EMAIL = "wanguijane1336@gmail.com";
const DEFAULT_ADMIN_NAME = "Jane Wangui Kuria";

async function requireAdminUser(request: Request | undefined) {
  const authHeader = request?.headers.get("Authorization");
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : undefined;

  if (!token) {
    throw new Error("Authentication required.");
  }

  const {
    data: { user },
    error,
  } = await supabaseAdmin.auth.getUser(token);

  if (error || !user) {
    throw new Error("Unable to verify your session.");
  }

  const { data: adminRole, error: adminRoleError } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .eq("role", "admin")
    .maybeSingle();

  if (adminRoleError) {
    throw adminRoleError;
  }

  if (adminRole) {
    return user;
  }

  const metadataRole = (user.user_metadata?.role ?? user.app_metadata?.role ?? "") as string | undefined;
  if (metadataRole === "admin") {
    const { error: insertError } = await supabaseAdmin.from("user_roles").insert({
      user_id: user.id,
      role: "admin",
    });

    if (insertError && !insertError.message?.includes("duplicate key")) {
      throw insertError;
    }

    return user;
  }

  throw new Error("Admin access required.");
}

export const updateUserRole = createServerFn({ method: "POST" }).handler(
  async (ctx: any) => {
    const { data, request } = ctx ?? {};
    const payload = (data ?? {}) as { userId?: string; role?: AppRole };
    const { userId, role } = payload;

    if (!userId || !role) {
      throw new Error("Missing user information.");
    }

    const actor = await requireAdminUser(request as Request | undefined);

    if (actor.id === userId && role !== "admin") {
      throw new Error("You cannot remove your own admin access.");
    }

    const { error: deleteError } = await supabaseAdmin.from("user_roles").delete().eq("user_id", userId);
    if (deleteError) {
      throw deleteError;
    }

    const { error: insertError } = await supabaseAdmin.from("user_roles").insert({ user_id: userId, role });
    if (insertError) {
      throw insertError;
    }

    return { success: true };
  },
);

export const provisionCounselor = createServerFn({ method: "POST" }).handler(
  async (ctx: any) => {
    const { data, request } = ctx ?? {};
    const payload = (data ?? {}) as { email?: string; fullName?: string };
    const email = payload.email?.trim().toLowerCase();
    const fullName = payload.fullName?.trim();

    if (!email) {
      throw new Error("Enter an email address for the counselor.");
    }

    await requireAdminUser(request as Request | undefined);

    const fallbackPassword = randomBytes(18).toString("base64url");
    const displayName = fullName || email.split("@")[0];

    const invitePayload = {
      email,
      password: fallbackPassword,
      email_confirm: true,
      user_metadata: {
        full_name: displayName,
        role: "counselor",
      },
    } as const;

    const { data: createdUser, error: createError } = await supabaseAdmin.auth.admin.createUser(invitePayload);
    if (createError || !createdUser?.user) {
      throw createError ?? new Error("Could not create the counselor account.");
    }

    const { error: roleError } = await supabaseAdmin.from("user_roles").upsert(
      {
        user_id: createdUser.user.id,
        role: "counselor",
      },
      {
        onConflict: "user_id,role",
      },
    );

    if (roleError && !roleError.message?.includes("duplicate key")) {
      throw roleError;
    }

    return { success: true, password: fallbackPassword, userId: createdUser.user.id };
  },
);
