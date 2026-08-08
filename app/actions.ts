"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAuthorizedUser } from "@/lib/auth";
import { getCurrentCdiReference } from "@/lib/cdi";
import { createClient } from "@/lib/supabase/server";
import { monthKey, parseDecimalInput, parseMoneyInput } from "@/lib/utils";
import { isYieldType } from "@/lib/yield";
import type { YieldType } from "@/lib/types";

export type ActionState = { error?: string; success?: string };

function cleanText(value: FormDataEntryValue | null, max = 100) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function validAmount(amount: number, allowZero = false) {
  return Number.isFinite(amount) && (allowZero ? amount >= 0 : amount > 0) && amount < 1_000_000_000;
}

type MemberInput = { id: string | null; nome: string };

function parseMembers(value: FormDataEntryValue | null): MemberInput[] {
  if (typeof value !== "string") return [];
  try {
    const parsed = JSON.parse(value) as unknown;
    if (!Array.isArray(parsed)) return [];
    const unique = new Set<string>();
    const members: MemberInput[] = [];

    for (const item of parsed) {
      const rawName = typeof item === "string"
        ? item
        : item && typeof item === "object" && "nome" in item
          ? String(item.nome)
          : "";
      const nome = rawName.trim().slice(0, 100);
      if (!nome || unique.has(nome.toLocaleLowerCase("pt-BR"))) continue;
      unique.add(nome.toLocaleLowerCase("pt-BR"));
      const rawId = item && typeof item === "object" && "id" in item ? String(item.id) : "";
      members.push({
        id: /^[0-9a-f-]{36}$/i.test(rawId) ? rawId : null,
        nome,
      });
    }
    return members;
  } catch {
    return [];
  }
}

function parseRate(value: FormDataEntryValue | string | null) {
  return parseDecimalInput(value);
}

async function reserveYieldPayload(values: {
  institution: string;
  product?: string;
  yieldType?: string;
  yieldRate?: FormDataEntryValue | string | null;
}) {
  const institution = values.institution.trim().slice(0, 100) || "Brasil";
  const product = values.product?.trim().slice(0, 180) || null;
  const yieldType: YieldType = values.yieldType && isYieldType(values.yieldType) ? values.yieldType : "sem_rendimento";
  const yieldRate = yieldType === "sem_rendimento" ? 0 : parseRate(values.yieldRate ?? null);
  const validYield = Number.isFinite(yieldRate) && yieldRate >= 0 && yieldRate <= 10000;

  if (!institution || !validYield || (yieldType !== "sem_rendimento" && yieldRate <= 0)) return null;
  const cdiReference = yieldType === "percentual_cdi" ? await getCurrentCdiReference() : null;
  return {
    instituicao: institution,
    local_aplicacao: product,
    tipo_rendimento: yieldType,
    taxa_rendimento: yieldRate,
    ...(yieldType !== "percentual_cdi" || cdiReference ? { taxa_cdi_anual: cdiReference?.annualRate ?? null } : {}),
  };
}

function revalidateFinance() {
  revalidatePath("/dashboard");
  revalidatePath("/contas");
  revalidatePath("/projecao");
  revalidatePath("/relatorios");
}

