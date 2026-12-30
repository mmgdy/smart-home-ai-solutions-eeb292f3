// Shared SideUp Merchant API engine (server-only — NEVER import in frontend).
// Official guide: https://eg.sideup.co/sideup-api-doc-guide/
// Base includes /api/merchants; documented routes used here are /login, /refresh,
// /city, /city/{city_id}/areas, /order and /order/store.

import {
  SIDEUP_EGYPT_AREAS,
  resolveSideUpEgyptArea,
} from "./sideup-areas.ts";
import type {
  SideUpArea,
  ResolvedSideUpArea,
} from "./sideup-areas.ts";

// Keep the beta-only guard in sideup-sync pinned to the old endpoint.
export const DEFAULT_SIDEUP_EG_BASE_URL = "https://portal.beta.eg.sideup.co/api/merchants";
const PRODUCTION_SIDEUP_EG_BASE_URL = "https://portal.eg.sideup.co/api/merchants";
export const MAX_SIDEUP_RETRY_ATTEMPTS = 5;
import { auditSideUpRequest, auditSideUpResponse, maskSideUpText, sideUpFieldErrors, sideUpResponseMessage } from "./sideup-audit.ts";

export interface SideUpRuntimeEnv {
  email: string;
  password: string;
  baseUrl: string;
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
  const rawBase = overrides?.baseUrl ?? (getEnvVar("SIDEUP_API_BASE_URL") || PRODUCTION_SIDEUP_EG_BASE_URL);
  const base = rawBase.trim();
  const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(base) ? base : `https://${base}`);
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash ||
      !["", "/api", "/api/merchants"].includes(url.pathname.replace(/\/+$/, ""))) {
    throw new Error("SideUp requires an HTTPS Merchant API base URL");
  }
  let baseUrl = `${url.origin}/api/merchants`;
  // Migrate the legacy Egypt beta setting. Only internal tests inject a URL.
  // The persisted test_mode flag still pauses all production creates.
  if (overrides?.baseUrl === undefined) {
    if (baseUrl === DEFAULT_SIDEUP_EG_BASE_URL) baseUrl = PRODUCTION_SIDEUP_EG_BASE_URL;
    if (baseUrl !== PRODUCTION_SIDEUP_EG_BASE_URL) throw new Error("Unexpected SideUp Egypt API host");
  }
  return {
    email: (overrides?.email ?? getEnvVar("SIDEUP_EMAIL")).trim(),
    password: (overrides?.password ?? getEnvVar("SIDEUP_PASSWORD")).trim(),
    baseUrl,
  };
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

  const storedPhone = typeof sa.phone === "string" ? sa.phone.trim() : "";
  const normalizedPhone = /\p{Nd}/u.test(storedPhone) ? storedPhone : null;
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
  const shipmentCode = orderReference;

  const itemDescription = cleanItems.map(it => `${it.name} (${it.quantity})`).join(", ").slice(0, 480);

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
 * Exact documented POST /order/store payload used by AzkaSmart.
 */
export interface SideUpCreateOrderPayload {
  shipment_code: string;
  name: string;
  phone: string;
  area_id: number;
  address: string;
  zero_cash_collection: true;
}

export function buildSideUpCreateOrderPayload(
  ctx: ValidatedShipmentContext,
  _courier = "",
  _isTestMode = false,
): SideUpCreateOrderPayload {
  const payload: SideUpCreateOrderPayload = {
    shipment_code: ctx.shipmentCode,
    name: ctx.customerName,
    phone: ctx.phone,
    area_id: ctx.area.areaId,
    address: ctx.fullAddress,
    zero_cash_collection: true,
  };

  // Hard invariant: AzkaSmart never collects COD through SideUp
  if (payload.zero_cash_collection !== true) {
    throw new Error("CRITICAL INVARIANT VIOLATION: SideUp COD amount must always be 0");
  }

  return payload;
}

