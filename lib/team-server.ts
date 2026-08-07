import { createClient } from "@/lib/supabase/server";
import type { EquipeMissao, IntegranteEquipe } from "./types";

/**
 * Busca as informações da equipe de missão do usuário.
 */
export async function getEquipeMissao(userId: string): Promise<EquipeMissao | null> {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("equipe_missao")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    if (!data) return null;

    return {
      user_id: data.user_id,
      nome_equipe: data.nome_equipe || "Equipe de Missão",
      pais_destino: data.pais_destino || "Brasil",
      diaria_por_pessoa: Number(data.diaria_por_pessoa || 0),
      valor_estadia: Number(data.valor_estadia || 0),
      dias_estadia: Number(data.dias_estadia || 1),
      data_chegada: data.data_chegada || null,
      moeda_estadia: data.moeda_estadia || "BRL",
      passagem_volta_por_pessoa: Number(data.passagem_volta_por_pessoa || 0),
      valor_passagem_volta: Number(data.valor_passagem_volta || 0),
      data_limite_passagem_volta: data.data_limite_passagem_volta || null,
      passagem_volta_paga: Boolean(data.passagem_volta_paga),
      updated_at: data.updated_at || new Date().toISOString(),
    };
  } catch (error) {
    console.error("Erro ao buscar dados da equipe de missão:", error);
    return null;
  }
}

/**
 * Busca a lista de integrantes da equipe do usuário.
 */
export async function getIntegrantesEquipe(userId: string): Promise<IntegranteEquipe[]> {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("integrantes_equipe")
      .select("id, user_id, nome, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: true });

    return (data ?? []) as IntegranteEquipe[];
  } catch (error) {
    console.error("Erro ao buscar integrantes da equipe:", error);
    return [];
  }
}
