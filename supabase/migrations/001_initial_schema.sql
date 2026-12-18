-- ============================================================================
-- Avícola [NOME] — Esquema Inicial da Base de Dados (Supabase / PostgreSQL)
-- Etapa 1 do MVP: Tabelas, Relações, Regras de Acesso (RLS), Storage e RPCs
-- ============================================================================

-- Extensões necessárias
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. ENUMS
-- ============================================================================
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('investor', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE lot_status AS ENUM ('rascunho', 'aberto', 'em_curso', 'vendido', 'concluido', 'cancelado');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE lot_phase AS ENUM ('pintos_recebidos', 'crescimento', 'pronto', 'vendido');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE payment_method AS ENUM ('mpesa', 'emola');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE payment_status AS ENUM ('pendente', 'confirmado', 'rejeitado');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE expense_category AS ENUM ('pintos', 'racao', 'sanidade', 'energia_agua', 'mao_de_obra', 'outros');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ============================================================================
-- 2. TABELAS PRINCIPAIS
-- ============================================================================

-- Perfis dos utilizadores (ligado a auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  phone text UNIQUE NOT NULL,
  role user_role NOT NULL DEFAULT 'investor',
  preferred_payout_method payment_method NOT NULL DEFAULT 'mpesa',
  preferred_payout_phone text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Lotes de criação de frangos (cada lote é financeiramente independente)
CREATE TABLE IF NOT EXISTS public.lots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL, -- ex: LOTE-03
  name text NOT NULL,        -- ex: Lote 03
  description text,
  status lot_status NOT NULL DEFAULT 'rascunho',
  current_phase lot_phase NOT NULL DEFAULT 'pintos_recebidos',
  planned_start_date date,
  actual_start_date date,
  cycle_days integer NOT NULL DEFAULT 42 CHECK (cycle_days > 0),
  total_weeks integer NOT NULL DEFAULT 6 CHECK (total_weeks > 0),
  current_week integer NOT NULL DEFAULT 0 CHECK (current_week >= 0),
  base_quota_value_mt integer NOT NULL DEFAULT 50 CHECK (base_quota_value_mt > 0),
  total_quotas integer NOT NULL CHECK (total_quotas > 0),
  min_quotas_to_start integer NOT NULL CHECK (min_quotas_to_start > 0 AND min_quotas_to_start <= total_quotas),
  initial_chicks_count integer NOT NULL DEFAULT 0 CHECK (initial_chicks_count >= 0),
  management_fee_pct numeric(5,2) NOT NULL DEFAULT 20.00 CHECK (management_fee_pct >= 0 AND management_fee_pct <= 100),
  cover_image_url text,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Pacotes de participação (ex: 50 MT Vacinação até 1.000 MT Pintos & Aquecimento)
CREATE TABLE IF NOT EXISTS public.lot_tiers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lot_id uuid NOT NULL REFERENCES public.lots(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  amount_mt integer NOT NULL CHECK (amount_mt > 0 AND amount_mt % 50 = 0),
  quotas_count integer NOT NULL CHECK (quotas_count > 0),
  max_packages integer CHECK (max_packages IS NULL OR max_packages > 0),
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Contratos de participação aceites antes do pagamento
CREATE TABLE IF NOT EXISTS public.contracts_accepted (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  lot_id uuid NOT NULL REFERENCES public.lots(id) ON DELETE RESTRICT,
  contract_version text NOT NULL DEFAULT 'v1.0',
  contract_text_snapshot text NOT NULL,
  risk_acknowledged boolean NOT NULL CHECK (risk_acknowledged = true),
  user_agent text,
  accepted_at timestamptz NOT NULL DEFAULT now()
);

-- Participações (quotas reservadas/confirmadas por investidor num lote)
CREATE TABLE IF NOT EXISTS public.participations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  lot_id uuid NOT NULL REFERENCES public.lots(id) ON DELETE RESTRICT,
  tier_id uuid REFERENCES public.lot_tiers(id) ON DELETE SET NULL,
  contract_id uuid NOT NULL REFERENCES public.contracts_accepted(id) ON DELETE RESTRICT,
  quantity_packages integer NOT NULL DEFAULT 1 CHECK (quantity_packages > 0),
  quotas_count integer NOT NULL CHECK (quotas_count > 0),
  amount_mt integer NOT NULL CHECK (amount_mt > 0),
  status text NOT NULL DEFAULT 'aguardando_pagamento'
    CHECK (status IN ('aguardando_pagamento', 'confirmada', 'cancelada')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Pagamentos (M-Pesa / e-Mola manual no MVP; preparado para API/webhooks depois)
CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  participation_id uuid NOT NULL REFERENCES public.participations(id) ON DELETE RESTRICT,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  lot_id uuid NOT NULL REFERENCES public.lots(id) ON DELETE RESTRICT,
  method payment_method NOT NULL,
  sender_phone text NOT NULL,
  transaction_ref text NOT NULL,
  amount_mt integer NOT NULL CHECK (amount_mt > 0),
  proof_file_path text,
  status payment_status NOT NULL DEFAULT 'pendente',
  external_provider_payload jsonb,
  reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  rejection_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Despesas do lote com anexo de comprovativo (transparência total)
CREATE TABLE IF NOT EXISTS public.expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lot_id uuid NOT NULL REFERENCES public.lots(id) ON DELETE RESTRICT,
  expense_date date NOT NULL DEFAULT CURRENT_DATE,
  description text NOT NULL,
  category expense_category NOT NULL,
  amount_mt numeric(12,2) NOT NULL CHECK (amount_mt >= 0),
  receipt_file_path text, -- NULL aparece como "Em falta" no painel
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Atualizações semanais do lote (fotos, mortalidade, ração usada, fase)
CREATE TABLE IF NOT EXISTS public.lot_updates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lot_id uuid NOT NULL REFERENCES public.lots(id) ON DELETE CASCADE,
  week_number integer NOT NULL CHECK (week_number >= 0),
  phase lot_phase NOT NULL,
  mortality_count integer NOT NULL DEFAULT 0 CHECK (mortality_count >= 0),
  cumulative_mortality_count integer NOT NULL DEFAULT 0 CHECK (cumulative_mortality_count >= 0),
  feed_used_kg numeric(10,2) NOT NULL DEFAULT 0 CHECK (feed_used_kg >= 0),
  photo_path text,
  notes text,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Resultado final publicado no fecho do lote
CREATE TABLE IF NOT EXISTS public.lot_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lot_id uuid UNIQUE NOT NULL REFERENCES public.lots(id) ON DELETE RESTRICT,
  total_revenue_mt numeric(12,2) NOT NULL CHECK (total_revenue_mt >= 0),
  total_expenses_mt numeric(12,2) NOT NULL CHECK (total_expenses_mt >= 0),
  gross_profit_mt numeric(12,2) NOT NULL,
  management_fee_pct numeric(5,2) NOT NULL,
  management_fee_mt numeric(12,2) NOT NULL CHECK (management_fee_mt >= 0),
  net_result_to_investors_mt numeric(12,2) NOT NULL,
  total_confirmed_quotas integer NOT NULL CHECK (total_confirmed_quotas > 0),
  result_per_quota_mt numeric(12,2) NOT NULL,
  payout_per_quota_mt numeric(12,2) NOT NULL CHECK (payout_per_quota_mt >= 0),
  closed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  closed_at timestamptz NOT NULL DEFAULT now()
);

-- Devoluções individuais aos investidores após o fecho do lote
CREATE TABLE IF NOT EXISTS public.investor_payouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lot_id uuid NOT NULL REFERENCES public.lots(id) ON DELETE RESTRICT,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  quotas_count integer NOT NULL CHECK (quotas_count > 0),
  invested_mt numeric(12,2) NOT NULL CHECK (invested_mt > 0),
  profit_or_loss_mt numeric(12,2) NOT NULL,
  payout_amount_mt numeric(12,2) NOT NULL CHECK (payout_amount_mt >= 0),
  payout_method payment_method,
  payout_phone text,
  payout_transaction_ref text,
  status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'enviado')),
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (lot_id, user_id)
);