function sanitizeForLog(value: unknown, secretTokens: string[] = []): any {
  if (value === null || value === undefined) return null;
  let serialized = typeof value === "string" ? value : JSON.stringify(value);
  for (const secret of secretTokens) {
    if (secret) {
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
    contentType?: string | null;
    durationMs?: number;
    apiHost?: string;
    fieldErrors?: boolean;
  },
  secretsToRedact: string[] = [],
) {
  try {
    const { error } = await supabase.from("sideup_logs").insert({
      order_id: entry.orderId ?? null,
      order_reference: entry.orderReference || "",
      action: entry.action,
      mode: entry.mode,
      attempt: entry.attempt ?? 1,
      endpoint: entry.endpoint ?? null,
      request_payload: sanitizeForLog(entry.requestPayload, secretsToRedact),
      response_status: entry.responseStatus ?? null,
      response_body: sanitizeForLog(entry.responseBody, secretsToRedact),
      error_message: entry.errorMessage ? maskSideUpText(entry.errorMessage, secretsToRedact).slice(0, 1000) : null,
      content_type: entry.contentType ?? null,
      duration_ms: entry.durationMs ?? null,
      api_host: entry.apiHost ?? null,
      field_errors: entry.fieldErrors ?? null,
    });
    if (error) console.warn("SideUp audit insert failed");
  } catch {
    console.warn("SideUp audit insert failed");
  }
}

type CachedMerchantToken = { token: string; expiresAt: number };
type SideUpStep = { status: number | null; ok: boolean; response: unknown; contentType: string | null };

async function inspectResponse(response: Response) {
  const raw = await response.text().catch(() => "");
  let body: any;
  try { body = JSON.parse(raw); } catch { body = undefined; }
  return { raw, body, contentType: response.headers.get("content-type")?.split(";")[0] ?? null };
}
type MerchantTokenState = { cached?: CachedMerchantToken; flight?: Promise<CachedMerchantToken> };
const merchantTokens = new Map<string, MerchantTokenState>();

async function issueMerchantToken(params: {
  env: SideUpRuntimeEnv;
  supabase: any;
  fetchImpl: typeof fetch;
  mode: "test" | "live";
  refreshToken?: string;
  orderId?: string;
  reference?: string;
  onResult?: (step: SideUpStep) => void;
}): Promise<CachedMerchantToken> {
  const { env, supabase, fetchImpl, mode } = params;
  const refresh = Boolean(params.refreshToken);
  const path = refresh ? "/refresh" : "/login";
  const endpoint = env.baseUrl + path;
  const host = new URL(env.baseUrl).host;
  const started = Date.now();
  const response = await fetchImpl(endpoint, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(refresh ? { Authorization: `Bearer ${params.refreshToken}` } : {}),
    },
    body: refresh ? undefined : JSON.stringify({ email: env.email, password: env.password }),
    signal: AbortSignal.timeout(12_000),
    redirect: "error",
  }).catch(async () => {
    await writeSideUpLog(supabase, {
      orderId: params.orderId, orderReference: params.reference || "", action: refresh ? "token_refresh" : "login", mode,
      endpoint: path, apiHost: host, durationMs: Date.now() - started,
      errorMessage: "SideUp authentication network error",
    });
    throw new Error("SideUp authentication network error");
  });
  const { raw, body, contentType } = await inspectResponse(response);
  const token = typeof body?.data?.access_token === "string" ? body.data.access_token.trim() : "";
  const secrets = [env.email, env.password, params.refreshToken || "", token];
  const responseBody = auditSideUpResponse(raw, body, secrets);
  const ok = response.ok && Boolean(token);
  params.onResult?.({ status: response.status, ok, response: responseBody, contentType });
  await writeSideUpLog(supabase, {
    orderId: params.orderId, orderReference: params.reference || "",
    action: refresh ? "token_refresh" : "login",
    mode,
    endpoint: path,
    requestPayload: refresh ? null : { email: "[set]", password: "[set]" },
    responseStatus: response.status,
    responseBody,
    contentType, apiHost: host, durationMs: Date.now() - started,
    errorMessage: ok ? null : sideUpResponseMessage(response.status, body, secrets),
  });
  if (!ok) throw Object.assign(new Error(response.ok ? "SideUp login response did not include a token" : sideUpResponseMessage(response.status, body, secrets)), { status: response.status });
  const expiresIn = Math.max(1, Number(body?.data?.expires_in) || 3600);
  return { token, expiresAt: Date.now() + expiresIn * 1000 };
}

