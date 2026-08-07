"use client";

import * as React from "react";
import { Toast as ToastPrimitive } from "radix-ui";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";

import { cn } from "@/lib/utils";

type ToastVariant = "success" | "error" | "warning" | "info";

type ToastInput = {
  title: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number;
};

type ToastEntry = ToastInput & { id: number };
type ToastContextValue = { toast: (input: ToastInput) => void };

const ToastContext = React.createContext<ToastContextValue | null>(null);

const variantStyles: Record<ToastVariant, string> = {
  success: "text-positive",
  error: "text-negative",
  warning: "text-primary",
  info: "text-foreground",
};

const variantIcons: Record<ToastVariant, React.ElementType> = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastEntry[]>([]);
  const idRef = React.useRef(0);

  const toast = React.useCallback((input: ToastInput) => {
    idRef.current += 1;
    const entry: ToastEntry = {
      ...input,
      id: idRef.current,
      variant: input.variant ?? "info",
    };

    setToasts((current) => [...current, entry].slice(-4));
  }, []);

  const removeToast = React.useCallback((id: number) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      <ToastPrimitive.Provider swipeDirection="right">
        {children}
        {toasts.map((item) => {
          const variant = item.variant ?? "info";
          const Icon = variantIcons[variant];

          return (
            <ToastPrimitive.Root
              key={item.id}
              open
              duration={item.duration ?? 4200}
              onOpenChange={(open) => {
                if (!open) removeToast(item.id);
              }}
              className="toast-item relative grid grid-cols-[auto_1fr_auto] items-start gap-3 overflow-hidden rounded-2xl border border-border/90 bg-card/95 p-4 text-card-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_20px_70px_rgba(0,0,0,0.45)] backdrop-blur-xl"
            >
              <span
                className={cn(
                  "mt-0.5 grid size-8 shrink-0 place-items-center rounded-full border border-current/20 bg-current/5",
                  variantStyles[variant],
                )}
                aria-hidden="true"
              >
                <Icon className="size-4" />
              </span>

              <span className="min-w-0">
                <ToastPrimitive.Title className="text-sm font-semibold tracking-tight">
                  {item.title}
                </ToastPrimitive.Title>
                {item.description ? (
                  <ToastPrimitive.Description className="mt-1 text-sm leading-5 text-muted-foreground">
                    {item.description}
                  </ToastPrimitive.Description>
                ) : null}
              </span>

              <ToastPrimitive.Close
                className="rounded-full p-1.5 text-muted-foreground transition hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="Fechar alerta"
              >
                <X className="size-4" />
              </ToastPrimitive.Close>
            </ToastPrimitive.Root>
          );
        })}
        <ToastPrimitive.Viewport className="fixed inset-x-4 bottom-20 z-[100] flex max-h-[calc(100vh-6rem)] flex-col gap-3 outline-none md:inset-x-auto md:bottom-auto md:right-6 md:top-6 md:w-[390px]" />
      </ToastPrimitive.Provider>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = React.useContext(ToastContext);

  if (!context) {
    throw new Error("useToast deve ser usado dentro de ToastProvider.");
  }

  return context;
}
