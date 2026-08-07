import * as React from "react";
import { cn } from "@/lib/utils";

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn("h-11 w-full rounded-lg border border-input bg-background px-3 text-sm shadow-[inset_0_1px_2px_rgba(0,0,0,0.12)] outline-none transition placeholder:text-muted-foreground focus:border-primary/70 focus:ring-2 focus:ring-primary/15 disabled:opacity-50", className)} {...props} />;
}
