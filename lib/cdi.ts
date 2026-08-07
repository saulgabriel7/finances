const CDI_SERIES_URL = "https://api.bcb.gov.br/dados/serie/bcdata.sgs.12/dados/ultimos/1?formato=json";
const BUSINESS_DAYS_PER_YEAR = 252;

type CdiApiPoint = {
  data?: string;
  valor?: string;
};

export type CdiReference = {
  annualRate: number;
  date: string;
};

export async function getCurrentCdiReference(): Promise<CdiReference | null> {
  try {
    const response = await fetch(CDI_SERIES_URL, {
      headers: { Accept: "application/json" },
      next: { revalidate: 60 * 60 * 6 },
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) return null;

    const points = await response.json() as CdiApiPoint[];
    const latest = points.at(-1);
    const dailyRate = Number(latest?.valor?.replace(",", "."));
    if (!Number.isFinite(dailyRate) || dailyRate < 0 || dailyRate > 5 || !latest?.data) return null;

    const annualRate = (Math.pow(1 + dailyRate / 100, BUSINESS_DAYS_PER_YEAR) - 1) * 100;
    return { annualRate, date: latest.data };
  } catch {
    return null;
  }
}
