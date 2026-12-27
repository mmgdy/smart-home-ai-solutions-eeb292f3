// Shared SideUp Egypt Open API engine (server-only — NEVER import in frontend).
// Official specification references:
//   - Base URL (Egypt): https://portal.eg.sideup.co/api
//   - Postman Collection: https://documenter.getpostman.com/view/7572913/2s93RWNqSq
//   - Auth header: Authorization: Bearer <SIDEUP_API_KEY>
//   - Endpoints used:
//       * GET  /merchants/cities-with-areas  (headers: x-tenant: eg, x-localization: en)
//       * GET  /localPrices                  (cod=0, payment_method=PREPAID, drop_area_id=<id>)
//       * POST /orders                       (shipment_code, name, phone, area_id, address,
//                                             item_description, courier, shipment_value,
//                                             zero_cash_collection: true, total_cash_collection: "0.00",
//                                             online_payment: null, landmark, notes)
//       * GET  /getOrdersStatuses            (["to_be_assigned","to_be_picked","to_be_delivered","delivered","returned","cancelled"])

import {
  SIDEUP_EGYPT_AREAS,
  resolveSideUpEgyptArea,
} from "./sideup-areas.ts";
import type {
  SideUpArea,
  ResolvedSideUpArea,
} from "./sideup-areas.ts";

export const DEFAULT_SIDEUP_EG_BASE_URL = "https://portal.eg.sideup.co/api";
export const MAX_SIDEUP_RETRY_ATTEMPTS = 5;

export interface SideUpRuntimeEnv {
  apiKey: string;
  webhookSecret: string;
  baseUrl: string;
  sandboxBaseUrl: string;
  defaultCourier: string;
  trackingUrlTemplate: string;
}

function getEnvVar(name: string): string {
  const denoGlobal = (globalThis as any).Deno;
  if (denoGlobal && typeof denoGlobal.env?.get === "function") {
    return String(denoGlobal.env.get(name) ?? "").trim();
  }
  const procGlobal = (globalThis as any).process;
  if (procGlobal && procGlobal.env) {
    return String(procGlobal.env[name] ?? "").trim();
  }
  return "";
}

export function readSideUpRuntimeEnv(overrides?: Partial<SideUpRuntimeEnv>): SideUpRuntimeEnv {
  const rawBase = overrides?.baseUrl ?? (getEnvVar("SIDEUP_BASE_URL") || DEFAULT_SIDEUP_EG_BASE_URL);
  const rawSandbox = overrides?.sandboxBaseUrl ?? getEnvVar("SIDEUP_SANDBOX_BASE_URL");
  return {
    apiKey: (overrides?.apiKey ?? getEnvVar("SIDEUP_API_KEY")).trim(),
    webhookSecret: (overrides?.webhookSecret ?? getEnvVar("SIDEUP_WEBHOOK_SECRET")).trim(),
    baseUrl: rawBase.replace(/\/+$/, ""),
    sandboxBaseUrl: rawSandbox.replace(/\/+$/, ""),
    defaultCourier: (overrides?.defaultCourier ?? getEnvVar("SIDEUP_DEFAULT_COURIER")).trim().toLowerCase(),
    trackingUrlTemplate: (
      overrides?.trackingUrlTemplate ??
      (getEnvVar("SIDEUP_TRACKING_URL_TEMPLATE") || "https://eg.sideup.co/?tracking={id}")
    ).trim(),
  };
}

export function formatBearerToken(rawKey: string): string {
  const trimmed = rawKey.trim();
  if (!trimmed) return "";
  return trimmed.toLowerCase().startsWith("bearer ") ? `Bearer ${trimmed.slice(7).trim()}` : `Bearer ${trimmed}`;
}

export interface SideUpAdminConfig {
  enabled: boolean;
  testMode: boolean;
  defaultCourier: string;
  shippingFlatEgp: number;
  shippingFreeThresholdEgp: number;
}

export async function readSideUpConfig(supabase: any): Promise<SideUpAdminConfig> {
  const { data } = await supabase
    .from("site_info")
    .select("section, key, value")
    .in("section", ["sideup", "service_prices"]);

  const sideupMap: Record<string, string> = {};
  const priceMap: Record<string, string> = {};

  for (const row of data ?? []) {
    if (row.section === "sideup") sideupMap[row.key] = String(row.value ?? "");
    if (row.section === "service_prices") priceMap[row.key] = String(row.value ?? "");
  }

  // Default: integration OFF, test mode ON
  const enabled = sideupMap.enabled === "true";
  const testMode = sideupMap.test_mode !== "false";
  const defaultCourier = (sideupMap.default_courier || "").trim().toLowerCase();

  const flatParsed = Number(priceMap.shipping_flat);
  const thresholdParsed = Number(priceMap.shipping_free_threshold);

  return {
    enabled,
    testMode,
    defaultCourier,
    shippingFlatEgp: Number.isFinite(flatParsed) && flatParsed >= 0 ? flatParsed : 200,
    shippingFreeThresholdEgp: Number.isFinite(thresholdParsed) && thresholdParsed >= 0 ? thresholdParsed : 2000,
  };
}

/**
 * Customer shipping fee policy:
 * Flat fee (e.g. 200 EGP), free ONLY when subtotal is strictly OVER (>) threshold.
 * Subtotal === threshold does NOT qualify for free shipping.
 */
export function computeCustomerShippingFee(
  itemsSubtotal: number,
  flatFeeEgp: number,
  freeThresholdEgp: number,
): number {
  const sub = Number(itemsSubtotal) || 0;
  const flat = Math.max(0, Number(flatFeeEgp) || 0);
  const threshold = Math.max(0, Number(freeThresholdEgp) || 0);
  if (threshold > 0 && sub > threshold) {
    return 0;
  }
  return flat;
}

const ARABIC_INDIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const EASTERN_ARABIC_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

export function normalizeEgyptMobileForSideUp(rawPhone: unknown): string | null {
  if (typeof rawPhone !== "string" && typeof rawPhone !== "number") return null;
  let str = String(rawPhone).trim();
  if (!str) return null;

  // Convert Arabic-Indic / Eastern Arabic numerals to ASCII digits
  str = str
    .split("")
    .map((ch) => {
      const idx1 = ARABIC_INDIC_DIGITS.indexOf(ch);
      if (idx1 !== -1) return String(idx1);
      const idx2 = EASTERN_ARABIC_DIGITS.indexOf(ch);
      if (idx2 !== -1) return String(idx2);
      return ch;
    })
    .join("");

  let digits = str.replace(/\D/g, "");
  if (digits.startsWith("0020")) {
    digits = "0" + digits.slice(4);
  } else if (digits.startsWith("20") && digits.length === 12) {
    digits = "0" + digits.slice(2);
  } else if (digits.length === 10 && /^1[0125]\d{8}$/.test(digits)) {
    digits = "0" + digits;
  }

  if (!/^01[0125]\d{8}$/.test(digits)) {
    return null;
  }
  return digits;
}

