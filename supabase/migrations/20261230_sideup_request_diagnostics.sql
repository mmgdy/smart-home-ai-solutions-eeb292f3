ALTER TABLE public.sideup_logs
  ADD COLUMN IF NOT EXISTS content_type text,
  ADD COLUMN IF NOT EXISTS duration_ms integer,
  ADD COLUMN IF NOT EXISTS api_host text,
  ADD COLUMN IF NOT EXISTS field_errors boolean;

CREATE INDEX IF NOT EXISTS idx_sideup_logs_shipment_result
  ON public.sideup_logs (api_host, created_at DESC)
  WHERE action = 'create_shipment';

NOTIFY pgrst, 'reload schema';
