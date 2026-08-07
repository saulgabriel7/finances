"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CurrencySelectPicker } from "./currency-select-picker";

export function CurrencySelector({ currentCurrency = "BRL" }: { currentCurrency?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function handleChange(selected: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (selected === "BRL") {
      params.delete("moeda");
    } else {
      params.set("moeda", selected);
    }
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <CurrencySelectPicker
      value={currentCurrency}
      onChange={handleChange}
    />
  );
}
