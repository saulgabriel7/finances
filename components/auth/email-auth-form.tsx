"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Lock, LogIn, Mail, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

function formatAuthError(err: unknown): string {
  if (!err) return "Ocorreu um erro ao processar. Tente novamente.";
  if (typeof err === "string") return err;
  if (typeof err === "object" && err !== null) {
    const obj = err as Record<string, unknown>;
    const msg = typeof obj.message === "string" ? obj.message : typeof obj.error_description === "string" ? obj.error_description : "";
    if (msg) {
      if (msg.includes("Invalid login credentials")) return "E-mail ou senha incorretos.";
      if (msg.includes("Email not confirmed")) return "E-mail ainda não confirmado. Verifique sua caixa de entrada.";
      if (msg.includes("email rate limit exceeded")) return "Limite de envios atingido. Aguarde alguns minutos ou desative a confirmação no Supabase.";
      if (msg.includes("already registered")) return "Este e-mail já possui uma conta. Tente fazer login.";
      if (msg.includes("Password should be at least")) return "A senha deve ter pelo menos 6 caracteres.";
      return msg;
    }
  }
  return "Não foi possível autenticar. Revise seu e-mail e senha.";
}

export function EmailAuthForm({ disabled = false }: { disabled?: boolean }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email || !password) return;

    setLoading(true);
    setError(null);
    setSuccess(null);

    const supabase = createClient();
    const cleanEmail = email.trim().toLowerCase();

    try {
      if (mode === "login") {
        const { data, error: signInError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (signInError) {
          setLoading(false);
          setError(formatAuthError(signInError));
          return;
        }

        if (data.session) {
          router.refresh();
          window.location.href = "/dashboard";
        } else {
          setLoading(false);
          setError("Sessão não iniciada. Verifique se o e-mail está confirmado.");
        }
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
        });

        if (signUpError) {
          setLoading(false);
          setError(formatAuthError(signUpError));
          return;
        }

        if (data.session) {
          router.refresh();
          window.location.href = "/dashboard";
        } else {
          setLoading(false);
          setSuccess("Conta criada! Se o seu Supabase exigir confirmação de e-mail, verifique sua caixa de entrada ou confirme pelo painel.");
        }
      }
    } catch (err) {
      setLoading(false);
      setError(formatAuthError(err));
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-border/60 bg-accent/40 p-1.5 text-sm font-semibold text-muted-foreground backdrop-blur-sm">
        <button
          type="button"
          onClick={() => {
            setMode("login");
            setError(null);
            setSuccess(null);
          }}
          className={cn(
            "flex cursor-pointer items-center justify-center gap-2 rounded-xl py-2.5 transition-[background-color,color,box-shadow] duration-200",
            mode === "login"
              ? "bg-primary text-primary-foreground shadow-md shadow-primary/25"
              : "hover:bg-accent hover:text-foreground",
          )}
        >
          <LogIn className="size-4" />
          Entrar
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("register");
            setError(null);
            setSuccess(null);
          }}
          className={cn(
            "flex cursor-pointer items-center justify-center gap-2 rounded-xl py-2.5 transition-[background-color,color,box-shadow] duration-200",
            mode === "register"
              ? "bg-primary text-primary-foreground shadow-md shadow-primary/25"
              : "hover:bg-accent hover:text-foreground",
          )}
        >
          <UserPlus className="size-4" />
          Criar conta
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="space-y-1.5">
          <Label htmlFor="auth-email">E-mail</Label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <Input
              id="auth-email"
              type="email"
              placeholder="seu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={disabled || loading}
              className="pl-10"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="auth-password">Senha</Label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <Input
              id="auth-password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
              disabled={disabled || loading}
              className="pl-10"
            />
          </div>
        </div>

        {error && (
          <p className="rounded-lg border border-destructive/30 bg-destructive/10 p-2.5 text-xs leading-5 text-negative">
            {error}
          </p>
        )}

        {success && (
          <p className="rounded-lg border border-positive/30 bg-positive/10 p-2.5 text-xs leading-5 text-positive">
            {success}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full cursor-pointer" disabled={disabled || loading}>
          {loading ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : mode === "login" ? (
            "Entrar com E-mail"
          ) : (
            "Cadastrar com E-mail"
          )}
        </Button>
      </form>
    </div>
  );
}
