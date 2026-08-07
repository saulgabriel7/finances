import { requireAuthorizedUser } from "@/lib/auth";
import { getIntegrantesEquipe } from "@/lib/team-server";
import { getVoluntaryConfig, getVoluntaryReports } from "./actions";
import { VoluntaryClient } from "./voluntary-client";

export default async function VoluntaryReportPage() {
  const { user } = await requireAuthorizedUser();
  const [fields, reports, integrantes] = await Promise.all([
    getVoluntaryConfig(),
    getVoluntaryReports(),
    getIntegrantesEquipe(user.id),
  ]);

  return (
    <main className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Atividade Voluntária de Missão</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">Relatório Diário de Testemunho</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Registre as atividades diárias por integrante da equipe e acompanhe o acumulado da missão.
          </p>
        </div>
      </section>

      <VoluntaryClient initialFields={fields} initialReports={reports} integrantes={integrantes} />
    </main>
  );
}