async function getMerchantToken(params: {
  env: SideUpRuntimeEnv;
  supabase: any;
  fetchImpl: typeof fetch;
  mode: "test" | "live";
  rejectedToken?: string;
  orderId?: string;
  reference?: string;
  forceLogin?: boolean;
  onResult?: (step: SideUpStep) => void;
}): Promise<string> {
  const key = JSON.stringify([params.env.baseUrl, params.env.email]);
  const state = merchantTokens.get(key) ?? {};
  merchantTokens.set(key, state);
  const cached = state.cached;
  if (!params.forceLogin && cached && cached.token !== params.rejectedToken && cached.expiresAt - 60_000 > Date.now()) {
    return cached.token;
  }
  if (!state.flight) {
    state.flight = (async () => {
      if (!params.forceLogin && !params.rejectedToken && cached && cached.expiresAt > Date.now()) {
        try {
          return await issueMerchantToken({ ...params, refreshToken: cached.token });
        } catch (error) {
          state.cached = undefined;
          if (!(error instanceof Error && "status" in error && error.status === 401)) throw error;
        }
      }
      state.cached = undefined;
      return await issueMerchantToken(params);
    })().then(token => (state.cached = token)).finally(() => { state.flight = undefined; });
  }
  return (await state.flight).token;
}

export function createMerchantClient(
  supabase: any,
  env = readSideUpRuntimeEnv(),
  fetchImpl = fetch,
  mode: "test" | "live" = "test",
  initialToken?: string,
) {
  return async function request(path: string, action: string, options: {
    payload?: unknown; orderId?: string; reference?: string; attempt?: number;
  } = {}) {
    if (!env.email || !env.password) throw new Error("SideUp merchant credentials are missing");
    const url = new URL(env.baseUrl);
    if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) {
      throw new Error("SideUp Merchant API URL must be an HTTPS base URL");
    }
    const auth = { env, supabase, fetchImpl, mode, orderId: options.orderId, reference: options.reference };
    let token = initialToken ?? await getMerchantToken(auth);
    const endpoint = env.baseUrl + path;
    const requestPayload = auditSideUpRequest(options.payload);
    const personalValues = options.payload && typeof options.payload === "object"
      ? Object.entries(options.payload).filter(([key, value]) => typeof value === "string" && key !== "shipment_code")
        .map(([, value]) => String(value)) : [];
    for (let authAttempt = 0; ; authAttempt++) {
      const started = Date.now();
      const metadata = { apiHost: url.host, requestPayload, endpoint: path.split("?")[0] };
      let response: Response;
      try {
        response = await fetchImpl(endpoint, {
          method: options.payload === undefined ? "GET" : "POST",
          headers: { Accept: "application/json", Authorization: `Bearer ${token}`,
            ...(options.payload === undefined ? {} : { "Content-Type": "application/json" }) },
          body: options.payload === undefined ? undefined : JSON.stringify(options.payload),
          signal: AbortSignal.timeout(8000),
          redirect: "error",
        });
      } catch (error) {
        const timedOut = error instanceof Error && error.name === "TimeoutError";
        await writeSideUpLog(supabase, {
          orderId: options.orderId, orderReference: options.reference || "", action, mode,
          ...metadata, attempt: options.attempt, durationMs: Date.now() - started, errorMessage: "SideUp network request failed",
        });
        return { status: timedOut ? 503 : 0, body: null, retryAfter: null, response: null, contentType: null,
          errorMessage: "SideUp network request failed" };
      }
      const { raw, body, contentType } = await inspectResponse(response);
      const secrets = [env.email, env.password, token, ...personalValues];
      const responseBody = auditSideUpResponse(raw, body, secrets);
      const logicalStatus = Number(body?.status?.code ?? body?.status);
      const status = response.ok && logicalStatus >= 400 ? logicalStatus
        : response.ok && (body?.success === false || body?.status === "error") ? 422 : response.status;
      const errorMessage = status >= 400 ? sideUpResponseMessage(status, body, secrets) : null;
      await writeSideUpLog(supabase, {
        orderId: options.orderId, orderReference: options.reference || "", action, mode,
        ...metadata, attempt: options.attempt, responseStatus: response.status,
        responseBody, contentType, durationMs: Date.now() - started, fieldErrors: sideUpFieldErrors(body),
        errorMessage,
      });
      if (status !== 401 || authAttempt > 0 || (mode === "live" && path === "/order/store")) {
        return { status, body, retryAfter: response.headers.get("retry-after"), response: responseBody, contentType, errorMessage };
      }
      token = await getMerchantToken({ ...auth, rejectedToken: token, forceLogin: Boolean(initialToken) });
      if (initialToken) initialToken = token;
    }
  };
}

