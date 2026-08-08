export type Reserva = {
  id: string;
  nome: string;
  valor: number | string;
  local_aplicacao: string | null;
  instituicao: string; // Utilizado para nome do país / equipe de missão
  tipo_rendimento: YieldType;
  taxa_rendimento: number | string;
  taxa_cdi_anual: number | string | null;
};

export type YieldType = "sem_rendimento" | "mensal" | "anual" | "percentual_cdi";

export type DespesaRecorrente = {
  id: string;
  nome: string;
  valor_mensal: number | string;
  categoria: string;
  dia_vencimento: number | null;
  ativa: boolean;
  inicio_em: string;
};

export type DespesaParcelada = {
  id: string;
  nome: string;
  valor_mensal: number | string;
  categoria: string;
  dia_vencimento: number | null;
  mes_inicio: string;
  mes_fim: string;
};

export type GastoAvulso = {
  id: string;
  nome: string;
  valor: number | string;
  categoria: string;
  mes_referencia: string;
  data_lancamento: string;
  nome_integrante?: string | null;
};

export type Receita = {
  id: string;
  nome: string;
  valor: number | string;
  mes_referencia: string;
  data_lancamento: string;
  nome_integrante?: string | null;
};

export type Pagamento = {
  id: string;
  tipo_despesa: "recorrente" | "parcelada" | "avulsa";
  despesa_id: string;
  mes_referencia: string;
  pago: boolean;
};

export type ChecklistItem = {
  id: string;
  type: Pagamento["tipo_despesa"];
  name: string;
  category: string;
  amount: number;
  dueDay: number | null;
  paid: boolean;
};

export type ProjectionPoint = {
  month: string;
  label: string;
  income: number;
  yield: number;
  expenses: number;
  balance: number;
};

export type FinancialSnapshot = {
  currentMonth: string;
  reserves: Reserva[];
  recurring: DespesaRecorrente[];
  installments: DespesaParcelada[];
  oneOffs: GastoAvulso[];
  incomes: Receita[];
  payments: Pagamento[];
  checklist: ChecklistItem[];
  projection: ProjectionPoint[];
  totalAvailable: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  paidAmount: number;
  remainingAmount: number;
  monthlyYield: number;
  cdiAnnualRate: number | null;
  projectedBalance: number;
};

// Dados da Equipe de Missão e Integrantes
export type EquipeMissao = {
  user_id: string;
  nome_equipe: string;
  pais_destino: string;
  diaria_por_pessoa: number;
  valor_estadia: number;
  dias_estadia: number;
  data_chegada: string | null;
  moeda_estadia: string;
  passagem_volta_por_pessoa: number;
  valor_passagem_volta: number;
  data_limite_passagem_volta: string | null;
  passagem_volta_paga: boolean;
  updated_at: string;
};

export type IntegranteEquipe = {
  id: string;
  user_id: string;
  nome: string;
  created_at: string;
};

export type MemberGoalCalculationType = "periodo" | "total";

export type MemberFinancialGoal = {
  id: string;
  user_id: string;
  integrante_id: string;
  nome: string;
  tipo_calculo: MemberGoalCalculationType;
  valor_periodo: number | null;
  quantidade_periodos: number | null;
  unidade_periodo: string | null;
  valor_total: number;
  reserva_atual: number;
  reserva_anterior: number;
  created_at: string;
  updated_at: string;
};

export type MemberGoalSummary = {
  integrante: IntegranteEquipe;
  metas: MemberFinancialGoal[];
  metaTotal: number;
  reservaTotal: number;
  reservaAnteriorTotal: number;
  percentual: number;
  tendencia: "aumentou" | "diminuiu" | "igual";
};

// Módulo de Relatório Diário de Atividade Voluntária / Testemunho
export type VoluntaryFieldType = "numeric" | "text" | "boolean";

export type VoluntaryReportField = {
  id: string;
  nome: string;
  tipo: VoluntaryFieldType;
  descricao?: string;
};

export type VoluntaryReportConfig = {
  user_id: string;
  campos: VoluntaryReportField[];
  updated_at: string;
};

export type VoluntaryReportEntry = {
  id: string;
  user_id: string;
  data: string; // YYYY-MM-DD
  nome_integrante?: string | null;
  respostas: Record<string, string | number | boolean>;
  created_at: string;
  updated_at: string;
};
