"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function RestrictedAccessCheck() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [lastCheck, setLastCheck] = useState<Date | null>(null);

  function checkAgain() {
    startTransition(() => {
      router.refresh();
      setLastCheck(new Date());
    });
  }

  useEffect(() => {
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") checkAgain();
    }, 15_000);
    return () => window.clearInterval(interval);
  });

  return (
    <div className="space-y-2">
      <Button type="button" onClick={checkAgain} disabled={pending} className="w-full">
        {pending ? <LoaderCircle className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
        {pending ? "Verificando…" : "Verificar novamente"}
      </Button>
      <p className="text-[11px] text-muted-foreground" aria-live="polite">
        {lastCheck ? `Última verificação: ${lastCheck.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}.` : "Esta tela verifica automaticamente enquanto estiver aberta."}
      </p>
    </div>
  );
}