export function explainSideUpConnection(
  login: SideUpStep | null, read: SideUpStep | null,
  shipment: { response_status?: number; field_errors?: boolean; response_body?: any } | null,
) {
  if (!login?.ok) {
    return login?.status === 401 || login?.status === 403
      ? "SideUp denied login. Confirm the merchant credentials and account access for this host with SideUp. Beta access can differ from production."
      : "SideUp login could not be verified. Check the login result below.";
  }
  if (!read?.ok) return "Login succeeded, but SideUp did not accept the authenticated read. Check the read response before retrying a shipment.";
  const body = shipment?.response_body;
  if (shipment?.response_status === 403 && body?.code === "agreements_required") {
    if (Array.isArray(body.missing) && body.missing.includes("insurance_plan")) {
      return "The last shipment was blocked by SideUp’s insurance agreement check. AzkaSmart sends no insurance fields. Confirm cancellation with SideUp for this merchant and host.";
    }
    return "SideUp requires account agreements. Review the missing requirements below before retrying.";
  }
  if ([403, 422].includes(shipment?.response_status ?? 0) && shipment?.field_errors) {
    return "SideUp returned shipment field validation errors. Review the fields in the response below.";
  }
  if (shipment?.response_status === 403 && shipment.response_body?.non_json) {
    return "Login and reads succeeded. The shipment request returned a non-JSON 403, which may be a gateway or CDN block. Send the excerpt to SideUp to confirm the source.";
  }
  if (shipment?.response_status === 403) {
    return "SideUp rejected shipment creation (403). Account may not be activated for API order creation on this host — contact SideUp account manager with the error below.";
  }
  return "SideUp accepted login and an authenticated read. Shipment creation is reported separately from the last attempt.";
}

export async function testSideUpConnection(supabase: any, fetchImpl = fetch, env = readSideUpRuntimeEnv()) {
  const host = new URL(env.baseUrl).host;
  const beta = host.split(".").includes("beta");
  const config = await readSideUpConfig(supabase);
  const mode = config.testMode || beta ? "test" : "live";
  const credentialsSet = Boolean(env.email && env.password);
  const { data: shipment, error } = await supabase.from("sideup_logs")
    .select("order_reference,response_status,response_body,field_errors,content_type,error_message,created_at")
    .eq("api_host", host).eq("action", "create_shipment").order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (error) throw new Error("Could not load the latest SideUp shipment result");
  let login: SideUpStep | null = null;
  let read: SideUpStep | null = null;
  let profile: SideUpStep | null = null;
  let expiresAt: string | null = null;
  if (credentialsSet) {
    try {
      const token = await issueMerchantToken({ env, supabase, fetchImpl, mode, onResult: step => { login = step; } });
      expiresAt = new Date(token.expiresAt).toISOString();
      const request = createMerchantClient(supabase, env, fetchImpl, mode, token.token);
      const check = async (path: string, action: string) => {
        const result = await request(path, action);
        return { status: result.status, ok: result.status < 300 && result.body?.data != null,
          response: result.response, contentType: result.contentType };
      };
      read = await check("/city", "diagnostic_read");
      profile = await check("/profile", "diagnostic_profile");
    } catch {
      login ??= { status: null, ok: false, response: "SideUp login request could not complete", contentType: null };
    }
  }
  const interpretation = credentialsSet
    ? explainSideUpConnection(login, read, shipment)
    : "Set the SideUp merchant email and password in Supabase Edge Function secrets before testing.";
  return { host, beta, testMode: config.testMode || beta, credentialsSet, login, expiresAt, read, profile, shipment, interpretation };
}

