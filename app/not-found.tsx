import Link from "next/link";
import { ArrowLeft, LayoutDashboard } from "lucide-react";

import { BrandMark } from "@/components/brand/brand-mark";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-background px-6 py-16 text-foreground">
      <div className="absolute inset-0 balance-grid opacity-30" aria-hidden="true" />
      <section className="relative w-full max-w-xl text-center">
        <BrandMark className="mx-auto size-12 rounded-xl" priority />
        <p className="mt-8 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
          Erro 404
        </p>
        <h1 className="mt-4 text-4xl font-semibold tracking-[-0.04em] sm:text-6xl">
          Esta página não existe.
        </h1>
        <p className="mx-auto mt-5 max-w-md text-sm leading-7 text-muted-foreground sm:text-base">
          O endereço pode ter mudado ou o link está incompleto. Seus dados financeiros continuam seguros.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/dashboard" className={cn(buttonVariants({ size: "lg" }), "w-full sm:w-auto")}>
            <LayoutDashboard className="size-4" />
            Voltar à visão geral
          </Link>
          <Link href="/login" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full sm:w-auto")}>
            <ArrowLeft className="size-4" />
            Ir para o acesso
          </Link>
        </div>
      </section>
    </main>
  );
}
