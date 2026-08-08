import { cookies } from "next/headers";
import { DesktopNav, MobileNav, Brand } from "@/components/layout/app-nav";
import { QuickAddDialog } from "@/components/layout/quick-add-dialog";
import { SignOutButton } from "@/components/layout/sign-out-button";
import { MoneyVisibilityProvider } from "@/components/privacy/money-visibility";
import { LanguageProvider } from "@/lib/i18n/context";
import { LanguageSelector } from "@/components/i18n/language-selector";
import { LanguageModalDialog } from "@/components/i18n/language-modal-dialog";
import { TranslatedText } from "@/components/i18n/translated-text";
import { requireAuthorizedUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { LanguageCode } from "@/lib/i18n/dictionaries";
import { FloatingFinanceChat } from "@/components/chat/floating-finance-chat";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { name, user } = await requireAuthorizedUser();
  const cookieStore = await cookies();
  const supabase = await createClient();

  // Buscar preferência de idioma do usuário no perfil
  const { data: profile } = await supabase
    .from("perfis")
    .select("idioma")
    .eq("user_id", user.id)
    .maybeSingle();

  const cookieLang = cookieStore.get("fechou_lang")?.value as LanguageCode | undefined;
  const userLang: LanguageCode = (profile?.idioma as LanguageCode) || cookieLang || "pt";

  const initials = name.split(" ").slice(0, 2).map((part) => part[0]).join("").toUpperCase();

  return (
    <LanguageProvider initialLang={userLang}>
      <MoneyVisibilityProvider>
        {/* Modal de Escolha de Idioma no 1º Login */}
        <LanguageModalDialog userLanguage={userLang} />

        <div className="min-h-screen bg-background">
          <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-border bg-card md:flex md:flex-col">
            <div className="px-3 pt-6"><Brand /></div>
            <DesktopNav />
            <div className="mt-auto border-t border-border p-4">
              <div className="flex items-center gap-3 rounded-xl p-2">
                <div className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/12 text-xs font-bold text-primary">{initials}</div>
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{name}</p><p className="truncate text-[11px] text-muted-foreground">{user.email}</p></div>
                <SignOutButton />
              </div>
            </div>
          </aside>

          <div className="md:pl-64">
            {/* CABEÇALHO LIMPO E FOCADO NA MISSÃO */}
            <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-background/85 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
              <div className="md:hidden"><Brand /></div>
              <div className="hidden md:block"><p className="text-xs font-semibold text-muted-foreground"><TranslatedText translationKey="navMissionManagement" /></p></div>
              <div className="flex items-center gap-2">
                <LanguageSelector />
                <QuickAddDialog />
                <SignOutButton className="md:hidden" />
              </div>
            </header>
            <div className="min-h-[calc(100dvh-4rem)] pb-20 md:pb-0">{children}</div>
          </div>
          <MobileNav />
          <FloatingFinanceChat />
        </div>
      </MoneyVisibilityProvider>
    </LanguageProvider>
  );
}