export function buildOrderReference(order: { id: string; shipping_address?: Record<string, any> | null }): string {
  const explicitNum = order.shipping_address?.orderNumber;
  if (typeof explicitNum === "string" && explicitNum.trim()) {
    return explicitNum.trim().replace(/[^A-Za-z0-9_-]/g, "");
  }
  return `AZK-${String(order.id).slice(0, 8).toUpperCase()}`;
}

export function buildTrackingUrl(
  shipmentId: string,
  template = "https://eg.sideup.co/?tracking={id}",
  apiReturnedUrl?: string | null,
): string {
  if (typeof apiReturnedUrl === "string" && /^https?:\/\//i.test(apiReturnedUrl.trim())) {
    return apiReturnedUrl.trim();
  }
  const encoded = encodeURIComponent(shipmentId);
  if (template.includes("{id}")) return template.replace(/\{id\}/g, encoded);
  if (template.includes("{code}")) return template.replace(/\{code\}/g, encoded);
  return `${template.replace(/\/+$/, "")}/${encoded}`;
}

export interface ValidatedShipmentContext {
  orderReference: string;
  shipmentCode: string;
  customerName: string;
  phone: string;
  fullAddress: string;
  area: ResolvedSideUpArea;
  itemList: Array<{ name: string; quantity: number; price: number }>;
  itemDescription: string;
  itemsSubtotal: number;
  shippingFeeCharged: number;
  orderTotal: number;
  paymentMethodNote: string;
  customerNotes: string;
}

export function validateOrderDeliveryData(
  order: {
    id: string;
    total: number;
    status: string;
    shipping_address: Record<string, any> | null;
  },
  items: Array<{ product_name: string; quantity: number; price: number }>,
  config: SideUpAdminConfig,
  areasList: readonly SideUpArea[] = SIDEUP_EGYPT_AREAS,
):
  | { ok: true; context: ValidatedShipmentContext }
  | { ok: false; code: "missing_delivery_data" | "cod_disallowed"; error: string; missingFields: string[] } {
  const sa = (order.shipping_address && typeof order.shipping_address === "object"
    ? order.shipping_address
    : {}) as Record<string, any>;

  const pm = String(sa.paymentMethod || "").trim().toLowerCase();
  if (pm === "cod") {
    return {
      ok: false,
      code: "cod_disallowed",
      error: "AzkaSmart is prepaid-only (XPay / InstaPay). COD orders cannot be sent to SideUp.",
      missingFields: ["paymentMethod"],
    };
  }

  const missingFields: string[] = [];

  const rawCustomerName =
    typeof sa.customerName === "string" && sa.customerName.trim()
      ? sa.customerName.trim()
      : `${String(sa.firstName || "").trim()} ${String(sa.lastName || "").trim()}`.trim();

  if (!rawCustomerName || rawCustomerName.length < 2 || rawCustomerName.toLowerCase() === "walk-in customer") {
    missingFields.push("customerName");
  }

  const normalizedPhone = normalizeEgyptMobileForSideUp(sa.phone);
  if (!normalizedPhone) {
    missingFields.push("phone");
  }

  const rawStreet = typeof sa.address === "string" ? sa.address.trim() : "";
  const rawCity = typeof sa.city === "string" ? sa.city.trim() : "";
  const rawGov = typeof sa.governorate === "string" ? sa.governorate.trim() : "";

  if (!rawStreet || rawStreet.length < 5) {
    missingFields.push("address");
  }

  const areaResolution = resolveSideUpEgyptArea(
    {
      governorate: rawGov,
      city: rawCity,
      address: rawStreet,
      explicitAreaId: sa.sideupAreaId ?? null,
    },
    areasList,
  );

  if (!areaResolution.area) {
    missingFields.push(areaResolution.unservicedReason ? "unservicedArea" : "cityOrGovernorate");
  }

  if (missingFields.length > 0 || !normalizedPhone || !areaResolution.area) {
    const detail = areaResolution.unservicedReason
      ? areaResolution.unservicedReason
      : `Missing or invalid delivery fields: ${missingFields.join(", ")}`;
    return {
      ok: false,
      code: "missing_delivery_data",
      error: detail,
      missingFields,
    };
  }

  const cleanItems = (items ?? [])
    .map((it) => ({
      name: String(it.product_name || "Smart Home Device").trim(),
      quantity: Math.max(1, Math.round(Number(it.quantity) || 1)),
      price: Math.max(0, Number(it.price) || 0),
    }))
    .filter((it) => it.name.length > 0);

  const itemsSubtotal = Math.round(
    cleanItems.reduce((sum, it) => sum + it.price * it.quantity, 0) * 100,
  ) / 100;

  const recordedShipping =
    typeof sa.shippingCost === "number"
      ? sa.shippingCost
      : typeof sa.shippingFee === "number"
      ? sa.shippingFee
      : null;

  const shippingFeeCharged =
    recordedShipping !== null && Number.isFinite(recordedShipping) && recordedShipping >= 0
      ? Math.round(recordedShipping * 100) / 100
      : computeCustomerShippingFee(itemsSubtotal, config.shippingFlatEgp, config.shippingFreeThresholdEgp);

  const orderReference = buildOrderReference(order);
  const shipmentCode = config.testMode ? `TEST-${orderReference}` : orderReference;

  const itemSummaryParts =
    cleanItems.length > 0
      ? cleanItems.map((it) => `${it.name} (${it.quantity})`)
      : [`Order ${orderReference} (1)`];
  const itemDescription = `Products: ${itemSummaryParts.join(", ")}`.slice(0, 480);

  const addressParts = [rawStreet, rawCity, rawGov || areaResolution.area.cityName]
    .map((p) => p.trim())
    .filter(Boolean);
  // Deduplicate adjacent identical segments (e.g. "Cairo, Cairo")
  const dedupedAddress: string[] = [];
  for (const part of addressParts) {
    if (!dedupedAddress.some((existing) => existing.toLowerCase() === part.toLowerCase())) {
      dedupedAddress.push(part);
    }
  }
  const fullAddress = dedupedAddress.join(", ");

  const paymentMethodNote =
    pm === "xpay"
      ? "XPay card prepaid"
      : pm === "instapay"
      ? "InstaPay prepaid"
      : pm === "bank_transfer"
      ? "Bank transfer prepaid"
      : "Prepaid";

  return {
    ok: true,
    context: {
      orderReference,
      shipmentCode,
      customerName: rawCustomerName.slice(0, 120),
      phone: normalizedPhone,
      fullAddress: fullAddress.slice(0, 350),
      area: areaResolution.area,
      itemList: cleanItems,
      itemDescription,
      itemsSubtotal,
      shippingFeeCharged,
      orderTotal: Math.round((Number(order.total) || 0) * 100) / 100,
      paymentMethodNote,
      customerNotes: typeof sa.notes === "string" ? sa.notes.trim().slice(0, 160) : "",
    },
  };
}

