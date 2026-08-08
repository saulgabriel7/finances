import { NextResponse } from "next/server";
import { getAuthorizedUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const authorized = await getAuthorizedUser();
  if (!authorized) {
    return NextResponse.json({ error: "Sessão inválida ou acesso não autorizado." }, { status: 401 });
  }

  const supabase = await createClient();

  // Buscar todas as conversas do usuário
  const { data, error } = await supabase
    .from("conversas_chat")
    .select("id, titulo, created_at, updated_at")
    .eq("user_id", authorized.user.id)
    .order("updated_at", { ascending: false });

  if (error) {
    console.error("Erro ao buscar conversas:", error.message);
    return NextResponse.json({ error: "Não foi possível carregar o histórico de conversas." }, { status: 500 });
  }

  return NextResponse.json({ conversas: data || [] });
}

export async function POST(request: Request) {
  const authorized = await getAuthorizedUser();
  if (!authorized) {
    return NextResponse.json({ error: "Sessão inválida ou acesso não autorizado." }, { status: 401 });
  }

  let body: { titulo?: string } = {};
  try {
    body = await request.json();
  } catch {}

  const titulo = typeof body.titulo === "string" && body.titulo.trim() ? body.titulo.trim().slice(0, 100) : "Nova conversa";

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("conversas_chat")
    .insert({ user_id: authorized.user.id, titulo })
    .select("id, titulo, created_at, updated_at")
    .single();

  if (error || !data) {
    console.error("Erro ao criar conversa:", error?.message);
    return NextResponse.json({ error: "Não foi possível criar uma nova conversa." }, { status: 500 });
  }

  return NextResponse.json({ conversa: data });
}

export async function PATCH(request: Request) {
  const authorized = await getAuthorizedUser();
  if (!authorized) {
    return NextResponse.json({ error: "Sessão inválida ou acesso não autorizado." }, { status: 401 });
  }

  let body: { id?: unknown; titulo?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
  }

  const id = typeof body.id === "string" ? body.id : "";
  const titulo = typeof body.titulo === "string" ? body.titulo.trim().slice(0, 100) : "";
  if (!id || !titulo) return NextResponse.json({ error: "Informe um título válido." }, { status: 400 });

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("conversas_chat")
    .update({ titulo, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", authorized.user.id)
    .select("id,titulo,created_at,updated_at")
    .maybeSingle();

  if (error || !data) return NextResponse.json({ error: "Conversa não encontrada." }, { status: 404 });
  return NextResponse.json({ conversa: data });
}

export async function DELETE(request: Request) {
  const authorized = await getAuthorizedUser();
  if (!authorized) {
    return NextResponse.json({ error: "Sessão inválida ou acesso não autorizado." }, { status: 401 });
  }

  const url = new URL(request.url);
  const conversaId = url.searchParams.get("id");
  if (!conversaId) {
    return NextResponse.json({ error: "ID da conversa não fornecido." }, { status: 400 });
  }

  const supabase = await createClient();

  // Excluir a conversa (as mensagens são excluídas via CASCADE no banco ou via delete)
  const { error } = await supabase
    .from("conversas_chat")
    .delete()
    .eq("id", conversaId)
    .eq("user_id", authorized.user.id);

  if (error) {
    console.error("Erro ao excluir conversa:", error.message);
    return NextResponse.json({ error: "Não foi possível excluir a conversa." }, { status: 500 });
  }

  return NextResponse.json({ success: true, conversaId });
}
