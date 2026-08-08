"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Bot, LoaderCircle, X } from "lucide-react";
import { FinanceChat } from "@/components/chat/finance-chat";
import type { ConversaItem } from "@/components/chat/chat-sidebar";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n/context";
import type { ChatMessage } from "@/lib/chat";

type InitialChat = {
  conversas: ConversaItem[];
  activeId: string | null;
  messages: ChatMessage[];
};

export function FloatingFinanceChat() {
  const pathname = usePathname();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [initial, setInitial] = useState<InitialChat | null>(null);

  if (pathname === "/assistente") return null;

  async function openChat() {
    setOpen(true);
    if (initial || loading) return;
    setLoading(true);
    try {
      const conversationsResponse = await fetch("/api/chat/conversas", { cache: "no-store" });
      const conversationsData = await conversationsResponse.json();
      const conversas = conversationsResponse.ok && Array.isArray(conversationsData.conversas)
        ? conversationsData.conversas as ConversaItem[]
        : [];
      const activeId = conversas[0]?.id ?? null;
      let messages: ChatMessage[] = [];
      if (activeId) {
        const messagesResponse = await fetch(`/api/chat?conversaId=${activeId}`, { cache: "no-store" });
        const messagesData = await messagesResponse.json();
        if (messagesResponse.ok && Array.isArray(messagesData.messages)) messages = messagesData.messages;
      }
      setInitial({ conversas, activeId, messages });
    } catch {
      setInitial({ conversas: [], activeId: null, messages: [] });
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        size="icon"
        onClick={open ? () => setOpen(false) : openChat}
        aria-label={open ? t("chatFloatingClose") : t("chatFloatingOpen")}
        aria-expanded={open}
        className="fixed bottom-24 right-4 z-50 size-13 rounded-full shadow-2xl md:bottom-6 md:right-6"
      >
        {open ? <X className="size-5" /> : <Bot className="size-5" />}
      </Button>

      <section
        role="dialog"
        aria-label={t("chatAssistantTitle")}
        aria-hidden={!open}
        className={`${open ? "flex" : "hidden"} fixed inset-x-3 bottom-40 top-20 z-40 overflow-hidden rounded-2xl border border-border bg-background shadow-2xl md:inset-auto md:bottom-22 md:right-6 md:h-[min(720px,calc(100dvh-7rem))] md:w-[min(760px,calc(100vw-3rem))]`}
      >
        {loading || !initial ? (
          <div className="grid flex-1 place-items-center"><LoaderCircle className="size-6 animate-spin text-primary" /></div>
        ) : (
          <FinanceChat
            initialConversas={initial.conversas}
            initialActiveId={initial.activeId}
            initialMessages={initial.messages}
          />
        )}
      </section>
    </>
  );
}