/**
 * Exact SideUp Open API POST /orders payload (Egypt & Postman spec).
 * Enforces zero COD unconditionally (zero_cash_collection: true, total_cash_collection: "0.00").
 */
export interface SideUpCreateOrderPayload {
  shipment_code: string;
  name: string;
  phone: string;
  area_id: number;
  address: string;
  item_description: string;
  courier: string;
  landmark: string;
  notes: string;
  shipment_value: string;
  zero_cash_collection: true;
  online_payment: null;
  total_cash_collection: "0.00";
  backup_mobile: string;
}

export function buildSideUpCreateOrderPayload(
  ctx: ValidatedShipmentContext,
  courier: string,
  isTestMode: boolean,
): SideUpCreateOrderPayload {
  const prefix = isTestMode ? "[TEST MODE] " : "";
  const noteParts = [
    `${prefix}Ref: ${ctx.orderReference}`,
    ctx.paymentMethodNote,
    `COD: 0 EGP`,
    `Order Total: ${ctx.orderTotal} EGP`,
    `Shipping Fee Charged: ${ctx.shippingFeeCharged} EGP`,
  ];
  if (ctx.customerNotes) {
    noteParts.push(`Note: ${ctx.customerNotes}`);
  }

  const payload: SideUpCreateOrderPayload = {
    shipment_code: ctx.shipmentCode,
    name: ctx.customerName,
    phone: ctx.phone,
    area_id: ctx.area.areaId,
    address: ctx.fullAddress,
    item_description: ctx.itemDescription,
    courier: courier || "mylerz",
    landmark: "N/A",
    notes: noteParts.join(" | ").slice(0, 480),
    shipment_value: String(ctx.orderTotal),
    zero_cash_collection: true,
    online_payment: null,
    total_cash_collection: "0.00",
    backup_mobile: "",
  };

  // Hard invariant: AzkaSmart never collects COD through SideUp
  if (payload.zero_cash_collection !== true || Number(payload.total_cash_collection) !== 0) {
    throw new Error("CRITICAL INVARIANT VIOLATION: SideUp COD amount must always be 0");
  }

  return payload;
}

function sanitizeForLog(value: unknown, secretTokens: string[] = []): any {
  if (value === null || value === undefined) return null;
  let serialized = typeof value === "string" ? value : JSON.stringify(value);
  for (const secret of secretTokens) {
    if (secret && secret.length >= 6) {
      serialized = serialized.split(secret).join("[REDACTED]");
    }
  }
  try {
    return JSON.parse(serialized);
  } catch {
    return { raw: serialized.slice(0, 2000) };
  }
}

async function writeSideUpLog(
  supabase: any,
  entry: {
    orderId?: string | null;
    orderReference: string;
    action: string;
    mode: "test" | "live";
    attempt?: number;
    endpoint?: string | null;
    requestPayload?: unknown;
    responseStatus?: number | null;
    responseBody?: unknown;
    errorMessage?: string | null;
  },
  secretsToRedact: string[] = [],
) {
  try {
    await supabase.from("sideup_logs").insert({
      order_id: entry.orderId ?? null,
      order_reference: entry.orderReference || "",
      action: entry.action,
      mode: entry.mode,
      attempt: entry.attempt ?? 1,
      endpoint: entry.endpoint ?? null,
      request_payload: sanitizeForLog(entry.requestPayload, secretsToRedact),
      response_status: entry.responseStatus ?? null,
      response_body: sanitizeForLog(entry.responseBody, secretsToRedact),
      error_message: entry.errorMessage ? String(entry.errorMessage).slice(0, 1000) : null,
    });
  } catch (logErr) {
    console.warn("Non-fatal sideup_logs insert error:", (logErr as any)?.message || "error");
  }
}

// Live area list cache (12h TTL)
let cachedLiveAreas: { areas: SideUpArea[]; expiresAt: number } | null = null;

async function getServiceableAreas(
  baseUrl: string,
  fetchImpl: typeof fetch,
): Promise<readonly SideUpArea[]> {
  const now = Date.now();
  if (cachedLiveAreas && cachedLiveAreas.expiresAt > now) {
    return cachedLiveAreas.areas;
  }
  try {
    const res = await fetchImpl(`${baseUrl}/merchants/cities-with-areas`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "x-localization": "en",
        "x-tenant": "eg",
      },
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const json: any = await res.json().catch(() => null);
      if (Array.isArray(json?.data)) {
        const parsed: SideUpArea[] = [];
        for (const city of json.data) {
          if (!city?.name || !Array.isArray(city?.areas)) continue;
          for (const area of city.areas) {
            const id = Number(area?.id);
            const name = String(area?.name || "").trim();
            if (Number.isInteger(id) && id > 0 && name) {
              parsed.push({ id, name, city: String(city.name).trim() });
            }
          }
        }
        if (parsed.length > 50) {
          cachedLiveAreas = { areas: parsed, expiresAt: now + 12 * 60 * 60 * 1000 };
          return parsed;
        }
      }
    }
  } catch {
    // Fall back silently to bundled 246 official areas
  }
  return SIDEUP_EGYPT_AREAS;
}

