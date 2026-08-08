"use server";

import { revalidatePath } from "next/cache";
import { requireAuthorizedUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { VoluntaryReportEntry, VoluntaryReportField } from "@/lib/types";

export type VoluntaryActionState = { error?: string; success?: string };

export async function getVoluntaryConfig(): Promise<VoluntaryReportField[]> {
  const { user } = await requireAuthorizedUser();
  const supabase = await createClient();

  const { data } = await supabase
    .from("config_relatorio_testemunho")
    .select("campos")
    .eq("user_id", user.id)
    .maybeSingle();

  if (data && Array.isArray(data.campos) && data.campos.length > 0) {
    return data.campos as VoluntaryReportField[];
  }

  // Campos padrão recomendados
  const defaultFields: VoluntaryReportField[] = [
    { id: "horas", nome: "Horas na Atividade", tipo: "numeric", descricao: "Total de horas dedicadas hoje" },
    { id: "contatos", nome: "Pessoas Contatadas", tipo: "numeric", descricao: "Quantidade de contatos realizados" },
    { id: "materiais", nome: "Materiais Entregues", tipo: "numeric", descricao: "Publicações / folhetos distribuídos" },
    { id: "observacoes", nome: "Observações do Dia", tipo: "text", descricao: "Notas ou destaques do testemunho" },
  ];

  await supabase.from("config_relatorio_testemunho").upsert(
    { user_id: user.id, campos: defaultFields, updated_at: new Date().toISOString() },
    { onConflict: "user_id" },
  );

  return defaultFields;
}

export async function saveVoluntaryConfig(campos: VoluntaryReportField[]): Promise<VoluntaryActionState> {
  const { user } = await requireAuthorizedUser();
  const supabase = await createClient();

  if (!Array.isArray(campos) || campos.length === 0) {
    return { error: "Defina pelo menos um campo para o relatório." };
  }

  const { error } = await supabase.from("config_relatorio_testemunho").upsert(
    {
      user_id: user.id,
      campos,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );

  if (error) {
    console.error("Erro ao salvar configuração de relatório:", error);
    return { error: "Não foi possível salvar a configuração." };
  }

  revalidatePath("/relatorio-diario");
  return { success: "Configuração de campos salva com sucesso!" };
}

export async function getVoluntaryReports(): Promise<VoluntaryReportEntry[]> {
  const { user } = await requireAuthorizedUser();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("relatorios_testemunho")
    .select("id, user_id, data, nome_integrante, respostas, created_at, updated_at")
    .eq("user_id", user.id)
    .order("data", { ascending: false });

  if (error) {
    console.error("Erro ao buscar relatórios diários:", error);
    return [];
  }

  return (data ?? []) as VoluntaryReportEntry[];
}

export async function saveVoluntaryDailyEntry(
  data: string,
  respostas: Record<string, string | number | boolean>,
  nomeIntegrante?: string,
): Promise<VoluntaryActionState> {
  const { user } = await requireAuthorizedUser();
  const supabase = await createClient();

  if (!data || !/^\d{4}-\d{2}-\d{2}$/.test(data)) {
    return { error: "Selecione uma data válida." };
  }

  const { error } = await supabase.from("relatorios_testemunho").upsert(
    {
      user_id: user.id,
      data,
      nome_integrante: nomeIntegrante || "Geral da Equipe",
      respostas,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,data,nome_integrante" },
  );

  if (error) {
    console.error("Erro ao salvar lançamento diário:", error);
    return { error: "Não foi possível salvar o relatório diário." };
  }

  revalidatePath("/relatorio-diario");
  return { success: `Relatório de ${nomeIntegrante || "Geral da Equipe"} (${data}) salvo!` };
}
