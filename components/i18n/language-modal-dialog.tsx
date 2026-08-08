"use client";

import { useEffect, useState } from "react";
import { Check, Globe, Sparkles } from "lucide-react";
import { supportedLanguages, type LanguageCode } from "@/lib/i18n/dictionaries";
import { useTranslation } from "@/lib/i18n/context";
import { updateUserLanguage } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export function LanguageModalDialog({ userLanguage }: { userLanguage?: string }) {
  const { lang, setLang } = useTranslation();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<LanguageCode>(lang);

  useEffect(() => {
    // Se o usuário ainda não confirmou o idioma no navegador/localStorage, abrir o modal de escolha ao logar
    const hasChosen = localStorage.getItem("fechou_lang_prompted");
    if (!hasChosen) {
      const initial = (userLanguage as LanguageCode) || lang;
      const timer = setTimeout(() => {
        setSelected(initial);
        setOpen(true);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [userLanguage, lang]);

  function handleConfirm() {
    setLang(selected);
    try {
      localStorage.setItem("fechou_lang_prompted", "true");
    } catch {}
    setOpen(false);

    const formData = new FormData();
    formData.set("idioma", selected);
    updateUserLanguage(formData).catch(() => {});
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="text-center sm:text-left">
          <div className="mx-auto sm:mx-0 grid size-10 place-items-center rounded-2xl bg-primary/10 text-primary mb-2">
            <Globe className="size-5" />
          </div>
          <DialogTitle className="text-lg font-bold">
            Selecione seu idioma / Select your language
          </DialogTitle>
          <DialogDescription className="text-xs">
            Escolha o idioma de sua preferência para navegar pelo sistema da missão.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-2.5 py-3">
          {supportedLanguages.map((l) => {
            const isSelected = selected === l.code;
            return (
              <button
                key={l.code}
                type="button"
                onClick={() => setSelected(l.code)}
                className={cn(
                  "flex cursor-pointer items-center justify-between rounded-xl border p-3 text-left transition-[border-color,background-color,color]",
                  isSelected
                    ? "border-primary bg-primary/10 shadow-sm"
                    : "border-border bg-card/60 hover:bg-accent/60",
                )}
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl leading-none">{l.flag}</span>
                  <div>
                    <p className="font-bold text-sm text-foreground">{l.nativeName}</p>
                    <p className="text-xs text-muted-foreground">{l.name}</p>
                  </div>
                </div>
                {isSelected && (
                  <span className="grid size-6 place-items-center rounded-full bg-primary text-primary-foreground">
                    <Check className="size-3.5" />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" onClick={handleConfirm} className="w-full sm:w-auto gap-2 font-semibold cursor-pointer">
            <Sparkles className="size-4" /> Confirmar / Confirm
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
