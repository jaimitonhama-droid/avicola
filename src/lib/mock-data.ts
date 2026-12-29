export type LotStatus = "aberto" | "em_curso" | "concluido";
export type LotPhase = "pintos_recebidos" | "crescimento" | "pronto" | "vendido";

export interface LotTier {
  id: string;
  name: string;
  description: string;
  amount_mt: number;
  quotas_count: number;
}

export interface LotExpense {
  id: string;
  expense_date: string;
  description: string;
  category: string;
  amount_mt: number;
  receipt_url: string | null;
  receipt_note?: string;
}

export interface LotWeeklyUpdate {
  week: number;
  phase: string;
  mortality_count: number;
  feed_used_kg: number;
  note: string;
  date_label: string;
}

export interface LotBudgetItem {
  label: string;
  amount_mt: number;
}

export interface LotItem {
  id: string;
  code: string;
  name: string;
  objective: string;
  description: string;
  status: LotStatus;
  current_phase: LotPhase;
  planned_start_label: string;
  cycle_days: number;
  current_week: number;
  total_weeks: number;
  filled_quotas: number;
  total_quotas: number;
  min_quotas_to_start: number;
  participants_count: number;
  base_quota_mt: number;
  management_fee_pct: number;
  chicks_count: number;
  mortality_pct: number;
  feed_used_kg: number;
  costs_so_far_mt: number;
  photo_url: string | null;
  gallery_images: { url: string; caption: string }[];
  budget_breakdown?: LotBudgetItem[];
  expenses: LotExpense[];
  weekly_updates: LotWeeklyUpdate[];
  tiers: LotTier[];
  result_summary?: {
    total_revenue_mt: number;
    total_expenses_mt: number;
    management_fee_mt: number;
    result_per_quota_mt: number;
  };
}

/** Regra padrão de lucro estimado: quem investe valor V recebe V - 10 MT de lucro (50->40, 100->90, 200->190, ...). */
export function calculateEstimatedProfitMt(amountMt: number): number {
  if (!Number.isFinite(amountMt) || amountMt <= 10) return 0;
  return Math.round(amountMt - 10);
}

export const DEFAULT_TIERS: LotTier[] = [
  {
    id: "tier-50",
    name: "Vacinação & Vitaminas",
    description: "Apoio nas vacinas iniciais e vitaminas do lote",
    amount_mt: 50,
    quotas_count: 1,
  },
  {
    id: "tier-100",
    name: "Higiene, Água & Desinfecção",
    description: "Desinfetante, água limpa e preparação do aviário",
    amount_mt: 100,
    quotas_count: 2,
  },
  {
    id: "tier-200",
    name: "Ração Inicial",
    description: "Ração para as primeiras semanas dos pintos",
    amount_mt: 200,
    quotas_count: 4,
  },
  {
    id: "tier-300",
    name: "Ração Crescimento",
    description: "Ração grande para a fase de crescimento",
    amount_mt: 300,
    quotas_count: 6,
  },
  {
    id: "tier-500",
    name: "Ração Final / Engorda",
    description: "Ração de acabamento antes da venda",
    amount_mt: 500,
    quotas_count: 10,
  },
  {
    id: "tier-1000",
    name: "Pintos & Aquecimento",
    description: "Pacote maior para aquisição de pintos e aquecimento",
    amount_mt: 1000,
    quotas_count: 20,
  },
];

export const CONTRACT_TEMPLATE_TEXT = `CONTRATO DE PARTICIPAÇÃO EM LOTE AVÍCOLA (MINUTA BASE)

1. Objeto: O presente acordo regula a participação financeira do Participante num lote específico e independente de criação de frangos de corte gerido pela Avícola Campo Verde.
2. Independência dos lotes: Os recursos deste lote destinam-se exclusivamente às despesas deste ciclo (pintos, ração, vacinas, energia e maneio). Resultados de outros lotes não se misturam.
3. Ausência de garantia de retorno: A avicultura envolve riscos biológicos e de mercado (mortalidade, variação do preço da ração ou da venda). O retorno NÃO é garantido; o Participante pode receber mais ou menos do que o valor aplicado, ou até sofrer perda parcial/total.
4. Partilha de resultados: Após a venda do lote, deduzem-se todas as despesas comprovadas. Havendo lucro líquido positivo, a gestão retém a percentagem definida no lote e o restante é dividido proporcionalmente às quotas confirmadas. Em caso de prejuízo, a gestão cobra 0% de comissão.
5. Transparência: Todas as despesas, comprovativos, mortalidade e atualizações semanais ficam disponíveis na plataforma.`;

