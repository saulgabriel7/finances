export type LanguageCode = "pt" | "en" | "es" | "ja" | "ko";

export type LanguageOption = {
  code: LanguageCode;
  name: string;
  nativeName: string;
  flag: string;
};

export const supportedLanguages: LanguageOption[] = [
  { code: "pt", name: "Português", nativeName: "Português (Brasil)", flag: "🇧🇷" },
  { code: "en", name: "Inglês", nativeName: "English", flag: "🇺🇸" },
  { code: "es", name: "Espanhol", nativeName: "Español", flag: "🇪🇸" },
  { code: "ja", name: "Japonês", nativeName: "日本語", flag: "🇯🇵" },
  { code: "ko", name: "Coreano", nativeName: "한국어", flag: "🇰🇷" },
];

export const dictionaries = {
  pt: {
    // Modal de Idioma
    selectLanguageTitle: "Selecione seu idioma preferido",
    selectLanguageSubtitle: "Escolha como deseja visualizar o Fechou! durante sua missão.",
    confirmLanguage: "Confirmar Idioma",

    // Navegação
    navOverview: "Visão geral",
    navReports: "Relatórios",
    navDailyReport: "Relatório Diário",
    navAssistant: "Assistente",
    navSignOut: "Sair",
    navMissionManagement: "Gestão da Missão",

    // Cabeçalho & Dashboard
    hello: "Olá",
    dashboardSubtitle: "Acompanhamento dos recursos e metas da equipe de missão.",
    editMissionData: "Editar Dados da Missão",
    returnTicketAlertTitle: "Aviso de Passagem de Volta para o Brasil",
    returnTicketAlertPending: "Pendente",
    returnTicketAlertPaid: "Garantida / Paga",
    daysLeftToTicketLimit: "Faltam {days} dia(s) para a data limite de pagamento ({date}).",
    ticketLimitExpired: "Atenção: A data limite de pagamento ({date}) já venceu!",
    ticketCostPerPersonLabel: "Valor por pessoa:",
    viewReports: "Ver relatórios",

    // Cards do Dashboard
    currentCollectedBalance: "Saldo arrecadado atual",
    availableFundsDesc: "Fundos disponíveis para custeio da equipe no país de destino.",
    goalPerMember: "Meta de Arrecadação por Integrante",
    forMemberCount: "Para {count} pessoa(s) · Estadia: {stay} ({days} dias a {daily}/dia)",
    returnTicketToBrazil: "Passagem de Volta para o Brasil",
    ticketsPaidDesc: "Passagens da equipe já estão quitadas.",
    returnCalculatedDate: "Data de retorno: {date}",

    // Seção de Progresso
    missionBudgetProgress: "Progresso do Orçamento da Missão",
    collectedVsTotalDesc: "Saldo arrecadado x Orçamento total estimado da equipe",
    percentCollected: "{percent}% Arrecadado",
    currentBalanceLabel: "Saldo Atual:",
    totalBudgetLabel: "Orçamento Total ({count} pessoas):",
    monthlyIncomeLabel: "Entradas / Doações no Mês",
    monthlyExpensesLabel: "Gastos Previstos no Mês",

    // Integrantes
    teamMembers: "Integrantes da Equipe",
    memberRole: "Integrante da Missão",
    viewJournal: "Ver diário",
    noMembersRegistered: "Nenhum integrante cadastrado.",

    // Gastos Operacionais
    operationalExpensesTitle: "Gastos operacionais da missão no mês",
    operationalExpensesDesc: "Marque conforme a equipe efetuar cada pagamento de alimentação, transporte ou moradia.",
    operationalSummaryTitle: "Resumo Operacional da Missão",
    remainingToPay: "ainda precisam ser quitados no mês.",
    accountsUpToDate: "As contas da missão neste mês estão em dia.",
    closeMonthPositive: "Depois de todas as saídas previstas, a estimativa é a equipe fechar o mês com {balance}.",
    closeMonthNegative: "As saídas da missão superam o saldo e as entradas em {balance}. Vale revisar os próximos compromissos.",
    fillInAssistantLink: "Preencher ou gerar relatório no assistente",

    // Botões e Ações
    saveChanges: "Salvar Alterações",
    saving: "Salvando...",
    cancel: "Cancelar",
    add: "Adicionar",
  },

  en: {
    selectLanguageTitle: "Select your preferred language",
    selectLanguageSubtitle: "Choose how you want to view Fechou! during your mission.",
    confirmLanguage: "Confirm Language",

    navOverview: "Overview",
    navReports: "Reports",
    navDailyReport: "Daily Journal",
    navAssistant: "AI Assistant",
    navSignOut: "Sign Out",
    navMissionManagement: "Mission Management",

    hello: "Hello",
    dashboardSubtitle: "Tracking resources and fundraising goals for the mission team.",
    editMissionData: "Edit Mission Settings",
    returnTicketAlertTitle: "Return Ticket Alert to Brazil",
    returnTicketAlertPending: "Pending",
    returnTicketAlertPaid: "Guaranteed / Paid",
    daysLeftToTicketLimit: "{days} day(s) left until the payment deadline ({date}).",
    ticketLimitExpired: "Warning: The payment deadline ({date}) has expired!",
    ticketCostPerPersonLabel: "Cost per person:",
    viewReports: "View reports",

    currentCollectedBalance: "Current Raised Balance",
    availableFundsDesc: "Available funds for team expenses in the destination country.",
    goalPerMember: "Fundraising Goal per Member",
    forMemberCount: "For {count} person(s) · Stay: {stay} ({days} days at {daily}/day)",
    returnTicketToBrazil: "Return Flight to Brazil",
    ticketsPaidDesc: "Team return flights are already fully paid.",
    returnCalculatedDate: "Return date: {date}",

    missionBudgetProgress: "Mission Budget Progress",
    collectedVsTotalDesc: "Current balance raised vs total estimated team budget",
    percentCollected: "{percent}% Raised",
    currentBalanceLabel: "Current Balance:",
    totalBudgetLabel: "Total Budget ({count} people):",
    monthlyIncomeLabel: "Monthly Income / Donations",
    monthlyExpensesLabel: "Monthly Expected Expenses",

    teamMembers: "Team Members",
    memberRole: "Mission Member",
    viewJournal: "View journal",
    noMembersRegistered: "No members registered.",

    operationalExpensesTitle: "Operational mission expenses for the month",
    operationalExpensesDesc: "Check off items as the team pays for food, transportation, or housing.",
    operationalSummaryTitle: "Mission Operational Summary",
    remainingToPay: "still need to be paid this month.",
    accountsUpToDate: "Mission expenses for this month are fully up to date.",
    closeMonthPositive: "After all expected expenses, the team is projected to end the month with {balance}.",
    closeMonthNegative: "Expenses exceed balance and income by {balance}. Please review upcoming commitments.",
    fillInAssistantLink: "Fill or generate report with AI assistant",

    saveChanges: "Save Changes",
    saving: "Saving...",
    cancel: "Cancel",
    add: "Add",
  },

  es: {
    selectLanguageTitle: "Seleccione su idioma preferido",
    selectLanguageSubtitle: "Elija cómo desea ver Fechou! durante su misión.",
    confirmLanguage: "Confirmar Idioma",

    navOverview: "Visión General",
    navReports: "Informes",
    navDailyReport: "Diario de Misión",
    navAssistant: "Asistente IA",
    navSignOut: "Cerrar Sesión",
    navMissionManagement: "Gestión de la Misión",

    hello: "Hola",
    dashboardSubtitle: "Seguimiento de recursos y metas de recaudación para el equipo misionero.",
    editMissionData: "Editar Datos de la Misión",
    returnTicketAlertTitle: "Aviso de Boleto de Regreso a Brasil",
    returnTicketAlertPending: "Pendiente",
    returnTicketAlertPaid: "Garantizado / Pagado",
    daysLeftToTicketLimit: "Faltan {days} día(s) para la fecha límite de pago ({date}).",
    ticketLimitExpired: "¡Atención: La fecha límite de pago ({date}) ha vencido!",
    ticketCostPerPersonLabel: "Valor por persona:",
    viewReports: "Ver informes",

    currentCollectedBalance: "Saldo Recaudado Actual",
    availableFundsDesc: "Fondos disponibles para gastos del equipo en el país de destino.",
    goalPerMember: "Meta de Recaudación por Integrante",
    forMemberCount: "Para {count} persona(s) · Estancia: {stay} ({days} días a {daily}/día)",
    returnTicketToBrazil: "Vuelo de Regreso a Brasil",
    ticketsPaidDesc: "Los pasajes del equipo ya están pagados.",
    returnCalculatedDate: "Fecha de regreso: {date}",

    missionBudgetProgress: "Progreso del Presupuesto de la Misión",
    collectedVsTotalDesc: "Saldo recaudado vs presupuesto total estimado del equipo",
    percentCollected: "{percent}% Recaudado",
    currentBalanceLabel: "Saldo Actual:",
    totalBudgetLabel: "Presupuesto Total ({count} personas):",
    monthlyIncomeLabel: "Donaciones / Entradas del Mes",
    monthlyExpensesLabel: "Gastos Previstos del Mes",

    teamMembers: "Integrantes del Equipo",
    memberRole: "Integrante Misionero",
    viewJournal: "Ver diario",
    noMembersRegistered: "Ningún integrante registrado.",

    operationalExpensesTitle: "Gastos operativos de la misión en el mes",
    operationalExpensesDesc: "Marque a medida que el equipo realice cada pago de alimentación, transporte o vivienda.",
    operationalSummaryTitle: "Resumen Operativo de la Misión",
    remainingToPay: "aún deben ser pagados este mes.",
    accountsUpToDate: "Las cuentas de la misión este mes están al día.",
    closeMonthPositive: "Después de todas las salidas previstas, se estima que el equipo cierre el mes con {balance}.",
    closeMonthNegative: "Las salidas superan el saldo y las entradas en {balance}. Revise los próximos compromisos.",
    fillInAssistantLink: "Llenar o generar informe en el asistente",

    saveChanges: "Guardar Cambios",
    saving: "Guardando...",
    cancel: "Cancelar",
    add: "Añadir",
  },

  ja: {
    selectLanguageTitle: "希望の言語を選択してください",
    selectLanguageSubtitle: "宣教チームの活動中に表示する言語を選択します。",
    confirmLanguage: "言語を確定する",

    navOverview: "概要",
    navReports: "レポート",
    navDailyReport: "日次記録",
    navAssistant: "AI アシスタント",
    navSignOut: "ログアウト",
    navMissionManagement: "宣教管理",

    hello: "こんにちは",
    dashboardSubtitle: "宣教チームの資金額と目標の追跡。",
    editMissionData: "宣教設定を編集",
    returnTicketAlertTitle: "ブラジルへの帰国チケット期限のアラート",
    returnTicketAlertPending: "保留中",
    returnTicketAlertPaid: "支払完了",
    daysLeftToTicketLimit: "支払い期限 ({date}) まであと {days} 日です。",
    ticketLimitExpired: "警告: 支払い期限 ({date}) を過ぎています！",
    ticketCostPerPersonLabel: "1人あたりの金額:",
    viewReports: "レポートを表示",

    currentCollectedBalance: "現在の募金残高",
    availableFundsDesc: "派遣国でのチーム活動費として利用可能な資金。",
    goalPerMember: "メンバー1人あたりの目標額",
    forMemberCount: "{count} 人分 · 滞在費: {stay} ({days} 日間、1日あたりの日当 {daily})",
    returnTicketToBrazil: "ブラジル帰国便チケット",
    ticketsPaidDesc: "帰国チケットはすべて支払い済みです。",
    returnCalculatedDate: "帰国予定日: {date}",

    missionBudgetProgress: "宣教予算の進捗状況",
    collectedVsTotalDesc: "現在の募金額 vs チームの総見積もり予算",
    percentCollected: "{percent}% 達成",
    currentBalanceLabel: "現在の残高:",
    totalBudgetLabel: "総予算 ({count} 人分):",
    monthlyIncomeLabel: "今月の寄付・収入",
    monthlyExpensesLabel: "今月の予定支出",

    teamMembers: "チームメンバー",
    memberRole: "宣教メンバー",
    viewJournal: "日誌を見る",
    noMembersRegistered: "登録メンバーはいません。",

    operationalExpensesTitle: "今月の運営費支出",
    operationalExpensesDesc: "食費、交通費、宿泊費の支払いが完了したらチェックを入れてください。",
    operationalSummaryTitle: "宣教運営の要約",
    remainingToPay: "今月支払う必要があります。",
    accountsUpToDate: "今月の支払いはすべて完了しています。",
    closeMonthPositive: "予定支出完了後、チームの残高は {balance} になる見込みです。",
    closeMonthNegative: "支出が収入と残高を {balance} 上回っています。今後の予定を確認してください。",
    fillInAssistantLink: "AIアシスタントで作成・入力する",

    saveChanges: "変更を保存",
    saving: "保存中...",
    cancel: "キャンセル",
    add: "追加",
  },

  ko: {
    selectLanguageTitle: "선호하는 언어를 선택하세요",
    selectLanguageSubtitle: "선교 팀 활동 중에 사용할 언어를 선택하세요.",
    confirmLanguage: "언어 확정",

    navOverview: "개요",
    navReports: "보고서",
    navDailyReport: "일일 기록",
    navAssistant: "AI 어시스턴트",
    navSignOut: "로그아웃",
    navMissionManagement: "선교 관리",

    hello: "안녕하세요",
    dashboardSubtitle: "선교 팀 자금 및 후원 목표 현황.",
    editMissionData: "선교 설정 수정",
    returnTicketAlertTitle: "브라질 귀국 항공권 결제 알림",
    returnTicketAlertPending: "대기 중",
    returnTicketAlertPaid: "결제 완료",
    daysLeftToTicketLimit: "결제 마감일({date})까지 {days}일 남았습니다.",
    ticketLimitExpired: "경고: 결제 마감일({date})이 지났습니다!",
    ticketCostPerPersonLabel: "1인당 금액:",
    viewReports: "보고서 보기",

    currentCollectedBalance: "현재 모금된 잔액",
    availableFundsDesc: "파송국에서 팀 활동비로 사용 가능한 자금.",
    goalPerMember: "팀원 1인당 모금 목표",
    forMemberCount: "{count}명 기준 · 체류비: {stay} ({days}일간 1일당 {daily})",
    returnTicketToBrazil: "브라질 귀국 항공권",
    ticketsPaidDesc: "팀 귀국 항공권 결제가 완료되었습니다.",
    returnCalculatedDate: "귀국 예정일: {date}",

    missionBudgetProgress: "선교 예산 달성률",
    collectedVsTotalDesc: "현재 모금액 vs 총 예상 팀 예산",
    percentCollected: "{percent}% 달성",
    currentBalanceLabel: "현재 잔액:",
    totalBudgetLabel: "총 예산 ({count}명):",
    monthlyIncomeLabel: "이번 달 후원 / 수입",
    monthlyExpensesLabel: "이번 달 지출 예정액",

    teamMembers: "팀원 목록",
    memberRole: "선교 팀원",
    viewJournal: "일지 보기",
    noMembersRegistered: "등록된 팀원이 없습니다.",

    operationalExpensesTitle: "이번 달 선교 운영 지출",
    operationalExpensesDesc: "식비, 교통비, 숙박비 지출이 완료되면 체크하세요.",
    operationalSummaryTitle: "선교 운영 요약",
    remainingToPay: "이번 달에 추가 결제되어야 합니다.",
    accountsUpToDate: "이번 달 선교 지출 결제가 완료되었습니다.",
    closeMonthPositive: "모든 지출 완료 후 팀의 월말 잔액은 {balance}로 예상됩니다.",
    closeMonthNegative: "지출이 수입과 잔액을 {balance} 초과합니다. 일정을 재검토하세요.",
    fillInAssistantLink: "AI 어시스턴트로 작성 또는 보고서 생성",

    saveChanges: "변경사항 저장",
    saving: "저장 중...",
    cancel: "취소",
    add: "추가",
  },
};
