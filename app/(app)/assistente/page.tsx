import { FinanceChat } from "@/components/chat/finance-chat";
import type { ConversaItem } from "@/components/chat/chat-sidebar";
import { requireAuthorizedUser } from "@/lib/auth";
import { toChatMessage, type ChatMessage, type ChatMessageRow } from "@/lib/chat";
import { createClient } from "@/lib/supabase/server";

export default async function AssistantPage() {
  const { user } = await requireAuthorizedUser();
  const supabase = await createClient();

  // 1. Carregar conversas do usuário
  const { data: conversasData } = await supabase
    .from("conversas_chat")
    .select("id, titulo, created_at, updated_at")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });

  const conversas = (conversasData || []) as ConversaItem[];

  let activeId: string | null = null;
  let initialMessages: ChatMessage[] = [];

  // 2. Se houver conversas, carregar as mensagens da conversa mais recente
  if (conversas.length > 0) {
    activeId = conversas[0].id;
    const { data: msgsData } = await supabase
      .from("mensagens_chat")
      .select("id,role,conteudo,created_at")
      .eq("user_id", user.id)
      .eq("conversa_id", activeId)
      .order("created_at", { ascending: false })
      .limit(50);

    const rows = ((msgsData ?? []) as ChatMessageRow[]).reverse();
    initialMessages = rows.map(toChatMessage);
  }

  return (
    <main className="flex h-[calc(100dvh-4rem-4.5rem)] w-full flex-col overflow-hidden bg-background md:h-[calc(100dvh-4rem)]">
      <FinanceChat
        initialConversas={conversas}
        initialActiveId={activeId}
        initialMessages={initialMessages}
      />
    </main>
  );
}
