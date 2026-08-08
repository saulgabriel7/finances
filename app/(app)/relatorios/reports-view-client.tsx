"use client";

import { useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight, BarChart3, Download, FileText, Filter, LoaderCircle, Wallet } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PrivateValue } from "@/components/privacy/money-visibility";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { convertFromBRL, formatCurrencyValue, type ExchangeRatesMap } from "@/lib/currency";
import type { FinancialSnapshot } from "@/lib/types";
import { toNumber } from "@/lib/utils";

type ReportsViewClientProps = {
  snapshot: FinancialSnapshot;
  rates: ExchangeRatesMap;
  initialPeriod: string;
  initialTypeFilter: string;
  currency: string;
  initialDateFrom?: string;
  initialDateTo?: string;
};

function localDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function reportRange(period: string, customFrom: string, customTo: string, currentMonth: string) {
  const today = new Date();
  const todayKey = localDateKey(today);
  if (period === "diario") return { from: todayKey, to: todayKey };
  if (period === "semanal") {
    const monday = new Date(today);
    const weekday = monday.getDay() || 7;
    monday.setDate(monday.getDate() - weekday + 1);
    return { from: localDateKey(monday), to: todayKey };
  }
  if (period === "personalizado" && /^\d{4}-\d{2}-\d{2}$/.test(customFrom) && /^\d{4}-\d{2}-\d{2}$/.test(customTo)) {
    return customFrom <= customTo ? { from: customFrom, to: customTo } : { from: customTo, to: customFrom };
  }
  const month = currentMonth.slice(0, 7);
  const [year, value] = month.split("-").map(Number);
  const lastDay = new Date(year, value, 0).getDate();
  return { from: `${month}-01`, to: `${month}-${String(lastDay).padStart(2, "0")}` };
}

function monthsInRange(from: string, to: string) {
  const result: string[] = [];
  const [fromYear, fromMonth] = from.split("-").map(Number);
  const [toYear, toMonth] = to.split("-").map(Number);
  const cursor = new Date(Date.UTC(fromYear, fromMonth - 1, 1));
  const end = Date.UTC(toYear, toMonth - 1, 1);
  while (cursor.getTime() <= end && result.length < 120) {
    result.push(`${cursor.getUTCFullYear()}-${String(cursor.getUTCMonth() + 1).padStart(2, "0")}`);
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }
  return result;
}

function occurrenceDate(month: string, dueDay: number | null) {
  const [year, value] = month.split("-").map(Number);
  const lastDay = new Date(year, value, 0).getDate();
  return `${month}-${String(Math.min(lastDay, Math.max(1, dueDay ?? 1))).padStart(2, "0")}`;
}

