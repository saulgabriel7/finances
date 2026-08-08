import { NextResponse } from "next/server";
import { getAuthorizedUser } from "@/lib/auth";
import { toChatMessage, type ChatMessageRow } from "@/lib/chat";
import { getFinancialSnapshot } from "@/lib/finance";
import { getEquipeMissao, getIntegrantesEquipe } from "@/lib/team-server";
import { createClient } from "@/lib/supabase/server";
import { formatCurrency, monthKey } from "@/lib/utils";
import { convertToBRL } from "@/lib/currency";
import { getExchangeRates } from "@/lib/currency-server";
import { getMemberGoals, summarizeMemberGoals } from "@/lib/member-goals";
import type { LanguageCode } from "@/lib/i18n/dictionaries";

type GroqMessage = {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_call_id?: string;
  tool_calls?: Array<{ id: string; type: "function"; function: { name: string; arguments: string } }>;
};

const endpoint = "https://api.groq.com/openai/v1/chat/completions";
const historyPageSize = 50;

async function callGroq(messages: GroqMessage[], tools?: unknown[]) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
      messages,
      tools,
      tool_choice: tools ? "auto" : undefined,
      temperature: 0.25,
      max_completion_tokens: 900,
    }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Groq respondeu ${response.status}`);
  return response.json();
}

// Gerar título curto automático para a conversa
async function generateConversationTitle(firstMessage: string, languageName: string): Promise<string> {
  if (!process.env.GROQ_API_KEY) return firstMessage.slice(0, 30);
  try {
    const res = await callGroq([
      {
        role: "system",
        content: `Gere um título extremamente curto (de 3 a 5 palavras no máximo), em ${languageName}, sem aspas e sem ponto final para o assunto informado.`,
      },
      { role: "user", content: firstMessage },
    ]);
    const title = res.choices?.[0]?.message?.content?.trim();
    if (title && title.length > 2) {
      return title.replace(/^["']|["']$/g, "").slice(0, 50);
    }
  } catch (err) {
    console.error("Erro ao gerar título da conversa:", err);
  }
  return firstMessage.slice(0, 30);
}

export async function GET(request: Request) {
  const authorized = await getAuthorizedUser();
  if (!authorized) return NextResponse.json({ error: "Sessão inválida ou acesso não autorizado." }, { status: 401 });

  const url = new URL(request.url);
  const conversaId = url.searchParams.get("conversaId");

  const supabase = await createClient();

  let targetConversaId = conversaId;

  // Se não foi informado um conversaId, obter a última conversa do usuário ou criar uma
  if (!targetConversaId) {
    const { data: latest } = await supabase
      .from("conversas_chat")
      .select("id")
      .eq("user_id", authorized.user.id)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (latest) {
      targetConversaId = latest.id;
    } else {
      const { data: newConv } = await supabase
        .from("conversas_chat")
        .insert({ user_id: authorized.user.id, titulo: "Nova conversa" })
        .select("id")
        .single();
      if (newConv) targetConversaId = newConv.id;
    }
  }

  if (!targetConversaId) {
    return NextResponse.json({ messages: [], conversaId: null });
  }

  const { data: ownedConversation } = await supabase
    .from("conversas_chat")
    .select("id")
    .eq("id", targetConversaId)
    .eq("user_id", authorized.user.id)
    .maybeSingle();
  if (!ownedConversation) return NextResponse.json({ error: "Conversa não encontrada." }, { status: 404 });

  const { data, error } = await supabase
    .from("mensagens_chat")
    .select("id,role,conteudo,created_at")
    .eq("user_id", authorized.user.id)
    .eq("conversa_id", targetConversaId)
    .order("created_at", { ascending: false })
    .limit(historyPageSize);

  if (error) {
    console.error("Erro ao carregar histórico do assistente:", error.message);
    return NextResponse.json({ error: "Não foi possível carregar as mensagens anteriores." }, { status: 500 });
  }

  const rows = ((data ?? []) as ChatMessageRow[]).reverse();
  return NextResponse.json({
    conversaId: targetConversaId,
    messages: rows.map(toChatMessage),
  });
}

export async function POST(request: Request) {
  const authorized = await getAuthorizedUser();
  if (!authorized) return NextResponse.json({ error: "Sessão inválida ou acesso não autorizado." }, { status: 401 });
  if (!process.env.GROQ_API_KEY) return NextResponse.json({ error: "O assistente ainda não foi conectado à GroqCloud." }, { status: 503 });

  let body: { message?: unknown; conversaId?: string };
  let transactionCreated = false;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Mensagem inválida." }, { status: 400 });
  }

  const message = typeof body.message === "string" ? body.message.trim().slice(0, 2000) : "";
  if (!message) return NextResponse.json({ error: "Escreva uma mensagem para continuar." }, { status: 400 });

  const supabase = await createClient();
  let conversaId = body.conversaId;

  // Se não existir conversaId, criar uma nova
  if (!conversaId) {
    const { data: newConv } = await supabase
      .from("conversas_chat")
      .insert({ user_id: authorized.user.id, titulo: "Nova conversa" })
      .select("id")
      .single();
    if (newConv) conversaId = newConv.id;
  }

  const { data: ownedConversation } = await supabase
    .from("conversas_chat")
    .select("id")
    .eq("id", conversaId)
    .eq("user_id", authorized.user.id)
    .maybeSingle();
  if (!ownedConversation) return NextResponse.json({ error: "Conversa não encontrada." }, { status: 404 });

  if (!conversaId) {
    return NextResponse.json({ error: "Não foi possível identificar a conversa." }, { status: 500 });
  }

  // Verificar se a conversa já possui mensagens ou se precisa atualizar o título
  const { count } = await supabase
    .from("mensagens_chat")
    .select("id", { count: "exact", head: true })
    .eq("user_id", authorized.user.id)
    .eq("conversa_id", conversaId);

  const isFirstMessage = count === 0;

  // Atualizar updated_at da conversa
  await supabase.from("conversas_chat").update({ updated_at: new Date().toISOString() }).eq("id", conversaId).eq("user_id", authorized.user.id);

  const [snapshot, historyResult, voluntaryConfigResult, profileResult, equipe, integrantes, rates, memberGoals] = await Promise.all([
    getFinancialSnapshot(authorized.user.id),
    supabase
      .from("mensagens_chat")
      .select("role,conteudo")
      .eq("user_id", authorized.user.id)
      .eq("conversa_id", conversaId)
      .order("created_at", { ascending: false })
      .limit(12),
    supabase.from("config_relatorio_testemunho").select("campos").eq("user_id", authorized.user.id).maybeSingle(),
    supabase.from("perfis").select("idioma").eq("user_id", authorized.user.id).maybeSingle(),
    getEquipeMissao(authorized.user.id),
    getIntegrantesEquipe(authorized.user.id),
    getExchangeRates(),
    getMemberGoals(authorized.user.id),
  ]);

  const { data: savedUserRow, error: userHistoryError } = await supabase
    .from("mensagens_chat")
    .insert({ user_id: authorized.user.id, conversa_id: conversaId, role: "user", conteudo: message })
    .select("id,role,conteudo,created_at")
    .single();

  if (userHistoryError || !savedUserRow) {
    console.error("Erro ao salvar mensagem do usuário:", userHistoryError?.message ?? "registro vazio");
    return NextResponse.json({ error: "Não foi possível salvar sua mensagem no histórico." }, { status: 500 });
  }

  const language = (["pt", "en", "es", "ja", "ko"].includes(profileResult.data?.idioma)
    ? profileResult.data?.idioma
    : "pt") as LanguageCode;
  const languageNames: Record<LanguageCode, string> = {
    pt: "português do Brasil",
    en: "English",
    es: "español",
    ja: "日本語",
    ko: "한국어",
  };

  // Gera o título no idioma atual antes de encerrar a resposta serverless.
  if (isFirstMessage) {
    const generatedTitle = await generateConversationTitle(message, languageNames[language]);
    await supabase.from("conversas_chat").update({ titulo: generatedTitle }).eq("id", conversaId).eq("user_id", authorized.user.id);
  }

  const history = (historyResult.data ?? []).reverse().map((item) => ({ role: item.role as "user" | "assistant", content: item.conteudo }));

  const memberCount = Math.max(1, integrantes.length);
  const dailyCost = equipe?.diaria_por_pessoa ?? 0;
  const stayDays = equipe?.dias_estadia ?? 0;
  const stayCostPerPerson = convertToBRL(dailyCost * stayDays, equipe?.moeda_estadia || "BRL", rates);
  const returnTicketCostPerPerson = equipe?.passagem_volta_paga ? 0 : (equipe?.passagem_volta_por_pessoa ?? 0);
  const goalPerMember = stayCostPerPerson + returnTicketCostPerPerson;
  const totalTeamGoal = goalPerMember * memberCount;
  const memberGoalSummaries = summarizeMemberGoals(integrantes, memberGoals);

  const context = {
    nome_equipe: equipe?.nome_equipe || "Minha Equipe",
    pais_destino: equipe?.pais_destino || "Não especificado",
    integrantes_equipe: integrantes.map((m) => m.nome),
    quantidade_integrantes: memberCount,
    diaria_por_pessoa: dailyCost,
    moeda_diaria: equipe?.moeda_estadia || "BRL",
    dias_estadia: stayDays,
    data_chegada: equipe?.data_chegada || "Não informada",
    estadia_subtotal_por_pessoa: stayCostPerPerson,
    alerta_passagem_volta: {
      valor_por_pessoa: returnTicketCostPerPerson,
      valor_total_equipe: equipe?.valor_passagem_volta || 0,
      data_limite_retorno: equipe?.data_limite_passagem_volta || "Não configurada",
      ja_paga: equipe?.passagem_volta_paga || false,
    },
    meta_arrecadacao_por_integrante: goalPerMember,
    orcamento_total_equipe: totalTeamGoal,
    saldo_disponivel: snapshot.totalAvailable,
    entradas_mes: snapshot.monthlyIncome,
    saidas_previstas_mes: snapshot.monthlyExpenses,
    campos_relatorio_testemunho: voluntaryConfigResult.data?.campos || [],
    preparacao_financeira_individual: memberGoalSummaries.map((summary) => ({
      integrante: summary.integrante.nome,
      metas: summary.metas.map((goal) => ({ nome: goal.nome, meta_total: goal.valor_total, reserva_atual: goal.reserva_atual })),
      meta_total: summary.metaTotal,
      reserva_total: summary.reservaTotal,
      percentual: Math.round(summary.percentual * 10) / 10,
      tendencia: summary.tendencia,
    })),
  };

  const system = `Você é o assistente virtual oficial das Equipes de Testemunho e Missão da Igreja no Fechou!. 
