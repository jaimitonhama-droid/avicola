export const INSTITUTIONAL_INFO = {
  location: "Boane, Província de Maputo (Simulação)",
  supportPhone: "+258 84 000 0000 [Simulação]",
  supportEmail: "contacto@avicola-exemplo.co.mz",
  capacityBirds: "1.500 aves por ciclo (2 pavilhões)",
  cycleDuration: "42 dias (6 semanas)",
  foundedYear: "2025",
  legalNote:
    "Antes da abertura ao público geral, a estrutura jurídica é validada com advogado e enquadrada junto das entidades reguladoras competentes em Moçambique.",
};

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  experience: string;
  bio: string;
}

export const TEAM_MEMBERS: TeamMember[] = [
  {
    id: "team-1",
    name: "Carlos Mondlane [Simulação]",
    role: "Gestor da Granja & Operações",
    experience: "6 anos em avicultura de corte",
    bio: "Coordena a receção dos pintos, controlo diário de temperatura, compra de ração e negociação de venda no mercado local de Maputo.",
  },
  {
    id: "team-2",
    name: "Lúcia Cossa [Simulação]",
    role: "Técnica de Maneio & Sanidade",
    experience: "Técnica Agropecuária",
    bio: "Responsável pelo calendário de vacinação, biossegurança dos pavilhões, registo semanal de mortalidade e conversão alimentar.",
  },
  {
    id: "team-3",
    name: "Armando Sitoe [Simulação]",
    role: "Transparência & Finanças",
    experience: "Contabilidade e Controlo",
    bio: "Valida comprovativos de despesas, reconcilia transferências M-Pesa/e-Mola e publica os relatórios finais de cada lote.",
  },
];

export interface EquipmentItem {
  id: string;
  name: string;
  quantity: string;
  purpose: string;
}

export const AVIARIO_EQUIPMENT: EquipmentItem[] = [
  {
    id: "eq-1",
    name: "Pavilhões em alvenaria com cortinas laterais",
    quantity: "2 unidades",
    purpose: "Ventilação natural controlada e proteção térmica das aves.",
  },
  {
    id: "eq-2",
    name: "Bebedouros automáticos pendulares",
    quantity: "40 unidades",
    purpose: "Fornecimento contínuo de água limpa e tratada.",
  },
  {
    id: "eq-3",
    name: "Comedouros tubulares e bandejas iniciais",
    quantity: "60 unidades",
    purpose: "Distribuição uniforme de ração desde o 1.º dia até ao abate.",
  },
  {
    id: "eq-4",
    name: "Campânulas de aquecimento a gás / infravermelhos",
    quantity: "8 unidades",
    purpose: "Controlo térmico crítico nas primeiras 2 semanas dos pintos.",
  },
  {
    id: "eq-5",
    name: "Depósito de água elevado + bomba",
    quantity: "5.000 litros",
    purpose: "Autonomia hídrica para evitar falhas no abastecimento da granja.",
  },
  {
    id: "eq-6",
    name: "Pedilúvio e pulverizadores de desinfeção",
    quantity: "Sistema completo",
    purpose: "Biossegurança obrigatória à entrada de cada pavilhão.",
  },
];

export const AVIARIO_GALLERY = [
  {
    id: "gal-1",
    title: "Pavilhão e Estrutura do Aviário",
    caption: "Preparação do galpão, cama, comedouros e ventilação para o lote.",
    youtubeId: "l50qBSIvplU",
  },
  {
    id: "gal-2",
    title: "Receção e Aquecimento de Pintos",
    caption: "Maneio inicial nos primeiros dias de vida e controlo térmico.",
    youtubeId: "n9ZlxyQWt40",
  },
  {
    id: "gal-3",
    title: "Alimentação e Fases de Crescimento",
    caption: "Distribuição de ração inicial, crescimento e engorda até à venda.",
    youtubeId: "KnGMnmZo3XQ",
  },
  {
    id: "gal-4",
    title: "Gestão Diária, Água & Biossegurança",
    caption: "Rotina diária de hidratação, higiene e monitorização sanitária.",
    youtubeId: "n42NtBgoo2Q",
  },
];

export const FAQ_ITEMS = [
  {
    q: "O retorno do meu dinheiro é garantido?",
    a: "Não. A avicultura envolve riscos reais (mortalidade das aves, variações no preço da ração ou do frango vivo). Podes receber mais ou menos do que investiste, conforme o resultado real da venda daquele lote específico.",
  },
  {
    q: "Como funcionam os pacotes de 50 MT a 1.000 MT?",
    a: "Cada pacote representa um número exato de quotas de 50 MT (de 1 quota = 50 MT até 20 quotas = 1.000 MT) ligadas ao orçamento do lote (vacinação, ração, pintos). No fecho, todos partilham o resultado líquido proporcionalmente às suas quotas.",
  },
  {
    q: "Um lote novo paga os participantes de um lote antigo?",
    a: "Nunca. Cada lote é 100% independente na contabilidade e na base de dados. O retorno vem exclusivamente da venda real dos frangos daquele lote.",
  },
  {
    q: "Como faço o pagamento e como recebo no final?",
    a: "No MVP, após aceitares o contrato digital, transferes por M-Pesa ou e-Mola e submetes o código SMS da transação. No fecho do lote, a devolução é enviada diretamente para o teu M-Pesa ou e-Mola.",
  },
  {
    q: "E se o lote tiver prejuízo?",
    a: "Se a receita da venda for inferior às despesas comprovadas, a gestão cobra 0% de comissão e o prejuízo é repartido proporcionalmente pelas quotas do lote.",
  },
  {
    q: "Posso visitar o aviário ou ver comprovativos?",
    a: "Sim. Todas as despesas são publicadas com comprovativo na página do lote, e participantes do piloto podem agendar visita presencial à granja mediante marcação prévia.",
  },
];
