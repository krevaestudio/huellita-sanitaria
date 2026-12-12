"use server";

import { redirect } from "next/navigation";
import { safeNextPath } from "@/lib/auth/next-path";
import { t } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { error: string | null };

export async function signIn(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) {
    return { error: t.auth.missingCredentials };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    // Supabase checks the password before reporting an unconfirmed email, so this reveals nothing new.
    if (error.code === "email_not_confirmed") return { error: t.auth.emailNotConfirmed };
    return { error: t.auth.invalidCredentials };
  }

  // Only same-origin relative paths: never an open redirect.
  redirect(safeNextPath(formData.get("next")));
}
