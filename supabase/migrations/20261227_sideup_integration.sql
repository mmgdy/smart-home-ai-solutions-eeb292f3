-- Migration: 20261227_sideup_integration.sql
-- SideUp Logistics Egypt Open API Integration
-- Adds:
--   1. Shipment tracking & sync state columns on public.orders
--   2. public.sideup_logs (strictly service_role / admin only)
--   3. public.sideup_status_history (service_role write; customers can read only their own orders)
--   4. Default admin toggles in public.site_info (sideup_enabled = false, sideup_test_mode = true)

-- ─── 1. Add SideUp columns to public.orders ──────────────────────────────────
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS sideup_shipment_id TEXT,
  ADD COLUMN IF NOT EXISTS sideup_tracking_url TEXT,
  ADD COLUMN IF NOT EXISTS delivery_status TEXT,
  ADD COLUMN IF NOT EXISTS delivery_status_raw TEXT,
  ADD COLUMN IF NOT EXISTS delivery_status_updated_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS sideup_sync_error TEXT,
  ADD COLUMN IF NOT EXISTS sideup_synced_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS sideup_sync_lock_at TIMESTAMPTZ;

-- Unique partial index guarantees database-level idempotency on non-null shipment IDs
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_sideup_shipment_id_unique
  ON public.orders (sideup_shipment_id)
  WHERE sideup_shipment_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_orders_delivery_status
  ON public.orders (delivery_status)
  WHERE delivery_status IS NOT NULL;

-- ─── 2. SideUp API request/response & error audit logs (admin/service_role only) ─
CREATE TABLE IF NOT EXISTS public.sideup_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
  order_reference TEXT NOT NULL DEFAULT '',
  action TEXT NOT NULL,
  mode TEXT NOT NULL DEFAULT 'test',
  attempt INT NOT NULL DEFAULT 1,
  endpoint TEXT,
  request_payload JSONB,
  response_status INT,
  response_body JSONB,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.sideup_logs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.sideup_logs FROM PUBLIC;
REVOKE ALL ON TABLE public.sideup_logs FROM anon;
REVOKE ALL ON TABLE public.sideup_logs FROM authenticated;
GRANT ALL ON TABLE public.sideup_logs TO service_role;

CREATE INDEX IF NOT EXISTS idx_sideup_logs_order_id
  ON public.sideup_logs (order_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_sideup_logs_created_at
  ON public.sideup_logs (created_at DESC);

-- ─── 3. SideUp delivery status history ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.sideup_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
  sideup_shipment_id TEXT,
  raw_status TEXT NOT NULL,
  mapped_status TEXT NOT NULL,
  order_status_applied TEXT,
  source TEXT NOT NULL DEFAULT 'webhook',
  payload JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.sideup_status_history ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.sideup_status_history FROM PUBLIC;
REVOKE ALL ON TABLE public.sideup_status_history FROM anon;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.sideup_status_history FROM authenticated;
GRANT SELECT ON TABLE public.sideup_status_history TO authenticated;
GRANT ALL ON TABLE public.sideup_status_history TO service_role;

DROP POLICY IF EXISTS "Customers can view own shipment status history" ON public.sideup_status_history;
CREATE POLICY "Customers can view own shipment status history"
  ON public.sideup_status_history
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.orders o
      WHERE o.id = sideup_status_history.order_id
        AND o.user_id = auth.uid()
    )
  );

CREATE INDEX IF NOT EXISTS idx_sideup_status_history_order_id
  ON public.sideup_status_history (order_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_sideup_status_history_shipment_id
  ON public.sideup_status_history (sideup_shipment_id);

-- ─── 4. Default Admin Toggles (Integration OFF by default, Test Mode ON by default) ─
INSERT INTO public.site_info (section, key, value, updated_at)
VALUES
  ('sideup', 'enabled', 'false', now()),
  ('sideup', 'test_mode', 'true', now())
ON CONFLICT (section, key) DO NOTHING;

-- Keep operational sideup section out of anonymous public site_info queries
DROP POLICY IF EXISTS "Public can view non-sensitive site info only" ON public.site_info;
CREATE POLICY "Public can view non-sensitive site info only"
  ON public.site_info FOR SELECT
  USING (section NOT IN ('ai', 'payment', 'admin', 'secrets', 'sideup'));

NOTIFY pgrst, 'reload schema';