export async function addFinancialItem(_state: ActionState, formData: FormData): Promise<ActionState> {
  const { user } = await requireAuthorizedUser();
  const supabase = await createClient();
  const type = cleanText(formData.get("type"));
  const name = cleanText(formData.get("name"));
  const category = cleanText(formData.get("category")) || "Outros";
  const amount = parseMoneyInput(formData.get("amount"));
  const month = cleanText(formData.get("month")) || monthKey();
  const requestedDate = cleanText(formData.get("date"));
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const dataLancamento = /^\d{4}-\d{2}-\d{2}$/.test(requestedDate)
    ? requestedDate
    : month.slice(0, 7) === todayKey.slice(0, 7)
      ? todayKey
      : `${month.slice(0, 7)}-01`;
  const memberName = cleanText(formData.get("nome_integrante")) || null;

  if (type === "reserve") {
    if (!name || !validAmount(amount, true)) return { error: "Informe um nome e um valor válido (pode ser R$ 0,00)." };
  } else {
    if (!name || !validAmount(amount)) return { error: "Informe um nome e um valor válido." };
  }

  let result;

  if (type === "recurring") {
    result = await supabase.from("despesas_recorrentes").insert({
      user_id: user.id,
      nome: name,
      valor_mensal: amount,
      categoria: category,
      dia_vencimento: Number(formData.get("dueDay")) || null,
      inicio_em: `${month.slice(0, 7)}-01`,
    });
  } else if (type === "installment") {
    const endMonth = cleanText(formData.get("endMonth"));
    if (!endMonth) return { error: "Informe o último mês da parcela." };
    result = await supabase.from("despesas_parceladas").insert({
      user_id: user.id,
      nome: name,
      valor_mensal: amount,
      categoria: category,
      dia_vencimento: Number(formData.get("dueDay")) || null,
      mes_inicio: `${month.slice(0, 7)}-01`,
      mes_fim: `${endMonth.slice(0, 7)}-01`,
    });
  } else if (type === "income") {
    result = await supabase.from("receitas").insert({
      user_id: user.id,
      nome: name,
      valor: amount,
      mes_referencia: `${month.slice(0, 7)}-01`,
      data_lancamento: dataLancamento,
      nome_integrante: memberName,
    });
  } else if (type === "reserve") {
    const reserve = await reserveYieldPayload({
      institution: cleanText(formData.get("institution")),
      product: cleanText(formData.get("product"), 180),
      yieldType: cleanText(formData.get("yieldType")),
      yieldRate: formData.get("yieldRate"),
    });
    if (!reserve) return { error: "Informe o país/equipe e revise os dados de rendimento." };
    result = await supabase.from("reservas").insert({ user_id: user.id, nome: name, valor: amount, ...reserve });
  } else {
    result = await supabase.from("gastos_avulsos").insert({
      user_id: user.id,
      nome: name,
      valor: amount,
      categoria: category,
      mes_referencia: `${month.slice(0, 7)}-01`,
      data_lancamento: dataLancamento,
      nome_integrante: memberName,
    });
  }

  if (result.error) return { error: "Não foi possível salvar. Tente novamente." };
  revalidateFinance();
  return { success: "Item adicionado." };
}

export async function updateReserve(_state: ActionState, formData: FormData): Promise<ActionState> {
  const { user } = await requireAuthorizedUser();
  const supabase = await createClient();
  const id = cleanText(formData.get("id"));
  const name = cleanText(formData.get("name"));
  const amount = parseDecimalInput(formData.get("amount"));
  const reserve = await reserveYieldPayload({
    institution: cleanText(formData.get("institution")),
    product: cleanText(formData.get("product"), 180),
    yieldType: cleanText(formData.get("yieldType")),
    yieldRate: formData.get("yieldRate"),
  });

  if (!id || !name || !validAmount(amount, true) || !reserve) return { error: "Revise o nome, valor, país/equipe e rendimento." };

  const { error } = await supabase
    .from("reservas")
    .update({ nome: name, valor: amount, ...reserve })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: "Não foi possível atualizar este saldo." };
  revalidateFinance();
  return { success: "Saldo da equipe atualizado." };
}

