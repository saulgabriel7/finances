import { Skeleton } from "@/components/ui/skeleton";

export default function AppLoading() {
  return (
    <main className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8" aria-busy="true" aria-live="polite">
      <div role="status" className="flex items-center gap-3 text-sm text-muted-foreground">
        <span className="flex gap-1.5" aria-hidden="true">
          <span className="loading-dot size-1.5 rounded-full bg-primary" />
          <span className="loading-dot size-1.5 rounded-full bg-primary" />
          <span className="loading-dot size-1.5 rounded-full bg-primary" />
        </span>
        Atualizando sua visão financeira…
      </div>
      <Skeleton className="h-10 w-64 max-w-full" />
      <div className="grid gap-4 md:grid-cols-3">
        <Skeleton className="h-40" />
        <Skeleton className="h-40" />
        <Skeleton className="h-40" />
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Skeleton className="h-80" />
        <Skeleton className="h-80" />
      </div>
    </main>
  );
}
