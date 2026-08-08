"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, AlertTriangle, Calculator, Plus, Plane, Receipt, Trash2, Users, Wallet } from "lucide-react";
import { completeOnboarding } from "@/app/actions";
import { CountrySelectPicker } from "@/components/finance/country-select-picker";
import { CurrencySelectPicker } from "@/components/currency/currency-select-picker";
import { supportedCurrencies, estimateInBrl } from "@/lib/currency";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toaster";
import { BrandMark } from "@/components/brand/brand-mark";
import { SignOutButton } from "@/components/layout/sign-out-button";
import { cn } from "@/lib/utils";

type ExpenseRow = {
  id: string;
  name: string;
  amount: string;
  category: string;
};

const steps = [
  {
    key: "team" as const,
    label: "Equipe",
    title: "Nome da equipe e área de missão",
    copy: "Informe o nome da sua equipe, o país de atuação e cadastre os integrantes da missão.",
    icon: Users,
  },
  {
    key: "stay" as const,
    label: "Estadia & Volta",
    title: "Valor da estadia, dias e passagem de volta",
    copy: "Defina a diária por pessoa, o tempo de permanência e o valor/data limite da passagem de retorno ao Brasil.",
    icon: Plane,
  },
  {
    key: "expenses" as const,
    label: "Gastos da Missão",
    title: "Quais gastos a equipe quer registrar?",
    copy: "Despesas iniciais de viagem como alimentação, transporte, combustível ou imprevistos.",
    icon: Receipt,
  },
];