export async function updateEquipeMissao(_state: ActionState, formData: FormData): Promise<ActionState> {
  const { user } = await requireAuthorizedUser();
  const supabase = await createClient();

  const nomeEquipe = cleanText(formData.get("nome_equipe")) || "Minha Equipe";
  const paisDestino = cleanText(formData.get("pais_destino")) || "";
  const diariaPorPessoa = parseMoneyInput(formData.get("diaria_por_pessoa"));
  const diasEstadia = Number(formData.get("dias_estadia"));
  const moedaEstadia = (cleanText(formData.get("moeda_estadia")) || "BRL").toUpperCase();
  const dataChegada = cleanText(formData.get("data_chegada")) || null;
  const passagemVoltaPorPessoa = parseMoneyInput(formData.get("passagem_volta_por_pessoa"));
  const dataLimitePassagemVolta = cleanText(formData.get("data_limite_passagem_volta")) || null;
  const passagemVoltaPaga = formData.get("passagem_volta_paga") === "true";

  const members = parseMembers(formData.get("integrantes"));

  if (!nomeEquipe || !paisDestino || !validAmount(diariaPorPessoa, true) || !Number.isInteger(diasEstadia) || diasEstadia <= 0 ||
    !/^[A-Z]{3}$/.test(moedaEstadia) || !validAmount(passagemVoltaPorPessoa, true) || members.length === 0) {
    return { error: "Revise os dados da equipe, os valores e os integrantes." };
  }

  const numIntegrantes = members.length;
  const valorEstadiaTotal = diariaPorPessoa * diasEstadia * numIntegrantes;
  const valorPassagemVoltaTotal = passagemVoltaPorPessoa * numIntegrantes;

  const { data: currentMembers, error: currentMembersError } = await supabase
    .from("integrantes_equipe")
    .select("id")
    .eq("user_id", user.id);
  if (currentMembersError) return { error: "Não foi possível verificar os integrantes atuais." };

  const currentIds = new Set((currentMembers ?? []).map((member) => member.id));
  const submittedIds = new Set(members.flatMap((member) => member.id && currentIds.has(member.id) ? [member.id] : []));
  const removedIds = [...currentIds].filter((id) => !submittedIds.has(id));

  if (removedIds.length > 0) {
    const { data: protectedGoals, error: goalsError } = await supabase
      .from("metas_integrantes")
      .select("integrante_id")
      .eq("user_id", user.id)
      .in("integrante_id", removedIds)
      .limit(1);
    if (!goalsError && protectedGoals && protectedGoals.length > 0) {
      return { error: "Remova primeiro as metas financeiras do integrante que deseja excluir." };
    }
  }

  const existingMembers = members.filter((member): member is MemberInput & { id: string } => Boolean(member.id && currentIds.has(member.id)));
  const newMembers = members.filter((member) => !member.id || !currentIds.has(member.id));

  for (const member of existingMembers) {
    const { error: memberError } = await supabase
      .from("integrantes_equipe")
      .update({ nome: member.nome })
      .eq("id", member.id)
      .eq("user_id", user.id);
    if (memberError) return { error: "Não foi possível atualizar os integrantes." };
  }

  if (newMembers.length > 0) {
    const { error: insertError } = await supabase.from("integrantes_equipe").insert(
      newMembers.map((member) => ({ user_id: user.id, nome: member.nome })),
    );
    if (insertError) return { error: "Não foi possível adicionar os novos integrantes." };
  }

  if (removedIds.length > 0) {
    const { error: deleteError } = await supabase
      .from("integrantes_equipe")
      .delete()
      .eq("user_id", user.id)
      .in("id", removedIds);
    if (deleteError) return { error: "Não foi possível remover um integrante. Verifique se ele possui metas." };
  }

  const { error } = await supabase.from("equipe_missao").upsert({
    user_id: user.id,
    nome_equipe: nomeEquipe,
    pais_destino: paisDestino,
    diaria_por_pessoa: diariaPorPessoa,
    valor_estadia: valorEstadiaTotal,
    dias_estadia: diasEstadia,
    data_chegada: dataChegada,
    moeda_estadia: moedaEstadia,
    passagem_volta_por_pessoa: passagemVoltaPorPessoa,
    valor_passagem_volta: valorPassagemVoltaTotal,
    data_limite_passagem_volta: dataLimitePassagemVolta,
    passagem_volta_paga: passagemVoltaPaga,
    updated_at: new Date().toISOString(),
  });

  if (error) return { error: "Não foi possível atualizar os dados da missão." };

  revalidateFinance();
  revalidatePath("/configuracoes");
  return { success: "Dados e metas da missão atualizados com sucesso!" };
}