export async function findMerchantShipment(
  request: ReturnType<typeof createMerchantClient>, code: string, id?: string, orderId?: string, beforeCreate = false,
) {
  if (beforeCreate && !code.trim()) throw new Error("Missing SideUp order reference");
  for (let page = 1; page <= 3; page++) {
    let result = await request(`/order?${new URLSearchParams({ keyword: code, page: String(page), per_page: "25" })}`,
      "lookup_order", { orderId, reference: code });
    if (result.status === 429 || result.status >= 500) {
      const seconds = Number(result.retryAfter);
      const delay = seconds > 0 ? seconds * 1000 : 500;
      if (delay > 4000) throw new Error(`SideUp order lookup deferred (HTTP ${result.status})`);
      await new Promise(resolve => setTimeout(resolve, delay));
      result = await request(`/order?${new URLSearchParams({ keyword: code, page: String(page), per_page: "25" })}`,
        "lookup_order", { orderId, reference: code, attempt: 2 });
    }
    if (beforeCreate) {
      // Failure, missing metadata and a zero-result page are distinct outcomes.
      const body = result.body;
      const data = body?.data;
      const fail = (reason: string): never => {
        throw new Error(`SideUp GET /order (HTTP ${result.status || "unavailable"}) — ${reason}. No creation attempted.`);
      };
      if (result.status !== 200) fail(result.status === 403 ? "merchant order lookup forbidden" : "lookup failed");
      if (body?.error || body?.errors && Object.keys(body.errors).length || body?.status === false ||
          body?.success === false || body?.success === 0 || body?.success === "false" || body?.status?.success === false) fail("error response");
      const items = data?.items;
      if (!Array.isArray(items)) fail("missing data.items");
      const matches = items.filter((row: any) => row?.shipment_code === code);
      if (matches.length === 1 && /^(?:[1-9]\d*|[a-zA-Z0-9]+-[a-zA-Z0-9-]+)$/.test(String(matches[0].id ?? ""))) return matches[0];
      if (matches.length) fail("ambiguous shipment ID");
      const sources = [data, data.meta, data.pagination, body.meta, body.pagination,
        data.meta?.pagination, body.meta?.pagination, body];
      const readCount = (...keys: string[]) => {
        const values = sources.flatMap(source => keys.map(key => source?.[key]))
          .filter(value => value !== undefined);
        if (!values.length) return undefined;
        if (values.some(value => !["string", "number"].includes(typeof value) ||
            !/^\d+$/.test(String(value)) || !Number.isSafeInteger(Number(value)) ||
            Number(value) !== Number(values[0]))) fail("invalid or conflicting " + keys[0]);
        return Number(values[0]);
      };
      const total = readCount("total", "total_count", "totalCount");
      const last = readCount("last_page", "lastPage", "total_pages", "totalPages");
      const current = readCount("current_page", "currentPage");
      const next = sources.some(s => s?.next_page_url || s?.nextPageUrl || s?.links?.next ||
        s?.has_more || s?.hasMore || s?.next_page);
      const summary = `items=${items.length}, total=${total ?? "unknown"}, page=${current ?? "unknown"}, last=${last ?? "unknown"}`;
      if (current !== undefined && current !== page) fail("wrong page, " + summary);
      if (items.length) {
        // An exact match can be recovered on later pages. Never infer absence
        // from a fuzzy search returning a different shipment.
        if (last !== undefined && last > page && page < 3 && current === page) continue;
        fail("non-exact results, " + summary);
      }
      if (page !== 1 || next || (total !== undefined && total !== 0) ||
          (last !== undefined && last !== 1 && !(last === 0 && total === 0)) ||
          (last !== 1 && total !== 0)) fail("incomplete or conflicting pagination, " + summary);
      return null;
    }
    if (result.status >= 300 || !Array.isArray(result.body?.data?.items)) {
      throw new Error(`SideUp order lookup failed (HTTP ${result.status})`);
    }
    const match = result.body.data.items.find((row: any) =>
      row.shipment_code === code && row.id != null && (!id || id === code || String(row.id) === id));
    if (match) return match;
    if (page >= Number(result.body.data.last_page || 1)) return null;
  }
  if (beforeCreate) throw new Error("Incomplete SideUp order search");
  return null;
}


