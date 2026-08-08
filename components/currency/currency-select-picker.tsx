"use client";

import { useMemo, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { supportedCurrencies } from "@/lib/currency";
import { cn } from "@/lib/utils";

type RegionFilter = "todos" | "caribe" | "latina" | "europa";

const caribeCodes = ["DOP", "HTG", "CUP", "JMD", "XCD", "BSD", "BBD", "TTD", "ANG", "AWG", "BZD", "GYD", "SRD", "KYD"];
const latinaCodes = ["BRL", "ARS", "CLP", "MXN", "PEN", "COP", "UYU", "PYG", "BOB"];
const europaCodes = ["EUR", "GBP", "CHF"];

function normalizeStr(str: string): string {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function CurrencySelectPicker({
  value = "BRL",
  onChange,
  className,
}: {
  value: string;
  onChange: (code: string) => void;
  className?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedFilter, setSelectedFilter] = useState<RegionFilter>("todos");

  const currentCurrency = useMemo(() => {
    const codeUpper = (value || "BRL").toUpperCase();
    return supportedCurrencies.find((c) => c.code === codeUpper) || supportedCurrencies[0];
  }, [value]);

  const filteredList = useMemo(() => {
    return supportedCurrencies.filter((c) => {
      if (selectedFilter === "caribe" && !caribeCodes.includes(c.code)) return false;
      if (selectedFilter === "latina" && !latinaCodes.includes(c.code)) return false;
      if (selectedFilter === "europa" && !europaCodes.includes(c.code)) return false;

      if (!search.trim()) return true;
      const q = normalizeStr(search);
      const codeNorm = normalizeStr(c.code);
      const nameNorm = normalizeStr(c.name);
      const symNorm = normalizeStr(c.symbol);
      return codeNorm.includes(q) || nameNorm.includes(q) || symNorm.includes(q);
    });
  }, [search, selectedFilter]);

  function handleSelect(code: string) {
    onChange(code);
    setIsOpen(false);
    setSearch("");
  }

  return (
    <div className={cn("relative inline-block w-full sm:w-auto", className)}>
      {/* Botão Gatilho Estilizado */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex h-10 w-full sm:w-auto cursor-pointer items-center justify-between gap-2.5 rounded-xl border border-border bg-card/90 px-3 py-2 text-left shadow-xs backdrop-blur-sm transition-[border-color,background-color,box-shadow] hover:border-primary/40 hover:bg-card focus:outline-none focus:ring-2 focus:ring-primary/20"
      >
        <div className="flex items-center gap-2 min-w-0 pointer-events-none">
          <span className="text-base leading-none">{currentCurrency.flag}</span>
          <span className="font-bold text-xs text-foreground tracking-wide">{currentCurrency.code}</span>
          <span className="truncate text-xs text-muted-foreground hidden md:inline max-w-35">
            {currentCurrency.name}
          </span>
          <span className="rounded bg-primary/10 border border-primary/20 px-1.5 py-0.5 text-[10px] font-mono font-medium text-primary">
            {currentCurrency.symbol}
          </span>
        </div>
        <ChevronDown className={cn("size-3.5 shrink-0 text-muted-foreground transition-transform duration-200 pointer-events-none", isOpen && "rotate-180")} />
      </button>

      {/* Popover Menu Dropdown */}
      {isOpen && (
        <>
          <div className="fixed inset-0 z-40 cursor-default" onClick={() => setIsOpen(false)} />

          <div className="absolute right-0 top-full z-50 mt-2 w-full min-w-40 max-w-sm overflow-hidden rounded-2xl border border-border/80 bg-card p-3 shadow-2xl backdrop-blur-xl animate-in fade-in-50 zoom-in-95">
            {/* Campo de Busca */}
            <div className="relative mb-2.5 flex items-center">
              <Search className="absolute left-3 size-3.5 text-muted-foreground pointer-events-none" />
              <input
                type="text"
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar moeda (ex: USD, Euro, XCD, Peso...)"
                className="h-9 w-full rounded-xl border border-border bg-background/80 pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            {/* Filtros Rápidos */}
            <div className="mb-2.5 flex items-center gap-1 overflow-x-auto pb-1 scrollbar-none border-b border-border/50 text-[11px]">
              <button
                type="button"
                onClick={() => setSelectedFilter("todos")}
                className={cn(
                  "rounded-lg px-2.5 py-1 font-medium cursor-pointer transition shrink-0",
                  selectedFilter === "todos" ? "bg-primary/15 border border-primary/30 text-primary font-semibold" : "bg-accent/40 text-muted-foreground hover:text-foreground",
                )}
              >
                Todas
              </button>
              <button
                type="button"
                onClick={() => setSelectedFilter("caribe")}
                className={cn(
                  "rounded-lg px-2.5 py-1 font-medium cursor-pointer transition shrink-0 flex items-center gap-1",
                  selectedFilter === "caribe" ? "bg-primary/15 border border-primary/30 text-primary font-semibold" : "bg-accent/40 text-muted-foreground hover:text-foreground",
                )}
              >
                Caribe 🏝️
              </button>
              <button
                type="button"
                onClick={() => setSelectedFilter("latina")}
                className={cn(
                  "rounded-lg px-2.5 py-1 font-medium cursor-pointer transition shrink-0 flex items-center gap-1",
                  selectedFilter === "latina" ? "bg-primary/15 border border-primary/30 text-primary font-semibold" : "bg-accent/40 text-muted-foreground hover:text-foreground",
                )}
              >
                América Latina 🌎
              </button>
              <button
                type="button"
                onClick={() => setSelectedFilter("europa")}
                className={cn(
                  "rounded-lg px-2.5 py-1 font-medium cursor-pointer transition shrink-0 flex items-center gap-1",
                  selectedFilter === "europa" ? "bg-primary/15 border border-primary/30 text-primary font-semibold" : "bg-accent/40 text-muted-foreground hover:text-foreground",
                )}
              >
                Europa 🇪🇺
              </button>
            </div>

            {/* Lista de Moedas */}
            <div className="max-h-56 overflow-y-auto space-y-1 pr-1">
              {filteredList.length > 0 ? (
                filteredList.map((c) => {
                  const isSelected = currentCurrency.code === c.code;
                  return (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => handleSelect(c.code)}
                      className={cn(
                        "flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition-colors",
                        isSelected
                          ? "bg-primary/15 border border-primary/30 text-foreground font-semibold"
                          : "hover:bg-accent/70 text-foreground",
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 pointer-events-none">
                        <span className="text-lg leading-none">{c.flag}</span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-xs">{c.code}</span>
                            <span className="text-[10px] font-mono text-muted-foreground">({c.symbol})</span>
                          </div>
                          <p className="text-[11px] text-muted-foreground truncate">{c.name}</p>
                        </div>
                      </div>
                      {isSelected && (
                        <span className="grid size-4 place-items-center rounded-full bg-primary text-primary-foreground shrink-0 pointer-events-none">
                          <Check className="size-2.5" />
                        </span>
                      )}
                    </button>
                  );
                })
              ) : (
                <div className="py-6 text-center text-xs text-muted-foreground">
                  Nenhuma moeda encontrada.
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