async function resolveBestCourier(params: {
  baseUrl: string;
  bearerToken: string;
  areaId: number;
  orderReference: string;
  orderId: string;
  mode: "test" | "live";
  preferredCourier: string;
  supabase: any;
  fetchImpl: typeof fetch;
  secretsToRedact: string[];
}): Promise<string> {
  if (params.preferredCourier) {
    return params.preferredCourier;
  }

  const endpoint = `${params.baseUrl}/localPrices?is_woocommerce=true&cod=0&payment_method=PREPAID&orders[0][order_id]=${encodeURIComponent(
    params.orderReference,
  )}&orders[0][drop_area_id]=${encodeURIComponent(String(params.areaId))}`;

  try {
    const res = await params.fetchImpl(endpoint, {
      method: "GET",
      headers: {
        Authorization: params.bearerToken,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(8000),
    });
    const bodyText = await res.text();
    let bodyJson: any = null;
    try {
      bodyJson = bodyText ? JSON.parse(bodyText) : null;
    } catch {
      bodyJson = { raw: bodyText.slice(0, 500) };
    }

    await writeSideUpLog(
      params.supabase,
      {
        orderId: params.orderId,
        orderReference: params.orderReference,
        action: "fetch_prices",
        mode: params.mode,
        attempt: 1,
        endpoint: `${params.baseUrl}/localPrices`,
        requestPayload: { drop_area_id: params.areaId, cod: 0, payment_method: "PREPAID" },
        responseStatus: res.status,
        responseBody: bodyJson,
        errorMessage: res.ok ? null : `HTTP ${res.status}`,
      },
      params.secretsToRedact,
    );

    if (res.ok && bodyJson?.data) {
      const row =
        bodyJson.data[params.orderReference] ??
        Object.values(bodyJson.data)[0] ??
        bodyJson.data;
      const prices = row?.prices && typeof row.prices === "object" ? row.prices : null;
      if (prices) {
        let bestCarrier = "";
        let bestPrice = Infinity;
        for (const [carrier, rawPrice] of Object.entries(prices)) {
          const numPrice = Number(rawPrice);
          if (carrier && Number.isFinite(numPrice) && numPrice >= 0 && numPrice < bestPrice) {
            bestPrice = numPrice;
            bestCarrier = carrier;
          }
        }
        if (bestCarrier) return bestCarrier;
      }
    }
  } catch (err: any) {
    await writeSideUpLog(
      params.supabase,
      {
        orderId: params.orderId,
        orderReference: params.orderReference,
        action: "fetch_prices",
        mode: params.mode,
        attempt: 1,
        endpoint: `${params.baseUrl}/localPrices`,
        requestPayload: { drop_area_id: params.areaId, cod: 0, payment_method: "PREPAID" },
        responseStatus: null,
        responseBody: null,
        errorMessage: err?.message || "Pricing lookup timeout",
      },
      params.secretsToRedact,
    );
  }

  return "mylerz";
}

function extractSideUpErrorMessage(body: any, status: number): string {
  if (body && typeof body === "object") {
    if (typeof body.error === "string" && body.error.trim()) return body.error.trim();
    if (typeof body.message === "string" && body.message.trim()) return body.message.trim();
    if (body.errors && typeof body.errors === "object") {
      const flat = Object.values(body.errors)
        .flat()
        .map((v) => String(v || "").trim())
        .filter(Boolean)
        .join("; ");
      if (flat) return flat;
    }
    if (body.status && typeof body.status.message === "string" && body.status.message.trim()) {
      return body.status.message.trim();
    }
  }
  return `SideUp API request failed (HTTP ${status})`;
}

function extractShipmentIdFromResponse(body: any, fallbackCode: string): {
  shipmentId: string;
  trackingUrlFromApi: string | null;
  rawStatus: string;
} {
  const dataObj = body?.data && typeof body.data === "object" && !Array.isArray(body.data) ? body.data : body;
  const candidateId =
    dataObj?.shipment_code ??
    dataObj?.code ??
    dataObj?.awb ??
    dataObj?.tracking_number ??
    dataObj?.order_id ??
    dataObj?.id ??
    fallbackCode;

  const trackingUrl =
    typeof dataObj?.tracking_url === "string"
      ? dataObj.tracking_url
      : typeof dataObj?.tracking_link === "string"
      ? dataObj.tracking_link
      : typeof dataObj?.awb_url === "string"
      ? dataObj.awb_url
      : null;

  const rawStatus =
    typeof dataObj?.status === "string" && dataObj.status.trim()
      ? dataObj.status.trim()
      : "to_be_assigned";

  return {
    shipmentId: String(candidateId).trim() || fallbackCode,
    trackingUrlFromApi: trackingUrl,
    rawStatus,
  };
}

// Simple per-isolate outbound rate limiter (respects SideUp API pacing)
let lastOutboundCallMs = 0;
const MIN_OUTBOUND_INTERVAL_MS = 250;

async function paceOutboundRequest(sleepFn: (ms: number) => Promise<void>) {
  const now = Date.now();
  const elapsed = now - lastOutboundCallMs;
  if (elapsed < MIN_OUTBOUND_INTERVAL_MS) {
    await sleepFn(MIN_OUTBOUND_INTERVAL_MS - elapsed);
  }
  lastOutboundCallMs = Date.now();
}

export interface SyncOrderOptions {
  trigger?: "auto_confirmed" | "admin_manual" | "retry";
  fetchImpl?: typeof fetch;
  envOverrides?: Partial<SideUpRuntimeEnv>;
  baseBackoffMs?: number;
  maxAttempts?: number;
  skipLiveAreaFetch?: boolean;
}

export interface SyncOrderResult {
  success: boolean;
  skipped?: boolean;
  alreadySynced?: boolean;
  reason?: string;
  code?: string;
  mode?: "test" | "live";
  shipmentId?: string | null;
  trackingUrl?: string | null;
  deliveryStatus?: string | null;
  attempts?: number;
  error?: string;
}

export async function syncOrderToSideUp(
  supabase: any,
  orderId: string,
  options: SyncOrderOptions = {},
): Promise<SyncOrderResult> {
  const cleanId = String(orderId || "").trim();
  if (!cleanId) {
    return { success: false, code: "invalid_order_id", error: "orderId is required" };
  }

  // 1. Read admin toggle & settings first — when OFF, do nothing at all!
  const config = await readSideUpConfig(supabase);
  if (!config.enabled) {
    return {
      success: true,
      skipped: true,
      reason: "sideup_disabled",
    };
  }

  const runtimeEnv = readSideUpRuntimeEnv(options.envOverrides);
  const mode: "test" | "live" = config.testMode ? "test" : "live";
  const fetchImpl = options.fetchImpl ?? fetch;
  const maxAttempts = Math.max(1, Math.min(MAX_SIDEUP_RETRY_ATTEMPTS, options.maxAttempts ?? MAX_SIDEUP_RETRY_ATTEMPTS));
  const baseBackoffMs = Math.max(10, options.baseBackoffMs ?? 600);
  const sleepFn = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
  const secretsToRedact = [runtimeEnv.apiKey, runtimeEnv.webhookSecret].filter(Boolean);

  // 2. Fetch order & check idempotency
  const { data: order, error: orderErr } = await supabase
    .from("orders")
    .select(
      "id, email, total, status, shipping_address, sideup_shipment_id, sideup_tracking_url, delivery_status, sideup_sync_lock_at",
    )
    .eq("id", cleanId)
    .maybeSingle();

  if (orderErr || !order) {
    return { success: false, code: "order_not_found", error: "Order not found" };
  }

  if (order.sideup_shipment_id && String(order.sideup_shipment_id).trim() !== "") {
    return {
      success: true,
      alreadySynced: true,
      mode,
      shipmentId: String(order.sideup_shipment_id),
      trackingUrl: order.sideup_tracking_url ? String(order.sideup_tracking_url) : null,
      deliveryStatus: order.delivery_status ? String(order.delivery_status) : null,
    };
  }

  // Verify order is confirmed / paid before creating shipment
  const sa = (order.shipping_address && typeof order.shipping_address === "object"
    ? order.shipping_address
    : {}) as Record<string, any>;
  const isManual = Boolean(sa.isManual || sa.source === "manual");
  const isConfirmedOrPaid =
    order.status === "paid" ||
    order.status === "confirmed" ||
    order.status === "processing" ||
    sa.isPaid === true ||
    sa.paymentStatus === "paid";

  if (!isConfirmedOrPaid) {
    return {
      success: false,
      skipped: true,
      code: "order_not_confirmed",
      error: "Order must be confirmed or paid before creating a SideUp shipment.",
    };
  }

  // 3. Atomic concurrency lock so parallel webhooks / double clicks never create duplicates
  const staleThresholdIso = new Date(Date.now() - 90_000).toISOString();
  const lockNowIso = new Date().toISOString();
  const { data: claimedRows, error: lockErr } = await supabase
    .from("orders")
    .update({ sideup_sync_lock_at: lockNowIso })
    .eq("id", order.id)
    .is("sideup_shipment_id", null)
    .or(`sideup_sync_lock_at.is.null,sideup_sync_lock_at.lt.${staleThresholdIso}`)
    .select("id");

  if (lockErr || !claimedRows || claimedRows.length === 0) {
    // Re-read in case it just finished syncing
    const { data: refreshed } = await supabase
      .from("orders")
      .select("sideup_shipment_id, sideup_tracking_url, delivery_status")
      .eq("id", order.id)
      .maybeSingle();
    if (refreshed?.sideup_shipment_id) {
      return {
        success: true,
        alreadySynced: true,
        mode,
        shipmentId: String(refreshed.sideup_shipment_id),
        trackingUrl: refreshed.sideup_tracking_url ?? null,
        deliveryStatus: refreshed.delivery_status ?? null,
      };
    }
    return {
      success: true,
      skipped: true,
      reason: "sync_already_in_progress",
    };
  }

  const releaseLockWithError = async (deliveryStatus: string, errorMessage: string) => {
    const nowIso = new Date().toISOString();
    await supabase
      .from("orders")
      .update({
        delivery_status: deliveryStatus,
        delivery_status_updated_at: nowIso,
        sideup_sync_error: errorMessage.slice(0, 500),
        sideup_sync_lock_at: null,
        updated_at: nowIso,
      })
      .eq("id", order.id)
      .is("sideup_shipment_id", null);
  };

  try {
    // 4. Load order line items & validate delivery data before calling SideUp
    const { data: items } = await supabase
      .from("order_items")
      .select("product_name, quantity, price")
      .eq("order_id", order.id);

    const activeBaseUrl =
      mode === "test" && runtimeEnv.sandboxBaseUrl ? runtimeEnv.sandboxBaseUrl : runtimeEnv.baseUrl;

    const areasList = options.skipLiveAreaFetch
      ? SIDEUP_EGYPT_AREAS
      : await getServiceableAreas(activeBaseUrl, fetchImpl);

    const validation = validateOrderDeliveryData(order, items ?? [], config, areasList);
    const orderRef = buildOrderReference(order);

    if (!validation.ok) {
      await writeSideUpLog(
        supabase,
        {
          orderId: order.id,
          orderReference: orderRef,
          action: "validation_failed",
          mode,
          attempt: 1,
          endpoint: null,
          requestPayload: { missingFields: validation.missingFields },
          responseStatus: null,
          responseBody: null,
          errorMessage: validation.error,
        },
        secretsToRedact,
      );
      await releaseLockWithError(validation.code, validation.error);
      return {
        success: false,
        code: validation.code,
        mode,
        error: validation.error,
      };
    }

    const ctx = validation.context;
    const preferredCourier = config.defaultCourier || runtimeEnv.defaultCourier;

    // 5. Test Mode without dedicated SideUp sandbox URL -> clearly mark TEST- and log simulated shipment
    if (mode === "test" && !runtimeEnv.sandboxBaseUrl) {
      const payload = buildSideUpCreateOrderPayload(ctx, preferredCourier || "mylerz", true);
      const simulatedShipmentId = payload.shipment_code; // Guaranteed "TEST-<orderReference>"
      const trackingUrl = buildTrackingUrl(simulatedShipmentId, runtimeEnv.trackingUrlTemplate);
      const nowIso = new Date().toISOString();

      const simulatedResponse = {
        simulated: true,
        note: "SideUp public docs do not publish a public sandbox environment; logged in test mode without dispatching a live courier.",
        status: { code: 200, message: "Test mode shipment logged" },
        data: {
          shipment_code: simulatedShipmentId,
          status: "to_be_assigned",
          zero_cash_collection: true,
          total_cash_collection: "0.00",
          shipping_fee_charged_egp: ctx.shippingFeeCharged,
        },
      };

      await writeSideUpLog(
        supabase,
        {
          orderId: order.id,
          orderReference: ctx.orderReference,
          action: "create_shipment_test",
          mode: "test",
          attempt: 1,
          endpoint: "test://simulated/api/orders",
          requestPayload: payload,
          responseStatus: 200,
          responseBody: simulatedResponse,
          errorMessage: null,
        },
        secretsToRedact,
      );

      await supabase
        .from("orders")
        .update({
          sideup_shipment_id: simulatedShipmentId,
          sideup_tracking_url: trackingUrl,
          delivery_status: "awaiting_pickup",
          delivery_status_raw: "to_be_assigned",
          delivery_status_updated_at: nowIso,
          sideup_sync_error: null,
          sideup_synced_at: nowIso,
          sideup_sync_lock_at: null,
          updated_at: nowIso,
        })
        .eq("id", order.id);

      await supabase.from("sideup_status_history").insert({
        order_id: order.id,
        sideup_shipment_id: simulatedShipmentId,
        raw_status: "to_be_assigned",
        mapped_status: "awaiting_pickup",
        order_status_applied: order.status,
        source: "test",
        payload: simulatedResponse,
      });

      return {
        success: true,
        mode: "test",
        shipmentId: simulatedShipmentId,
        trackingUrl,
        deliveryStatus: "awaiting_pickup",
        attempts: 1,
      };
    }

    // 6. Live Mode (or configured Sandbox URL): require server-side SIDEUP_API_KEY
    if (!runtimeEnv.apiKey) {
      const msg = "SIDEUP_API_KEY secret is not configured in Supabase Edge Function secrets.";
      await writeSideUpLog(
        supabase,
        {
          orderId: order.id,
          orderReference: ctx.orderReference,
          action: "create_shipment",
          mode,
          attempt: 1,
          endpoint: `${activeBaseUrl}/orders`,
          requestPayload: null,
          responseStatus: null,
          responseBody: null,
          errorMessage: msg,
        },
        secretsToRedact,
      );
      await releaseLockWithError("sync_failed", msg);
      return { success: false, code: "missing_api_key", mode, error: msg };
    }

    const bearer = formatBearerToken(runtimeEnv.apiKey);
    const chosenCourier = await resolveBestCourier({
      baseUrl: activeBaseUrl,
      bearerToken: bearer,
      areaId: ctx.area.areaId,
      orderReference: ctx.orderReference,
      orderId: order.id,
      mode,
      preferredCourier,
      supabase,
      fetchImpl,
      secretsToRedact,
    });

    const payload = buildSideUpCreateOrderPayload(ctx, chosenCourier, mode === "test");
    const createEndpoint = `${activeBaseUrl}/orders`;

    let lastError = "Unknown SideUp error";
    let attemptsUsed = 0;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      attemptsUsed = attempt;
      try {
        await paceOutboundRequest(sleepFn);

        const res = await fetchImpl(createEndpoint, {
          method: "POST",
          headers: {
            Authorization: bearer,
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(15_000),
        });

        const rawText = await res.text();
        let parsedBody: any = null;
        try {
          parsedBody = rawText ? JSON.parse(rawText) : null;
        } catch {
          parsedBody = { raw: rawText.slice(0, 1000) };
        }

        const bodyLogicalFailure =
          parsedBody &&
          typeof parsedBody === "object" &&
          (parsedBody.success === false || parsedBody.status === "error" || parsedBody.status?.code >= 400);

        if (res.ok && !bodyLogicalFailure) {
          await writeSideUpLog(
            supabase,
            {
              orderId: order.id,
              orderReference: ctx.orderReference,
              action: "create_shipment",
              mode,
              attempt,
              endpoint: createEndpoint,
              requestPayload: payload,
              responseStatus: res.status,
              responseBody: parsedBody,
              errorMessage: null,
            },
            secretsToRedact,
          );

          const extracted = extractShipmentIdFromResponse(parsedBody, payload.shipment_code);
          const trackingUrl = buildTrackingUrl(
            extracted.shipmentId,
            runtimeEnv.trackingUrlTemplate,
            extracted.trackingUrlFromApi,
          );
          const mapped = mapSideUpStatus(extracted.rawStatus, isManual);
          const nowIso = new Date().toISOString();

          await supabase
            .from("orders")
            .update({
              sideup_shipment_id: extracted.shipmentId,
              sideup_tracking_url: trackingUrl,
              delivery_status: mapped.deliveryStatus,
              delivery_status_raw: extracted.rawStatus,
              delivery_status_updated_at: nowIso,
              sideup_sync_error: null,
              sideup_synced_at: nowIso,
              sideup_sync_lock_at: null,
              updated_at: nowIso,
            })
            .eq("id", order.id);

          await supabase.from("sideup_status_history").insert({
            order_id: order.id,
            sideup_shipment_id: extracted.shipmentId,
            raw_status: extracted.rawStatus,
            mapped_status: mapped.deliveryStatus,
            order_status_applied: order.status,
            source: "api",
            payload: sanitizeForLog(parsedBody, secretsToRedact),
          });

          return {
            success: true,
            mode,
            shipmentId: extracted.shipmentId,
            trackingUrl,
            deliveryStatus: mapped.deliveryStatus,
            attempts: attempt,
          };
        }

        const effectiveStatus = bodyLogicalFailure && res.ok
          ? Number(parsedBody?.status?.code) || 422
          : res.status;
        lastError = extractSideUpErrorMessage(parsedBody, effectiveStatus);

        await writeSideUpLog(
          supabase,
          {
            orderId: order.id,
            orderReference: ctx.orderReference,
            action: "create_shipment",
            mode,
            attempt,
            endpoint: createEndpoint,
            requestPayload: payload,
            responseStatus: effectiveStatus,
            responseBody: parsedBody,
            errorMessage: lastError,
          },
          secretsToRedact,
        );

        const isTransient = effectiveStatus >= 500 || effectiveStatus === 429 || effectiveStatus === 408;
        if (!isTransient) {
          break;
        }

        if (attempt < maxAttempts) {
          const retryAfterSec = Number(res.headers.get("retry-after"));
          const delayMs =
            Number.isFinite(retryAfterSec) && retryAfterSec > 0
              ? Math.min(retryAfterSec * 1000, 10_000)
              : baseBackoffMs * Math.pow(2, attempt - 1);
          await sleepFn(delayMs);
        }
      } catch (netErr: any) {
        lastError = netErr?.message || "Network timeout contacting SideUp API";
        await writeSideUpLog(
          supabase,
          {
            orderId: order.id,
            orderReference: ctx.orderReference,
            action: "create_shipment",
            mode,
            attempt,
            endpoint: createEndpoint,
            requestPayload: payload,
            responseStatus: null,
            responseBody: null,
            errorMessage: lastError,
          },
          secretsToRedact,
        );

        if (attempt < maxAttempts) {
          await sleepFn(baseBackoffMs * Math.pow(2, attempt - 1));
        }
      }
    }

    if (attemptsUsed >= maxAttempts) {
      await writeSideUpLog(
        supabase,
        {
          orderId: order.id,
          orderReference: ctx.orderReference,
          action: "retry_exhausted",
          mode,
          attempt: attemptsUsed,
          endpoint: createEndpoint,
          requestPayload: null,
          responseStatus: null,
          responseBody: null,
          errorMessage: `Stopped after ${attemptsUsed} attempts: ${lastError}`,
        },
        secretsToRedact,
      );
    }

    await releaseLockWithError("sync_failed", lastError);
    return {
      success: false,
      code: "api_error",
      mode,
      attempts: attemptsUsed,
      error: lastError,
    };
  } catch (unexpectedErr: any) {
    const errMsg = unexpectedErr?.message || "Unexpected SideUp sync error";
    await releaseLockWithError("sync_failed", errMsg);
    return {
      success: false,
      code: "unexpected_error",
      mode,
      error: errMsg,
    };
  }
}

// ─── Status Mapping & Webhook Signature Verification ──────────────────────────

export interface MappedSideUpStatus {
  rawStatus: string;
  deliveryStatus: string;
  orderStatus: string | null; // null = do not alter orders.status (e.g. unknown status)
  isKnown: boolean;
}

/**
 * Maps SideUp raw statuses (from GET /api/getOrdersStatuses + webhook aliases)
 * to AzkaSmart's normalized delivery_status and order.status.
 * Official Egypt API statuses:
 *   to_be_assigned, to_be_picked, to_be_delivered, delivered, returned, cancelled
 */
export function mapSideUpStatus(rawStatusInput: unknown, isManualOrder = false): MappedSideUpStatus {
  const rawStatus = String(rawStatusInput ?? "").trim();
  const key = rawStatus
    .toLowerCase()
    .replace(/[\s-]+/g, "_")
    .replace(/[^a-z0-9_]/g, "");

  switch (key) {
    case "to_be_assigned":
    case "pending":
    case "created":
      return {
        rawStatus,
        deliveryStatus: "awaiting_pickup",
        orderStatus: isManualOrder ? "confirmed" : "processing",
        isKnown: true,
      };
    case "to_be_picked":
    case "assigned":
    case "ready_for_pickup":
      return {
        rawStatus,
        deliveryStatus: "awaiting_pickup",
        orderStatus: isManualOrder ? "confirmed" : "processing",
        isKnown: true,
      };
    case "picked":
    case "picked_up":
    case "in_transit":
    case "at_hub":
    case "in_warehouse":
      return {
        rawStatus,
        deliveryStatus: "picked_up",
        orderStatus: "shipped",
        isKnown: true,
      };
    case "to_be_delivered":
    case "out_for_delivery":
    case "with_courier":
      return {
        rawStatus,
        deliveryStatus: "out_for_delivery",
        orderStatus: "shipped",
        isKnown: true,
      };
    case "delivered":
    case "completed":
      return {
        rawStatus,
        deliveryStatus: "delivered",
        orderStatus: "delivered",
        isKnown: true,
      };
    case "returned":
    case "return_to_sender":
    case "returned_to_merchant":
    case "rto":
      return {
        rawStatus,
        deliveryStatus: "returned",
        orderStatus: "returned",
        isKnown: true,
      };
    case "cancelled":
    case "canceled":
      return {
        rawStatus,
        deliveryStatus: "cancelled",
        orderStatus: "cancelled",
        isKnown: true,
      };
    default:
      return {
        rawStatus: rawStatus || "unknown",
        deliveryStatus: "unknown",
        orderStatus: null,
        isKnown: false,
      };
  }
}

function timingSafeEqualStr(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const aBytes = enc.encode(a);
  const bBytes = enc.encode(b);
  if (aBytes.length !== bBytes.length) return false;
  let diff = 0;
  for (let i = 0; i < aBytes.length; i++) {
    diff |= aBytes[i] ^ bBytes[i];
  }
  return diff === 0;
}

async function computeHmacSha256Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Verifies incoming SideUp webhook signature / secret header.
 * Supports:
 *   1. HMAC-SHA256 hex digest of rawBody via `x-sideup-signature` or `x-webhook-signature` (with optional `sha256=` prefix)
 *   2. Shared secret token via `x-sideup-webhook-secret` or `Authorization: Bearer <secret>`
 * Rejects invalid/missing signatures whenever `webhookSecret` is configured, AND rejects
 * any forged signature header sent when no server secret is configured.
 */
export async function verifySideUpWebhookAuth(
  rawBody: string,
  headers: Headers,
  configuredSecret: string,
): Promise<{ ok: boolean; reason?: string }> {
  const sigHeader = (
    headers.get("x-sideup-signature") ||
    headers.get("x-webhook-signature") ||
    ""
  ).trim();
  const tokenHeader = (headers.get("x-sideup-webhook-secret") || "").trim();
  const authHeader = (headers.get("authorization") || "").trim();
  const bearerToken = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : "";

  const secret = configuredSecret.trim();

  if (!secret) {
    // If no secret is configured yet, still reject requests that carry an unverified signature header
    if (sigHeader || tokenHeader || bearerToken) {
      return { ok: false, reason: "Signature header provided by caller, but SIDEUP_WEBHOOK_SECRET is not configured" };
    }
    return { ok: true };
  }

  // Check HMAC-SHA256 signature first if provided
  if (sigHeader) {
    const cleanSig = sigHeader.toLowerCase().startsWith("sha256=")
      ? sigHeader.slice(7).trim().toLowerCase()
      : sigHeader.toLowerCase();
    const expectedHmac = await computeHmacSha256Hex(secret, rawBody);
    if (timingSafeEqualStr(cleanSig, expectedHmac)) {
      return { ok: true };
    }
    return { ok: false, reason: "Invalid webhook HMAC signature" };
  }

  // Check shared secret header / Bearer token
  const candidateToken = tokenHeader || bearerToken;
  if (candidateToken && timingSafeEqualStr(candidateToken, secret)) {
    return { ok: true };
  }

  return { ok: false, reason: "Missing or invalid webhook secret" };
}

/**
 * Fires `sideup-sync` asynchronously without ever blocking or failing checkout / order confirmation.
 */
export function triggerSideUpSyncAsync(params: {
  supabaseUrl: string;
  serviceRoleKey: string;
  orderId: string;
  trigger: "auto_confirmed" | "admin_manual" | "retry";
}) {
  if (!params.supabaseUrl || !params.serviceRoleKey || !params.orderId) return;

  const task = fetch(`${params.supabaseUrl.replace(/\/+$/, "")}/functions/v1/sideup-sync`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${params.serviceRoleKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      orderId: params.orderId,
      trigger: params.trigger,
    }),
  }).catch((err) => {
    console.warn("Non-fatal async sideup-sync trigger error:", err?.message || "error");
  });

  const edgeRuntime = (globalThis as any).EdgeRuntime;
  if (edgeRuntime && typeof edgeRuntime.waitUntil === "function") {
    edgeRuntime.waitUntil(task);
  }
}

