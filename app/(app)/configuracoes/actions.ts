"use server";

import { revalidatePath } from "next/cache";
import { requireAuthorizedUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { parseMoneyInput } from "@/lib/utils";
import type { ActionState } from "@/app/actions";

function text(value: FormDataEntryValue | null, max = 100) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function validMoney(value: number, allowZero = false) {
  return Number.isFinite(value) && (allowZero ? value >= 0 : value > 0) && value < 1_000_000_000;
}

function refreshSettings() {
  revalidatePath("/configuracoes");
  revalidatePath("/dashboard");
}

export async function updateProfile(_state: ActionState, formData: FormData): Promise<ActionState> {
  const { user } = await requireAuthorizedUser();
  const nome = text(formData.get("nome"));
  if (!nome) return { error: "Informe seu nome." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("perfis")
    .update({ nome, updated_at: new Date().toISOString() })
    .eq("user_id", user.id);

  if (error) return { error: "Não foi possível atualizar seu perfil." };
  revalidatePath("/", "layout");
  return { success: "Perfil atualizado." };
}

export async function saveMemberGoal(_state: ActionState, formData: FormData): Promise<ActionState> {
  const { user } = await requireAuthorizedUser();
  const id = text(formData.get("id"));
  const integranteId = text(formData.get("integrante_id"));
  const nome = text(formData.get("nome"));
  const tipoCalculo = text(formData.get("tipo_calculo")) === "periodo" ? "periodo" : "total";
  const reservaAtual = parseMoneyInput(formData.get("reserva_atual"));

  if (!isUuid(integranteId) || !nome || !validMoney(reservaAtual, true)) {
    return { error: "Revise o integrante, o nome e a reserva da meta." };
  }

  const supabase = await createClient();
  const { data: member } = await supabase
    .from("integrantes_equipe")
    .select("id")
    .eq("id", integranteId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!member) return { error: "Integrante não encontrado nesta equipe." };

  let valorPeriodo: number | null = null;
  let quantidadePeriodos: number | null = null;
  let unidadePeriodo: string | null = null;
  let valorTotal: number;

  if (tipoCalculo === "periodo") {
    valorPeriodo = parseMoneyInput(formData.get("valor_periodo"));
    quantidadePeriodos = Number(formData.get("quantidade_periodos"));
    unidadePeriodo = text(formData.get("unidade_periodo"), 30);
    valorTotal = Math.round(valorPeriodo * quantidadePeriodos * 100) / 100;
    if (!validMoney(valorPeriodo) || !Number.isInteger(quantidadePeriodos) || quantidadePeriodos <= 0 || !unidadePeriodo || !validMoney(valorTotal)) {
      return { error: "Informe um valor por período, duração e unidade válidos." };
    }
  } else {
    valorTotal = parseMoneyInput(formData.get("valor_total"));
    if (!validMoney(valorTotal)) return { error: "Informe um valor total válido." };
  }

  const payload = {
    user_id: user.id,
    integrante_id: integranteId,
    nome,
    tipo_calculo: tipoCalculo,
    valor_periodo: valorPeriodo,
    quantidade_periodos: quantidadePeriodos,
    unidade_periodo: unidadePeriodo,
    valor_total: valorTotal,
    reserva_atual: reservaAtual,
    updated_at: new Date().toISOString(),
  };

  const result = id && isUuid(id)
    ? await supabase.from("metas_integrantes").update(payload).eq("id", id).eq("user_id", user.id).select("id").maybeSingle()
    : await supabase.from("metas_integrantes").insert({ ...payload, reserva_anterior: reservaAtual }).select("id").single();

  if (result.error || !result.data) return { error: "Não foi possível salvar esta meta." };
  refreshSettings();
  return { success: id ? "Meta atualizada." : "Meta adicionada." };
}

export async function updateMemberGoalReserve(formData: FormData): Promise<ActionState> {
  const { user } = await requireAuthorizedUser();
  const id = text(formData.get("id"));
  const reservaAtual = parseMoneyInput(formData.get("reserva_atual"));
  if (!isUuid(id) || !validMoney(reservaAtual, true)) return { error: "Informe uma reserva válida." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("metas_integrantes")
    .update({ reserva_atual: reservaAtual, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error || !data) return { error: "Não foi possível atualizar a reserva." };
  refreshSettings();
  return { success: "Reserva atualizada." };
}

export async function deleteMemberGoal(formData: FormData): Promise<ActionState> {
  const { user } = await requireAuthorizedUser();
  const id = text(formData.get("id"));
  if (!isUuid(id)) return { error: "Meta inválida." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("metas_integrantes")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return { error: "Não foi possível excluir a meta." };
  refreshSettings();
  return { success: "Meta excluída." };
}
