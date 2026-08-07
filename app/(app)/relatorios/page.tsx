import { CurrencySelector } from "@/components/currency/currency-selector";
import { requireAuthorizedUser } from "@/lib/auth";
import { getExchangeRates } from "@/lib/currency-server";
import { getFinancialSnapshot } from "@/lib/finance";
import { ReportsViewClient } from "./reports-view-client";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{
    periodo?: string;
    tipo?: string;
    moeda?: string;
    de?: string;
    ate?: string;
  }>;
}) {
  const { user } = await requireAuthorizedUser();
  const query = await searchParams;
  const period = query.periodo || "mensal";
  const typeFilter = query.tipo || "todos";
  const currency = (query.moeda || "BRL").toUpperCase();
  const dateFrom = query.de;
  const dateTo = query.ate;

  const [snapshot, rates] = await Promise.all([
    getFinancialSnapshot(user.id),
    getExchangeRates(),
  ]);

  return (
    <main className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Relatórios Financeiros</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">Relatórios da Missão</h1>
          <p className="mt-1 text-sm text-muted-foreground">Visão detalhada de entradas, saídas e balanço financeiro por período.</p>
        </div>
        <div className="flex items-center gap-2">
          <CurrencySelector currentCurrency={currency} />
        </div>
      </section>

      <ReportsViewClient
        snapshot={snapshot}
        rates={rates}
        initialPeriod={period}
        initialTypeFilter={typeFilter}
        currency={currency}
        initialDateFrom={dateFrom}
        initialDateTo={dateTo}
      />
    </main>
  );
}
