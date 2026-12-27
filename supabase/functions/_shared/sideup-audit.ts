const hidden = "[REDACTED]";
const confidential = /password|passwd|token|authorization|secret|cookie|api[_-]?key|credential/i;
const personal = /name|phone|mobile|address|email|landmark|notes|description/i;

export function maskSideUpText(value: string, secrets: string[]) {
  for (const secret of [...new Set(secrets.filter(Boolean))].sort((a, b) => b.length - a.length)) {
    const encodedHtml = secret.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/'/g, "&#39;")
      .replace(/</g, "&lt;").replace(/>/g, "&gt;");
    for (const form of [secret, JSON.stringify(secret).slice(1, -1), encodedHtml, encodeURIComponent(secret)]) {
      value = value.split(form).join(hidden);
    }
  }
  return value
    .replace(/\bBearer\s+[^\s"'<>;,]+/gi, `Bearer ${hidden}`)
    .replace(/\beyJ[\w-]+\.[\w-]+\.[\w-]+\b/g, hidden)
    .replace(/((?:access[_-]?token|refresh[_-]?token|password|secret|authorization)\s*["']?\s*[:=]\s*["']?)[^\s"'<>;,]+/gi, `$1${hidden}`)
    .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, hidden);
}

function scrub(value: unknown, secrets: string[]): unknown {
  if (typeof value === "string") return maskSideUpText(value, secrets);
  if (Array.isArray(value)) return value.map(item => scrub(item, secrets));
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => {
    const sensitive = confidential.test(key) || (personal.test(key) && !Array.isArray(item));
    return [maskSideUpText(key, secrets), sensitive ? hidden : scrub(item, secrets)];
  }));
}

export function auditSideUpResponse(raw: string, body: any, secrets: string[]) {
  if (!raw) return null;
  if (body === undefined) {
    const safe = raw.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "").replace(/<input\b[^>]*>/gi, "");
    return { non_json: true, excerpt: maskSideUpText(safe, secrets).slice(0, 1024) };
  }
  const serialized = JSON.stringify(scrub(body, secrets));
  return serialized.length <= 4096 ? JSON.parse(serialized) : { truncated: true, excerpt: serialized.slice(0, 4096) };
}

export function auditSideUpRequest(payload: unknown) {
  if (!payload || typeof payload !== "object") return null;
  return Object.fromEntries(Object.entries(payload).map(([key, value]) => {
    if (["shipment_code", "area_id", "zero_cash_collection"].includes(key)) return [key, value];
    if (key === "phone") return [key, `***${String(value).replace(/\D/g, "").slice(-3)}`];
    if (key === "address") return [key, `[set, ${String(value).slice(0, 500).length} chars]`];
    return [key, "[set]"];
  }));
}

export function sideUpResponseMessage(status: number, body: any, secrets: string[]) {
  const errors = body?.errors ?? body?.data?.errors;
  const fields = errors && typeof errors === "object" ? Object.entries(errors)
    .map(([field, messages]) => `${field}: ${Array.isArray(messages) ? messages.join(", ") : String(messages)}`)
    .join("; ") : "";
  const message = [body?.message, body?.error, body?.status?.message].find(value => typeof value === "string");
  const detail = [message, fields].filter(Boolean).join(" — ");
  return maskSideUpText(detail ? `SideUp ${status}: ${detail}` : `SideUp HTTP ${status}`, secrets).slice(0, 450);
}

export function sideUpFieldErrors(body: any): boolean {
  const errors = body?.errors ?? body?.data?.errors;
  if (!errors || typeof errors !== "object") return false;
  return Object.keys(errors).some(key =>
    /^(shipment_code|name|phone|address|area_id|pickup_area_id|pickup_phone|item_description|order_notes|landmark|weight|zero_cash_collection)(\.|$)/.test(key));
}
