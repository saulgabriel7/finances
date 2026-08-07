"use client";

import { useState } from "react";
import { LoaderCircle, LogOut } from "lucide-react";

import { signOut } from "@/app/actions";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button, type ButtonProps } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

interface SignOutButtonProps {
  className?: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  showLabel?: boolean;
  label?: string;
}

export function SignOutButton({
  className,
  variant = "ghost",
  size = "icon",
  showLabel = false,
  label = "Sair",
}: SignOutButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleSignOut = async () => {
    setLoading(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch {
      // Ignore client signout error
    }
    try {
      await signOut();
    } catch {
      // Ignore NEXT_REDIRECT error
    }
    window.location.href = "/login";
  };

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant={variant}
          size={showLabel && size === "icon" ? "default" : size}
          className={cn("cursor-pointer", size === "icon" && !showLabel && "size-8", className)}
          aria-label={label}
          title={label}
        >
          <LogOut className="size-4" />
          {showLabel && <span>{label}</span>}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Sair da sua conta?</AlertDialogTitle>
          <AlertDialogDescription>
            Você voltará para a tela de acesso. Seus dados continuarão salvos e privados.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading} className="cursor-pointer">Continuar no Fechou!</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleSignOut}
            disabled={loading}
            className="w-full sm:w-auto gap-2 cursor-pointer"
          >
            {loading ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <LogOut className="size-4" />
            )}
            {loading ? "Saindo..." : "Sair da conta"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
