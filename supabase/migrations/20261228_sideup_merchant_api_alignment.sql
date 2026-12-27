ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS sideup_shipment_code TEXT,
  ADD COLUMN IF NOT EXISTS sideup_tracking_code TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_sideup_shipment_code_unique
  ON public.orders (sideup_shipment_code) WHERE sideup_shipment_code IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.sideup_cities (
  id BIGINT PRIMARY KEY, name_en TEXT, name_ar TEXT,
  raw JSONB NOT NULL DEFAULT '{}'::jsonb,
  refreshed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.sideup_areas (
  id BIGINT PRIMARY KEY,
  city_id BIGINT NOT NULL REFERENCES public.sideup_cities(id) ON DELETE CASCADE,
  name_en TEXT, name_ar TEXT, raw JSONB NOT NULL DEFAULT '{}'::jsonb,
  refreshed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.sideup_area_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  local_governorate TEXT NOT NULL,
  local_governorate_normalized TEXT NOT NULL,
  local_city TEXT NOT NULL,
  local_city_normalized TEXT NOT NULL,
  sideup_city_id BIGINT NOT NULL,
  sideup_area_id BIGINT NOT NULL,
  sideup_city_name TEXT,
  sideup_area_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (local_governorate_normalized, local_city_normalized)
);

ALTER TABLE public.sideup_cities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sideup_areas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sideup_area_mappings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sideup_cities, public.sideup_areas, public.sideup_area_mappings FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.sideup_cities, public.sideup_areas, public.sideup_area_mappings TO service_role;
NOTIFY pgrst, 'reload schema';
