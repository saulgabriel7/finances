"use client";

import { useState } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import { supportedLanguages, type LanguageCode } from "@/lib/i18n/dictionaries";
import { useTranslation } from "@/lib/i18n/context";
import { updateUserLanguage } from "@/app/actions";
import { cn } from "@/lib/utils";

export function LanguageSelector({ className }: { className?: string }) {
  const { lang, setLang } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  const currentLang = supportedLanguages.find((l) => l.code === lang) || supportedLanguages[0];

  function handleSelect(code: LanguageCode) {
    setLang(code);
    setIsOpen(false);
    // Salvar no perfil via Server Action
    const formData = new FormData();
    formData.set("idioma", code);
    updateUserLanguage(formData).catch(() => {});
  }

  return (
    <div className={cn("relative inline-block", className)}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex h-10 cursor-pointer items-center justify-between gap-2 rounded-xl border border-border bg-card/90 px-3 py-2 text-left shadow-xs backdrop-blur-sm transition-[border-color,background-color,box-shadow] hover:border-primary/40 hover:bg-card focus:outline-none focus:ring-2 focus:ring-primary/20"
      >
        <div className="flex items-center gap-2 pointer-events-none">
          <span className="text-base leading-none">{currentLang.flag}</span>
          <span className="font-bold text-xs text-foreground uppercase">{currentLang.code}</span>
        </div>
        <ChevronDown className={cn("size-3.5 text-muted-foreground transition-transform duration-200 pointer-events-none", isOpen && "rotate-180")} />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40 cursor-default" onClick={() => setIsOpen(false)} />

          <div className="absolute right-0 top-full z-50 mt-2 w-48 overflow-hidden rounded-2xl border border-border/80 bg-card p-1.5 shadow-2xl backdrop-blur-xl animate-in fade-in-50 zoom-in-95">
            <div className="px-2 py-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground border-b border-border/40 mb-1 flex items-center gap-1.5">
              <Globe className="size-3 text-primary" /> Idioma / Language
            </div>

            {supportedLanguages.map((l) => {
              const isSelected = l.code === lang;
              return (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => handleSelect(l.code)}
                  className={cn(
                    "flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs transition-colors",
                    isSelected ? "bg-primary/15 border border-primary/30 font-semibold text-foreground" : "hover:bg-accent/70 text-foreground",
                  )}
                >
                  <div className="flex items-center gap-2.5 pointer-events-none">
                    <span className="text-base leading-none">{l.flag}</span>
                    <div>
                      <p className="font-semibold leading-tight text-xs">{l.nativeName}</p>
                      <p className="text-[10px] text-muted-foreground">{l.name}</p>
                    </div>
                  </div>
                  {isSelected && (
                    <span className="grid size-4 place-items-center rounded-full bg-primary text-primary-foreground shrink-0 pointer-events-none">
                      <Check className="size-2.5" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
