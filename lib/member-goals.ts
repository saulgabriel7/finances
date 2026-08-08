import { createClient } from "@/lib/supabase/server";
import type { IntegranteEquipe, MemberFinancialGoal, MemberGoalSummary } from "@/lib/types";

function toGoal(row: Record<string, unknown>): MemberFinancialGoal {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    integrante_id: String(row.integrante_id),
    nome: String(row.nome),
    tipo_calculo: row.tipo_calculo === "periodo" ? "periodo" : "total",
    valor_periodo: row.valor_periodo == null ? null : Number(row.valor_periodo),
    quantidade_periodos: row.quantidade_periodos == null ? null : Number(row.quantidade_periodos),
    unidade_periodo: row.unidade_periodo == null ? null : String(row.unidade_periodo),
    valor_total: Number(row.valor_total),
    reserva_atual: Number(row.reserva_atual),
    reserva_anterior: Number(row.reserva_anterior),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

export async function getMemberGoals(userId: string): Promise<MemberFinancialGoal[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("metas_integrantes")
    .select("id,user_id,integrante_id,nome,tipo_calculo,valor_periodo,quantidade_periodos,unidade_periodo,valor_total,reserva_atual,reserva_anterior,created_at,updated_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  if (error) {
    // Permite abrir a aplicação antes da migration nova ser aplicada.
    console.error("Erro ao buscar metas individuais:", error.message);
    return [];
  }

  return (data ?? []).map((row) => toGoal(row as Record<string, unknown>));
}

export function summarizeMemberGoals(
  integrantes: IntegranteEquipe[],
  metas: MemberFinancialGoal[],
): MemberGoalSummary[] {
  return integrantes.map((integrante) => {
    const memberGoals = metas.filter((goal) => goal.integrante_id === integrante.id);
    const metaTotal = memberGoals.reduce((sum, goal) => sum + goal.valor_total, 0);
    const reservaTotal = memberGoals.reduce((sum, goal) => sum + goal.reserva_atual, 0);
    const reservaAnteriorTotal = memberGoals.reduce((sum, goal) => sum + goal.reserva_anterior, 0);
    const percentual = metaTotal > 0 ? Math.min(100, (reservaTotal / metaTotal) * 100) : 0;
    const tendencia = reservaTotal > reservaAnteriorTotal
      ? "aumentou"
      : reservaTotal < reservaAnteriorTotal
        ? "diminuiu"
        : "igual";

    return {
      integrante,
      metas: memberGoals,
      metaTotal,
      reservaTotal,
      reservaAnteriorTotal,
      percentual,
      tendencia,
    };
  });
}
