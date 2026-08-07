"use client";

import { FormEvent, useEffect, useRef, useState, useCallback } from "react";
import { ArrowUp, Bot, CloudCheck, LoaderCircle, LockKeyhole, PanelLeftOpen, Sparkles, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PrivateText } from "@/components/privacy/money-visibility";
import { useToast } from "@/components/ui/toaster";
import { ChatSidebar, type ConversaItem } from "@/components/chat/chat-sidebar";
import type { ChatMessage } from "@/lib/chat";
import { cn } from "@/lib/utils";

const suggestions = [
  "Quero preencher o relatório diário de testemunho de hoje",
  "Qual é o saldo atual da nossa equipe de missão?",
  "Gastei R$ 150 em combustível para a equipe hoje",
  "Gerar relatório financeiro em PDF deste mês",
];

const dayFormatter = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "long", year: "numeric" });
const timeFormatter = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" });

function dayKey(value: string) {
  const date = new Date(value);
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

export function FinanceChat({
  initialConversas,
  initialActiveId,
  initialMessages,
}: {
  initialConversas: ConversaItem[];
  initialActiveId: string | null;
  initialMessages: ChatMessage[];
}) {
  const [conversas, setConversas] = useState<ConversaItem[]>(initialConversas);
  const [activeConversaId, setActiveConversaId] = useState<string | null>(initialActiveId);
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [value, setValue] = useState("");
  const [pending, setPending] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [isSidebarOpenMobile, setIsSidebarOpenMobile] = useState(false);

  const endRef = useRef<HTMLDivElement>(null);
  const shouldScrollRef = useRef(true);
  const { toast } = useToast();

  useEffect(() => {
    if (shouldScrollRef.current) endRef.current?.scrollIntoView({ behavior: "smooth" });
    shouldScrollRef.current = true;
  }, [messages, pending]);

  // Atualizar a lista de conversas via API
  const refreshConversas = useCallback(async () => {
    try {
      const res = await fetch("/api/chat/conversas", { cache: "no-store" });
      const data = await res.json();
      if (res.ok && Array.isArray(data.conversas)) {
        setConversas(data.conversas);
      }
    } catch {}
  }, []);

  // Selecionar uma conversa e carregar mensagens
  async function selectConversa(id: string) {
    if (id === activeConversaId) return;
    setActiveConversaId(id);
    setLoadingHistory(true);
    try {
      const res = await fetch(`/api/chat?conversaId=${id}`, { cache: "no-store" });
      const data = await res.json();
      if (res.ok && Array.isArray(data.messages)) {
        setMessages(data.messages);
      }
    } catch {
      toast({ title: "Erro ao carregar conversa", description: "Tente novamente em instantes.", variant: "error" });
    } finally {
      setLoadingHistory(false);
    }
  }

  // Criar nova conversa
  async function handleNewConversa() {
    try {
      const res = await fetch("/api/chat/conversas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ titulo: "Nova conversa" }),
      });
      const data = await res.json();
      if (res.ok && data.conversa) {
        setConversas((prev) => [data.conversa, ...prev]);
        setActiveConversaId(data.conversa.id);
        setMessages([]);
      }
    } catch {
      setActiveConversaId(null);
      setMessages([]);
    }
  }

  // Excluir conversa
  async function handleDeleteConversa(id: string) {
    try {
      const res = await fetch(`/api/chat/conversas?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        setConversas((prev) => prev.filter((c) => c.id !== id));
        if (activeConversaId === id) {
          const remaining = conversas.filter((c) => c.id !== id);
          if (remaining.length > 0) {
            selectConversa(remaining[0].id);
          } else {
            handleNewConversa();
          }
        }
        toast({ title: "Conversa excluída" });
      }
    } catch {
      toast({ title: "Erro ao excluir conversa", variant: "error" });
    }
  }

  // Enviar mensagem
  async function send(event?: FormEvent, preset?: string) {
    event?.preventDefault();
    const content = (preset ?? value).trim();
    if (!content || pending) return;

    const optimisticId = `local-${crypto.randomUUID()}`;
    const optimisticMessage: ChatMessage = { id: optimisticId, role: "user", content, createdAt: new Date().toISOString() };
    setMessages((current) => [...current, optimisticMessage]);
    setValue("");
    setPending(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: content, conversaId: activeConversaId }),
      });
      const data = await response.json();
      const fallbackAssistant: ChatMessage = {
        id: `local-${crypto.randomUUID()}`,
        role: "assistant",
        content: response.ok ? data.answer : data.error || "Não consegui responder agora.",
        createdAt: new Date().toISOString(),
      };

      if (data.conversaId && data.conversaId !== activeConversaId) {
        setActiveConversaId(data.conversaId);
      }

      setMessages((current) => {
        const withSavedUser = current.map((message) => (message.id === optimisticId && data.userMessage ? (data.userMessage as ChatMessage) : message));
        return [...withSavedUser, data.assistantMessage ? (data.assistantMessage as ChatMessage) : fallbackAssistant];
      });

      // Atualizar lista de conversas para refletir o novo título/data
      refreshConversas();

      if (!response.ok) {
        toast({ title: "Assistente indisponível", description: data.error || "Tente novamente em alguns instantes.", variant: "error" });
      } else if (data.transactionCreated) {
        toast({ title: "Despesa registrada", description: "O lançamento e os relatórios foram atualizados automaticamente.", variant: "success" });
      }
    } catch {
      setMessages((current) => [...current, { id: `local-${crypto.randomUUID()}`, role: "assistant", content: "A conexão falhou. Tente novamente em instantes.", createdAt: new Date().toISOString() }]);
      toast({ title: "Falha de conexão", description: "Não foi possível falar com o assistente agora.", variant: "error" });
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="relative flex h-full w-full flex-1 overflow-hidden bg-background">
      {/* Sidebar do Histórico de Conversas Estilo ChatGPT */}
      <ChatSidebar
        conversas={conversas}
        activeId={activeConversaId}
        onSelectConversa={selectConversa}
        onNewConversa={handleNewConversa}
        onDeleteConversa={handleDeleteConversa}
        isOpenMobile={isSidebarOpenMobile}
        onCloseMobile={() => setIsSidebarOpenMobile(false)}
      />

      {/* Área Principal do Chat */}
      <div className="relative flex flex-1 flex-col overflow-hidden bg-background">
        {/* Cabeçalho do Chat */}
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-border/40 bg-card/20 px-4 sm:px-6 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsSidebarOpenMobile(true)}
              className="p-1.5 text-muted-foreground hover:text-foreground md:hidden cursor-pointer rounded-lg hover:bg-accent"
              title="Abrir histórico de conversas"
            >
              <PanelLeftOpen className="size-5" />
            </button>

            <span className="grid size-9 place-items-center rounded-xl bg-primary/15 text-primary border border-primary/20">
              <Bot className="size-5" />
            </span>
            <div>
              <p className="text-sm font-semibold">Assistente de IA Fechou!</p>
              <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <span className="size-1.5 rounded-full bg-positive" /> Groq Llama 3.3 · Conectado à equipe
              </p>
            </div>
          </div>

          <div className="hidden items-center gap-4 text-[11px] text-muted-foreground sm:flex">
            <span className="flex items-center gap-1.5"><CloudCheck className="size-3.5" /> Histórico salvo</span>
            <span className="flex items-center gap-1.5"><LockKeyhole className="size-3.5" /> Privado da equipe</span>
          </div>
        </header>

        {/* Mensagens do Chat */}
        <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8">
          {loadingHistory && (
            <div className="flex items-center justify-center py-20">
              <LoaderCircle className="size-6 animate-spin text-primary" />
            </div>
          )}

          {!loadingHistory && messages.length === 0 && (
            <div className="mx-auto flex max-w-2xl flex-col items-center py-16 text-center">
              <span className="grid size-14 place-items-center rounded-2xl bg-primary/15 text-primary border border-primary/25 shadow-md">
                <Sparkles className="size-7" />
              </span>
              <h2 className="mt-6 text-2xl font-bold tracking-tight">Como posso ajudar a equipe de missão hoje?</h2>
              <p className="mt-2 text-sm text-muted-foreground max-w-md">
                Posso registrar despesas da viagem, consultar saldos na moeda local, ajudar a preencher o relatório diário de testemunho ou gerar PDFs.
              </p>

              {/* Suggestions Grid */}
              <div className="mt-8 grid gap-3 w-full sm:grid-cols-2 text-left">
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => send(undefined, suggestion)}
                    className="flex flex-col justify-between rounded-xl border border-border/60 bg-card/40 p-4 text-xs text-foreground transition-all hover:border-primary/50 hover:bg-card/70 hover:shadow-xs cursor-pointer group"
                  >
                    <span className="font-medium text-foreground/90 group-hover:text-primary transition-colors">{suggestion}</span>
                    <span className="mt-2 text-[10px] text-muted-foreground">Clique para enviar →</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {!loadingHistory && (
            <div className="mx-auto max-w-3xl space-y-6">
              {messages.map((message, index) => {
                const showDay = index === 0 || dayKey(messages[index - 1].createdAt) !== dayKey(message.createdAt);
                return (
                  <div key={message.id}>
                    {showDay && (
                      <div className="mb-6 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground/70">
                        <span className="h-px flex-1 bg-border/50" />
                        <span>{dayFormatter.format(new Date(message.createdAt))}</span>
                        <span className="h-px flex-1 bg-border/50" />
                      </div>
                    )}
                    <div className={cn("flex gap-3", message.role === "user" && "justify-end")}>
                      {message.role === "assistant" && (
                        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/15 text-primary border border-primary/25 mt-0.5">
                          <Bot className="size-4" />
                        </span>
                      )}
                      <div
                        className={cn(
                          "max-w-[85%] rounded-2xl px-4 py-3.5 shadow-xs",
                          message.role === "user"
                            ? "rounded-tr-xs bg-primary text-primary-foreground font-medium"
                            : "rounded-tl-xs bg-card/60 border border-border/50 text-foreground backdrop-blur-md"
                        )}
                      >
                        <div className="whitespace-pre-wrap text-sm leading-relaxed">
                          <PrivateText>{message.content}</PrivateText>
                        </div>
                        <p className={cn("mt-1.5 text-[9px]", message.role === "user" ? "text-primary-foreground/75" : "text-muted-foreground")}>{timeFormatter.format(new Date(message.createdAt))}</p>
                      </div>
                      {message.role === "user" && (
                        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-muted-foreground border border-border/50 mt-0.5">
                          <UserRound className="size-4" />
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
              {pending && (
                <div className="flex items-center gap-3">
                  <span className="grid size-8 place-items-center rounded-full bg-primary/15 text-primary border border-primary/25">
                    <Bot className="size-4" />
                  </span>
                  <div className="rounded-2xl rounded-tl-xs bg-card/60 border border-border/50 px-4 py-3.5 backdrop-blur-md">
                    <LoaderCircle className="size-4 animate-spin text-primary" />
                  </div>
                </div>
              )}
              <div ref={endRef} />
            </div>
          )}
        </div>

        {/* Rodapé: Input de Envio */}
        <div className="border-t border-border/40 bg-card/20 p-3 pb-safe backdrop-blur-md sm:p-4">
          <form onSubmit={(event) => send(event)} className="mx-auto flex max-w-3xl items-end gap-2.5 rounded-2xl border border-border/60 bg-card/60 p-2.5 backdrop-blur-md focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/15 shadow-sm">
            <textarea
              value={value}
              onChange={(event) => setValue(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void send();
                }
              }}
              rows={1}
              maxLength={2000}
              placeholder="Pergunte ou diga: gastei 100 com transporte da equipe..."
              className="max-h-32 min-h-10 flex-1 resize-none bg-transparent px-2.5 py-1.5 text-sm outline-none placeholder:text-muted-foreground/70"
            />
            <Button type="submit" size="icon" className="shrink-0 rounded-xl cursor-pointer" disabled={!value.trim() || pending} aria-label="Enviar mensagem">
              <ArrowUp className="size-4" />
            </Button>
          </form>
          <p className="mt-2 text-center text-[10px] text-muted-foreground/70">A IA pode errar. Confirme os valores antes de tomar decisões financeiras.</p>
        </div>
      </div>
    </div>
  );
}
