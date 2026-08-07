"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toaster";
import { createClient } from "@/lib/supabase/client";

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
      <path fill="#4285F4" d="M21.6 12.23c0-.71-.06-1.4-.2-2.07H12v3.92h5.37a4.6 4.6 0 0 1-2 3.01v2.55h3.24c1.9-1.75 3-4.33 3-7.41Z" />
      <path fill="#34A853" d="M12 22c2.7 0 4.98-.9 6.64-2.42l-3.24-2.55c-.9.6-2.05.96-3.4.96-2.6 0-4.8-1.76-5.6-4.12H3.05v2.62A10 10 0 0 0 12 22Z" />
      <path fill="#FBBC05" d="M6.4 13.87A6 6 0 0 1 6.08 12c0-.65.11-1.29.32-1.87V7.51H3.05A10 10 0 0 0 2 12c0 1.62.39 3.15 1.05 4.49l3.35-2.62Z" />
      <path fill="#EA4335" d="M12 6.01c1.47 0 2.79.51 3.83 1.5l2.88-2.88A9.66 9.66 0 0 0 12 2a10 10 0 0 0-8.95 5.51L6.4 10.13C7.2 7.77 9.4 6.01 12 6.01Z" />
    </svg>
  );
}

export function GoogleLoginButton({ disabled = false }: { disabled?: boolean }) {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  async function signIn() {
    setLoading(true);
    const supabase = createClient();
    const origin = window.location.origin;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${origin}/auth/callback` },
    });
    if (error) {
      setLoading(false);
      toast({ title: "Não foi possível entrar", description: error.message, variant: "error", duration: 6000 });
    }
  }

  return (
    <Button size="lg" className="w-full" onClick={signIn} disabled={disabled || loading}>
      {loading ? <LoaderCircle className="size-4 animate-spin" /> : <GoogleMark />}
      {loading ? "Conectando…" : "Entrar com Google"}
    </Button>
  );
}
