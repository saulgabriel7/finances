import { createClient } from "@/lib/supabase/server";
import { fallbackBrlRates, type ExchangeRatesMap } from "./currency";

/**
 * Busca taxas de câmbio atualizadas a partir de BRL no ambiente de servidor.
 * Frankfurter API (BCE) -> Fallback para fawazahmed0 API (CDN) -> Cache no Supabase
 */
export async function getExchangeRates(): Promise<ExchangeRatesMap> {
  const rates: ExchangeRatesMap = Object.fromEntries(
    Object.entries(fallbackBrlRates).map(([currency, brlPerUnit]) => [currency, brlPerUnit > 0 ? 1 / brlPerUnit : 1]),
  );
  rates.BRL = 1;

  try {
    const supabase = await createClient();
    const { data: cached, error: dbError } = await supabase
      .from("taxas_cambio")
      .select("moeda, taxa_para_brl, atualizado_em")
      .order("atualizado_em", { ascending: false });

    const isFresh =
      cached &&
      cached.length > 0 &&
      new Date().getTime() - new Date(cached[0].atualizado_em).getTime() < 24 * 60 * 60 * 1000;

    if (!dbError && isFresh) {
      for (const row of cached) {
        rates[row.moeda] = Number(row.taxa_para_brl);
      }
      return rates;
    }
  } catch (error) {
    console.warn("Aviso ao buscar cache de taxas do Supabase:", error);
  }

  // Tenta Frankfurter API (BRL como base)
  let fetchedRates: Record<string, number> | null = null;
  try {
    const response = await fetch("https://api.frankfurter.app/latest?from=BRL", {
      next: { revalidate: 3600 },
    });
    if (response.ok) {
      const data = await response.json();
      if (data && data.rates) {
        fetchedRates = data.rates;
      }
    }
  } catch (error) {
    console.warn("Frankfurter API falhou, tentando fallback CDN:", error);
  }

  // Fallback: fawazahmed0/currency-api
  if (!fetchedRates) {
    try {
      const response = await fetch("https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/brl.json", {
        next: { revalidate: 3600 },
      });
      if (response.ok) {
        const data = await response.json();
        if (data && data.brl) {
          const raw = data.brl as Record<string, number>;
          fetchedRates = {};
          for (const [key, val] of Object.entries(raw)) {
            fetchedRates[key.toUpperCase()] = val;
          }
        }
      }
    } catch (fallbackError) {
      console.error("Fallback de moeda também falhou:", fallbackError);
    }
  }

  if (fetchedRates) {
    for (const [currency, rate] of Object.entries(fetchedRates)) {
      rates[currency.toUpperCase()] = Number(rate);
    }

    // O cache global é somente leitura para usuários comuns; o cache HTTP do
    // Next mantém as chamadas externas controladas sem permitir adulteração.
  }

  return rates;
}
