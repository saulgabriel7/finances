"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Bot, CalendarCheck, LayoutDashboard, Settings } from "lucide-react";
import { BrandMark } from "@/components/brand/brand-mark";
import { useTranslation } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";

export function DesktopNav() {
  const pathname = usePathname();
  const { t } = useTranslation();

  const navigation = [
    { href: "/dashboard", label: t("navOverview"), icon: LayoutDashboard },
    { href: "/relatorios", label: t("navReports"), icon: BarChart3 },
    { href: "/relatorio-diario", label: t("navDailyReport"), icon: CalendarCheck },
    { href: "/assistente", label: t("navAssistant"), icon: Bot },
    { href: "/configuracoes", label: t("navSettings"), icon: Settings },
  ];

  return (
    <nav className="mt-10 space-y-1 px-3">
      <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">{t("navMissionManagement")}</p>
      {navigation.map((item) => {
        const active = pathname === item.href;
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground cursor-pointer transition hover:bg-accent hover:text-foreground",
              active && "bg-accent text-foreground font-semibold",
            )}
          >
            <Icon className={cn("size-[18px]", active && "text-primary")} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function MobileNav() {
  const pathname = usePathname();
  const { t } = useTranslation();

  const navigation = [
    { href: "/dashboard", label: t("navOverview"), icon: LayoutDashboard },
    { href: "/relatorios", label: t("navReports"), icon: BarChart3 },
    { href: "/relatorio-diario", label: t("navDailyReport"), icon: CalendarCheck },
    { href: "/assistente", label: t("navAssistant"), icon: Bot },
    { href: "/configuracoes", label: t("navSettings"), icon: Settings },
  ];

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-card/95 px-2 pb-[max(0.625rem,env(safe-area-inset-bottom))] pt-2.5 shadow-[0_-1px_6px_rgba(0,0,0,.25)] backdrop-blur-xl md:hidden">
      {navigation.map((item) => {
        const active = pathname === item.href;
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn("flex flex-col items-center gap-1 py-1 text-[10px] font-medium text-muted-foreground cursor-pointer transition-colors", active && "text-primary font-semibold")}
          >
            <Icon className="size-5" />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function Brand() {
  return (
    <Link href="/dashboard" className="flex items-center gap-2.5 px-3 font-bold tracking-tight cursor-pointer">
      <BrandMark priority />
      Fechou!
    </Link>
  );
}
