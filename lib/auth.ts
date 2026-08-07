import { redirect } from "next/navigation";
import { cache } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export type AuthorizedUser = { user: User; name: string; onboardingCompleted: boolean };

export const getAuthorizedUser = cache(async (): Promise<AuthorizedUser | null> => {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user?.email) return null;

  const { data: authorization } = await supabase
    .from("usuarios_autorizados")
    .select("email")
    .eq("email", user.email.toLowerCase())
    .maybeSingle();

  if (!authorization) return null;

  const { data: profile } = await supabase
    .from("perfis")
    .select("nome, onboarding_concluido")
    .eq("user_id", user.id)
    .maybeSingle();

  return {
    user,
    name: profile?.nome || user.user_metadata?.full_name || user.email.split("@")[0],
    onboardingCompleted: Boolean(profile?.onboarding_concluido),
  };
});

export async function requireAuthorizedUser(options?: { allowIncomplete?: boolean }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const authorized = await getAuthorizedUser();
  if (!authorized) redirect("/restrito");
  if (!options?.allowIncomplete && !authorized.onboardingCompleted) redirect("/onboarding");
  return authorized;
}
