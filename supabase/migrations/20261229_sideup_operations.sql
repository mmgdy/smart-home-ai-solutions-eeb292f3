ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS sideup_last_poll_at timestamptz,
  ADD COLUMN IF NOT EXISTS sideup_api_host text,
  ADD COLUMN IF NOT EXISTS sideup_poll_claimed_at timestamptz;
ALTER TABLE public.sideup_area_mappings ADD COLUMN IF NOT EXISTS api_host text;

-- The same numeric shipment ID can exist in both beta and production.
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_sideup_shipment_host_id_unique
  ON public.orders ((coalesce(sideup_api_host, '')), sideup_shipment_id)
  WHERE sideup_shipment_id IS NOT NULL;
DROP INDEX IF EXISTS public.idx_orders_sideup_shipment_id_unique;

CREATE OR REPLACE FUNCTION public.sideup_checkout_locations()
RETURNS TABLE(governorate text, city text)
LANGUAGE sql STABLE SET search_path = ''
AS $$
  SELECT DISTINCT ON (lower(trim(shipping_address->>'governorate')), lower(trim(shipping_address->>'city')))
    trim(shipping_address->>'governorate'), trim(shipping_address->>'city')
  FROM public.orders
  WHERE trim(shipping_address->>'governorate') <> '' AND trim(shipping_address->>'city') <> ''
  ORDER BY lower(trim(shipping_address->>'governorate')), lower(trim(shipping_address->>'city')), created_at DESC
$$;

CREATE OR REPLACE FUNCTION public.sideup_replace_locations(cities jsonb, areas jsonb, api_host text)
RETURNS void LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  LOCK TABLE public.sideup_cities, public.sideup_areas IN SHARE ROW EXCLUSIVE MODE;
  INSERT INTO public.sideup_cities(id,name_en,name_ar,raw,refreshed_at)
    SELECT id,name_en,name_ar,jsonb_build_object('api_host',api_host),refreshed_at
    FROM jsonb_to_recordset(cities) AS x(id bigint,name_en text,name_ar text,refreshed_at timestamptz)
    ON CONFLICT (id) DO UPDATE SET name_en=excluded.name_en,name_ar=excluded.name_ar,
      raw=excluded.raw,refreshed_at=excluded.refreshed_at;
  INSERT INTO public.sideup_areas(id,city_id,name_en,name_ar,raw,refreshed_at)
    SELECT id,city_id,name_en,name_ar,jsonb_build_object('api_host',api_host),refreshed_at
    FROM jsonb_to_recordset(areas) AS x(id bigint,city_id bigint,name_en text,name_ar text,refreshed_at timestamptz)
    ON CONFLICT (id) DO UPDATE SET city_id=excluded.city_id,name_en=excluded.name_en,name_ar=excluded.name_ar,
      raw=excluded.raw,refreshed_at=excluded.refreshed_at;
  DELETE FROM public.sideup_areas WHERE NOT EXISTS (
    SELECT 1 FROM jsonb_to_recordset(areas) AS x(id bigint) WHERE x.id=sideup_areas.id);
  DELETE FROM public.sideup_cities WHERE NOT EXISTS (
    SELECT 1 FROM jsonb_to_recordset(cities) AS x(id bigint) WHERE x.id=sideup_cities.id);
END;
$$;

CREATE OR REPLACE FUNCTION public.sideup_claim_poll_batch(api_host text)
RETURNS TABLE(id uuid, sideup_shipment_id text, sideup_shipment_code text, shipping_address jsonb)
LANGUAGE sql SET search_path = ''
AS $$
  WITH candidates AS (
    SELECT o.id FROM public.orders o
    WHERE o.sideup_shipment_id IS NOT NULL AND o.sideup_shipment_id NOT LIKE 'TEST-%'
      AND (o.sideup_api_host IS NULL OR o.sideup_api_host = api_host)
      AND coalesce(o.delivery_status,'') NOT IN ('delivered','returned','cancelled')
      AND (o.sideup_poll_claimed_at IS NULL OR o.sideup_poll_claimed_at < now() - interval '3 minutes')
    ORDER BY o.sideup_last_poll_at NULLS FIRST, o.id
    LIMIT 8 FOR UPDATE SKIP LOCKED
  )
  UPDATE public.orders o SET sideup_poll_claimed_at=now()
  FROM candidates c WHERE o.id=c.id
  RETURNING o.id,o.sideup_shipment_id,o.sideup_shipment_code,o.shipping_address::jsonb
