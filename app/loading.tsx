import { BrandMark } from "@/components/brand/brand-mark";

export default function Loading() {
  return (
    <main
      className="grid min-h-screen place-items-center bg-background px-6 text-foreground"
      aria-busy="true"
      aria-live="polite"
    >
      <section className="flex max-w-sm flex-col items-center text-center" role="status">
        <BrandMark className="size-14 rounded-2xl" priority />
        <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          Fechou!
        </p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight">
          Organizando sua visão financeira
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Carregando saldos, contas e projeções com segurança.
        </p>
        <span className="mt-7 flex items-center gap-2" aria-hidden="true">
          <span className="loading-dot size-1.5 rounded-full bg-primary" />
          <span className="loading-dot size-1.5 rounded-full bg-primary" />
          <span className="loading-dot size-1.5 rounded-full bg-primary" />
        </span>
      </section>
    </main>
  );
}
