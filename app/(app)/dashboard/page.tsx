import Link from "next/link";
import { ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays, CheckCircle2, ChevronRight, DollarSign, Minus, Plane, Sparkles, Target, TrendingUp, Users, Wallet } from "lucide-react";
import { CurrencySelector } from "@/components/currency/currency-selector";
import { CountryFlagAvatar } from "@/components/finance/country-flag-avatar";
import { EditMissionDialog } from "@/components/finance/edit-mission-dialog";
import { PrivateValue } from "@/components/privacy/money-visibility";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAuthorizedUser } from "@/lib/auth";
import { convertToBRL, formatCurrencyValue } from "@/lib/currency";
import { getExchangeRates } from "@/lib/currency-server";
import { getFinancialSnapshot } from "@/lib/finance";
import { getMemberGoals, summarizeMemberGoals } from "@/lib/member-goals";
import { getEquipeMissao, getIntegrantesEquipe } from "@/lib/team-server";
import { calendarDaysUntil, monthKey, monthLabel } from "@/lib/utils";

function offsetMonth(month: string, offset: number) {
  const [year, value] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, value - 1 + offset, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-01`;
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ mes?: string; moeda?: string }> }) {
  const { user, name } = await requireAuthorizedUser();
  const query = await searchParams;
  const selectedMonth = /^\d{4}-\d{2}$/.test(query.mes ?? "") ? `${query.mes}-01` : monthKey();
  const currency = (query.moeda ?? "BRL").toUpperCase();

  const [snapshot, rates, equipe, integrantes, memberGoals] = await Promise.all([
    getFinancialSnapshot(user.id, selectedMonth),
    getExchangeRates(),
    getEquipeMissao(user.id),
    getIntegrantesEquipe(user.id),
    getMemberGoals(user.id),
  ]);

  const monthParam = (value: string) => value.slice(0, 7);
  const fmt = (amountInBRL: number) => formatCurrencyValue(amountInBRL, currency, rates);

  // Dados da Equipe & Metas Corretas por Integrante
  const teamName = equipe?.nome_equipe || "Minha Equipe";
  const countryDest = equipe?.pais_destino || "Não especificado";
  const memberCount = Math.max(1, integrantes.length);
  const dailyCost = equipe?.diaria_por_pessoa ?? 0;
  const stayDays = equipe?.dias_estadia ?? 0;
  const dailyCostBrl = convertToBRL(dailyCost, equipe?.moeda_estadia || "BRL", rates);
  const stayCostPerPerson = dailyCostBrl * stayDays;
  const returnTicketPerPerson = equipe?.passagem_volta_paga ? 0 : (equipe?.passagem_volta_por_pessoa ?? 0);
  const goalPerMember = stayCostPerPerson + returnTicketPerPerson;
  const totalTeamGoal = goalPerMember * memberCount;
  const memberGoalSummaries = summarizeMemberGoals(integrantes, memberGoals);

  // Porcentagem do Saldo Atual em Relação ao Orçamento Total da Equipe
  const totalAvailableBrl = snapshot.totalAvailable;
  const progressPercent = totalTeamGoal > 0 ? Math.min(100, Math.round((totalAvailableBrl / totalTeamGoal) * 100)) : 0;

  // Cálculo de Dias Restantes para o Pagamento da Passagem de Volta ao Brasil
  let daysToTicketLimit: number | null = null;
  if (equipe?.data_limite_passagem_volta && !equipe.passagem_volta_paga) {
    daysToTicketLimit = calendarDaysUntil(equipe.data_limite_passagem_volta);
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      {/* ALERTA DE PASSAGEM DE VOLTA PARA O BRASIL */}
      {equipe && !equipe.passagem_volta_paga && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-amber-200 sm:flex-row sm:items-center shadow-xs">
          <div className="flex items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-500/20 text-amber-400">
              <Plane className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="font-bold text-amber-400 text-sm">Aviso de Passagem de Volta para o Brasil</p>
                <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30 text-[10px]">Pendente</Badge>
              </div>
              <p className="text-xs text-amber-200/80 mt-0.5">
                {daysToTicketLimit !== null ? (
                  daysToTicketLimit > 0 ? (
                    <>Faltam <strong>{daysToTicketLimit} dia(s)</strong> para a data limite de pagamento ({equipe.data_limite_passagem_volta}).</>
                  ) : (
                    <strong className="text-destructive">Atenção: A data limite de pagamento ({equipe.data_limite_passagem_volta}) já venceu!</strong>
                  )
                ) : (
                  <>Data limite de pagamento da passagem de retorno ao Brasil não configurada.</>
                )}
                {" "}Valor por pessoa: <strong className="text-amber-300"><PrivateValue>{fmt(equipe.passagem_volta_por_pessoa)}</PrivateValue></strong>.
              </p>
            </div>
          </div>
          <Link href="/relatorios" className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-amber-400 hover:underline cursor-pointer">
            Ver relatórios <ChevronRight className="size-3.5" />
          </Link>
        </div>
      )}

      {/* CABEÇALHO DA MISSÃO COM BOTÃO EDITAR VALORES/META */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2">
            <CountryFlagAvatar country={countryDest} className="size-5" />
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">{teamName} · {countryDest}</p>
          </div>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">Olá, {name.split(" ")[0]}.</h1>
          <p className="mt-1 text-sm text-muted-foreground">Acompanhamento dos recursos e metas da equipe de missão.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Botão de Edição dos Dados da Missão */}
          <EditMissionDialog equipe={equipe} integrantes={integrantes} />
          <CurrencySelector currentCurrency={currency} />
          <div className="flex items-center rounded-lg border border-border bg-card p-1">
            <Link href={`/dashboard?mes=${monthParam(offsetMonth(selectedMonth, -1))}${currency !== "BRL" ? `&moeda=${currency}` : ""}`} className="rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer" aria-label="Mês anterior">
              <ArrowLeft className="size-4" />
            </Link>
            <span className="min-w-36 px-3 text-center text-sm font-semibold capitalize">
              <CalendarDays className="mr-2 inline size-4 text-primary" />
              {monthLabel(selectedMonth)}
            </span>
            <Link href={`/dashboard?mes=${monthParam(offsetMonth(selectedMonth, 1))}${currency !== "BRL" ? `&moeda=${currency}` : ""}`} className="rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer" aria-label="Próximo mês">
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* METAS DA EQUIPE & INTEGRANTES */}
      <section className="grid gap-4 lg:grid-cols-3">
        {/* Card Saldo Disponível */}
        <Card className="relative overflow-hidden shadow-xs">
          <div className="absolute inset-x-0 top-0 h-px bg-primary" />
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardDescription>Saldo arrecadado atual</CardDescription>
              <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary">
                <Wallet className="size-4" />
              </span>
            </div>
            <CardTitle className="mt-4 text-3xl font-semibold tabular sm:text-4xl">
              <PrivateValue>{fmt(snapshot.totalAvailable)}</PrivateValue>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Fundos disponíveis para custeio da equipe no país de destino.
            </p>
          </CardContent>
        </Card>

        {/* Card Meta por Integrante */}
        <Card className="relative overflow-hidden border-positive/30 bg-positive/2 shadow-xs">
          <div className="absolute inset-x-0 top-0 h-px bg-positive" />
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardDescription>Meta de Arrecadação por Integrante</CardDescription>
              <span className="grid size-8 place-items-center rounded-lg bg-positive/10 text-positive">
                <Users className="size-4" />
              </span>
            </div>
            <CardTitle className="mt-4 text-3xl font-semibold text-positive tabular sm:text-4xl">
              <PrivateValue>{fmt(goalPerMember)}</PrivateValue>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Para {memberCount} pessoa(s) · Estadia: <PrivateValue>{fmt(stayCostPerPerson)}</PrivateValue> ({stayDays} dias a <PrivateValue>{fmt(dailyCostBrl)}</PrivateValue>/dia)
            </p>
          </CardContent>
        </Card>

        {/* Card Status da Passagem de Volta */}
        <Card className="relative overflow-hidden shadow-xs">
          <div className="absolute inset-x-0 top-0 h-px bg-amber-500" />
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardDescription>Passagem de Volta para o Brasil</CardDescription>
              <span className="grid size-8 place-items-center rounded-lg bg-amber-500/10 text-amber-500">
                <Plane className="size-4" />
              </span>
            </div>
            <CardTitle className="mt-4 text-2xl font-semibold tabular">
              {equipe?.passagem_volta_paga ? (
                <span className="flex items-center gap-2 text-positive text-xl">
                  <CheckCircle2 className="size-5" /> Garantida / Paga
                </span>
              ) : (
                <PrivateValue>{fmt(equipe?.passagem_volta_por_pessoa || 0)}</PrivateValue>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              {equipe?.passagem_volta_paga ? (
                "Passagens da equipe já estão quitadas."
              ) : (
                `Data de retorno: ${equipe?.data_limite_passagem_volta || "Não informada"}`
              )}
            </p>
          </CardContent>
        </Card>
      </section>

      {/* SEÇÃO DE ARRECADAÇÃO X ORÇAMENTO DA EQUIPE */}
      <section className="grid gap-6 xl:grid-cols-[1.35fr_.85fr]">
        {/* Painel de Progresso do Orçamento da Missão */}
        <Card className="shadow-xs">
          <CardHeader className="flex-row items-start justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="size-4 text-primary" /> Progresso do Orçamento da Missão
              </CardTitle>
              <CardDescription className="mt-1">
                Saldo arrecadado x Orçamento total estimado da equipe
              </CardDescription>
            </div>
            <Badge className="border-primary/30 bg-primary/10 text-primary font-semibold">
              {progressPercent}% Arrecadado
            </Badge>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Barra de Progresso Visual */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-muted-foreground">Saldo Atual: <span className="text-foreground"><PrivateValue>{fmt(snapshot.totalAvailable)}</PrivateValue></span></span>
                <span className="text-muted-foreground">Orçamento Total ({memberCount} pessoas): <span className="text-foreground"><PrivateValue>{fmt(totalTeamGoal)}</PrivateValue></span></span>
              </div>
              <div className="h-3.5 w-full overflow-hidden rounded-full bg-accent/60 p-0.5 border border-border/60">
                <div
                  className="h-full rounded-full bg-linear-to-r from-primary to-positive transition-[width] duration-500"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {/* Resumo de Entradas x Gastos do Mês */}
            <div className="grid gap-4 sm:grid-cols-2 pt-2 border-t border-border/50">
              <div className="rounded-xl border border-positive/20 bg-positive/5 p-4 space-y-1">
                <p className="text-xs text-muted-foreground flex items-center gap-1.5 font-medium text-positive">
                  <DollarSign className="size-3.5" /> Entradas / Doações no Mês
                </p>
                <p className="text-2xl font-bold text-positive tabular">
                  <PrivateValue>{fmt(snapshot.monthlyIncome)}</PrivateValue>
                </p>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 space-y-1">
                <p className="text-xs text-muted-foreground flex items-center gap-1.5 font-medium">
                  <Wallet className="size-3.5" /> Gastos Previstos no Mês
                </p>
                <p className="text-2xl font-bold text-foreground tabular">
                  <PrivateValue>{fmt(snapshot.monthlyExpenses)}</PrivateValue>
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* LISTA DE INTEGRANTES DA EQUIPE */}
        <Card className="shadow-xs">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Users className="size-4 text-primary" /> Integrantes da Equipe ({integrantes.length})
              </CardTitle>
              <CardDescription className="mt-1">Orçamento Total: <PrivateValue>{fmt(totalTeamGoal)}</PrivateValue></CardDescription>
            </div>
            <Link href="/relatorio-diario" className="text-xs text-primary font-semibold hover:underline flex items-center gap-1 cursor-pointer">
              Ver diário <ChevronRight className="size-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {integrantes.length > 0 ? (
              integrantes.map((member, idx) => (
                <div key={member.id} className="flex items-center justify-between rounded-xl border border-border p-3">
                  <div className="flex items-center gap-3">
                    <span className="grid size-7 place-items-center rounded-full bg-accent text-xs font-semibold text-muted-foreground">
                      #{idx + 1}
                    </span>
                    <div>
                      <p className="font-semibold text-sm">{member.nome}</p>
                      <p className="text-xs text-muted-foreground">Integrante da Missão</p>
                    </div>
                  </div>
                  <Badge className="text-xs border-positive/30 text-positive">
                    Meta: <PrivateValue>{fmt(goalPerMember)}</PrivateValue>
                  </Badge>
                </div>
              ))
            ) : (
              <p className="py-6 text-center text-sm text-muted-foreground">Nenhum integrante cadastrado.</p>
            )}
          </CardContent>
        </Card>
      </section>

      {memberGoals.length > 0 && (
        <section>
          <Card className="shadow-xs">
            <CardHeader className="flex-row items-start justify-between gap-4">
              <div>
                <CardTitle className="flex items-center gap-2"><Target className="size-4 text-primary" /> Preparação Financeira Individual</CardTitle>
                <CardDescription className="mt-1">Reservas pessoais para custos da viagem, separadas do saldo operacional da equipe.</CardDescription>
              </div>
              <Link href="/configuracoes" className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary hover:underline">Gerenciar metas <ChevronRight className="size-3.5" /></Link>
            </CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {memberGoalSummaries.map((summary) => (
                <div key={summary.integrante.id} className="rounded-xl border border-border p-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0"><p className="truncate text-sm font-semibold">{summary.integrante.nome}</p><p className="text-xs text-muted-foreground">{summary.metas.length} meta(s)</p></div>
                    <Badge className="border-primary/30 bg-primary/10 text-primary">{summary.percentual.toFixed(0)}%</Badge>
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${summary.percentual}%` }} /></div>
                  <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                    <span className="text-muted-foreground"><PrivateValue>{fmt(summary.reservaTotal)}</PrivateValue> de <PrivateValue>{fmt(summary.metaTotal)}</PrivateValue></span>
                    {summary.tendencia === "aumentou" ? <span className="inline-flex items-center gap-0.5 text-positive"><ArrowUpRight className="size-3.5" /> subiu</span> : summary.tendencia === "diminuiu" ? <span className="inline-flex items-center gap-0.5 text-negative"><ArrowDownRight className="size-3.5" /> caiu</span> : <span className="inline-flex items-center gap-0.5 text-muted-foreground"><Minus className="size-3.5" /> igual</span>}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </section>
      )}

      {/* CARD DE RESUMO OPERACIONAL DA MISSÃO */}
      <section>
        <Card className="border-primary/20 bg-primary/[0.035] shadow-xs">
          <CardHeader>
            <div className="flex items-center gap-2 text-primary">
              <Sparkles className="size-4" />
              <span className="text-xs font-semibold uppercase tracking-[0.14em]">Resumo Operacional da Missão</span>
            </div>
            <CardTitle className="mt-4 text-2xl leading-tight">
              {snapshot.remainingAmount > 0 ? (
                <>
                  <PrivateValue>{fmt(snapshot.remainingAmount)}</PrivateValue> ainda precisam ser quitados no mês.
                </>
              ) : (
                "As contas da missão neste mês estão em dia."
              )}
            </CardTitle>
            <CardDescription className="mt-2 leading-6">
              {snapshot.projectedBalance >= 0 ? (
                <>
                  Depois de todas as saídas previstas, a estimativa é a equipe fechar o mês com <PrivateValue>{fmt(snapshot.projectedBalance)}</PrivateValue>.
                </>
              ) : (
                <>
                  As saídas da missão superam o saldo e as entradas em <PrivateValue>{fmt(Math.abs(snapshot.projectedBalance))}</PrivateValue>. Vale revisar os próximos compromissos.
                </>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/assistente" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline cursor-pointer">
              Preencher ou gerar relatório no assistente <ChevronRight className="size-4" />
            </Link>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