export interface SyncOrderOptions {
  trigger?: "auto_confirmed" | "admin_manual" | "retry";
  fetchImpl?: typeof fetch;
  envOverrides?: Partial<SideUpRuntimeEnv>;
  baseBackoffMs?: number;
  maxAttempts?: number;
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
  const apiHost = new URL(runtimeEnv.baseUrl).host;
  const isBetaHost = /(^|\.)beta\./i.test(new URL(runtimeEnv.baseUrl).hostname);
  const mode: "test" | "live" = config.testMode || isBetaHost ? "test" : "live";
  const fetchImpl = options.fetchImpl ?? fetch;
  const maxAttempts = mode === "live" || options.trigger === "admin_manual" || options.trigger === "retry" ? 1
    : Math.max(1, Math.min(MAX_SIDEUP_RETRY_ATTEMPTS, options.maxAttempts ?? MAX_SIDEUP_RETRY_ATTEMPTS));
  const baseBackoffMs = Math.max(10, options.baseBackoffMs ?? 600);
  const sleepFn = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
  const secretsToRedact = [runtimeEnv.email, runtimeEnv.password].filter(Boolean);

  // 2. Fetch order & check idempotency
  const { data: order, error: orderErr } = await supabase
    .from("orders")
    .select(
      "id, email, total, status, updated_at, shipping_address, sideup_shipment_code, sideup_shipment_id, sideup_tracking_url, delivery_status, sideup_sync_lock_at",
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

  // Confirmation by itself does not prove receipt of a prepaid payment.
  const sa = (order.shipping_address && typeof order.shipping_address === "object"
    ? order.shipping_address
    : {}) as Record<string, any>;
  const isManual = Boolean(sa.isManual || sa.source === "manual");
  const method = String(sa.paymentMethod ?? "").trim().toLowerCase();
  const payment = String(sa.paymentStatus ?? "").trim().toLowerCase();
  const legacyInstaPay = !isManual && method === "instapay" &&
    order.status === "paid" && sa.isPaid == null && !payment;
  const paid = !isManual && method === "xpay"
    ? order.status === "paid" && sa.isPaid !== false &&
      (!sa.xpay?.paymentStatus || sa.xpay.paymentStatus === "paid") &&
      (mode !== "live" || (sa.xpay?.livemode === true && sa.xpay.paymentStatus === "paid"))
    : legacyInstaPay || (sa.isPaid === true && payment === "paid");
  if (!["xpay", "instapay"].includes(method) || !paid ||
      !["paid", "confirmed", "processing", "pending", "pending_payment"].includes(order.status) ||
      (payment && payment !== "paid")) {
    return {
      success: false,
      skipped: true,
      code: "payment_not_verified",
      error: "SideUp requires a paid XPay or InstaPay order eligible for delivery.",
    };
  }

  // 3. Atomic concurrency lock so parallel webhooks / double clicks never create duplicates
  const staleThresholdIso = new Date(Date.now() - 90_000).toISOString();
  const lockNowIso = new Date().toISOString();
  const { data: claimedRows, error: lockErr } = await supabase
    .from("orders")
    .update({ sideup_sync_lock_at: lockNowIso })
    .eq("id", order.id)
    .eq("status", order.status)
    .eq("updated_at", order.updated_at)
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
      .eq("sideup_sync_lock_at", lockNowIso)
      .is("sideup_shipment_id", null);
  };