-- Registo de auditoria das ações do administrador
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  action text NOT NULL,
  entity_table text NOT NULL,
  entity_id uuid,
  details jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Índices para performance em consultas mobile
CREATE INDEX IF NOT EXISTS idx_lots_status ON public.lots(status);
CREATE INDEX IF NOT EXISTS idx_participations_user_lot ON public.participations(user_id, lot_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON public.payments(status);
CREATE INDEX IF NOT EXISTS idx_expenses_lot ON public.expenses(lot_id, expense_date DESC);
CREATE INDEX IF NOT EXISTS idx_lot_updates_lot ON public.lot_updates(lot_id, week_number DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.audit_logs(created_at DESC);

-- ============================================================================
-- 3. FUNÇÕES AUXILIARES E TRIGGERS
-- ============================================================================

-- Atualiza updated_at automaticamente
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_lots_updated_at BEFORE UPDATE ON public.lots
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_participations_updated_at BEFORE UPDATE ON public.participations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_payments_updated_at BEFORE UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_expenses_updated_at BEFORE UPDATE ON public.expenses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Cria perfil automaticamente ao registar novo utilizador no Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, phone, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'Investidor'),
    COALESCE(NEW.raw_user_meta_data->>'phone', NEW.phone, NEW.email),
    'investor'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Verifica se o utilizador autenticado é administrador
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- Impede que um utilizador altere o próprio campo role via UPDATE
CREATE OR REPLACE FUNCTION public.prevent_role_self_escalation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Apenas administradores podem alterar permissões.';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_prevent_role_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_role_self_escalation();

-- RPC: Fechar lote, calcular lucro/prejuízo real e gerar devoluções individuais
CREATE OR REPLACE FUNCTION public.close_lot_and_calculate(
  p_lot_id uuid,
  p_total_revenue_mt numeric
)
RETURNS public.lot_results
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_lot public.lots;
  v_total_expenses numeric(12,2);
  v_gross_profit numeric(12,2);
  v_mgmt_fee numeric(12,2);
  v_net_to_investors numeric(12,2);
  v_total_quotas integer;
  v_result_per_quota numeric(12,2);
  v_payout_per_quota numeric(12,2);
  v_result public.lot_results;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Acesso negado: apenas o administrador pode fechar lotes.';
  END IF;

  SELECT * INTO v_lot FROM public.lots WHERE id = p_lot_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Lote não encontrado.';
  END IF;

  IF v_lot.status = 'concluido' THEN
    RAISE EXCEPTION 'Este lote já foi concluído.';
  END IF;

  SELECT COALESCE(SUM(amount_mt), 0)
  INTO v_total_expenses
  FROM public.expenses
  WHERE lot_id = p_lot_id;

  SELECT COALESCE(SUM(quotas_count), 0)
  INTO v_total_quotas
  FROM public.participations
  WHERE lot_id = p_lot_id AND status = 'confirmada';

  IF v_total_quotas <= 0 THEN
    RAISE EXCEPTION 'Não existem quotas confirmadas neste lote.';
  END IF;

  v_gross_profit := ROUND(p_total_revenue_mt - v_total_expenses, 2);

  -- Comissão de gestão incide APENAS sobre lucro positivo; em prejuízo é 0
  IF v_gross_profit > 0 THEN
    v_mgmt_fee := ROUND(v_gross_profit * (v_lot.management_fee_pct / 100.0), 2);
  ELSE
    v_mgmt_fee := 0;
  END IF;

  v_net_to_investors := ROUND(v_gross_profit - v_mgmt_fee, 2);
  v_result_per_quota := ROUND(v_net_to_investors / v_total_quotas, 2);
  v_payout_per_quota := GREATEST(0, ROUND(v_lot.base_quota_value_mt + v_result_per_quota, 2));

  INSERT INTO public.lot_results (
    lot_id, total_revenue_mt, total_expenses_mt, gross_profit_mt,
    management_fee_pct, management_fee_mt, net_result_to_investors_mt,
    total_confirmed_quotas, result_per_quota_mt, payout_per_quota_mt, closed_by
  ) VALUES (
    p_lot_id, p_total_revenue_mt, v_total_expenses, v_gross_profit,
    v_lot.management_fee_pct, v_mgmt_fee, v_net_to_investors,
    v_total_quotas, v_result_per_quota, v_payout_per_quota, auth.uid()
  )
  RETURNING * INTO v_result;

  -- Gera lista de pagamentos a devolver aos investidores
  INSERT INTO public.investor_payouts (
    lot_id, user_id, quotas_count, invested_mt, profit_or_loss_mt,
    payout_amount_mt, payout_method, payout_phone
  )
  SELECT
    p_lot_id,
    p.user_id,
    SUM(p.quotas_count)::integer,
    SUM(p.amount_mt)::numeric(12,2),
    ROUND(SUM(p.quotas_count) * v_result_per_quota, 2),
    ROUND(SUM(p.quotas_count) * v_payout_per_quota, 2),
    pr.preferred_payout_method,
    COALESCE(pr.preferred_payout_phone, pr.phone)
  FROM public.participations p
  JOIN public.profiles pr ON pr.id = p.user_id
  WHERE p.lot_id = p_lot_id AND p.status = 'confirmada'
  GROUP BY p.user_id, pr.preferred_payout_method, pr.preferred_payout_phone, pr.phone;

  UPDATE public.lots
  SET status = 'concluido', current_phase = 'vendido'
  WHERE id = p_lot_id;

  INSERT INTO public.audit_logs (actor_id, action, entity_table, entity_id, details)
  VALUES (
    auth.uid(),
    'close_lot',
    'lots',
    p_lot_id,
    jsonb_build_object(
      'total_revenue_mt', p_total_revenue_mt,
      'total_expenses_mt', v_total_expenses,
      'result_per_quota_mt', v_result_per_quota
    )
  );

  RETURN v_result;
END;
$$;

-- ============================================================================
-- 4. ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lot_tiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contracts_accepted ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.participations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lot_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lot_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.investor_payouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Profiles: cada utilizador vê/edita apenas o seu; admin vê todos
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT USING (id = auth.uid() OR public.is_admin());
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- Lots: públicos exceto rascunhos; só admin escreve
CREATE POLICY "lots_select_public_non_draft" ON public.lots
  FOR SELECT USING (status <> 'rascunho' OR public.is_admin());
CREATE POLICY "lots_admin_write" ON public.lots
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Lot tiers: públicos para lotes não rascunho; só admin escreve
CREATE POLICY "lot_tiers_select" ON public.lot_tiers
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.lots l WHERE l.id = lot_id AND (l.status <> 'rascunho' OR public.is_admin()))
  );