export function OnboardingFlow({ firstName }: { firstName: string }) {
  const [step, setStep] = useState(0);
  const [state, formAction, pending] = useActionState(completeOnboarding, {});
  const lastStateRef = useRef(state);
  const { toast } = useToast();

  // Passo 1: Equipe & Integrantes
  const [teamName, setTeamName] = useState("Equipe Granada");
  const [countryDest, setCountryDest] = useState("Granada");
  const [memberNames, setMemberNames] = useState<string[]>(["", ""]);

  // Passo 2: Estadia, Duração & Passagem de Volta na Moeda Local do País de Missão
  const [dailyCostPerPerson, setDailyCostPerPerson] = useState("30");
  const [stayDays, setStayDays] = useState("120");
  const [budgetCurrency, setBudgetCurrency] = useState("XCD");

  const [arrivalDate, setArrivalDate] = useState(() => {
    return new Date().toISOString().slice(0, 10);
  });

  const [returnTicketCostPerPersonLocal, setReturnTicketCostPerPersonLocal] = useState("2415");
  const [returnTicketPaid, setReturnTicketPaid] = useState(false);

  // Data limite de retorno calculada automaticamente (Data Chegada + Dias da Missão)
  const computedReturnLimitDate = useMemo(() => {
    if (!arrivalDate) return "";
    const days = Math.max(1, Number(stayDays) || 1);
    const date = new Date(arrivalDate);
    if (Number.isNaN(date.getTime())) return "";
    date.setDate(date.getDate() + days);
    return date.toISOString().slice(0, 10);
  }, [arrivalDate, stayDays]);

  // Passo 3: Gastos da Missão
  const [expenses, setExpenses] = useState<ExpenseRow[]>([
    { id: crypto.randomUUID(), name: "Alimentação da Equipe", amount: "0", category: "Alimentação" },
    { id: crypto.randomUUID(), name: "Transporte Local", amount: "0", category: "Transporte" },
  ]);

  const current = steps[step];

  useEffect(() => {
    if (lastStateRef.current === state) return;
    lastStateRef.current = state;
    if (state.error) {
      toast({ title: "Configuração não concluída", description: state.error, variant: "error", duration: 6000 });
    }
  }, [state, toast]);

  // Integrantes válidos (com nome preenchido)
  const validMemberCount = useMemo(() => {
    return memberNames.filter((n) => n.trim().length > 0).length || 1;
  }, [memberNames]);

  // Subtotal Estadia por Pessoa na Moeda Local
  const stayCostPerPersonLocal = useMemo(() => {
    const daily = Number(dailyCostPerPerson) || 0;
    const days = Math.max(1, Number(stayDays) || 1);
    return daily * days;
  }, [dailyCostPerPerson, stayDays]);

  // Subtotal Estadia por Pessoa Convertido para Reais (R$)
  const stayCostPerPersonBrl = useMemo(() => {
    return estimateInBrl(stayCostPerPersonLocal, budgetCurrency);
  }, [stayCostPerPersonLocal, budgetCurrency]);

  // Subtotal Passagem por Pessoa na Moeda Local
  const returnTicketPerPersonLocal = useMemo(() => {
    if (returnTicketPaid) return 0;
    return Number(returnTicketCostPerPersonLocal) || 0;
  }, [returnTicketCostPerPersonLocal, returnTicketPaid]);

  // Subtotal Passagem por Pessoa Convertido para Reais (R$)
  const returnTicketPerPersonBrl = useMemo(() => {
    if (returnTicketPaid) return 0;
    return estimateInBrl(returnTicketPerPersonLocal, budgetCurrency);
  }, [returnTicketPerPersonLocal, returnTicketPaid, budgetCurrency]);

  // META FINAL POR INTEGRANTE NA MOEDA LOCAL DO PAÍS DE MISSÃO
  const goalPerMemberLocal = useMemo(() => {
    return stayCostPerPersonLocal + returnTicketPerPersonLocal;
  }, [stayCostPerPersonLocal, returnTicketPerPersonLocal]);

  // META FINAL POR INTEGRANTE EM REAIS (R$)
  const goalPerMemberBrl = useMemo(() => {
    return stayCostPerPersonBrl + returnTicketPerPersonBrl;
  }, [stayCostPerPersonBrl, returnTicketPerPersonBrl]);

  // TOTAL DA EQUIPE EM REAIS (R$)
  const totalTeamBudgetBrl = useMemo(() => {
    return goalPerMemberBrl * validMemberCount;
  }, [goalPerMemberBrl, validMemberCount]);

  // TOTAL DA EQUIPE NA MOEDA LOCAL
  const totalTeamBudgetLocal = useMemo(() => {
    return goalPerMemberLocal * validMemberCount;
  }, [goalPerMemberLocal, validMemberCount]);

  const canAdvance = useMemo(() => {
    if (step === 0) {
      return Boolean(teamName.trim() && countryDest.trim());
    }
    if (step === 1) {
      return Number(stayDays) > 0 && Number(dailyCostPerPerson) >= 0;
    }
    return true;
  }, [step, teamName, countryDest, stayDays, dailyCostPerPerson]);

  function addMember() {
    setMemberNames((prev) => [...prev, ""]);
  }

  function updateMember(index: number, val: string) {
    setMemberNames((prev) => {
      const copy = [...prev];
      copy[index] = val;
      return copy;
    });
  }

  function removeMember(index: number) {
    setMemberNames((prev) => prev.filter((_, i) => i !== index));
  }

  function addExpense() {
    setExpenses((prev) => [
      ...prev,
      { id: crypto.randomUUID(), name: "", amount: "0", category: "Outros" },
    ]);
  }

  function updateExpense(id: string, field: keyof ExpenseRow, val: string) {
    setExpenses((prev) => prev.map((e) => (e.id === id ? { ...e, [field]: val } : e)));
  }

  function removeExpense(id: string) {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  }

  const activeSymbol = useMemo(() => {
    return supportedCurrencies.find((c) => c.code === budgetCurrency)?.symbol || "$";
  }, [budgetCurrency]);

  return (
    <form action={formAction} className="grid min-h-screen lg:grid-cols-[360px_1fr]">
      <aside className="border-b border-border bg-card p-6 lg:sticky lg:top-0 lg:h-screen lg:self-start lg:overflow-y-auto lg:border-b-0 lg:border-r lg:p-10">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 font-bold cursor-pointer"><BrandMark priority />Fechou!</Link>
          <SignOutButton />
        </div>
        <div className="mt-8 lg:mt-20">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Configuração Inicial da Missão</p>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight">Olá, {firstName}.</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">Estruture o tempo de missão, diárias por pessoa, voo de retorno e metas da equipe.</p>
        </div>
        <ol className="mt-8 grid grid-cols-3 gap-2 lg:grid-cols-1 lg:gap-1">
          {steps.map((item, index) => {
            const Icon = item.icon;
            return (
              <li key={item.key} className={cn("flex items-center gap-3 rounded-xl p-2.5 text-xs transition lg:text-sm cursor-pointer", index === step && "bg-accent text-foreground font-semibold", index < step ? "text-positive" : "text-muted-foreground")} onClick={() => index <= step && setStep(index)}>
                <span className={cn("grid size-7 shrink-0 place-items-center rounded-full border border-border", index === step && "border-primary/30 bg-primary/10 text-primary", index < step && "border-positive/30 bg-positive/10")}>
                  {index < step ? <Check className="size-3.5" /> : <Icon className="size-3.5" />}
                </span>
                <span className="hidden lg:block">{item.label}</span>
              </li>
            );
          })}
        </ol>

        {/* Resumo Dinâmico da Meta Individual na Moeda Local */}
        {goalPerMemberLocal > 0 && (
          <div className="mt-8 rounded-2xl border border-primary/20 bg-primary/5 p-4 text-xs space-y-2">
            <p className="font-semibold text-primary uppercase tracking-wider flex items-center gap-1.5">
              <Calculator className="size-3.5" /> Meta por Integrante ({budgetCurrency})
            </p>
            <div className="text-foreground space-y-1.5">
              <p>
                Estadia ({stayDays} dias): <strong>{budgetCurrency} {stayCostPerPersonLocal.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</strong>
              </p>
              {!returnTicketPaid && (
                <p>
                  Passagem Volta: <strong>{budgetCurrency} {returnTicketPerPersonLocal.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</strong>
                </p>
              )}
            </div>
            <div className="border-t border-primary/20 pt-2 space-y-1">
              <p className="text-base font-bold text-positive">
                {budgetCurrency} {goalPerMemberLocal.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              </p>
              {budgetCurrency !== "BRL" && (
                <p className="text-[11px] font-medium text-muted-foreground">
                  (≈ R$ {goalPerMemberBrl.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} em Reais)
                </p>
              )}
              <p className="text-[11px] text-muted-foreground pt-1">
                Total Equipe ({validMemberCount} pessoas): {budgetCurrency} {totalTeamBudgetLocal.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} (≈ R$ {totalTeamBudgetBrl.toLocaleString("pt-BR", { minimumFractionDigits: 2 })})
              </p>
            </div>
          </div>
        )}
      </aside>

      <main className="flex min-h-[70vh] flex-col p-6 sm:p-10 lg:p-16">
        <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center py-8">
          <span className="text-xs font-semibold text-muted-foreground">SEÇÃO {step + 1} DE {steps.length}</span>
          <h2 className="mt-3 text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">{current.title}</h2>
          <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">{current.copy}</p>

          <div className="mt-8 space-y-6">
            {/* SEÇÃO 1: EQUIPE & ÁREA DE MISSÃO & INTEGRANTES */}
            {step === 0 && (
              <div className="space-y-5 rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label className="font-semibold">Nome da Equipe</Label>
                    <Input value={teamName} onChange={(e) => setTeamName(e.target.value)} placeholder="Ex.: Equipe Granada" />
                  </div>

                  <div className="space-y-2">
                    <Label className="font-semibold">País de atuação / destino</Label>
                    <CountrySelectPicker value={countryDest} onChange={(val) => setCountryDest(val)} />
                  </div>
                </div>

                <div className="border-t border-border pt-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-semibold flex items-center gap-2">
                        <Users className="size-4 text-primary" /> Integrantes da Equipe ({memberNames.length})
                      </h4>
                      <p className="text-xs text-muted-foreground">Cadastre os nomes dos membros que vão para a missão.</p>
                    </div>
                    <Button type="button" variant="outline" size="sm" onClick={addMember} className="gap-1 text-xs cursor-pointer">
                      <Plus className="size-3.5" /> Adicionar Integrante
                    </Button>
                  </div>

                  <div className="space-y-2.5">
                    {memberNames.map((name, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-muted-foreground w-6 text-right">#{idx + 1}</span>
                        <Input
                          placeholder={`Nome do integrante ${idx + 1}`}
                          value={name}
                          onChange={(e) => updateMember(idx, e.target.value)}
                        />
                        {memberNames.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeMember(idx)}
                            className="rounded-md p-2 text-muted-foreground hover:bg-destructive/10 hover:text-negative cursor-pointer transition-colors"
                            aria-label={`Remover integrante ${idx + 1}`}
                          >
                            <Trash2 className="size-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* SEÇÃO 2: VALOR DA ESTADIA (POR PESSOA/DIA), DIAS & PASSAGEM DE VOLTA NA MOEDA LOCAL */}
            {step === 1 && (
              <div className="space-y-6">
                {/* BLOCO ESTADIA POR PESSOA */}
                <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 space-y-4 shadow-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <h3 className="text-sm font-semibold flex items-center gap-2 text-primary">
                      <Wallet className="size-4" /> Orçamento da Estadia (por Pessoa/Dia)
                    </h3>
                    <div className="flex items-center gap-2">
                      <Label className="text-xs text-muted-foreground shrink-0">Moeda da Missão:</Label>
                      <CurrencySelectPicker
                        value={budgetCurrency}
                        onChange={(code) => setBudgetCurrency(code)}
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label>Diária por Pessoa ({budgetCurrency})</Label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground pointer-events-none">
                          {activeSymbol}
                        </span>
                        <Input
                          className="pl-10 tabular"
                          type="number"
                          min="0"
                          step="0.01"
                          value={dailyCostPerPerson}
                          onChange={(e) => setDailyCostPerPerson(e.target.value)}
                          placeholder="Ex: 30"
                        />
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        Ex: {budgetCurrency} 30,00 por dia para cada integrante.
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label>Quantidade de Dias da Missão</Label>
                      <Input
                        type="number"
                        min="1"
                        step="1"
                        value={stayDays}
                        onChange={(e) => setStayDays(e.target.value)}
                        placeholder="Ex: 120"
                      />
                      <p className="text-[11px] text-muted-foreground">Tempo total de permanência no país de destino.</p>
                    </div>
                  </div>

                  {/* Resumo Estadia na Moeda Local E em Reais (R$) */}
                  <div className="rounded-xl bg-accent/40 p-3.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 border border-border/50">
                    <span className="text-muted-foreground">Subtotal Estadia por Integrante ({stayDays} dias):</span>
                    <div className="text-right">
                      <span className="font-bold text-foreground tabular text-sm block">
                        {budgetCurrency} {stayCostPerPersonLocal.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                      </span>
                      {budgetCurrency !== "BRL" && (
                        <span className="text-[11px] font-medium text-primary block mt-0.5">
                          ≈ R$ {stayCostPerPersonBrl.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} em Reais
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* BLOCO PASSAGEM DE VOLTA NA MOEDA LOCAL DO PAÍS */}
                <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold flex items-center gap-2 text-amber-500">
                      <Plane className="size-4" /> Controle de Passagem de Volta ao Brasil (por Pessoa)
                    </h3>
                    <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={returnTicketPaid}
                        onChange={(e) => setReturnTicketPaid(e.target.checked)}
                        className="rounded border-amber-500/50 text-amber-500 focus:ring-amber-500 cursor-pointer"
                      />
                      Já está paga / garantida
                    </label>
                  </div>

                  {!returnTicketPaid && (
                    <div className="space-y-4">
                      <div className="grid gap-4 sm:grid-cols-3">
                        <div className="space-y-2 sm:col-span-1">
                          <Label>Chegada no País</Label>
                          <Input type="date" value={arrivalDate} onChange={(e) => setArrivalDate(e.target.value)} />
                        </div>

                        <div className="space-y-2 sm:col-span-1">
                          <Label className="flex items-center gap-1 text-amber-500">
                            <AlertTriangle className="size-3.5" /> Retorno estimado
                          </Label>
                          <Input type="date" value={computedReturnLimitDate} readOnly className="bg-muted text-muted-foreground cursor-not-allowed" />
                        </div>

                        <div className="space-y-2 sm:col-span-1">
                          <Label>Passagem de Volta ({budgetCurrency})</Label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground pointer-events-none">
                              {activeSymbol}
                            </span>
                            <Input
                              className="pl-10 tabular"
                              type="number"
                              min="0"
                              step="0.01"
                              value={returnTicketCostPerPersonLocal}
                              onChange={(e) => setReturnTicketCostPerPersonLocal(e.target.value)}
                              placeholder="2415"
                            />
                          </div>
                          {budgetCurrency !== "BRL" && (
                            <p className="text-[11px] text-muted-foreground mt-1">
                              ≈ R$ {returnTicketPerPersonBrl.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} em Reais
                            </p>
                          )}
                        </div>
                      </div>

                      <p className="text-xs text-muted-foreground">
                        Data limite de retorno calculada para <strong>{computedReturnLimitDate}</strong> ({stayDays} dias após {arrivalDate}).
                      </p>
                    </div>
                  )}
                </div>

                {/* PAINEL DE META DE ARRECADAÇÃO NA MOEDA LOCAL DO PAÍS DE MISSÃO */}
                <div className="rounded-2xl border border-positive/40 bg-positive/5 p-5 sm:p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wider text-positive">Meta de Arrecadação por Integrante no País</p>
                    <span className="text-xs text-muted-foreground">{validMemberCount} integrante(s) cadastrado(s)</span>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
                    <div>
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span className="text-3xl font-bold text-positive tabular">
                          {budgetCurrency} {goalPerMemberLocal.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                      {budgetCurrency !== "BRL" && (
                        <span className="block text-xs font-semibold text-primary mt-1">
                          (≈ R$ {goalPerMemberBrl.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} em Reais)
                        </span>
                      )}
                      <span className="block text-xs font-medium text-muted-foreground mt-1.5">
                        Estadia: {budgetCurrency} {stayCostPerPersonLocal.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} + Volta: {budgetCurrency} {returnTicketPerPersonLocal.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="text-left sm:text-right shrink-0">
                      <span className="text-xs font-medium text-muted-foreground block">
                        Orçamento Total Equipe ({budgetCurrency}): <strong>{budgetCurrency} {totalTeamBudgetLocal.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</strong>
                      </span>
                      {budgetCurrency !== "BRL" && (
                        <span className="text-[11px] text-muted-foreground block mt-0.5">
                          ≈ R$ {totalTeamBudgetBrl.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} em Reais
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-xs leading-5 text-muted-foreground border-t border-positive/20 pt-2">
                    Calculado somando a estadia ({stayDays} dias × {budgetCurrency} {dailyCostPerPerson} = {budgetCurrency} {stayCostPerPersonLocal.toLocaleString("pt-BR")}) mais a passagem de volta ({budgetCurrency} {returnTicketPerPersonLocal.toLocaleString("pt-BR")}) para cada um dos {validMemberCount} integrante(s).
                  </p>
                </div>
              </div>
            )}

            {/* SEÇÃO 3: GASTOS DA MISSÃO */}
            {step === 2 && (
              <div className="space-y-4">
                {expenses.map((expense, idx) => (
                  <div key={expense.id} className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-3 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Gasto {idx + 1}</span>
                      {expenses.length > 1 && (
                        <button type="button" onClick={() => removeExpense(expense.id)} className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-negative cursor-pointer transition-colors" aria-label={`Remover gasto ${idx + 1}`}>
                          <Trash2 className="size-4" />
                        </button>
                      )}
                    </div>
                    <div className="grid gap-4 sm:grid-cols-3">
                      <div className="space-y-2">
                        <Label>Descrição do Gasto</Label>
                        <Input value={expense.name} onChange={(e) => updateExpense(expense.id, "name", e.target.value)} placeholder="Ex.: Alimentação Diária" />
                      </div>
                      <div className="space-y-2">
                        <Label>Valor Previsto (R$)</Label>
                        <Input type="number" min="0" step="0.01" value={expense.amount} onChange={(e) => updateExpense(expense.id, "amount", e.target.value)} placeholder="0,00" />
                      </div>
                      <div className="space-y-2">
                        <Label>Categoria</Label>
                        <select className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm cursor-pointer" value={expense.category} onChange={(e) => updateExpense(expense.id, "category", e.target.value)}>
                          <option>Alimentação</option>
                          <option>Transporte</option>
                          <option>Moradia</option>
                          <option>Saúde</option>
                          <option>Compras</option>
                          <option>Outros</option>
                        </select>
                      </div>
                    </div>
                  </div>
                ))}

                <Button type="button" variant="outline" className="w-full border-dashed gap-2 cursor-pointer" onClick={addExpense}>
                  <Plus className="size-4" /> Adicionar Outro Gasto
                </Button>
              </div>
            )}
          </div>

          {state.error && <p className="mt-5 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-negative">{state.error}</p>}

          <div className="mt-8 flex items-center justify-between">
            <Button type="button" variant="ghost" onClick={() => setStep((v) => Math.max(0, v - 1))} disabled={step === 0} className="cursor-pointer">
              <ArrowLeft className="size-4" /> Voltar
            </Button>
            {step < steps.length - 1 ? (
              <Button type="button" onClick={() => setStep((v) => v + 1)} disabled={!canAdvance} className="cursor-pointer">
                Continuar <ArrowRight className="size-4" />
              </Button>
            ) : (
              <Button type="submit" disabled={pending || !canAdvance} className="cursor-pointer">
                {pending ? "Configurando Equipe…" : "Concluir Configuração"} <Check className="size-4" />
              </Button>
            )}
          </div>
        </div>
      </main>

      {/* Hidden Fields for Form Submission */}
      <input type="hidden" name="nome_equipe" value={teamName} />
      <input type="hidden" name="pais_destino" value={countryDest} />
      <input type="hidden" name="integrantes" value={JSON.stringify(memberNames.filter((n) => n.trim().length > 0))} />
      <input type="hidden" name="diaria_por_pessoa" value={dailyCostPerPerson} />
      <input type="hidden" name="dias_estadia" value={stayDays} />
      <input type="hidden" name="moeda_estadia" value={budgetCurrency} />
      <input type="hidden" name="data_chegada" value={arrivalDate} />
      <input type="hidden" name="passagem_volta_por_pessoa" value={returnTicketPerPersonBrl} />
      <input type="hidden" name="data_limite_passagem_volta" value={computedReturnLimitDate} />
      <input type="hidden" name="passagem_volta_paga" value={returnTicketPaid ? "true" : "false"} />
      <input type="hidden" name="gastos" value={JSON.stringify(expenses.filter((e) => e.name.trim() && Number(e.amount) >= 0))} />
    </form>
  );
}