  try {
    // 4. Load order line items & validate delivery data before calling SideUp
    const { data: items } = await supabase
      .from("order_items")
      .select("product_name, quantity, price")
      .eq("order_id", order.id);

    const shipping = (order.shipping_address || {}) as Record<string, any>;
    const localCity = String(shipping.city || "").trim().toLowerCase();
    const localGovernorate = String(shipping.governorate || "").trim().toLowerCase();
    const { data: mapping } = await supabase
      .from("sideup_area_mappings")
      .select("sideup_city_id, sideup_area_id, sideup_city_name, sideup_area_name")
      .eq("local_city_normalized", localCity)
      .eq("local_governorate_normalized", localGovernorate)
      .eq("api_host", apiHost)
      .maybeSingle();
    const { data: catalogArea } = mapping ? await supabase.from("sideup_areas").select("id")
      .eq("id", mapping.sideup_area_id).eq("city_id", mapping.sideup_city_id)
      .eq("raw->>api_host", apiHost).maybeSingle() : { data: null };
    if (!mapping || !catalogArea) {
      const msg = "missing SideUp area mapping";
      await releaseLockWithError("missing_sideup_area_mapping", msg);
      return { success: false, code: "missing_sideup_area_mapping", mode, error: msg };
    }
    shipping.sideupAreaId = Number(mapping.sideup_area_id);
    order.shipping_address = shipping;
    const mappedAreas: SideUpArea[] = [{
      id: Number(mapping.sideup_area_id),
      name: String(mapping.sideup_area_name || shipping.city || "Mapped area"),
      city: String(mapping.sideup_city_name || shipping.governorate || "Mapped city"),
    }];
    const validation = validateOrderDeliveryData(order, items ?? [], config, mappedAreas);
    const orderRef = buildOrderReference(order);

    if (validation.ok === false) {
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
    // The documented beta host creates real beta shipments; test mode is a safety gate,
    // not a local simulation. Production mode is blocked while the beta host is selected.
    if (!isBetaHost && config.testMode) {
      const msg = "Turn off Test Mode before creating shipments on the production host.";
      await releaseLockWithError("sync_failed", msg);
      return { success: false, code: "production_requires_live_mode", mode, error: msg };
    }
    if (!runtimeEnv.email || !runtimeEnv.password) {
      const msg = "SIDEUP_EMAIL and SIDEUP_PASSWORD must be configured in Supabase Edge Function secrets.";
      await writeSideUpLog(
        supabase,
        {
          orderId: order.id,
          orderReference: ctx.orderReference,
          action: "create_shipment",
          mode,
          attempt: 1,
          endpoint: "/order/store",
          requestPayload: null,
          responseStatus: null,
          responseBody: null,
          errorMessage: msg,
        },
        secretsToRedact,
      );
      await releaseLockWithError("sync_failed", msg);
      return { success: false, code: "missing_credentials", mode, error: msg };
    }

    const request = createMerchantClient(supabase, runtimeEnv, fetchImpl, mode);
    const payload = buildSideUpCreateOrderPayload(ctx);
    const requestContext = { orderId: order.id, reference: ctx.shipmentCode };
    const saveShipment = async (shipment: any, recovered: boolean, attempt: number) => {
        const shipmentId = String(shipment.id);
        const mapped = mapSideUpStatus(shipment.shipment_status, isManual);
        const now = new Date().toISOString();
        const { error } = await supabase.from("orders").update({
          sideup_shipment_id: shipmentId,
          sideup_api_host: apiHost,
          sideup_shipment_code: shipment.shipment_code,
          sideup_tracking_code: shipment.tracking_code == null ? null : String(shipment.tracking_code),
          sideup_tracking_url: null,
          delivery_status: mapped.deliveryStatus,
          delivery_status_raw: mapped.rawStatus,
          delivery_status_updated_at: now,
          sideup_sync_error: null,
          sideup_synced_at: now,
          sideup_sync_lock_at: null,
          updated_at: now,
        }).eq("id", order.id).eq("sideup_sync_lock_at", lockNowIso);
        if (error) throw new Error("Could not save SideUp shipment");
        await supabase.from("sideup_status_history").insert({
          order_id: order.id, sideup_shipment_id: shipmentId, raw_status: mapped.rawStatus,
          mapped_status: mapped.deliveryStatus, order_status_applied: order.status,
          source: recovered ? "duplicate_recovery" : "api",
        });
        return { success: true, alreadySynced: recovered, mode, shipmentId,
          deliveryStatus: mapped.deliveryStatus, attempts: attempt };
    };
    if (mode === "live") {
      if (order.sideup_shipment_code && order.sideup_shipment_code !== payload.shipment_code) throw new Error("Conflicting local shipment references");
      if (!payload.shipment_code) throw new Error("Missing SideUp shipment code");
      const existing = await findMerchantShipment(request, payload.shipment_code, undefined, order.id, true);
      if (existing) return await saveShipment(existing, true, 0);
    }
    let lastError = "SideUp shipment creation failed";
    let attemptsUsed = 0;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      attemptsUsed = attempt;
      const result = await request("/order/store", "create_shipment", { ...requestContext, payload, attempt });
      let shipment = result.status < 300 ? result.body?.data : null;
      let recovered = false;
      const duplicate = result.status === 409 || (
        (result.status === 400 || result.status === 422) &&
        /duplicate|already|unique|taken/i.test(JSON.stringify(result.body))
      );
      if (duplicate) {
        shipment = await findMerchantShipment(request, payload.shipment_code, undefined, order.id);
        recovered = Boolean(shipment);
        if (!shipment) {
          lastError = "SideUp reported an existing shipment but it was not found by shipment code";
          break;
        }
      }
      if (shipment?.id != null && shipment.shipment_code === payload.shipment_code) {
        return await saveShipment(shipment, recovered, attempt);
      }
      lastError = result.status > 0 && result.status < 300 ? "SideUp returned an invalid shipment response" : result.errorMessage || `SideUp HTTP ${result.status}`;
      if (result.status !== 429 && result.status < 500) break;
      if (attempt < maxAttempts) {
        const retryAfter = Number(result.retryAfter) * 1000;
        if (retryAfter > 10_000) break;
        await sleepFn(retryAfter > 0 ? retryAfter : Math.min(10000, baseBackoffMs * 2 ** (attempt - 1)));
      }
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
 * Maps statuses returned by the documented GET /order list response.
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
    case "courier_pending":
    case "pending":
    case "created":
      return {
        rawStatus,
        deliveryStatus: "awaiting_pickup",
        orderStatus: isManualOrder ? "confirmed" : "processing",
        isKnown: true,
      };
    case "to_be_picked":
    case "ready_to_be_picked":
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


/**
 * Fires `sideup-sync` asynchronously without ever blocking or failing checkout / order confirmation.
 */
export function triggerSideUpSyncAsync(params: {
  supabaseUrl: string;
  serviceRoleKey: string;
  orderId: string;
  trigger: "auto_confirmed" | "admin_manual" | "retry";
  betaOnly?: boolean;
}) {
  if (!params.supabaseUrl || !params.orderId) return;
  const key = getEnvVar("SIDEUP_SYNC_SECRET");
  if (!key && !params.serviceRoleKey) return;

  const task = fetch(`${params.supabaseUrl.replace(/\/+$/, "")}/functions/v1/sideup-sync`, {
    method: "POST",
    headers: {
      ...(key && params.trigger === "auto_confirmed"
        ? { "X-SideUp-Sync": key }
        : { Authorization: `Bearer ${params.serviceRoleKey}` }),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      orderId: params.orderId,
      trigger: params.trigger,
      ...(params.betaOnly ? { betaOnly: true } : {}),
    }),
    redirect: "error",
  }).then(async response => {
    if (!response.ok) {
      console.warn("SideUp trigger HTTP failure", response.status);
      return;
    }
    const result = await response.json();
    if (!result.success) console.warn("SideUp sync failed", result.code || "unknown");
  }).catch((err) => {
    console.warn("Non-fatal async sideup-sync trigger error:", err?.message || "error");
  });

  const edgeRuntime = (globalThis as any).EdgeRuntime;
  if (edgeRuntime && typeof edgeRuntime.waitUntil === "function") {
    edgeRuntime.waitUntil(task);
  }
}

/**
 * Inactive endpoint retained until SideUp supplies a webhook contract.
 */
export async function processSideUpWebhookRequest(
  req: Request,
  _supabase: any,
): Promise<Response> {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204 });
  }
  // The official guide does not document webhook events, payloads, or signature
  // verification. Keep the endpoint deployed, but never mutate orders from an
  // unverifiable request. Polling through GET /order is the supported path.
  return new Response(JSON.stringify({ received: false, error: "SideUp webhook format is not documented" }), {
    status: 501,
    headers: { "Content-Type": "application/json" },
  });

}
