export type ExchangeRatesMap = Record<string, number>;

export const supportedCurrencies = [
  { code: "BRL", name: "Real Brasileiro", symbol: "R$", flag: "🇧🇷" },
  { code: "USD", name: "Dólar Americano", symbol: "$", flag: "🇺🇸" },
  { code: "EUR", name: "Euro", symbol: "€", flag: "🇪🇸" },
  { code: "GBP", name: "Libra Esterlina", symbol: "£", flag: "🇬🇧" },
  { code: "JPY", name: "Iene Japonês", symbol: "¥", flag: "🇯🇵" },
  { code: "CAD", name: "Dólar Canadense", symbol: "$", flag: "🇨🇦" },
  { code: "AUD", name: "Dólar Australiano", symbol: "$", flag: "🇦🇺" },
  { code: "CHF", name: "Franco Suíço", symbol: "CHF", flag: "🇨🇭" },

  // América Latina
  { code: "ARS", name: "Peso Argentino", symbol: "$", flag: "🇦🇷" },
  { code: "CLP", name: "Peso Chileno", symbol: "$", flag: "🇨🇱" },
  { code: "MXN", name: "Peso Mexicano", symbol: "$", flag: "🇲🇽" },
  { code: "PEN", name: "Sol Peruano", symbol: "S/", flag: "🇵🇪" },
  { code: "COP", name: "Peso Colombiano", symbol: "$", flag: "🇨🇴" },
  { code: "UYU", name: "Peso Uruguaio", symbol: "$", flag: "🇺🇾" },
  { code: "PYG", name: "Guarani Paraguaio", symbol: "₲", flag: "🇵🇾" },
  { code: "BOB", name: "Boliviano", symbol: "Bs.", flag: "🇧🇴" },

  // Caribe
  { code: "DOP", name: "Peso Dominicano", symbol: "RD$", flag: "🇩🇴" },
  { code: "HTG", name: "Gourde Haitiano", symbol: "G", flag: "🇭🇹" },
  { code: "CUP", name: "Peso Cubano", symbol: "CUP$", flag: "🇨🇺" },
  { code: "JMD", name: "Dólar Jamaicano", symbol: "J$", flag: "🇯🇲" },
  { code: "XCD", name: "Dólar do Caribe Oriental", symbol: "EC$", flag: "🇬🇩" },
  { code: "BSD", name: "Dólar Bahamense", symbol: "B$", flag: "🇧🇸" },
  { code: "BBD", name: "Dólar de Barbados", symbol: "Bds$", flag: "🇧🇧" },
  { code: "TTD", name: "Dólar de Trinidad", symbol: "TT$", flag: "🇹🇹" },
  { code: "ANG", name: "Florim de Curaçao", symbol: "NAƒ", flag: "🇨🇼" },
  { code: "AWG", name: "Florim de Aruba", symbol: "Afl.", flag: "🇦🇼" },
  { code: "BZD", name: "Dólar de Belize", symbol: "BZ$", flag: "🇧🇿" },
  { code: "GYD", name: "Dólar da Guiana", symbol: "G$", flag: "🇬🇾" },
  { code: "SRD", name: "Dólar do Suriname", symbol: "Sr$", flag: "🇸🇷" },
  { code: "KYD", name: "Dólar das Ilhas Cayman", symbol: "CI$", flag: "🇰🇾" },

  // África & Ásia
  { code: "AOA", name: "Kwanza Angolano", symbol: "Kz", flag: "🇦🇴" },
  { code: "MZN", name: "Metical Moçambicano", symbol: "MT", flag: "🇲🇿" },
  { code: "ZAR", name: "Rand Sul-Africano", symbol: "R", flag: "🇿🇦" },
  { code: "INR", name: "Rúpia Indiana", symbol: "₹", flag: "🇮🇳" },
];

/**
 * Taxas estimadas de conversão para BRL (1 unidade da moeda = X Reais R$)
 */
export const fallbackBrlRates: Record<string, number> = {
  BRL: 1,
  USD: 5.60,
  EUR: 6.10,
  GBP: 7.15,
  JPY: 0.037,
  CAD: 4.10,
  AUD: 3.70,
  CHF: 6.30,
  ARS: 0.0058,
  CLP: 0.0060,
  MXN: 0.29,
  PEN: 1.48,
  COP: 0.0014,
  UYU: 0.14,
  PYG: 0.00075,
  BOB: 0.81,
  DOP: 0.093,
  HTG: 0.042,
  CUP: 0.23,
  JMD: 0.036,
  XCD: 2.07,
  BSD: 5.60,
  BBD: 2.80,
  TTD: 0.83,
  ANG: 3.10,
  AWG: 3.10,
  BZD: 2.80,
  GYD: 0.027,
  SRD: 0.18,
  KYD: 6.80,
  AOA: 0.0061,
  MZN: 0.088,
  ZAR: 0.31,
  INR: 0.067,
};

export function estimateInBrl(amount: number, currencyCode: string): number {
  if (!currencyCode || currencyCode.toUpperCase() === "BRL") return amount;
  const rate = fallbackBrlRates[currencyCode.toUpperCase()] || 1;
  return amount * rate;
}

export function estimateFromBrl(amountInBrl: number, currencyCode: string): number {
  if (!currencyCode || currencyCode.toUpperCase() === "BRL") return amountInBrl;
  const rate = fallbackBrlRates[currencyCode.toUpperCase()] || 1;
  return amountInBrl / rate;
}

/**
 * Converte um valor de BRL para a moeda alvo.
 */
export function convertFromBRL(amountInBRL: number, targetCurrency: string, rates: ExchangeRatesMap): number {
  if (targetCurrency === "BRL" || !targetCurrency) return amountInBRL;
  const rate = rates[targetCurrency.toUpperCase()];
  if (!rate || !Number.isFinite(rate)) return amountInBRL;
  return amountInBRL * rate;
}

/** Converte uma quantia da moeda de origem para BRL. */
export function convertToBRL(amount: number, sourceCurrency: string, rates: ExchangeRatesMap): number {
  const code = sourceCurrency.toUpperCase();
  if (code === "BRL" || !code) return amount;
  const unitsPerBrl = rates[code];
  if (unitsPerBrl && Number.isFinite(unitsPerBrl)) return amount / unitsPerBrl;
  return estimateInBrl(amount, code);
}

/**
 * Formata um valor numérico na moeda especificada.
 */
export function formatCurrencyValue(amountInBRL: number, targetCurrency: string, rates: ExchangeRatesMap, locale = "pt-BR"): string {
  const currencyCode = targetCurrency.toUpperCase();
  const convertedAmount = convertFromBRL(amountInBRL, currencyCode, rates);

  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currencyCode,
      maximumFractionDigits: currencyCode === "JPY" || currencyCode === "PYG" || currencyCode === "CLP" ? 0 : 2,
    }).format(convertedAmount);
  } catch {
    const symbol = supportedCurrencies.find((c) => c.code === currencyCode)?.symbol ?? currencyCode;
    return `${symbol} ${convertedAmount.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
}