CREATE POLICY "lot_tiers_admin_write" ON public.lot_tiers
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Expenses, Lot Updates, Lot Results: transparência total (públicos para lotes não rascunho), só admin escreve
CREATE POLICY "expenses_select" ON public.expenses
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.lots l WHERE l.id = lot_id AND (l.status <> 'rascunho' OR public.is_admin()))
  );
CREATE POLICY "expenses_admin_write" ON public.expenses
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "lot_updates_select" ON public.lot_updates
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.lots l WHERE l.id = lot_id AND (l.status <> 'rascunho' OR public.is_admin()))
  );
CREATE POLICY "lot_updates_admin_write" ON public.lot_updates
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "lot_results_select" ON public.lot_results
  FOR SELECT USING (true);
CREATE POLICY "lot_results_admin_write" ON public.lot_results
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Contracts, Participations, Payments, Investor Payouts: apenas próprio utilizador ou admin
CREATE POLICY "contracts_select_own_or_admin" ON public.contracts_accepted
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY "contracts_insert_own" ON public.contracts_accepted
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "participations_select_own_or_admin" ON public.participations
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY "participations_insert_own" ON public.participations
  FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "participations_admin_update" ON public.participations
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "payments_select_own_or_admin" ON public.payments
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY "payments_insert_own" ON public.payments
  FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "payments_admin_update" ON public.payments
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "payouts_select_own_or_admin" ON public.investor_payouts
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY "payouts_admin_write" ON public.investor_payouts
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Audit logs: apenas admin lê e escreve
CREATE POLICY "audit_admin_only" ON public.audit_logs
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ============================================================================
-- 5. STORAGE BUCKETS (Fotos dos lotes, Comprovativos de despesas e pagamentos)
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('lot-photos', 'lot-photos', true),
  ('receipts', 'receipts', true),
  ('payment-proofs', 'payment-proofs', false)
ON CONFLICT (id) DO NOTHING;

-- Políticas de Storage
CREATE POLICY "lot_photos_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'lot-photos');
CREATE POLICY "lot_photos_admin_write" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'lot-photos' AND public.is_admin());

CREATE POLICY "receipts_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'receipts');
CREATE POLICY "receipts_admin_write" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'receipts' AND public.is_admin());

CREATE POLICY "payment_proofs_own_or_admin_read" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'payment-proofs' AND (
      auth.uid()::text = (storage.foldername(name))[1] OR public.is_admin()
    )
  );
CREATE POLICY "payment_proofs_own_insert" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'payment-proofs' AND auth.uid()::text = (storage.foldername(name))[1]
  );
