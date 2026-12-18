-- ============================================================================
-- Dados iniciais de exemplo (Placeholders para testar a plataforma)
-- ============================================================================

-- Lote 03 (Aberto para participação com os 6 pacotes de 50 MT a 1.000 MT)
WITH inserted_lot_03 AS (
  INSERT INTO public.lots (
    code, name, description, status, current_phase, planned_start_date,
    cycle_days, total_weeks, current_week, base_quota_value_mt,
    total_quotas, min_quotas_to_start, initial_chicks_count, management_fee_pct
  ) VALUES (
    'LOTE-03',
    'Lote 03',
    'Novo ciclo de frangos de corte com duração prevista de 42 dias.',
    'aberto',
    'pintos_recebidos',
    CURRENT_DATE + INTERVAL '10 days',
    42, 6, 0, 50, 400, 280, 500, 20.00
  )
  ON CONFLICT (code) DO NOTHING
  RETURNING id
)
INSERT INTO public.lot_tiers (lot_id, name, description, amount_mt, quotas_count, sort_order)
SELECT id, tier.name, tier.description, tier.amount_mt, tier.quotas_count, tier.sort_order
FROM inserted_lot_03
CROSS JOIN (VALUES
  ('Vacinação & Vitaminas', 'Apoio nas vacinas iniciais e vitaminas do lote', 50, 1, 1),
  ('Higiene, Água & Desinfecção', 'Desinfetante, água limpa e preparação do aviário', 100, 2, 2),
  ('Ração Inicial', 'Ração para as primeiras semanas dos pintos', 200, 4, 3),
  ('Ração Crescimento', 'Ração grande para a fase de crescimento', 300, 6, 4),
  ('Ração Final / Engorda', 'Ração de acabamento antes da venda', 500, 10, 5),
  ('Pintos & Aquecimento', 'Pacote maior para aquisição de pintos e aquecimento', 1000, 20, 6)
) AS tier(name, description, amount_mt, quotas_count, sort_order);

-- Lote 02 (Em curso)
WITH inserted_lot_02 AS (
  INSERT INTO public.lots (
    code, name, description, status, current_phase, planned_start_date,
    actual_start_date, cycle_days, total_weeks, current_week, base_quota_value_mt,
    total_quotas, min_quotas_to_start, initial_chicks_count, management_fee_pct
  ) VALUES (
    'LOTE-02',
    'Lote 02',
    'Ciclo em andamento — acompanhamento semanal aberto.',
    'em_curso',
    'crescimento',
    CURRENT_DATE - INTERVAL '18 days',
    CURRENT_DATE - INTERVAL '18 days',
    42, 6, 3, 50, 300, 210, 400, 20.00
  )
  ON CONFLICT (code) DO NOTHING
  RETURNING id
)
INSERT INTO public.expenses (lot_id, expense_date, description, category, amount_mt, receipt_file_path)
SELECT id, exp.expense_date, exp.description, exp.category::expense_category, exp.amount_mt, exp.receipt_file_path
FROM inserted_lot_02
CROSS JOIN (VALUES
  (CURRENT_DATE - INTERVAL '18 days', 'Pintos de 1 dia', 'pintos', 18000.00, 'placeholder-receipt-pintos.pdf'),
  (CURRENT_DATE - INTERVAL '14 days', 'Ração inicial', 'racao', 12500.00, 'placeholder-receipt-racao.pdf'),
  (CURRENT_DATE - INTERVAL '10 days', 'Vacinas', 'sanidade', 2200.00, NULL)
) AS exp(expense_date, description, category, amount_mt, receipt_file_path);

-- Lote 01 (Concluído com resultado visível para transparência)
WITH inserted_lot_01 AS (
  INSERT INTO public.lots (
    code, name, description, status, current_phase, planned_start_date,
    actual_start_date, cycle_days, total_weeks, current_week, base_quota_value_mt,
    total_quotas, min_quotas_to_start, initial_chicks_count, management_fee_pct
  ) VALUES (
    'LOTE-01',
    'Lote 01',
    'Primeiro lote piloto concluído com relatório público.',
    'concluido',
    'vendido',
    CURRENT_DATE - INTERVAL '70 days',
    CURRENT_DATE - INTERVAL '70 days',
    42, 6, 6, 50, 200, 140, 250, 20.00
  )
  ON CONFLICT (code) DO NOTHING
  RETURNING id
)
INSERT INTO public.lot_results (
  lot_id, total_revenue_mt, total_expenses_mt, gross_profit_mt,
  management_fee_pct, management_fee_mt, net_result_to_investors_mt,
  total_confirmed_quotas, result_per_quota_mt, payout_per_quota_mt
)
SELECT id, 16500.00, 12000.00, 4500.00, 20.00, 900.00, 3600.00, 200, 18.00, 68.00
FROM inserted_lot_01;
