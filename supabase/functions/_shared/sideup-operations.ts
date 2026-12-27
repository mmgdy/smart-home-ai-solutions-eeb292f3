import { buildOrderReference, createMerchantClient, findMerchantShipment, mapSideUpStatus, readSideUpConfig, readSideUpRuntimeEnv } from "./sideup.ts";

export function sideUpMode(env: ReturnType<typeof readSideUpRuntimeEnv>, testMode: boolean) {
  const host = new URL(env.baseUrl).hostname;
  return testMode || host.split(".").includes("beta") ? "test" : "live";
}

export async function refreshSideUpLocations(db: any, fetchImpl = fetch) {
  const env = readSideUpRuntimeEnv();
  const config = await readSideUpConfig(db);
  const request = createMerchantClient(db, env, fetchImpl, sideUpMode(env, config.testMode));
  const refreshedAt = new Date().toISOString();
  async function locations(path: string) {
    const { status, body } = await request(path, "refresh_locations");
    if (status >= 300 || !Array.isArray(body?.data)) {
      throw new Error(`SideUp location refresh failed (HTTP ${status})`);
    }
    return body.data.map((row: any) => {
      if (!Number.isSafeInteger(row.id) || row.id < 1 || typeof row.name !== "string") {
        throw new Error("SideUp returned an invalid location");
      }
      return { id: row.id, name_en: row.name, name_ar: row.name_ar ?? null, refreshed_at: refreshedAt };
    });
  }
  const cities = await locations("/city");
  if (!cities.length) throw new Error("SideUp returned no cities");
  const areas = [];
  for (let offset = 0; offset < cities.length; offset += 4) {
    const batch = await Promise.all(cities.slice(offset, offset + 4).map(async (city: { id: number }) =>
      (await locations(`/city/${city.id}/areas`)).map((area: any) => ({ ...area, city_id: city.id }))));
    areas.push(...batch.flat());
  }
  if (!areas.length) throw new Error("SideUp returned no areas");
  const { error } = await db.rpc("sideup_replace_locations", { cities, areas, api_host: new URL(env.baseUrl).host });
  if (error) throw new Error("Could not save the SideUp location catalog");
  return { cities: cities.length, areas: areas.length, refreshedAt };
}

let pollInProgress = false;
export async function pollSideUp(db: any, fetchImpl = fetch, env = readSideUpRuntimeEnv()) {
  const result = { checked: 0, updated: 0, finishedAt: "", error: null as string | null };
  const config = await readSideUpConfig(db);
  if (!config.enabled || pollInProgress) return { ...result, skipped: true };
  const mode = sideUpMode(env, config.testMode);
  const host = new URL(env.baseUrl).host;
  const request = createMerchantClient(db, env, fetchImpl, mode);
  if (pollInProgress) return { ...result, skipped: true };
  pollInProgress = true;
  try {
    const { data, error } = await db.rpc("sideup_claim_poll_batch", { api_host: host });
    if (error) throw new Error("Could not load SideUp orders to poll");
    for (const order of data ?? []) {
      const { error: timestampError } = await db.from("orders").update({
        sideup_last_poll_at: new Date().toISOString(),
      }).eq("id", order.id).eq("sideup_shipment_id", order.sideup_shipment_id);
      if (timestampError) throw new Error("Could not record the SideUp poll attempt");
      result.checked++;
      const code = order.sideup_shipment_code || buildOrderReference(order);
      const shipment = await findMerchantShipment(request, code, order.sideup_shipment_id, order.id);
      if (!shipment) continue;
      const manual = Boolean(order.shipping_address?.isManual || order.shipping_address?.source === "manual");
      const mapped = mapSideUpStatus(shipment.shipment_status, manual);
      const { data: updated, error: saveError } = await db.rpc("sideup_record_poll_status", {
        order_id: order.id, shipment_id: order.sideup_shipment_id,
        raw_status: mapped.rawStatus, mapped_status: mapped.deliveryStatus,
        next_status: mapped.orderStatus, tracking_code: shipment.tracking_code == null ? null : String(shipment.tracking_code),
        shipment_code: code, known_status: mapped.isKnown, log_mode: mode,
        merchant_id: String(shipment.id), api_host: host,
      });
      if (saveError) throw new Error("Could not record SideUp delivery status");
      if (updated) result.updated++;
    }
  } catch (error) {
    result.error = error instanceof Error ? error.message : "SideUp poll failed";
  } finally {
    pollInProgress = false;
  }
  result.finishedAt = new Date().toISOString();
  const { error } = await db.from("sideup_logs").insert({
    action: "poll_summary", mode, response_body: result, error_message: result.error,
  });
  if (error) throw new Error("Could not save the SideUp poll summary");
  return result;
}