export function ReportsViewClient({
  snapshot,
  rates,
  initialPeriod,
  initialTypeFilter,
  currency,
  initialDateFrom = "",
  initialDateTo = "",
}: ReportsViewClientProps) {
  const [period, setPeriod] = useState(initialPeriod);
  const [typeFilter, setTypeFilter] = useState(initialTypeFilter);
  const [chartType, setChartType] = useState<"bar" | "line">("bar");
  const [dateFrom, setDateFrom] = useState(initialDateFrom);
  const [dateTo, setDateTo] = useState(initialDateTo);
  const [exportingPdf, setExportingPdf] = useState(false);

  const fmt = (val: number) => formatCurrencyValue(val, currency, rates);

  // Filtra e compila transações por período
  const filteredData = useMemo(() => {
    const range = reportRange(period, dateFrom, dateTo, snapshot.currentMonth);
    type ReportItem = {
      id: string;
      tipo: "entrada" | "recorrente" | "parcelada" | "avulsa";
      nome: string;
      valor: number;
      categoria: string;
      data: string;
    };
    const months = monthsInRange(range.from, range.to);
    const recurringItems: ReportItem[] = snapshot.recurring.flatMap((item) => months
      .filter((month) => item.ativa && item.inicio_em.slice(0, 7) <= month)
      .map((month) => ({
        id: `${item.id}:${month}`,
        tipo: "recorrente" as const,
        nome: item.nome,
        valor: toNumber(item.valor_mensal),
        categoria: item.categoria,
        data: occurrenceDate(month, item.dia_vencimento),
      })));
    const installmentItems: ReportItem[] = snapshot.installments.flatMap((item) => months
      .filter((month) => item.mes_inicio.slice(0, 7) <= month && item.mes_fim.slice(0, 7) >= month)
      .map((month) => ({
        id: `${item.id}:${month}`,
        tipo: "parcelada" as const,
        nome: item.nome,
        valor: toNumber(item.valor_mensal),
        categoria: item.categoria,
        data: occurrenceDate(month, item.dia_vencimento),
      })));

    const allItems: ReportItem[] = [
      ...snapshot.incomes.map((item) => ({
        id: item.id,
        tipo: "entrada" as const,
        nome: item.nome,
        valor: toNumber(item.valor),
        categoria: "Entrada / Oferta",
        data: item.data_lancamento || item.mes_referencia,
      })),
      ...recurringItems,
      ...installmentItems,
      ...snapshot.oneOffs.map((item) => ({
        id: item.id,
        tipo: "avulsa" as const,
        nome: item.nome,
        valor: toNumber(item.valor),
        categoria: item.categoria,
        data: item.data_lancamento || item.mes_referencia,
      })),
    ].filter((item) => item.data >= range.from && item.data <= range.to);

    // Aplica filtro de tipo
    let items = allItems;
    if (typeFilter === "entradas") {
      items = items.filter((i) => i.tipo === "entrada");
    } else if (typeFilter === "saidas") {
      items = items.filter((i) => i.tipo !== "entrada");
    } else if (typeFilter === "recorrentes") {
      items = items.filter((i) => i.tipo === "recorrente");
    } else if (typeFilter === "parceladas") {
      items = items.filter((i) => i.tipo === "parcelada");
    } else if (typeFilter === "avulsas") {
      items = items.filter((i) => i.tipo === "avulsa");
    }

    const totalEntradas = items.filter((i) => i.tipo === "entrada").reduce((sum, i) => sum + i.valor, 0);
    const totalSaidas = items.filter((i) => i.tipo !== "entrada").reduce((sum, i) => sum + i.valor, 0);
    const saldoPeriodo = totalEntradas - totalSaidas;

    return {
      items,
      totalEntradas,
      totalSaidas,
      saldoPeriodo,
    };
  }, [dateFrom, dateTo, period, snapshot, typeFilter]);

  // Dados para o gráfico
  const chartData = useMemo(() => {
    return [
      { name: "Entradas", valor: filteredData.totalEntradas, fill: "#10b981" },
      { name: "Saídas", valor: filteredData.totalSaidas, fill: "#ef4444" },
    ];
  }, [filteredData]);

  async function handleExportPDF() {
    try {
      setExportingPdf(true);
      const res = await fetch("/api/export-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tipoRelatorio: "financeiro",
          periodo: period,
          moeda: currency,
          totalEntradas: convertFromBRL(filteredData.totalEntradas, currency, rates),
          totalSaidas: convertFromBRL(filteredData.totalSaidas, currency, rates),
          saldoPeriodo: convertFromBRL(filteredData.saldoPeriodo, currency, rates),
          itens: filteredData.items.map((i) => ({
            nome: i.nome,
            tipo: i.tipo,
            categoria: i.categoria,
            valor: convertFromBRL(i.valor, currency, rates),
          })),
        }),
      });

      if (!res.ok) throw new Error("Erro ao gerar PDF");

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `relatorio-financeiro-missao-${period}-${new Date().toISOString().slice(0, 10)}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Erro no export de PDF:", err);
      alert("Não foi possível gerar o PDF no momento.");
    } finally {
      setExportingPdf(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Barra de Filtros */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Filter className="size-4 text-primary" /> Filtros do Relatório
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-muted-foreground">Período</Label>
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer"
              >
                <option value="mensal">Este mês</option>
                <option value="semanal">Esta semana</option>
                <option value="diario">Hoje (Diário)</option>
                <option value="personalizado">Personalizado</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-muted-foreground">Tipo de Lançamento</Label>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer"
              >
                <option value="todos">Todos os lançamentos</option>
                <option value="entradas">Entradas / Ofertas</option>
                <option value="saidas">Todas as Saídas</option>
                <option value="recorrentes">Saídas Recorrentes (Fixas)</option>
                <option value="parceladas">Saídas Parceladas</option>
                <option value="avulsas">Saídas Avulsas</option>
              </select>
            </div>

            {period === "personalizado" && (
              <>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-muted-foreground">Data Início</Label>
                  <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-muted-foreground">Data Fim</Label>
                  <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Cards de Resumo */}
      <section className="grid gap-4 sm:grid-cols-3">
        <Card className="relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-px bg-positive" />
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardDescription>Total de Entradas</CardDescription>
              <span className="grid size-8 place-items-center rounded-lg bg-positive/10 text-positive">
                <ArrowUpRight className="size-4" />
              </span>
            </div>
            <CardTitle className="mt-2 text-2xl font-semibold text-positive tabular">
              <PrivateValue>{fmt(filteredData.totalEntradas)}</PrivateValue>
            </CardTitle>
          </CardHeader>
        </Card>

        <Card className="relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-px bg-negative" />
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardDescription>Total de Saídas</CardDescription>
              <span className="grid size-8 place-items-center rounded-lg bg-negative/10 text-negative">
                <ArrowDownRight className="size-4" />
              </span>
            </div>
            <CardTitle className="mt-2 text-2xl font-semibold tabular">
              <PrivateValue>{fmt(filteredData.totalSaidas)}</PrivateValue>
            </CardTitle>
          </CardHeader>
        </Card>

        <Card className="relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-px bg-primary" />
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardDescription>Saldo do Período</CardDescription>
              <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary">
                <Wallet className="size-4" />
              </span>
            </div>
            <CardTitle className="mt-2 text-2xl font-semibold tabular">
              <PrivateValue>{fmt(filteredData.saldoPeriodo)}</PrivateValue>
            </CardTitle>
          </CardHeader>
        </Card>
      </section>

      {/* Gráfico & Exportação */}
      <section className="grid gap-6 lg:grid-cols-[1.3fr_.7fr]">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="size-4 text-primary" /> Balanço do Período
              </CardTitle>
              <CardDescription className="mt-1">Comparativo visual entre entradas e saídas</CardDescription>
            </div>
            <div className="flex items-center gap-1 rounded-lg border border-border bg-background p-1 text-xs">
              <button
                type="button"
                onClick={() => setChartType("bar")}
                className={`rounded px-2.5 py-1 font-medium transition cursor-pointer ${chartType === "bar" ? "bg-accent text-foreground font-semibold" : "text-muted-foreground"}`}
              >
                Barras
              </button>
              <button
                type="button"
                onClick={() => setChartType("line")}
                className={`rounded px-2.5 py-1 font-medium transition cursor-pointer ${chartType === "line" ? "bg-accent text-foreground font-semibold" : "text-muted-foreground"}`}
              >
                Linhas
              </button>
            </div>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              {chartType === "bar" ? (
                <BarChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip formatter={(value) => fmt(Number(value ?? 0))} />
                  <Bar dataKey="valor" radius={[6, 6, 0, 0]} />
                </BarChart>
              ) : (
                <LineChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip formatter={(value) => fmt(Number(value ?? 0))} />
                  <Line type="monotone" dataKey="valor" stroke="#3b82f6" strokeWidth={3} />
                </LineChart>
              )}
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Card de Ações e Export PDF */}
        <Card className="flex flex-col justify-between border-primary/20 bg-primary/[0.02]">
          <CardHeader>
            <div className="flex items-center gap-2 text-primary">
              <FileText className="size-5" />
              <span className="text-xs font-semibold uppercase tracking-[0.14em]">Exportar Documento</span>
            </div>
            <CardTitle className="mt-2 text-xl">Relatório da Equipe em PDF</CardTitle>
            <CardDescription className="mt-1 leading-6">
              Gere um relatório formatado em tema escuro/premium com o resumo dos totais e todos os lançamentos do período selecionado.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button className="w-full gap-2 cursor-pointer" onClick={handleExportPDF} disabled={exportingPdf}>
              {exportingPdf ? <LoaderCircle className="size-4 animate-spin" /> : <Download className="size-4" />}
              {exportingPdf ? "Gerando PDF…" : "Exportar Relatório em PDF"}
            </Button>
          </CardContent>
        </Card>
      </section>

      {/* Tabela de Lançamentos */}
      <Card>
        <CardHeader>
          <CardTitle>Lançamentos no Período</CardTitle>
          <CardDescription>Detalhamento de todas as movimentações ({filteredData.items.length} itens)</CardDescription>
        </CardHeader>
        <CardContent>
          {filteredData.items.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-3 py-3 font-medium">Item</th>
                    <th className="px-3 py-3 font-medium">Tipo</th>
                    <th className="px-3 py-3 font-medium">Categoria</th>
                    <th className="px-3 py-3 text-right font-medium">Valor ({currency})</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredData.items.map((item) => (
                    <tr key={`${item.tipo}-${item.id}`} className="hover:bg-accent/40 transition-colors">
                      <td className="px-3 py-3.5 font-medium">{item.nome}</td>
                      <td className="px-3 py-3.5 capitalize">
                        <Badge className={item.tipo === "entrada" ? "bg-positive/10 text-positive border-positive/30" : ""}>
                          {item.tipo === "entrada" ? "Entrada" : item.tipo}
                        </Badge>
                      </td>
                      <td className="px-3 py-3.5 text-muted-foreground">{item.categoria}</td>
                      <td className={`px-3 py-3.5 text-right font-semibold tabular ${item.tipo === "entrada" ? "text-positive" : ""}`}>
                        <PrivateValue>{fmt(item.valor)}</PrivateValue>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">Nenhum lançamento encontrado para os filtros selecionados.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
