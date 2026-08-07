"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="grid min-h-screen place-items-center p-6">
      <div className="max-w-md text-center">
        <AlertTriangle className="mx-auto mb-5 size-10 text-primary" />
        <h1 className="text-2xl font-bold">Algo saiu do trilho</h1>
        <p className="mt-2 text-sm text-muted-foreground">Seus dados continuam seguros. Tente carregar esta tela novamente.</p>
        <Button className="mt-6" onClick={reset}>Tentar novamente</Button>
      </div>
    </main>
  );
}