/**
 * Full HTTP Request -> Response processor for `sideup-webhook`.
 * Verifies signature/secret, updates `orders.delivery_status` + `orders.delivery_status_updated_at`,
 * maps SideUp status to `orders.status` while keeping `raw_status`, appends `sideup_status_history`,
 * and logs unknown statuses safely without crashing.
 */
export async function processSideUpWebhookRequest(
  req: Request,
  supabase: any,
  envOverrides?: Partial<SideUpRuntimeEnv>,
): Promise<Response> {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204 });
  }
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  const rawBody = await req.text();
  const runtimeEnv = readSideUpRuntimeEnv(envOverrides);

  // 1. Verify webhook signature / secret
  const authResult = await verifySideUpWebhookAuth(rawBody, req.headers, runtimeEnv.webhookSecret);
  if (!authResult.ok) {
    try {
      await supabase.from("sideup_logs").insert({
        order_id: null,
        order_reference: "",
        action: "webhook_rejected",
        mode: "live",
        attempt: 1,
        endpoint: "/functions/v1/sideup-webhook",
        request_payload: null,
        response_status: 401,
        response_body: null,
        error_message: authResult.reason || "Invalid webhook signature",
      });
    } catch {
      // Non-fatal
    }
    return new Response(JSON.stringify({ received: false, error: "Invalid webhook signature" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  let payload: Record<string, any> = {};
  try {
    payload = rawBody ? JSON.parse(rawBody) : {};
  } catch {
    return new Response(JSON.stringify({ received: false, error: "Invalid JSON payload" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const dataObj = payload?.data && typeof payload.data === "object" && !Array.isArray(payload.data)
    ? payload.data
    : payload;

  const rawShipmentId = String(
    dataObj?.shipment_code ??
      dataObj?.sideup_shipment_id ??
      dataObj?.code ??
      dataObj?.awb ??
      dataObj?.tracking_number ??
      dataObj?.order_id ??
      payload?.shipment_code ??
      payload?.code ??
      "",
  ).trim();

  const rawOrderRef = String(
    dataObj?.reference ??
      dataObj?.order_reference ??
      dataObj?.merchant_order_id ??
      dataObj?.woocommerce_id ??
      payload?.reference ??
      "",
  ).trim();

  const rawStatus = String(
    dataObj?.status ??
      dataObj?.delivery_status ??
      dataObj?.shipment_status ??
      payload?.status ??
      "",
  ).trim();

  if (!rawShipmentId && !rawOrderRef) {
    return new Response(JSON.stringify({ received: false, error: "Missing shipment identifier" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (!rawStatus) {
    return new Response(JSON.stringify({ received: false, error: "Missing status field" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const config = await readSideUpConfig(supabase);
  const mode: "test" | "live" = rawShipmentId.startsWith("TEST-") || config.testMode ? "test" : "live";

  // 2. Locate matching order by sideup_shipment_id first, then by order reference / UUID
  let matchedOrder: any = null;

  if (rawShipmentId) {
    const { data: byShipment } = await supabase
      .from("orders")
      .select("id, status, shipping_address, sideup_shipment_id, sideup_tracking_url")
      .eq("sideup_shipment_id", rawShipmentId)
      .maybeSingle();
    if (byShipment) matchedOrder = byShipment;
  }

  if (!matchedOrder) {
    const refCandidate = (rawOrderRef || rawShipmentId).replace(/^TEST-/i, "").trim();
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(refCandidate)) {
      const { data: byId } = await supabase
        .from("orders")
        .select("id, status, shipping_address, sideup_shipment_id, sideup_tracking_url")
        .eq("id", refCandidate)
        .maybeSingle();
      if (byId) matchedOrder = byId;
    }

    if (!matchedOrder && refCandidate) {
      const { data: recent } = await supabase
        .from("orders")
        .select("id, status, shipping_address, sideup_shipment_id, sideup_tracking_url")
        .order("created_at", { ascending: false })
        .limit(300);

      for (const row of recent ?? []) {
        const rowRef = buildOrderReference(row);
        if (rowRef.toLowerCase() === refCandidate.toLowerCase()) {
          matchedOrder = row;
          break;
        }
      }
    }
  }

  if (!matchedOrder) {
    await supabase.from("sideup_logs").insert({
      order_id: null,
      order_reference: rawOrderRef || rawShipmentId,
      action: "webhook_unmatched_order",
      mode,
      attempt: 1,
      endpoint: "/functions/v1/sideup-webhook",
      request_payload: payload,
      response_status: 200,
      response_body: { matched: false },
      error_message: `No matching order found for shipment "${rawShipmentId || rawOrderRef}"`,
    });

    return new Response(JSON.stringify({ received: true, matched: false }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  const sa = (matchedOrder.shipping_address && typeof matchedOrder.shipping_address === "object"
    ? matchedOrder.shipping_address
    : {}) as Record<string, any>;
  const isManual = Boolean(sa.isManual || sa.source === "manual");
  const mapped = mapSideUpStatus(rawStatus, isManual);
  const nowIso = new Date().toISOString();

  let nextOrderStatus = matchedOrder.status;
  if (mapped.orderStatus) {
    if (matchedOrder.status === "delivered" && mapped.orderStatus !== "returned") {
      nextOrderStatus = "delivered";
    } else {
      nextOrderStatus = mapped.orderStatus;
    }
  }

  const effectiveShipmentId = matchedOrder.sideup_shipment_id || rawShipmentId || null;
  const orderUpdate: Record<string, any> = {
    delivery_status: mapped.deliveryStatus,
    delivery_status_raw: mapped.rawStatus,
    delivery_status_updated_at: nowIso,
    updated_at: nowIso,
  };

  if (effectiveShipmentId && !matchedOrder.sideup_shipment_id) {
    orderUpdate.sideup_shipment_id = effectiveShipmentId;
  }

  if (mapped.orderStatus && nextOrderStatus !== matchedOrder.status) {
    orderUpdate.status = nextOrderStatus;
    if (isManual) {
      orderUpdate.shipping_address = { ...sa, orderStatus: nextOrderStatus };
    }
  }

  await supabase.from("orders").update(orderUpdate).eq("id", matchedOrder.id);

  await supabase.from("sideup_status_history").insert({
    order_id: matchedOrder.id,
    sideup_shipment_id: effectiveShipmentId,
    raw_status: mapped.rawStatus,
    mapped_status: mapped.deliveryStatus,
    order_status_applied: nextOrderStatus,
    source: "webhook",
    payload,
  });

  await supabase.from("sideup_logs").insert({
    order_id: matchedOrder.id,
    order_reference: buildOrderReference(matchedOrder),
    action: mapped.isKnown ? "webhook_status_update" : "webhook_unknown_status",
    mode,
    attempt: 1,
    endpoint: "/functions/v1/sideup-webhook",
    request_payload: payload,
    response_status: 200,
    response_body: {
      rawStatus: mapped.rawStatus,
      deliveryStatus: mapped.deliveryStatus,
      orderStatus: nextOrderStatus,
      isKnown: mapped.isKnown,
    },
    error_message: mapped.isKnown ? null : `Unknown SideUp status logged safely: "${mapped.rawStatus}"`,
  });

  return new Response(
    JSON.stringify({
      received: true,
      matched: true,
      orderId: matchedOrder.id,
      rawStatus: mapped.rawStatus,
      deliveryStatus: mapped.deliveryStatus,
      orderStatus: nextOrderStatus,
      knownStatus: mapped.isKnown,
    }),
    {
      status: 200,
      headers: { "Content-Type": "application/json" },
    },
  );
}
