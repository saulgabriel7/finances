import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, LockKeyhole, Sparkles } from "lucide-react";
import { BrandMark } from "@/components/brand/brand-mark";
import { EmailAuthForm } from "@/components/auth/email-auth-form";
import { GoogleLoginButton } from "@/components/auth/google-login-button";
import { getAuthorizedUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Acesso" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const configured = isSupabaseConfigured();
  if (configured) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const authorized = await getAuthorizedUser();
      if (!authorized) redirect("/restrito");
      redirect(authorized.onboardingCompleted ? "/dashboard" : "/onboarding");
    }
  }
  const { erro } = await searchParams;

  return (
    <main className="relative min-h-screen overflow-hidden bg-background">
      <div className="absolute inset-0 balance-grid opacity-40" />
      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
        <Link href="/" className="flex items-center gap-2.5 font-bold tracking-tight">
          <BrandMark className="size-9" priority />
          Fechou!
        </Link>
      </header>

      <div className="relative z-10 mx-auto grid min-h-[calc(100vh-80px)] max-w-7xl items-center gap-14 px-6 pb-16 lg:grid-cols-[1.2fr_.8fr] lg:px-10">
        <section className="max-w-2xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-3 py-1.5 text-xs text-muted-foreground backdrop-blur">
            <Sparkles className="size-3.5 text-primary" /> HJ Team
          </div>
          <h1 className="max-w-xl text-4xl font-semibold leading-[1.08] tracking-[-0.045em] sm:text-6xl lg:text-7xl">
            Organize-se para os 120 dias de Testemunho! 
          </h1>
          <p className="mt-6 max-w-lg text-base leading-7 text-muted-foreground sm:text-lg">
            Organize as contas, acompanhe o mês e projeta o saldo da sua equipe sem planilhas confusas. Tudo em um só lugar.
          </p>
          <div className="mt-10 hidden gap-8 text-sm text-muted-foreground sm:flex">
            <span className="flex items-center gap-2"><LockKeyhole className="size-4 text-positive" /> Dados isolados por conta</span>
            <span className="flex items-center gap-2"><ArrowUpRight className="size-4 text-primary" /> Projeção mês a mês</span>
          </div>
        </section>

        <section className="mx-auto w-full max-w-md rounded-3xl border border-border bg-card/85 p-6 shadow-2xl shadow-black/10 backdrop-blur-xl sm:p-8">
          <div className="mb-6">
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Área privada</span>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight">Acesse sua visão financeira</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">Entre com Google ou utilize seu e-mail e senha.</p>
          </div>
          
          <GoogleLoginButton disabled={!configured} />

          <div className="relative my-6 text-center text-xs">
            <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-border" /></div>
            <span className="relative bg-card px-3 text-muted-foreground uppercase tracking-wider text-[10px] font-semibold">ou</span>
          </div>

          <EmailAuthForm disabled={!configured} />

          {erro && <p className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-negative">Não foi possível entrar. Tente novamente.</p>}
          {!configured && (
            <p className="mt-4 rounded-lg border border-primary/25 bg-primary/8 p-3 text-xs leading-5 text-muted-foreground">
              Ambiente ainda não configurado. Copie <code className="text-foreground">.env.example</code> para <code className="text-foreground">.env.local</code> e adicione as credenciais.
            </p>
          )}
          <p className="mt-6 text-center text-[11px] leading-5 text-muted-foreground">Acesso restrito a pessoas convidadas. Ao continuar, você concorda com o uso seguro dos seus dados para operar o serviço.</p>
        </section>
      </div>
    </main>
  );
}
