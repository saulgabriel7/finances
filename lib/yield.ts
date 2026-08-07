import type { Reserva, YieldType } from "@/lib/types";
import { toNumber } from "@/lib/utils";

export const yieldTypeOptions: Array<{ value: YieldType; label: string }> = [
  { value: "sem_rendimento", label: "Sem rendimento" },
  { value: "mensal", label: "% ao mês" },
  { value: "anual", label: "% ao ano" },
  { value: "percentual_cdi", label: "% do CDI" },
];

export function isYieldType(value: string): value is YieldType {
  return yieldTypeOptions.some((option) => option.value === value);
}

export function monthlyYieldRate(
  reserve: Pick<Reserva, "tipo_rendimento" | "taxa_rendimento" | "taxa_cdi_anual">,
  currentCdiAnnualRate?: number | null,
) {
  const rate = Math.max(0, toNumber(reserve.taxa_rendimento));

  if (reserve.tipo_rendimento === "mensal") return rate / 100;
  if (reserve.tipo_rendimento === "anual") return Math.pow(1 + rate / 100, 1 / 12) - 1;
  if (reserve.tipo_rendimento === "percentual_cdi") {
    const annualCdi = Math.max(0, currentCdiAnnualRate ?? toNumber(reserve.taxa_cdi_anual));
    const effectiveAnnualRate = annualCdi * (rate / 100);
    return Math.pow(1 + effectiveAnnualRate / 100, 1 / 12) - 1;
  }

  return 0;
}

export function formatYieldLabel(reserve: Pick<Reserva, "tipo_rendimento" | "taxa_rendimento" | "taxa_cdi_anual">) {
  const rate = toNumber(reserve.taxa_rendimento).toLocaleString("pt-BR", { maximumFractionDigits: 4 });
  if (reserve.tipo_rendimento === "mensal") return `${rate}% ao mês`;
  if (reserve.tipo_rendimento === "anual") return `${rate}% ao ano`;
  if (reserve.tipo_rendimento === "percentual_cdi") {
    return `${rate}% do CDI`;
  }
  return "Sem rendimento";
}

export function projectedReserveValue(reserve: Reserva, months: number, currentCdiAnnualRate?: number | null) {
  return toNumber(reserve.valor) * Math.pow(1 + monthlyYieldRate(reserve, currentCdiAnnualRate), months);
}