Sua missão é ajudar a equipe com:
1. Lembrar a equipe sobre a DATA LIMITE de pagamento das PASSAGENS DE VOLTA PARA O BRASIL (${context.alerta_passagem_volta.data_limite_retorno}) e a meta exata por integrante (${formatCurrency(goalPerMember)}).
2. Preencher e registrar o relatório diário de testemunho (atividades voluntárias) por integrante ou pela equipe.
3. Gerar relatórios da equipe em PDF.
4. Registrar novas despesas informadas em linguagem natural.
5. Consultar e atualizar as reservas das metas financeiras pessoais dos integrantes.

Responda sempre em ${languageNames[language]}, o mesmo idioma selecionado na interface, com clareza e concisão.
Exceção obrigatória: qualquer conteúdo destinado a um relatório PDF deve permanecer em português do Brasil.
Data de referência atual: ${monthKey().slice(0, 7)}. Contexto atualizado da equipe: ${JSON.stringify(context)}.`;

  const tools = [
    {
      type: "function",
      function: {
        name: "atualizar_reserva_integrante",
        description: "Atualiza o valor guardado por um integrante para uma de suas metas financeiras pessoais.",
        parameters: {
          type: "object",
          properties: {
            nome_integrante: { type: "string", description: "Nome do integrante" },
            nome_meta: { type: "string", description: "Nome da meta, obrigatório quando o integrante possui mais de uma" },
            operacao: { type: "string", enum: ["adicionar", "definir"], description: "Adicionar ao valor existente ou definir o novo total" },
            valor: { type: "number", description: "Valor em BRL" },
          },
          required: ["nome_integrante", "operacao", "valor"],
          additionalProperties: false,
        },
      },
    },
    {
      type: "function",
      function: {
        name: "lancar_gasto",
        description: "Registra uma despesa realizada pela equipe de missão.",
        parameters: {
          type: "object",
          properties: {
            nome: { type: "string", description: "Descrição curta da despesa" },
            valor: { type: "number", description: "Valor em BRL" },
            categoria: { type: "string", enum: ["Moradia", "Alimentação", "Transporte", "Saúde", "Assinaturas", "Compras", "Outros"] },
            mes_referencia: { type: "string", description: "Mês no formato YYYY-MM" },
            nome_integrante: { type: "string", description: "Nome do integrante que realizou o gasto (opcional)" },
          },
          required: ["nome", "valor", "categoria", "mes_referencia"],
          additionalProperties: false,
        },
      },
    },
    {
      type: "function",
      function: {
        name: "consultar_saldo_e_passagens",
        description: "Consulta o saldo atual, a meta por integrante e o status do aviso de passagem de volta para o Brasil.",
        parameters: { type: "object", properties: {}, additionalProperties: false },
      },
    },
    {
      type: "function",
      function: {
        name: "preencher_relatorio_testemunho",
        description: "Salva o relatório diário de atividade voluntária de testemunho para a data e integrante especificados.",
        parameters: {
          type: "object",
          properties: {
            data: { type: "string", description: "Data no formato YYYY-MM-DD" },
            nome_integrante: { type: "string", description: "Nome do integrante ou 'Geral da Equipe'" },
            respostas: {
              type: "object",
              description: "Objeto chave-valor das respostas das atividades.",
            },
          },
          required: ["data", "respostas"],
          additionalProperties: false,
        },
      },
    },
  ];

  try {
    const messages: GroqMessage[] = [{ role: "system", content: system }, ...history, { role: "user", content: message }];
    const first = await callGroq(messages, tools);
    const assistantMessage = first.choices?.[0]?.message as GroqMessage | undefined;
    if (!assistantMessage) throw new Error("Resposta vazia");

    let answer = assistantMessage.content || "Pronto.";
    const toolCalls = assistantMessage.tool_calls;

    if (toolCalls && toolCalls.length > 0) {
      const toolResultsMessages: GroqMessage[] = [];

      for (const call of toolCalls) {
        const fnName = call.function.name;
        let args: Record<string, unknown> = {};
        try { args = JSON.parse(call.function.arguments); } catch {}

        if (fnName === "lancar_gasto") {
          const value = Number(args.valor);
          const validMonth = typeof args.mes_referencia === "string" && /^\d{4}-\d{2}$/.test(args.mes_referencia) ? args.mes_referencia : monthKey().slice(0, 7);
          const nome = typeof args.nome === "string" ? args.nome : "";
          const categoria = typeof args.categoria === "string" ? args.categoria : "Outros";
          const integrante = typeof args.nome_integrante === "string" ? args.nome_integrante : null;

          if (nome && Number.isFinite(value) && value > 0) {
            await supabase.from("gastos_avulsos").insert({
              user_id: authorized.user.id,
              nome: nome.trim().slice(0, 100),
              valor: value,
              categoria: categoria,
              mes_referencia: `${validMonth}-01`,
              data_lancamento: new Date().toISOString().slice(0, 10),
              nome_integrante: integrante,
              observacao: "Registrado pelo assistente da missão",
            });
            transactionCreated = true;
            toolResultsMessages.push({
              role: "tool",
              tool_call_id: call.id,
              content: `Gasto registrado: ${nome}, ${formatCurrency(value)} por ${integrante || "Equipe"}.`,
            });
          }
        } else if (fnName === "atualizar_reserva_integrante") {
          const requestedMember = typeof args.nome_integrante === "string" ? args.nome_integrante.trim().toLocaleLowerCase("pt-BR") : "";
          const requestedGoal = typeof args.nome_meta === "string" ? args.nome_meta.trim().toLocaleLowerCase("pt-BR") : "";
          const operation = args.operacao === "definir" ? "definir" : "adicionar";
          const value = Number(args.valor);
          const matchingMember = integrantes.find((member) => member.nome.toLocaleLowerCase("pt-BR") === requestedMember)
            ?? integrantes.find((member) => member.nome.toLocaleLowerCase("pt-BR").includes(requestedMember));
          const goals = matchingMember ? memberGoals.filter((goal) => goal.integrante_id === matchingMember.id) : [];
          const goal = requestedGoal
            ? goals.find((item) => item.nome.toLocaleLowerCase("pt-BR") === requestedGoal)
              ?? goals.find((item) => item.nome.toLocaleLowerCase("pt-BR").includes(requestedGoal))
            : goals.length === 1 ? goals[0] : undefined;

          if (!matchingMember) {
            toolResultsMessages.push({ role: "tool", tool_call_id: call.id, content: "Integrante não encontrado na equipe." });
          } else if (!goal) {
            toolResultsMessages.push({ role: "tool", tool_call_id: call.id, content: goals.length > 1 ? `Especifique uma meta de ${matchingMember.nome}: ${goals.map((item) => item.nome).join(", ")}.` : `Nenhuma meta compatível foi encontrada para ${matchingMember.nome}.` });
          } else if (!Number.isFinite(value) || value <= 0) {
            toolResultsMessages.push({ role: "tool", tool_call_id: call.id, content: "O valor informado deve ser maior que zero." });
          } else {
            const newReserve = operation === "definir" ? value : goal.reserva_atual + value;
            const { error } = await supabase
              .from("metas_integrantes")
              .update({ reserva_atual: newReserve, updated_at: new Date().toISOString() })
              .eq("id", goal.id)
              .eq("user_id", authorized.user.id);
            toolResultsMessages.push({
              role: "tool",
              tool_call_id: call.id,
              content: error
                ? `Não foi possível atualizar a reserva: ${error.message}`
                : `Reserva de ${matchingMember.nome} para ${goal.nome} atualizada de ${formatCurrency(goal.reserva_atual)} para ${formatCurrency(newReserve)}.`,
            });
          }
        } else if (fnName === "consultar_saldo_e_passagens") {
          const summary = `Equipe: ${context.nome_equipe} (${context.pais_destino}). Integrantes (${context.quantidade_integrantes}): ${context.integrantes_equipe.join(", ")}. Diária: ${context.moeda_diaria} ${context.diaria_por_pessoa}/dia por ${context.dias_estadia} dias. Saldo disponível: ${formatCurrency(snapshot.totalAvailable)}. Meta por integrante: ${formatCurrency(goalPerMember)}. Passagens de volta para o Brasil: Status ${context.alerta_passagem_volta.ja_paga ? "Pagas" : `Pendente - Retorno Calculado para ${context.alerta_passagem_volta.data_limite_retorno} - Valor ${formatCurrency(context.alerta_passagem_volta.valor_por_pessoa)}/pessoa`}.`;
          toolResultsMessages.push({
            role: "tool",
            tool_call_id: call.id,
            content: summary,
          });
        } else if (fnName === "preencher_relatorio_testemunho") {
          const targetDate = typeof args.data === "string" ? args.data : new Date().toISOString().slice(0, 10);
          const nomeMember = typeof args.nome_integrante === "string" ? args.nome_integrante : "Geral da Equipe";
          const respostas = (args.respostas as Record<string, string | number | boolean>) || {};
          const { error } = await supabase.from("relatorios_testemunho").upsert(
            {
              user_id: authorized.user.id,
              data: targetDate,
              nome_integrante: nomeMember,
              respostas: respostas,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "user_id,data,nome_integrante" },
          );
          toolResultsMessages.push({
            role: "tool",
            tool_call_id: call.id,
            content: error
              ? `Erro ao salvar relatório de testemunho: ${error.message}`
              : `Relatório diário de testemunho do integrante ${nomeMember} (${targetDate}) salvo com sucesso!`,
          });
        }
      }

      if (toolResultsMessages.length > 0) {
        const second = await callGroq([...messages, assistantMessage, ...toolResultsMessages]);
        answer = second.choices?.[0]?.message?.content || answer;
      }
    }

    const { data: savedAssistantRow, error: assistantHistoryError } = await supabase
      .from("mensagens_chat")
      .insert({ user_id: authorized.user.id, conversa_id: conversaId, role: "assistant", conteudo: answer.slice(0, 12000) })
      .select("id,role,conteudo,created_at")
      .single();

    if (assistantHistoryError || !savedAssistantRow) {
      console.error("Erro ao salvar resposta no histórico:", assistantHistoryError?.message ?? "registro vazio");
    }

    return NextResponse.json({
      answer,
      conversaId,
      transactionCreated,
      historySaved: Boolean(savedAssistantRow && !assistantHistoryError),
      userMessage: toChatMessage(savedUserRow as ChatMessageRow),
      assistantMessage: savedAssistantRow ? toChatMessage(savedAssistantRow as ChatMessageRow) : null,
    });
  } catch (error) {
    console.error("Erro no assistente virtual:", error instanceof Error ? error.message : "desconhecido");
    return NextResponse.json(
      {
        error: "Sua mensagem foi recebida, mas ocorreu uma instabilidade temporária na resposta do assistente.",
        userMessage: toChatMessage(savedUserRow as ChatMessageRow),
        conversaId,
      },
      { status: 502 },
    );
  }
}