function buildBudget(totalMt: number): LotBudgetItem[] {
  return [
    { label: "Pintos de 1 dia", amount_mt: Math.round(totalMt * 0.25) },
    { label: "Ração (Inicial, Cresc. e Final)", amount_mt: Math.round(totalMt * 0.55) },
    { label: "Vacinas & Biossegurança", amount_mt: Math.round(totalMt * 0.1) },
    { label: "Aquecimento, Água & Maneio", amount_mt: Math.round(totalMt * 0.1) },
  ];
}

export const MOCK_LOTS: LotItem[] = [
  {
    id: "lote-03",
    code: "LOTE-03",
    name: "Lote 03 — Pavilhão A1",
    objective: "Ciclo padrão em pavilhão ventilado para abastecimento comercial contínuo.",
    description:
      "Operação base de 1.000 aves em pavilhão climatizado com duração prevista de 42 dias.",
    status: "aberto",
    current_phase: "pintos_recebidos",
    planned_start_label: "A definir",
    cycle_days: 42,
    current_week: 0,
    total_weeks: 6,
    filled_quotas: 480,
    total_quotas: 800,
    min_quotas_to_start: 560,
    participants_count: 26,
    base_quota_mt: 50,
    management_fee_pct: 20,
    chicks_count: 1000,
    mortality_pct: 0,
    feed_used_kg: 0,
    costs_so_far_mt: 0,
    photo_url: null,
    gallery_images: [
      { url: "/images/lots/lote-03/1-pintos.jpg", caption: "Pintos & Aquecimento" },
      { url: "/images/lots/lote-03/2-vacinacao.jpg", caption: "Vacinação & Água" },
      { url: "/images/lots/lote-03/3-racao.jpg", caption: "Ração do Lote" },
    ],
    budget_breakdown: buildBudget(40000),
    expenses: [],
    weekly_updates: [],
    tiers: DEFAULT_TIERS,
  },
  {
    id: "lote-04",
    code: "LOTE-04",
    name: "Lote 04 — Pavilhão A2",
    objective: "Protocolo sanitário reforçado com vacinação completa e controlo técnico.",
    description: "Lote de 1.200 aves focado em biossegurança e baixa mortalidade.",
    status: "aberto",
    current_phase: "pintos_recebidos",
    planned_start_label: "A definir",
    cycle_days: 42,
    current_week: 0,
    total_weeks: 6,
    filled_quotas: 380,
    total_quotas: 960,
    min_quotas_to_start: 672,
    participants_count: 18,
    base_quota_mt: 50,
    management_fee_pct: 20,
    chicks_count: 1200,
    mortality_pct: 0,
    feed_used_kg: 0,
    costs_so_far_mt: 0,
    photo_url: null,
    gallery_images: [
      { url: "/images/lots/lote-03/2-vacinacao.jpg", caption: "Protocolo Sanitário" },
      { url: "/images/lots/commons/day-old-chicks.jpg", caption: "Receção dos Pintos" },
      { url: "/images/lots/commons/broiler-house.jpg", caption: "Pavilhão A2" },
    ],
    budget_breakdown: buildBudget(48000),
    expenses: [],
    weekly_updates: [],
    tiers: DEFAULT_TIERS,
  },
  {
    id: "lote-05",
    code: "LOTE-05",
    name: "Lote 05 — Galpão B1",
    objective: "Nutrição e engorda intensiva com ração inicial, crescimento e final.",
    description: "Ciclo comercial de 1.500 aves com foco em peso médio padronizado.",
    status: "aberto",
    current_phase: "pintos_recebidos",
    planned_start_label: "A definir",
    cycle_days: 42,
    current_week: 0,
    total_weeks: 6,
    filled_quotas: 540,
    total_quotas: 1200,
    min_quotas_to_start: 840,
    participants_count: 31,
    base_quota_mt: 50,
    management_fee_pct: 20,
    chicks_count: 1500,
    mortality_pct: 0,
    feed_used_kg: 0,
    costs_so_far_mt: 0,
    photo_url: null,
    gallery_images: [
      { url: "/images/lots/lote-02/2-racao-crescimento.jpg", caption: "Orçamento de Ração" },
      { url: "/images/lots/commons/florida-house.jpg", caption: "Galpão B1" },
      { url: "/images/lots/commons/pollo-broiler.jpg", caption: "Meta 42 dias" },
    ],
    budget_breakdown: buildBudget(60000),
    expenses: [],
    weekly_updates: [],
    tiers: DEFAULT_TIERS,
  },
  {
    id: "lote-06",
    code: "LOTE-06",
    name: "Lote 06 — Galpão B2",
    objective: "Climatização térmica contínua e sistema automático de água tratada.",
    description: "Galpão preparado para 1.500 aves com controlo térmico nas primeiras semanas.",
    status: "aberto",
    current_phase: "pintos_recebidos",
    planned_start_label: "A definir",
    cycle_days: 42,
    current_week: 0,
    total_weeks: 6,
    filled_quotas: 300,
    total_quotas: 1200,
    min_quotas_to_start: 840,
    participants_count: 15,
    base_quota_mt: 50,
    management_fee_pct: 20,
    chicks_count: 1500,
    mortality_pct: 0,
    feed_used_kg: 0,
    costs_so_far_mt: 0,
    photo_url: null,
    gallery_images: [
      { url: "/images/lots/commons/day-old-chicks.jpg", caption: "Aquecimento Inicial" },
      { url: "/images/lots/lote-01/1-pronto.jpg", caption: "Água Automatizada" },
      { url: "/images/lots/lote-02/1-pavilhao.jpg", caption: "Galpão B2" },
    ],
    budget_breakdown: buildBudget(60000),
    expenses: [],
    weekly_updates: [],
    tiers: DEFAULT_TIERS,
  },
  {
    id: "lote-07",
    code: "LOTE-07",
    name: "Lote 07 — Pavilhão C1",
    objective: "Fornecimento programado para hotéis, restaurantes e catering em Maputo.",
    description: "Produção comercial de 2.000 aves com escoamento para canal hoteleiro.",
    status: "aberto",
    current_phase: "pintos_recebidos",
    planned_start_label: "A definir",
    cycle_days: 42,
    current_week: 0,
    total_weeks: 6,
    filled_quotas: 640,
    total_quotas: 1600,
    min_quotas_to_start: 1120,
    participants_count: 34,
    base_quota_mt: 50,
    management_fee_pct: 20,
    chicks_count: 2000,
    mortality_pct: 0,
    feed_used_kg: 0,
    costs_so_far_mt: 0,
    photo_url: null,
    gallery_images: [
      { url: "/images/lots/commons/broiler-house.jpg", caption: "Pavilhão C1" },
      { url: "/images/lots/lote-01/2-aves-pavilhao.jpg", caption: "Padrão Hoteleiro" },
      { url: "/images/lots/lote-03/3-racao.jpg", caption: "Plano Nutricional" },
    ],
    budget_breakdown: buildBudget(80000),
    expenses: [],
    weekly_updates: [],
    tiers: DEFAULT_TIERS,
  },
  {
    id: "lote-08",
    code: "LOTE-08",
    name: "Lote 08 — Pavilhão C2",
    objective: "Abastecimento em volume para rede de talhos da Província de Maputo.",
    description: "Lote de 2.000 aves voltado para talhos e distribuidores parceiros.",
    status: "aberto",
    current_phase: "pintos_recebidos",
    planned_start_label: "A definir",
    cycle_days: 42,
    current_week: 0,
    total_weeks: 6,
    filled_quotas: 420,
    total_quotas: 1600,
    min_quotas_to_start: 1120,
    participants_count: 22,
    base_quota_mt: 50,
    management_fee_pct: 20,
    chicks_count: 2000,
    mortality_pct: 0,
    feed_used_kg: 0,
    costs_so_far_mt: 0,
    photo_url: null,
    gallery_images: [
      { url: "/images/lots/commons/florida-house.jpg", caption: "Entrega em Volume" },
      { url: "/images/lots/lote-02/1-pavilhao.jpg", caption: "Pavilhão C2" },
      { url: "/images/lots/lote-02/3-vacinas-agua.jpg", caption: "Controlo Sanitário" },
    ],
    budget_breakdown: buildBudget(80000),
    expenses: [],
    weekly_updates: [],
    tiers: DEFAULT_TIERS,
  },
  {
    id: "lote-09",
    code: "LOTE-09",
    name: "Lote 09 — Galpão D1",
    objective: "Operação em grande escala com compra em grosso de ração e pintos.",
    description: "Galpão para 2.500 aves otimizado para reduzir custos por unidade.",
    status: "aberto",
    current_phase: "pintos_recebidos",
    planned_start_label: "A definir",
    cycle_days: 42,
    current_week: 0,
    total_weeks: 6,
    filled_quotas: 500,
    total_quotas: 2000,
    min_quotas_to_start: 1400,
    participants_count: 27,
    base_quota_mt: 50,
    management_fee_pct: 20,
    chicks_count: 2500,
    mortality_pct: 0,
    feed_used_kg: 0,
    costs_so_far_mt: 0,
    photo_url: null,
    gallery_images: [
      { url: "/images/lots/commons/feed-mix.jpg", caption: "Compra em Grosso" },
      { url: "/images/lots/lote-03/1-pintos.jpg", caption: "2.500 Pintos" },
      { url: "/images/lots/commons/broiler-house.jpg", caption: "Galpão D1" },
    ],
    budget_breakdown: buildBudget(100000),
    expenses: [],
    weekly_updates: [],
    tiers: DEFAULT_TIERS,
  },
  {
    id: "lote-10",
    code: "LOTE-10",
    name: "Lote 10 — Galpão D2",
    objective: "Produção industrial de alta capacidade para picos de procura comercial.",
    description: "Maior unidade da granja (3.000 aves) com orçamento completo.",
    status: "aberto",
    current_phase: "pintos_recebidos",
    planned_start_label: "A definir",
    cycle_days: 42,
    current_week: 0,
    total_weeks: 6,
    filled_quotas: 450,
    total_quotas: 2400,
    min_quotas_to_start: 1680,
    participants_count: 21,
    base_quota_mt: 50,
    management_fee_pct: 20,
    chicks_count: 3000,
    mortality_pct: 0,
    feed_used_kg: 0,
    costs_so_far_mt: 0,
    photo_url: null,
    gallery_images: [
      { url: "/images/lots/commons/florida-house.jpg", caption: "Galpão D2 (3.000 aves)" },
      { url: "/images/lots/commons/feed-traps.jpg", caption: "Orçamento Industrial" },
      { url: "/images/lots/lote-01/1-pronto.jpg", caption: "Ciclo 42 Dias" },
    ],
    budget_breakdown: buildBudget(120000),
    expenses: [],
    weekly_updates: [],
    tiers: DEFAULT_TIERS,
  },
  {
    id: "lote-02",
    code: "LOTE-02",
    name: "Lote 02",
    objective: "Ciclo comercial em andamento na Semana 3 de 6.",
    description:
      "Ciclo em fase de crescimento (Semana 3 de 6). Atualizações semanais de peso, ração e mortalidade publicadas.",
    status: "em_curso",
    current_phase: "crescimento",
    planned_start_label: "A definir",
    cycle_days: 42,
    current_week: 3,
    total_weeks: 6,
    filled_quotas: 400,
    total_quotas: 400,
    min_quotas_to_start: 280,
    participants_count: 24,
    base_quota_mt: 50,
    management_fee_pct: 20,
    chicks_count: 400,
    mortality_pct: 2.5,
    feed_used_kg: 480,
    costs_so_far_mt: 14500,
    photo_url: null,
    gallery_images: [
      { url: "/images/lots/lote-02/1-pavilhao.jpg", caption: "Semana 3 · Pavilhão" },
      { url: "/images/lots/lote-02/2-racao-crescimento.jpg", caption: "Ração Crescimento" },
      { url: "/images/lots/lote-02/3-vacinas-agua.jpg", caption: "Vacinas & Água" },
    ],
    expenses: [
      {
        id: "exp-1",
        expense_date: "Ciclo inicial",
        description: "Pintos de 1 dia (400 aves)",
        category: "Pintos",
        amount_mt: 7500,
        receipt_url: "#comprovativo-pintos",
        receipt_note: "Fatura-recibo do fornecedor de pintos (placeholder).",
      },
      {
        id: "exp-2",
        expense_date: "Ciclo inicial",
        description: "Ração inicial (5 sacos)",
        category: "Ração",
        amount_mt: 5500,
        receipt_url: "#comprovativo-racao",
        receipt_note: "Talão de compra de ração inicial (placeholder).",
      },
      {
        id: "exp-3",
        expense_date: "Ciclo inicial",
        description: "Vacinas e vitaminas",
        category: "Sanidade",
        amount_mt: 1500,
        receipt_url: null,
      },
    ],
    weekly_updates: [
      {
        week: 3,
        phase: "Crescimento",
        mortality_count: 2,
        feed_used_kg: 210,
        note: "Transição para ração de crescimento concluída. Aves ativas.",
        date_label: "Semana 3",
      },
      {
        week: 2,
        phase: "Crescimento",
        mortality_count: 3,
        feed_used_kg: 160,
        note: "Segunda dose de vacina aplicada conforme calendário.",
        date_label: "Semana 2",
      },
      {
        week: 1,
        phase: "Pintos recebidos",
        mortality_count: 5,
        feed_used_kg: 110,
        note: "Receção dos 400 pintos e aquecimento inicial.",
        date_label: "Semana 1",
      },
    ],
    tiers: DEFAULT_TIERS,
  },
  {
    id: "lote-01",
    code: "LOTE-01",
    name: "Lote 01",
    objective: "Primeiro ciclo piloto concluído com lucro publicado.",
    description:
      "Primeiro ciclo concluído e liquidado aos participantes com todas as despesas publicadas.",
    status: "concluido",
    current_phase: "vendido",
    planned_start_label: "A definir",
    cycle_days: 42,
    current_week: 6,
    total_weeks: 6,
    filled_quotas: 200,
    total_quotas: 200,
    min_quotas_to_start: 140,
    participants_count: 14,
    base_quota_mt: 50,
    management_fee_pct: 20,
    chicks_count: 250,
    mortality_pct: 3.2,
    feed_used_kg: 690,
    costs_so_far_mt: 12000,
    photo_url: null,
    gallery_images: [
      { url: "/images/lots/lote-01/1-pronto.jpg", caption: "Lote Pronto (42 dias)" },
      { url: "/images/lots/lote-01/2-aves-pavilhao.jpg", caption: "Aves no Pavilhão" },
      { url: "/images/lots/resultado-venda.svg", caption: "Resultado Publicado" },
    ],
    expenses: [
      {
        id: "exp-4",
        expense_date: "Ciclo inicial",
        description: "Pintos, ração e sanidade completos",
        category: "Geral",
        amount_mt: 12000,
        receipt_url: "#comprovativo-lote1",
        receipt_note: "Pacote consolidado de comprovativos do Lote 01.",
      },
    ],
    weekly_updates: [
      {
        week: 6,
        phase: "Vendido",
        mortality_count: 1,
        feed_used_kg: 180,
        note: "Venda total de 242 aves concluída.",
        date_label: "Semana 6",
      },
    ],
    tiers: DEFAULT_TIERS,
    result_summary: {
      total_revenue_mt: 22000,
      total_expenses_mt: 12000,
      management_fee_mt: 2000,
      result_per_quota_mt: 40,
    },
  },
  {
    id: "lote-00",
    code: "LOTE-00",
    name: "Lote 00 (Piloto)",
    objective: "Ciclo anterior publicado integralmente para transparência histórica.",
    description:
      "Ciclo anterior com aumento do preço da ração — publicado integralmente para transparência histórica.",
    status: "concluido",
    current_phase: "vendido",
    planned_start_label: "A definir",
    cycle_days: 44,
    current_week: 6,
    total_weeks: 6,
    filled_quotas: 160,
    total_quotas: 160,
    min_quotas_to_start: 120,
    participants_count: 11,
    base_quota_mt: 50,
    management_fee_pct: 20,
    chicks_count: 200,
    mortality_pct: 6.5,
    feed_used_kg: 590,
    costs_so_far_mt: 9800,
    photo_url: null,
    gallery_images: [
      { url: "/images/lots/resultado-venda.svg", caption: "Fecho Transparente" },
      { url: "/images/lots/lote-02/2-racao-crescimento.jpg", caption: "Custos de Ração" },
      { url: "/images/lots/commons/day-old-chicks.jpg", caption: "Início do Ciclo" },
    ],
    expenses: [
      {
        id: "exp-5",
        expense_date: "Ciclo inicial",
        description: "Pintos, ração e energia",
        category: "Geral",
        amount_mt: 9800,
        receipt_url: "#comprovativo-lote0",
        receipt_note: "Comprovativos do piloto Lote 00.",
      },
    ],
    weekly_updates: [],
    tiers: DEFAULT_TIERS,
    result_summary: {
      total_revenue_mt: 9160,
      total_expenses_mt: 9800,
      management_fee_mt: 0,
      result_per_quota_mt: -4,
    },
  },
];
