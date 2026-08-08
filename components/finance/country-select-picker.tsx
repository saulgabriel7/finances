"use client";

import { useMemo, useState } from "react";
import { Check, ChevronDown, Globe, Search } from "lucide-react";
import { countryList, getCountryInfo, type CountryInfo } from "./country-flag-avatar";
import { cn } from "@/lib/utils";

type RegionKey = "todos" | "caribe" | "americalatina" | "europa" | "africa";

const regions: Array<{ key: RegionKey; label: string; icon?: string }> = [
  { key: "todos", label: "Todos os Países" },
  { key: "caribe", label: "Caribe", icon: "🏝️" },
  { key: "americalatina", label: "América Latina", icon: "🌎" },
  { key: "europa", label: "Europa", icon: "🇪🇺" },
  { key: "africa", label: "África", icon: "🌍" },
];

const caribeCountries = [
  "República Dominicana", "Haiti", "Cuba", "Jamaica", "Porto Rico", "Granada",
  "Bahamas", "Barbados", "Trindade e Tobago", "Curaçao", "Aruba", "Santa Lúcia",
  "São Vicente e Granadinas", "Antígua e Barbuda", "São Cristóvão e Nevis",
  "Dominica", "Belize", "Guiana", "Suriname", "Guadalupe", "Martinica",
  "Ilhas Cayman", "Ilhas Virgens",
];

const americaLatinaCountries = [
  "Brasil", "Argentina", "Chile", "México", "Peru", "Colômbia", "Paraguai",
  "Uruguai", "Bolívia", "Equador", "Venezuela",
];

const europaCountries = [
  "Espanha", "França", "Portugal", "Itália", "Alemanha", "Reino Unido", "Suíça",
];

const africaCountries = [
  "Angola", "Moçambique", "África do Sul",
];

function getRegion(countryName: string): RegionKey {
  if (caribeCountries.includes(countryName)) return "caribe";
  if (americaLatinaCountries.includes(countryName)) return "americalatina";
  if (europaCountries.includes(countryName)) return "europa";
  if (africaCountries.includes(countryName)) return "africa";
  return "todos";
}

function normalizeStr(str: string): string {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function CountrySelectPicker({
  value,
  onChange,
  placeholder = "Selecione o país de missão",
  className,
}: {
  value: string;
  onChange: (countryName: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedRegion, setSelectedRegion] = useState<RegionKey>("todos");

  const currentInfo = getCountryInfo(value);

  const filteredList = useMemo(() => {
    return countryList.filter((c) => {
      const regionMatch = selectedRegion === "todos" || getRegion(c.name) === selectedRegion;
      if (!regionMatch) return false;

      if (!search.trim()) return true;
      const q = normalizeStr(search);
      const nameNorm = normalizeStr(c.name);
      const currNorm = normalizeStr(c.currency);
      return nameNorm.includes(q) || currNorm.includes(q);
    });
  }, [search, selectedRegion]);

  function handleSelect(country: CountryInfo) {
    onChange(country.name);
    setIsOpen(false);
    setSearch("");
  }

  return (
    <div className={cn("relative w-full", className)}>
      {/* Botão Gatilho Elegante */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex h-12 w-full cursor-pointer items-center justify-between rounded-xl border border-border bg-card/80 px-3.5 py-2 text-left shadow-xs backdrop-blur-sm transition-[border-color,background-color,box-shadow] hover:border-primary/40 hover:bg-card focus:outline-none focus:ring-2 focus:ring-primary/20"
      >
        <div className="flex items-center gap-3 min-w-0 pointer-events-none">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent text-lg shadow-xs">
            {currentInfo ? currentInfo.flag : <Globe className="size-4 text-muted-foreground" />}
          </span>
          <div className="truncate">
            {currentInfo ? (
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm text-foreground">{currentInfo.name}</span>
                <span className="rounded-md bg-primary/10 border border-primary/20 px-1.5 py-0.5 text-[10px] font-mono font-medium text-primary">
                  {currentInfo.currency}
                </span>
              </div>
            ) : value ? (
              <span className="font-semibold text-sm text-foreground">{value}</span>
            ) : (
              <span className="text-sm text-muted-foreground">{placeholder}</span>
            )}
          </div>
        </div>
        <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform duration-200 pointer-events-none", isOpen && "rotate-180")} />
      </button>

      {/* Popover / Modal de Seleção */}
      {isOpen && (
        <>
          <div className="fixed inset-0 z-40 cursor-default" onClick={() => setIsOpen(false)} />

          <div className="absolute left-0 top-full z-50 mt-2 w-full min-w-[320px] max-w-md overflow-hidden rounded-2xl border border-border/80 bg-card p-3 shadow-2xl backdrop-blur-xl animate-in fade-in-50 zoom-in-95">
            {/* Campo de Busca Premium */}
            <div className="relative mb-3 flex items-center">
              <Search className="absolute left-3.5 size-4 text-muted-foreground pointer-events-none" />
              <input
                type="text"
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Digite o país (ex: Granada, Espanha, Brasil...)"
                className="h-10 w-full rounded-xl border border-border bg-background/80 pl-9 pr-3.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            {/* Abas de Região Horizontais */}
            <div className="mb-3 flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none border-b border-border/50">
              {regions.map((reg) => {
                const active = selectedRegion === reg.key;
                return (
                  <button
                    key={reg.key}
                    type="button"
                    onClick={() => setSelectedRegion(reg.key)}
                    className={cn(
                      "flex shrink-0 cursor-pointer whitespace-nowrap items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                      active
                        ? "bg-primary/15 border border-primary/30 text-primary font-semibold"
                        : "bg-accent/50 text-muted-foreground hover:bg-accent hover:text-foreground",
                    )}
                  >
                    <span>{reg.label}</span>
                    {reg.icon && <span className="text-xs">{reg.icon}</span>}
                  </button>
                );
              })}
            </div>

            {/* Lista de Países */}
            <div className="max-h-60 overflow-y-auto pr-1 space-y-1">
              {filteredList.length > 0 ? (
                filteredList.map((country) => {
                  const isSelected = value.toLowerCase() === country.name.toLowerCase();
                  return (
                    <button
                      key={country.name}
                      type="button"
                      onClick={() => handleSelect(country)}
                      className={cn(
                        "flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left transition-colors",
                        isSelected
                          ? "bg-primary/15 border border-primary/30 text-foreground"
                          : "hover:bg-accent/70 text-foreground",
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0 pointer-events-none">
                        <span className="text-xl shrink-0 leading-none">{country.flag}</span>
                        <div className="min-w-0">
                          <p className="font-semibold text-xs leading-tight truncate">{country.name}</p>
                          <p className="text-[10px] text-muted-foreground">Moeda: {country.currency} ({country.symbol})</p>
                        </div>
                      </div>
                      {isSelected && (
                        <span className="grid size-5 place-items-center rounded-full bg-primary text-primary-foreground shrink-0 pointer-events-none">
                          <Check className="size-3" />
                        </span>
                      )}
                    </button>
                  );
                })
              ) : (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  Nenhum país encontrado para &quot;{search}&quot;.
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