export async function togglePayment(formData: FormData): Promise<ActionState> {
  const { user } = await requireAuthorizedUser();
  const supabase = await createClient();
  const expenseId = cleanText(formData.get("expenseId"));
  const expenseType = cleanText(formData.get("expenseType"));
  const referenceMonth = cleanText(formData.get("referenceMonth")) || monthKey();
  const paid = formData.get("paid") === "true";
  const table = expenseType === "recorrente" ? "despesas_recorrentes" : expenseType === "parcelada" ? "despesas_parceladas" : "gastos_avulsos";

  const { data: owned } = await supabase.from(table).select("id").eq("id", expenseId).eq("user_id", user.id).maybeSingle();
  if (!owned) return { error: "Esta conta não foi encontrada ou não pertence ao seu perfil." };

  const { error } = await supabase.from("pagamentos").upsert(
    {
      user_id: user.id,
      tipo_despesa: expenseType,
      despesa_id: expenseId,
      mes_referencia: `${referenceMonth.slice(0, 7)}-01`,
      pago: paid,
      pago_em: paid ? new Date().toISOString() : null,
    },
    { onConflict: "user_id,tipo_despesa,despesa_id,mes_referencia" },
  );
  if (error) return { error: "Não foi possível atualizar o pagamento." };
  revalidatePath("/dashboard");
  revalidatePath("/contas");
  return { success: paid ? "Conta marcada como paga." : "Conta voltou para pendente." };
}

export async function deleteFinancialItem(formData: FormData): Promise<ActionState> {
  const { user } = await requireAuthorizedUser();
  const supabase = await createClient();
  const id = cleanText(formData.get("id"));
  const type = cleanText(formData.get("type"));
  const table = {
    recurring: "despesas_recorrentes",
    installment: "despesas_parceladas",
    oneOff: "gastos_avulsos",
    income: "receitas",
    reserve: "reservas",
  }[type];
  if (!table || !id) return { error: "Item inválido." };
  const { error } = await supabase.from(table).delete().eq("id", id).eq("user_id", user.id);
  if (error) return { error: "Não foi possível excluir este item." };
  revalidateFinance();
  return { success: "Item excluído." };
}

