import { createClient } from "@/lib/supabase/server";
import { getCurrentCdiReference } from "@/lib/cdi";
import { monthKey, monthLabel, toNumber } from "@/lib/utils";
import { monthlyYieldRate } from "@/lib/yield";
import type {
  ChecklistItem,
  DespesaParcelada,
  DespesaRecorrente,
  FinancialSnapshot,
  GastoAvulso,
  Pagamento,
  ProjectionPoint,
  Receita,
  Reserva,
} from "@/lib/types";

function addMonths(month: string, count: number) {
  const [year, value] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, value - 1 + count, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-01`;
}

function sameMonth(a: string, b: string) {
  return a.slice(0, 7) === b.slice(0, 7);
}

function installmentActive(item: DespesaParcelada, month: string) {
  return item.mes_inicio.slice(0, 7) <= month.slice(0, 7) && item.mes_fim.slice(0, 7) >= month.slice(0, 7);
}

function recurringActive(item: DespesaRecorrente, month: string) {
  return item.ativa && item.inicio_em.slice(0, 7) <= month.slice(0, 7);
}

export async function getFinancialSnapshot(userId: string, selectedMonth = monthKey()): Promise<FinancialSnapshot> {
  const supabase = await createClient();
  const [reservesResult, recurringResult, installmentsResult, oneOffsResult, incomesResult, paymentsResult, cdiReference] = await Promise.all([
    supabase.from("reservas").select("id,nome,valor,local_aplicacao,instituicao,tipo_rendimento,taxa_rendimento,taxa_cdi_anual").eq("user_id", userId).order("created_at"),
    supabase.from("despesas_recorrentes").select("id,nome,valor_mensal,categoria,dia_vencimento,ativa,inicio_em").eq("user_id", userId).order("created_at"),
    supabase.from("despesas_parceladas").select("id,nome,valor_mensal,categoria,dia_vencimento,mes_inicio,mes_fim").eq("user_id", userId).order("mes_fim"),
    supabase.from("gastos_avulsos").select("id,nome,valor,categoria,mes_referencia,data_lancamento").eq("user_id", userId).order("created_at"),
    supabase.from("receitas").select("id,nome,valor,mes_referencia,data_lancamento").eq("user_id", userId).order("created_at"),
    supabase.from("pagamentos").select("id,tipo_despesa,despesa_id,mes_referencia,pago").eq("user_id", userId),
    getCurrentCdiReference(),
  ]);

  const firstError = [reservesResult, recurringResult, installmentsResult, oneOffsResult, incomesResult, paymentsResult].find((result) => result.error)?.error;
  if (firstError) throw new Error(firstError.message);

  const reserves = (reservesResult.data ?? []) as Reserva[];
  const recurring = (recurringResult.data ?? []) as DespesaRecorrente[];
  const installments = (installmentsResult.data ?? []) as DespesaParcelada[];
  const oneOffs = (oneOffsResult.data ?? []) as GastoAvulso[];
  const incomes = (incomesResult.data ?? []) as Receita[];
  const payments = (paymentsResult.data ?? []) as Pagamento[];

  const paymentMap = new Map(
    payments.filter((payment) => sameMonth(payment.mes_referencia, selectedMonth)).map((payment) => [`${payment.tipo_despesa}:${payment.despesa_id}`, payment.pago]),
  );

  const checklist: ChecklistItem[] = [
    ...recurring.filter((item) => recurringActive(item, selectedMonth)).map((item) => ({
      id: item.id,
      type: "recorrente" as const,
      name: item.nome,
      category: item.categoria,
      amount: toNumber(item.valor_mensal),
      dueDay: item.dia_vencimento,
      paid: paymentMap.get(`recorrente:${item.id}`) ?? false,
    })),
    ...installments.filter((item) => installmentActive(item, selectedMonth)).map((item) => ({
      id: item.id,
      type: "parcelada" as const,
      name: item.nome,
      category: item.categoria,
      amount: toNumber(item.valor_mensal),
      dueDay: item.dia_vencimento,
      paid: paymentMap.get(`parcelada:${item.id}`) ?? false,
    })),
    ...oneOffs.filter((item) => sameMonth(item.mes_referencia, selectedMonth)).map((item) => ({
      id: item.id,
      type: "avulsa" as const,
      name: item.nome,
      category: item.categoria,
      amount: toNumber(item.valor),
      dueDay: null,
      paid: paymentMap.get(`avulsa:${item.id}`) ?? false,
    })),
  ].sort((a, b) => Number(a.paid) - Number(b.paid) || (a.dueDay ?? 99) - (b.dueDay ?? 99));

  const totalAvailable = reserves.reduce((total, item) => total + toNumber(item.valor), 0);
  const monthlyIncome = incomes.filter((item) => sameMonth(item.mes_referencia, selectedMonth)).reduce((total, item) => total + toNumber(item.valor), 0);
  const monthlyExpenses = checklist.reduce((total, item) => total + item.amount, 0);
  const paidAmount = checklist.filter((item) => item.paid).reduce((total, item) => total + item.amount, 0);
  const remainingAmount = monthlyExpenses - paidAmount;

  let runningBalance = totalAvailable;
  const reserveBalances = reserves.map((reserve) => toNumber(reserve.valor));
  const projection: ProjectionPoint[] = Array.from({ length: 12 }, (_, index) => {
    const month = addMonths(selectedMonth, index);
    const monthIncome = incomes.filter((item) => sameMonth(item.mes_referencia, month)).reduce((sum, item) => sum + toNumber(item.valor), 0);
    const recurringExpenses = recurring.filter((item) => recurringActive(item, month)).reduce((sum, item) => sum + toNumber(item.valor_mensal), 0);
    const installmentExpenses = installments.filter((item) => installmentActive(item, month)).reduce((sum, item) => sum + toNumber(item.valor_mensal), 0);
    const oneOffExpenses = oneOffs.filter((item) => sameMonth(item.mes_referencia, month)).reduce((sum, item) => sum + toNumber(item.valor), 0);
    const expenses = recurringExpenses + installmentExpenses + oneOffExpenses;
    const yieldIncome = reserves.reduce((sum, reserve, reserveIndex) => {
      const earned = reserveBalances[reserveIndex] * monthlyYieldRate(reserve, cdiReference?.annualRate);
      reserveBalances[reserveIndex] += earned;
      return sum + earned;
    }, 0);
    runningBalance += monthIncome + yieldIncome - expenses;
    return { month, label: monthLabel(month, true).replace(".", ""), income: monthIncome, yield: yieldIncome, expenses, balance: runningBalance };
  });
  const monthlyYield = projection[0]?.yield ?? 0;

  return {
    currentMonth: selectedMonth,
    reserves,
    recurring,
    installments,
    oneOffs,
    incomes,
    payments,
    checklist,
    projection,
    totalAvailable,
    monthlyIncome,
    monthlyExpenses,
    paidAmount,
    remainingAmount,
    monthlyYield,
    cdiAnnualRate: cdiReference?.annualRate ?? null,
    projectedBalance: totalAvailable + monthlyIncome + monthlyYield - monthlyExpenses,
  };
}
