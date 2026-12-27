#!/usr/bin/env bash
set -euo pipefail

evidence=$(mktemp -d)
for part in connection refresh order retry poll audit; do
  printf 'null\n' > "$evidence/$part.json"
done
printf '%s' "$REPORT_CERTIFICATE" | base64 --decode > "$evidence/report.crt"
finish() {
  jq -nc \
    --slurpfile connection "$evidence/connection.json" --slurpfile refresh "$evidence/refresh.json" \
    --slurpfile order "$evidence/order.json" --slurpfile retry "$evidence/retry.json" \
    --slurpfile poll "$evidence/poll.json" --slurpfile audit "$evidence/audit.json" \
    '{connection:$connection[0],refresh:$refresh[0],order:$order[0],retry:$retry[0],poll:$poll[0],audit:$audit[0]}' |
    openssl cms -encrypt -binary -aes256 -outform DER "$evidence/report.crt" |
    base64 -w0 > "$evidence/report.b64"
  printf 'SIDEUP_ENCRYPTED_REPORT=%s\n' "$(cat "$evidence/report.b64")"
}
trap finish EXIT

db() {
  jq -n --arg query "$1" '{query:$query}' |
    curl -fsS --max-time 30 -H "Authorization: Bearer $SUPABASE_ACCESS_TOKEN" \
      -H 'Content-Type: application/json' --data-binary @- \
      "https://api.supabase.com/v1/projects/$PROJECT_REF/database/query"
}

invoke() {
  local name=$1 payload=$2 request_id result
  request_id=$(db "
    SELECT net.http_post(
      url := rtrim(project.decrypted_secret,'/') || '/functions/v1/$name',
      headers := jsonb_build_object('Authorization','Bearer ' || service_key.decrypted_secret,
        'Content-Type','application/json'),
      body := '$payload'::jsonb, timeout_milliseconds := 90000
    ) AS id
    FROM vault.decrypted_secrets project CROSS JOIN vault.decrypted_secrets service_key
    WHERE project.name='sideup_project_url' AND service_key.name='sideup_service_role_key'
      AND rtrim(project.decrypted_secret,'/')='https://$PROJECT_REF.supabase.co';
  " | jq -er 'if length == 1 then .[0].id else error("Vault entries are missing or project URL does not match") end')
  [[ $request_id =~ ^[0-9]+$ ]]
  for ((attempt=1; attempt<=40; attempt++)); do
    result=$(db "SELECT status_code,content,timed_out FROM net._http_response WHERE id=$request_id;")
    if jq -e 'length == 1' >/dev/null <<< "$result"; then
      jq -c '.[0] | {http: .status_code, timedOut: .timed_out, body: (.content | try fromjson catch null)}' <<< "$result"
      return
    fi
    sleep 2
  done
  echo 'Edge Function response timed out' >&2
  return 1
}

invoke admin-write '{"action":"test-sideup-connection"}' > "$evidence/connection.json"
if ! jq -e '.body.diagnostic | .beta and .testMode and .host=="portal.beta.eg.sideup.co" and .login.ok and .read.ok' \
  "$evidence/connection.json" >/dev/null; then
  echo 'Beta login or read preflight failed. Shipment retry skipped.'
  exit 0
fi
invoke admin-write '{"action":"refresh-sideup-locations"}' > "$evidence/refresh.json"
if ! jq -e '.body.success and (.body.refresh.areas > 0)' "$evidence/refresh.json" >/dev/null; then
  echo 'Beta location refresh failed. Shipment retry skipped.'
  exit 0
fi
db "
  SELECT id, status, sideup_shipment_id IS NOT NULL AS already_sent,
    (status IN ('paid','processing') OR coalesce(shipping_address->>'isPaid','')='true'
      OR coalesce(shipping_address->>'paymentStatus','')='paid'
      OR coalesce(shipping_address->'xpay'->>'paymentStatus','')='paid') AS paid,
    clock_timestamp() AS check_started
  FROM public.orders
  WHERE coalesce(nullif(trim(shipping_address->>'orderNumber'),''),'AZK-' || upper(left(id::text,8)))='AZK-EB0D4DB9';
" > "$evidence/order.json"
if ! jq -e 'length == 1 and .[0].paid' "$evidence/order.json" >/dev/null; then
  echo 'Named order did not uniquely resolve to a paid order. Shipment retry skipped.'
  exit 0
fi
order_id=$(jq -er '.[0].id' "$evidence/order.json")
started=$(jq -er '.[0].check_started' "$evidence/order.json")
[[ $order_id =~ ^[a-f0-9-]{36}$ && $started =~ ^[0-9TtZz:.,+-]+$ ]]
if ! jq -e '.[0].already_sent' "$evidence/order.json" >/dev/null; then
  invoke sideup-sync "{\"orderId\":\"$order_id\",\"trigger\":\"retry\"}" > "$evidence/retry.json"
fi
if jq -e '.[0].already_sent' "$evidence/order.json" >/dev/null ||
  jq -e '.body.success and (.body.shipmentId != null)' "$evidence/retry.json" >/dev/null; then
  invoke sideup-poll '{}' > "$evidence/poll.json"
fi
db "
  SELECT o.delivery_status, o.delivery_status_raw, o.sideup_shipment_code, o.sideup_shipment_id,
    o.sideup_last_poll_at,
    (SELECT coalesce(jsonb_agg(jsonb_build_object('action',action,'status',response_status,
      'content_type',content_type,'response',response_body,'error',error_message,'field_errors',field_errors)
      ORDER BY created_at),'[]'::jsonb)
      FROM public.sideup_logs WHERE order_id=o.id AND action IN ('create_shipment','lookup_order')
        AND created_at >= '$started'::timestamptz) AS calls
  FROM public.orders o WHERE o.id='$order_id'::uuid;
" > "$evidence/audit.json"
echo 'Beta verification finished. The detailed report is encrypted.'
