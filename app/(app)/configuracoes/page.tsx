import { SettingsClient } from "@/components/settings/settings-client";
import { requireAuthorizedUser } from "@/lib/auth";
import { getMemberGoals, summarizeMemberGoals } from "@/lib/member-goals";
import { createClient } from "@/lib/supabase/server";
import { getEquipeMissao, getIntegrantesEquipe } from "@/lib/team-server";

export default async function SettingsPage() {
  const { user, name } = await requireAuthorizedUser();
  const supabase = await createClient();
  const [{ data: profile }, equipe, integrantes, metas] = await Promise.all([
    supabase.from("perfis").select("nome").eq("user_id", user.id).maybeSingle(),
    getEquipeMissao(user.id),
    getIntegrantesEquipe(user.id),
    getMemberGoals(user.id),
  ]);

  return (
    <main className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <section>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Perfil & equipe</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">Configurações</h1>
        <p className="mt-1 text-sm text-muted-foreground">Edite seus dados e acompanhe a preparação financeira de cada integrante.</p>
      </section>
      <SettingsClient
        profileName={profile?.nome || name}
        email={user.email || ""}
        equipe={equipe}
        integrantes={integrantes}
        summaries={summarizeMemberGoals(integrantes, metas)}
      />
    </main>
  );
}