export async function completeOnboarding(_state: ActionState, formData: FormData): Promise<ActionState> {
  const { user, name } = await requireAuthorizedUser({ allowIncomplete: true });
  const supabase = await createClient();

  const { data: currentProfile, error: currentProfileError } = await supabase
    .from("perfis")
    .select("onboarding_concluido")
    .eq("user_id", user.id)
    .maybeSingle();
  if (currentProfileError) return { error: "Não foi possível verificar seu perfil. Tente novamente." };
  if (currentProfile?.onboarding_concluido) redirect("/dashboard");

  const nomeEquipe = cleanText(formData.get("nome_equipe")) || "Minha Equipe";
  const paisDestino = cleanText(formData.get("pais_destino")) || "Brasil";
  const diariaPorPessoa = Number(formData.get("diaria_por_pessoa")) || 0;
  const diasEstadia = Math.max(1, Number(formData.get("dias_estadia")) || 1);
  const moedaEstadia = cleanText(formData.get("moeda_estadia")) || "BRL";
  const dataChegada = cleanText(formData.get("data_chegada")) || null;
  const passagemVoltaPorPessoa = Number(formData.get("passagem_volta_por_pessoa")) || 0;
  const dataLimitePassagemVolta = cleanText(formData.get("data_limite_passagem_volta")) || null;
  const passagemVoltaPaga = formData.get("passagem_volta_paga") === "true";

  let integrantesNames = parseMembers(formData.get("integrantes")).map((member) => member.nome);

  if (integrantesNames.length === 0) {
    integrantesNames = ["Integrante 1"];
  }

  const numIntegrantes = Math.max(1, integrantesNames.length);
  const valorEstadiaTotal = diariaPorPessoa * diasEstadia * numIntegrantes;
  const valorPassagemVoltaTotal = passagemVoltaPorPessoa * numIntegrantes;

  let gastosRows: Array<{ name: string; amount: string; category: string }> = [];
  try {
    const raw = formData.get("gastos");
    if (typeof raw === "string") gastosRows = JSON.parse(raw);
  } catch {}

  // 1. Salvar Equipe de Missão
  await supabase.from("equipe_missao").upsert({
    user_id: user.id,
    nome_equipe: nomeEquipe,
    pais_destino: paisDestino,
    diaria_por_pessoa: diariaPorPessoa,
    valor_estadia: valorEstadiaTotal,
    dias_estadia: diasEstadia,
    data_chegada: dataChegada,
    moeda_estadia: moedaEstadia,
    passagem_volta_por_pessoa: passagemVoltaPorPessoa,
    valor_passagem_volta: valorPassagemVoltaTotal,
    data_limite_passagem_volta: dataLimitePassagemVolta,
    passagem_volta_paga: passagemVoltaPaga,
    updated_at: new Date().toISOString(),
  });

  // 2. Salvar Integrantes da Equipe
  if (integrantesNames.length > 0) {
    const memberRows = integrantesNames.map((n) => ({
      user_id: user.id,
      nome: n.trim(),
    }));
    await supabase.from("integrantes_equipe").insert(memberRows);
  }

  // 3. Salvar Reserva Inicial do Projeto da Equipe
  await supabase.from("reservas").insert({
    user_id: user.id,
    nome: `Fundo ${nomeEquipe}`,
    valor: 0,
    instituicao: paisDestino,
    local_aplicacao: `Estadia ${diasEstadia} dias (${moedaEstadia} ${diariaPorPessoa}/dia)`,
    tipo_rendimento: "sem_rendimento",
    taxa_rendimento: 0,
  });

  // 4. Salvar Gastos de Viagem
  if (gastosRows.length > 0) {
    const oneOffPayloads = gastosRows
      .filter((g) => g.name.trim() && Number(g.amount) >= 0)
      .map((g) => ({
        user_id: user.id,
        nome: g.name.trim(),
        valor: Number(g.amount),
        categoria: g.category || "Outros",
        mes_referencia: monthKey(),
        data_lancamento: new Date().toISOString().slice(0, 10),
      }));

    if (oneOffPayloads.length > 0) {
      await supabase.from("gastos_avulsos").insert(oneOffPayloads);
    }
  }

  // 5. Finalizar Perfil
  await supabase.from("perfis").upsert(
    { user_id: user.id, nome: name, onboarding_concluido: false },
    { onConflict: "user_id", ignoreDuplicates: true },
  );

  const { data: completedProfile, error } = await supabase
    .from("perfis")
    .update({ onboarding_concluido: true })
    .eq("user_id", user.id)
    .select("user_id")
    .single();

  if (error || !completedProfile) return { error: "Dados salvos, mas não foi possível finalizar. Tente novamente." };
  redirect("/dashboard");
}

export async function updateUserLanguage(formData: FormData): Promise<ActionState> {
  const { user } = await requireAuthorizedUser();
  const supabase = await createClient();
  const idioma = cleanText(formData.get("idioma")) || "pt";

  const { error } = await supabase
    .from("perfis")
    .update({ idioma })
    .eq("user_id", user.id);

  if (error) return { error: "Não foi possível salvar a preferência de idioma." };
  revalidateFinance();
  return { success: "Idioma atualizado com sucesso!" };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
