"use client";

import { useMemo, useState } from "react";
import { MessageSquare, PanelLeftClose, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n/context";

export type ConversaItem = {
  id: string;
  titulo: string;
  created_at: string;
  updated_at: string;
};

export function ChatSidebar({
  conversas,
  activeId,
  onSelectConversa,
  onNewConversa,
  onDeleteConversa,
  onRenameConversa,
  isOpenMobile,
  onCloseMobile,
}: {
  conversas: ConversaItem[];
  activeId: string | null;
  onSelectConversa: (id: string) => void;
  onNewConversa: () => void;
  onDeleteConversa: (id: string) => void;
  onRenameConversa: (id: string, currentTitle: string) => void;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
}) {
  const [search, setSearch] = useState("");
  const { t } = useTranslation();

  const filtered = useMemo(() => {
    if (!search.trim()) return conversas;
    const q = search.toLowerCase();
    return conversas.filter((c) => c.titulo.toLowerCase().includes(q));
  }, [conversas, search]);

  const grouped = useMemo(() => {
    const today: ConversaItem[] = [];
    const yesterday: ConversaItem[] = [];
    const last7Days: ConversaItem[] = [];
    const older: ConversaItem[] = [];

    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);

    const yesterdayDate = new Date(now);
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterdayStr = yesterdayDate.toISOString().slice(0, 10);

    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    filtered.forEach((c) => {
      const d = new Date(c.updated_at || c.created_at);
      const dateStr = d.toISOString().slice(0, 10);

      if (dateStr === todayStr) {
        today.push(c);
      } else if (dateStr === yesterdayStr) {
        yesterday.push(c);
      } else if (d >= sevenDaysAgo) {
        last7Days.push(c);
      } else {
        older.push(c);
      }
    });

    return [
      { label: t("chatToday"), items: today },
      { label: t("chatYesterday"), items: yesterday },
      { label: t("chatLastSevenDays"), items: last7Days },
      { label: t("chatOlder"), items: older },
    ].filter((g) => g.items.length > 0);
  }, [filtered, t]);

  return (
    <aside
      className={cn(
        "flex h-full w-72 shrink-0 flex-col border-r border-border/40 bg-card/30 backdrop-blur-xl transition-[transform,box-shadow] duration-200",
        "fixed top-0 bottom-20 left-0 z-40 md:relative md:inset-y-0 md:bottom-0",
        isOpenMobile ? "translate-x-0 shadow-2xl" : "-translate-x-full md:translate-x-0",
      )}
    >
      {/* Topo: Botão Nova Conversa */}
      <div className="p-3.5 border-b border-border/40 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <Button
            type="button"
            onClick={() => {
              onNewConversa();
              if (onCloseMobile) onCloseMobile();
            }}
            className="w-full justify-start gap-2 text-xs font-semibold cursor-pointer shadow-xs"
          >
            <Plus className="size-4" /> {t("chatNewConversation")}
          </Button>

          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="p-2 text-muted-foreground hover:text-foreground md:hidden cursor-pointer rounded-lg hover:bg-accent"
              aria-label={t("chatCloseHistory")}
            >
              <PanelLeftClose className="size-4" />
            </button>
          )}
        </div>

        {/* Busca nas conversas */}
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
          <Input
            type="text"
            placeholder={t("chatSearchConversation")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-8.5 pl-8 text-xs bg-background/50 border-border/40 focus:border-primary/40"
          />
        </div>
      </div>

      {/* Lista de Tópicos Agrupados */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-4">
        {grouped.length > 0 ? (
          grouped.map((group) => (
            <div key={group.label} className="space-y-1">
              <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground/70">
                {group.label}
              </p>
              {group.items.map((item) => {
                const isActive = item.id === activeId;
                return (
                  <div
                    key={item.id}
                    className="group relative"
                  >
                    <button
                    type="button"
                    className={cn(
                      "flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 pr-16 text-left text-xs transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                      isActive
                        ? "bg-primary/15 border border-primary/25 text-foreground font-semibold shadow-xs"
                        : "hover:bg-accent/50 text-muted-foreground hover:text-foreground border border-transparent",
                    )}
                    onClick={() => {
                      onSelectConversa(item.id);
                      if (onCloseMobile) onCloseMobile();
                    }}
                  >
                    <div className="flex items-center gap-2 min-w-0 pr-6">
                      <MessageSquare className={cn("size-3.5 shrink-0", isActive ? "text-primary" : "text-muted-foreground")} />
                      <span className="truncate">{item.titulo || t("chatUntitled")}</span>
                    </div>

                    </button>
                    <button
                      type="button"
                      onClick={() => onRenameConversa(item.id, item.titulo)}
                      className="absolute right-8 top-1/2 -translate-y-1/2 cursor-pointer rounded-md p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-accent hover:text-foreground focus:opacity-100 group-hover:opacity-100 group-focus-within:opacity-100"
                      aria-label={`${t("chatRenameConversation")}: ${item.titulo || t("chatUntitled")}`}
                    >
                      <Pencil className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteConversa(item.id);
                      }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer rounded-md p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-destructive/10 hover:text-destructive focus:opacity-100 group-hover:opacity-100 group-focus-within:opacity-100"
                      aria-label={`${t("chatDeleteConversation")}: ${item.titulo || t("chatUntitled")}`}
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          ))
        ) : (
          <div className="py-12 text-center text-xs text-muted-foreground">
            {search ? t("chatNoResults") : t("chatNoHistory")}
          </div>
        )}
      </div>
    </aside>
  );
}
