export type ChatRole = "user" | "assistant";

export type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: string;
};

export type ChatMessageRow = {
  id: string;
  role: string;
  conteudo: string;
  created_at: string;
};

export function toChatMessage(row: ChatMessageRow): ChatMessage {
  return {
    id: row.id,
    role: row.role === "assistant" ? "assistant" : "user",
    content: row.conteudo,
    createdAt: row.created_at,
  };
}