$$;

CREATE OR REPLACE FUNCTION public.sideup_record_poll_status(
  order_id uuid, shipment_id text, raw_status text, mapped_status text,
  next_status text, tracking_code text, shipment_code text, known_status boolean, log_mode text,
  merchant_id text, api_host text
) RETURNS boolean LANGUAGE plpgsql SET search_path = ''
AS $$
DECLARE
  prior public.orders%ROWTYPE;
  applied_status text;
BEGIN
  SELECT * INTO prior FROM public.orders o WHERE o.id=$1 AND o.sideup_shipment_id=$2 FOR UPDATE;
  IF NOT FOUND OR prior.delivery_status IN ('delivered','returned','cancelled') THEN RETURN false; END IF;
  applied_status := CASE WHEN prior.status IN ('delivered','returned','cancelled') OR
    (prior.status='shipped' AND next_status IN ('confirmed','processing'))
    THEN prior.status ELSE coalesce(next_status,prior.status) END;
  IF NOT known_status THEN
    INSERT INTO public.sideup_logs(order_id, order_reference, action, mode, error_message)
      VALUES ($1,$7,'poll_unknown_status',$9,'Unmapped SideUp delivery status');
  END IF;
  IF prior.delivery_status_raw IS NOT DISTINCT FROM $3
     AND prior.sideup_tracking_code IS NOT DISTINCT FROM coalesce($6,prior.sideup_tracking_code)
     AND prior.sideup_shipment_code IS NOT DISTINCT FROM coalesce(prior.sideup_shipment_code,$7)
     AND prior.sideup_shipment_id IS NOT DISTINCT FROM $10
     AND prior.sideup_api_host IS NOT DISTINCT FROM $11
     AND prior.status IS NOT DISTINCT FROM applied_status THEN RETURN false; END IF;
  UPDATE public.orders o SET delivery_status_raw=$3,
    delivery_status=CASE WHEN $8 THEN $4 ELSE prior.delivery_status END,
    status=applied_status, delivery_status_updated_at=now(),
    sideup_tracking_code=coalesce($6,prior.sideup_tracking_code),
    sideup_shipment_code=coalesce(prior.sideup_shipment_code,$7),
    sideup_shipment_id=$10,
    sideup_api_host=$11,
    shipping_address=CASE WHEN applied_status <> prior.status AND
      (prior.shipping_address->>'isManual'='true' OR prior.shipping_address->>'source'='manual')
      THEN jsonb_set(prior.shipping_address::jsonb,'{orderStatus}',to_jsonb(applied_status))
      ELSE prior.shipping_address END
    WHERE o.id=$1;
  INSERT INTO public.sideup_status_history(order_id,sideup_shipment_id,raw_status,mapped_status,order_status_applied,source)
    VALUES ($1,$10,$3,$4,applied_status,'poll');
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.sideup_checkout_locations(), public.sideup_replace_locations(jsonb,jsonb,text),
  public.sideup_claim_poll_batch(text), public.sideup_record_poll_status(uuid,text,text,text,text,text,text,boolean,text,text,text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sideup_checkout_locations(), public.sideup_replace_locations(jsonb,jsonb,text),
  public.sideup_claim_poll_batch(text), public.sideup_record_poll_status(uuid,text,text,text,text,text,text,boolean,text,text,text)
  TO service_role;

CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

SELECT cron.schedule('sideup-poll', '*/30 * * * *', $job$
  SELECT net.http_post(
    url := rtrim(project.decrypted_secret,'/') || '/functions/v1/sideup-poll',
    headers := jsonb_build_object('Authorization','Bearer ' || service.decrypted_secret,
                                 'Content-Type','application/json'),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000
  )
  FROM vault.decrypted_secrets project CROSS JOIN vault.decrypted_secrets service
  WHERE project.name='sideup_project_url' AND service.name='sideup_service_role_key'
$job$);

NOTIFY pgrst, 'reload schema';
