import { LockKeyhole } from "lucide-react";
import { SignOutButton } from "@/components/layout/sign-out-button";
import { RestrictedAccessCheck } from "@/components/auth/restricted-access-check";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function RestrictedPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.email) redirect("/login");

  const { data: authorization } = await supabase
    .from("usuarios_autorizados")
    .select("email")
    .eq("email", user.email.toLowerCase())
    .maybeSingle();

  if (authorization) {
    const { data: profile } = await supabase
      .from("perfis")
      .select("onboarding_concluido")
      .eq("user_id", user.id)
      .maybeSingle();
    redirect(profile?.onboarding_concluido ? "/dashboard" : "/onboarding");
  }

  return (
    <main className="grid min-h-screen place-items-center p-6">
      <section className="w-full max-w-md rounded-3xl border border-border bg-card p-8 text-center shadow-xl">
        <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary"><LockKeyhole /></div>
        <h1 className="mt-6 text-2xl font-semibold">Acesso por convite</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">Seu acesso ainda não foi liberado. Quando o convite estiver disponível, esta tela permitirá continuar automaticamente.</p>
        <div className="mt-7 space-y-3">
          <RestrictedAccessCheck />
          <SignOutButton showLabel variant="outline" label="Usar outra conta" className="w-full justify-center" />
        </div>
      </section>
    </main>
  );
}
