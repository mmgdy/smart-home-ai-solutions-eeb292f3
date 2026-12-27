/**
 * Dependency-free Cloudflare R2 S3 (AWS Signature Version 4) media helper
 * with strict privacy boundary & reversible Supabase Storage fallback.
 *
 * Compatible with both Deno (Supabase Edge Functions) and Node 22+ (Web Crypto + fetch).
 * Never exposes secret keys in responses or logs.
 */

export const PUBLIC_R2_BUCKETS = new Set([
  "product-images",
  "product-videos",
  "brand-logos",
  "site-assets",
]);

export const PRIVATE_SUPABASE_BUCKETS = new Set([
  "floor-plans",
  "payment-receipts",
]);

export interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  publicBaseUrl: string;
  endpoint: string;
  keepSupabaseBackup: boolean;
}

function readEnv(key: string): string {
  const denoGlobal = (globalThis as unknown as { Deno?: { env?: { get(k: string): string | undefined } } }).Deno;
  if (denoGlobal?.env?.get) {
    return (denoGlobal.env.get(key) ?? "").trim();
  }
  const proc = (globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }).process;
  if (proc?.env) {
    return (proc.env[key] ?? "").trim();
  }
  return "";
}

export function sanitizeObjectPath(rawPath: string): string {
  const cleaned = String(rawPath || "")
    .trim()
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .replace(/\/+/g, "/");
  if (!cleaned || cleaned.split("/").some((seg) => seg === ".." || seg === ".")) {
    throw new Error("Invalid object path");
  }
  return cleaned;
}

/**
 * Returns true for buckets/prefixes that contain private customer uploads
 * (InstaPay receipts, home floor plans) and MUST remain on Supabase Storage,
 * never moving to the public R2 media CDN.
 */
export function isPrivateSupabaseMedia(bucket: string, objectPath = ""): boolean {
  const cleanBucket = String(bucket || "").trim().toLowerCase();
  if (!cleanBucket) return true;
  if (PRIVATE_SUPABASE_BUCKETS.has(cleanBucket)) return true;
  if (!PUBLIC_R2_BUCKETS.has(cleanBucket)) return true;

  const cleanPath = String(objectPath || "")
    .trim()
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .toLowerCase();

  if (cleanBucket === "site-assets" && (cleanPath === "receipts" || cleanPath.startsWith("receipts/"))) {
    return true;
  }
  return false;
}

export function resolveR2Config(overrides?: Partial<R2Config>): R2Config | null {
  const accountId = overrides?.accountId ?? readEnv("R2_ACCOUNT_ID");
  const accessKeyId = overrides?.accessKeyId ?? readEnv("R2_ACCESS_KEY_ID");
  const secretAccessKey = overrides?.secretAccessKey ?? readEnv("R2_SECRET_ACCESS_KEY");
  const bucketName = (overrides?.bucketName ?? readEnv("R2_BUCKET_NAME")) || "azka-media";
  const publicBaseUrl = (overrides?.publicBaseUrl ?? (readEnv("R2_PUBLIC_BASE_URL") || readEnv("VITE_MEDIA_BASE_URL"))).replace(/\/+$/, "");
  const explicitEndpoint = (overrides?.endpoint ?? readEnv("R2_S3_ENDPOINT")).replace(/\/+$/, "");
  const endpoint = explicitEndpoint || (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : "");
  const keepBackupRaw = readEnv("R2_KEEP_SUPABASE_BACKUP").toLowerCase();
  const keepSupabaseBackup = overrides?.keepSupabaseBackup ?? (keepBackupRaw !== "false" && keepBackupRaw !== "0");

  if (!endpoint || !accessKeyId || !secretAccessKey || !bucketName || !publicBaseUrl) {
    return null;
  }
  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucketName,
    publicBaseUrl,
    endpoint,
    keepSupabaseBackup,
  };
}

export function isR2Configured(overrides?: Partial<R2Config>): boolean {
  return resolveR2Config(overrides) !== null;
}

export function encodeRfc3986(str: string): string {
  return encodeURIComponent(str).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
}

function encodeObjectKeyPath(key: string): string {
  return key
    .split("/")
    .filter((s) => s.length > 0)
    .map(encodeRfc3986)
    .join("/");
}

export function buildR2ObjectKey(logicalBucket: string, objectPath: string): string {
  const cleanBucket = String(logicalBucket || "").trim().replace(/^\/+|\/+$/g, "");
  const cleanPath = sanitizeObjectPath(objectPath);
  return `${cleanBucket}/${cleanPath}`;
}

export function buildR2PublicUrl(config: Pick<R2Config, "publicBaseUrl">, logicalBucket: string, objectPath: string): string {
  const r2Key = buildR2ObjectKey(logicalBucket, objectPath);
  return `${config.publicBaseUrl.replace(/\/+$/, "")}/${encodeObjectKeyPath(r2Key)}`;
}

export function isAlreadyInternalMediaUrl(url: string | null | undefined, logicalBucket = "product-images"): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.includes(`/storage/v1/object/public/${logicalBucket}/`)) return true;
  const publicBase = (readEnv("R2_PUBLIC_BASE_URL") || readEnv("VITE_MEDIA_BASE_URL")).replace(/\/+$/, "");
  if (publicBase && trimmed.startsWith(`${publicBase}/${logicalBucket}/`)) return true;
  if (/^https?:\/\/media\.azkasmart\.com\//i.test(trimmed)) return true;
  return false;
}

const textEncoder = new TextEncoder();

function toHex(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, "0");
  }
  return out;
}

async function sha256Hex(data: Uint8Array | string): Promise<string> {
  const bytes = typeof data === "string" ? textEncoder.encode(data) : data;
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const digest = await crypto.subtle.digest("SHA-256", copy.buffer);
  return toHex(digest);
}

async function hmacSha256(key: ArrayBuffer | Uint8Array, message: string): Promise<ArrayBuffer> {
  const keyBytes = key instanceof Uint8Array ? key : new Uint8Array(key);
  const copy = new Uint8Array(keyBytes.byteLength);
  copy.set(keyBytes);
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    copy.buffer,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return await crypto.subtle.sign("HMAC", cryptoKey, textEncoder.encode(message));
}

function formatAmzDate(date = new Date()): { amzDate: string; dateStamp: string } {
  const iso = date.toISOString().replace(/[:-]|\.\d{3}/g, "");
  return {
    amzDate: iso,
    dateStamp: iso.slice(0, 8),
  };
}

export async function signedR2Fetch(
  config: R2Config,
  options: {
    method: "GET" | "HEAD" | "PUT" | "DELETE";
    r2Key?: string;
    query?: Record<string, string>;
    headers?: Record<string, string>;
    body?: Uint8Array;
  },
): Promise<Response> {
  const baseUrl = new URL(config.endpoint);
  const basePath = baseUrl.pathname.replace(/\/+$/, "");
  const encodedBucket = encodeRfc3986(config.bucketName);
  const encodedKey = options.r2Key ? `/${encodeObjectKeyPath(options.r2Key)}` : "";
  const canonicalUri = `${basePath}/${encodedBucket}${encodedKey}` || "/";

  const queryEntries = Object.entries(options.query ?? {}).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const canonicalQuery = queryEntries
    .map(([k, v]) => `${encodeRfc3986(k)}=${encodeRfc3986(v)}`)
    .join("&");

  const { amzDate, dateStamp } = formatAmzDate();
  const payloadHash = await sha256Hex(options.body ?? "");

  const signingHeaders: Record<string, string> = {
    host: baseUrl.host,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
  };

  for (const [k, v] of Object.entries(options.headers ?? {})) {
    if (v !== undefined && v !== "") {
      signingHeaders[k.toLowerCase()] = v.trim();
    }
  }

  const sortedHeaderKeys = Object.keys(signingHeaders).sort();
  const canonicalHeaders = sortedHeaderKeys.map((k) => `${k}:${signingHeaders[k]}\n`).join("");
  const signedHeaders = sortedHeaderKeys.join(";");

  const canonicalRequest = [
    options.method,
    canonicalUri,
    canonicalQuery,
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const region = "auto";
  const service = "s3";
  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    await sha256Hex(canonicalRequest),
  ].join("\n");

  const kDate = await hmacSha256(textEncoder.encode(`AWS4${config.secretAccessKey}`), dateStamp);
  const kRegion = await hmacSha256(kDate, region);
  const kService = await hmacSha256(kRegion, service);
  const kSigning = await hmacSha256(kService, "aws4_request");
  const signature = toHex(await hmacSha256(kSigning, stringToSign));

  const authorization = `AWS4-HMAC-SHA256 Credential=${config.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const reqHeaders: Record<string, string> = {
    ...options.headers,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
    Authorization: authorization,
  };

  const targetUrl = `${baseUrl.origin}${canonicalUri}${canonicalQuery ? `?${canonicalQuery}` : ""}`;
  const bodyCopy = options.body ? new Uint8Array(options.body) : undefined;
  return await fetch(targetUrl, {
    method: options.method,
    headers: reqHeaders,
    body: bodyCopy,
  });
}

function unescapeXml(raw: string): string {
  return raw
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function inferMimeFromKey(name: string): string {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  switch (ext) {
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "png":
      return "image/png";
    case "webp":
      return "image/webp";
    case "gif":
      return "image/gif";
    case "svg":
      return "image/svg+xml";
    case "avif":
      return "image/avif";
    case "ico":
      return "image/x-icon";
    case "mp4":
      return "video/mp4";
    case "webm":
      return "video/webm";
    case "mov":
      return "video/quicktime";
    case "pdf":
      return "application/pdf";
    default:
      return "application/octet-stream";
  }
}

export function normalizeCacheControl(cacheControl?: string | null, isMutableNamedAsset = false): string {
  const raw = String(cacheControl ?? "").trim();
  if (!raw) {
    return isMutableNamedAsset
      ? "public, max-age=3600, stale-while-revalidate=86400"
      : "public, max-age=31536000, immutable";
  }
  if (/^\d+$/.test(raw)) {
    const secs = Number(raw);
    if (secs >= 86400) return `public, max-age=${secs}, immutable`;
    return `public, max-age=${secs}`;
  }
  return raw;
}

export async function uploadMediaWithFallback(
  supabase: any,
  params: {
    bucket: string;
    filename: string;
    bytes: Uint8Array;
    contentType?: string;
    cacheControl?: string;
    upsert?: boolean;
    r2Overrides?: Partial<R2Config>;
  },
): Promise<{ publicUrl: string; path: string; provider: "r2" | "supabase-private" | "supabase-fallback" }> {
  const cleanFilename = sanitizeObjectPath(params.filename);
  const contentType = params.contentType || inferMimeFromKey(cleanFilename);

  // 1. Strict privacy guard: private customer buckets/prefixes ALWAYS stay on Supabase Storage
  if (isPrivateSupabaseMedia(params.bucket, cleanFilename)) {
    const { data: upData, error } = await supabase.storage.from(params.bucket).upload(cleanFilename, params.bytes, {
      contentType,
      cacheControl: params.cacheControl || "3600",
      upsert: Boolean(params.upsert),
    });
    if (error) throw error;
    const { data: urlData } = supabase.storage.from(params.bucket).getPublicUrl(cleanFilename);
    return {
      publicUrl: urlData.publicUrl,
      path: upData?.path || cleanFilename,
      provider: "supabase-private",
    };
  }

  // 2. Public media -> Cloudflare R2 when configured
  const r2Config = resolveR2Config(params.r2Overrides);
  if (r2Config) {
    const r2Key = buildR2ObjectKey(params.bucket, cleanFilename);
    const isMutableBrandLogo = params.bucket === "brand-logos";
    const cacheHeader = normalizeCacheControl(params.cacheControl, isMutableBrandLogo);

    const putResp = await signedR2Fetch(r2Config, {
      method: "PUT",
      r2Key,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": cacheHeader,
      },
      body: params.bytes,
    });

    if (!putResp.ok) {
      const errBody = await putResp.text().catch(() => "");
      throw new Error(`R2 PutObject failed (${putResp.status}): ${errBody.slice(0, 240)}`);
    }

    return {
      publicUrl: buildR2PublicUrl(r2Config, params.bucket, cleanFilename),
      path: cleanFilename,
      provider: "r2",
    };
  }

  // 3. Reversible fallback to Supabase Storage when R2 secrets are not yet configured
  const { data: upData, error } = await supabase.storage.from(params.bucket).upload(cleanFilename, params.bytes, {
    contentType,
    cacheControl: typeof params.cacheControl === "string" && params.cacheControl ? params.cacheControl : "31536000",
    upsert: Boolean(params.upsert),
  });
  if (error) throw error;
  const { data: urlData } = supabase.storage.from(params.bucket).getPublicUrl(cleanFilename);
  return {
    publicUrl: urlData.publicUrl,
    path: upData?.path || cleanFilename,
    provider: "supabase-fallback",
  };
}

export interface ListedMediaFile {
  name: string;
  id: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  publicUrl?: string;
  provider?: "r2" | "supabase";
  metadata?: {
    size?: number;
    mimetype?: string;
    eTag?: string;
  } | null;
}

export async function listR2BucketObjects(
  r2Config: R2Config,
  bucket: string,
  prefix = "",
  limit = 1000,
): Promise<ListedMediaFile[]> {
  const cleanPrefix = prefix ? prefix.replace(/^\/+|\/+$/g, "") + "/" : "";
  const fullPrefix = `${bucket}/${cleanPrefix}`;
  const resp = await signedR2Fetch(r2Config, {
    method: "GET",
    query: {
      "list-type": "2",
      "max-keys": String(Math.min(Math.max(limit, 1), 1000)),
      prefix: fullPrefix,
    },
  });

  if (!resp.ok) {
    const errBody = await resp.text().catch(() => "");
    throw new Error(`R2 ListObjectsV2 failed (${resp.status}): ${errBody.slice(0, 240)}`);
  }

  const xml = await resp.text();
  const items: ListedMediaFile[] = [];
  const contentBlocks = xml.match(/<Contents>[\s\S]*?<\/Contents>/g) ?? [];

  for (const block of contentBlocks) {
    const keyMatch = block.match(/<Key>([\s\S]*?)<\/Key>/);
    if (!keyMatch) continue;
    const fullKey = unescapeXml(keyMatch[1].trim());
    if (!fullKey.startsWith(`${bucket}/`)) continue;
    const relativePath = fullKey.slice(bucket.length + 1);
    if (!relativePath || relativePath.endsWith("/")) continue;

    // Filter out private receipts if listing public site-assets from R2
    if (isPrivateSupabaseMedia(bucket, relativePath)) continue;

    const sizeMatch = block.match(/<Size>(\d+)<\/Size>/);
    const modMatch = block.match(/<LastModified>([\s\S]*?)<\/LastModified>/);
    const etagMatch = block.match(/<ETag>([\s\S]*?)<\/ETag>/);

    const size = sizeMatch ? Number(sizeMatch[1]) : 0;
    const lastModified = modMatch ? unescapeXml(modMatch[1].trim()) : new Date().toISOString();
    const eTag = etagMatch ? unescapeXml(etagMatch[1].trim()).replace(/^"+|"+$/g, "") : undefined;
    const displayName = cleanPrefix && relativePath.startsWith(cleanPrefix)
      ? relativePath.slice(cleanPrefix.length)
      : relativePath;

    items.push({
      name: displayName,
      id: fullKey,
      created_at: lastModified,
      updated_at: lastModified,
      publicUrl: buildR2PublicUrl(r2Config, bucket, relativePath),
      provider: "r2",
      metadata: {
        size,
        mimetype: inferMimeFromKey(relativePath),
        eTag,
      },
    });
  }

  return items;
}

export async function listMediaWithFallback(
  supabase: any,
  params: {
    bucket: string;
    prefix?: string;
    limit?: number;
    r2Overrides?: Partial<R2Config>;
  },
): Promise<{ files: ListedMediaFile[]; provider: "r2" | "supabase" }> {
  const cleanPrefix = typeof params.prefix === "string" ? params.prefix.replace(/^\/+/, "") : "";
  const safeLimit = Math.min(Math.max(Number(params.limit) || 500, 1), 1000);

  if (isPrivateSupabaseMedia(params.bucket, cleanPrefix)) {
    const { data, error } = await supabase.storage.from(params.bucket).list(cleanPrefix, {
      limit: safeLimit,
      sortBy: { column: "name", order: "asc" },
    });
    if (error) throw error;
    return { files: data ?? [], provider: "supabase" };
  }

  const r2Config = resolveR2Config(params.r2Overrides);
  if (r2Config) {
    const r2Files = await listR2BucketObjects(r2Config, params.bucket, cleanPrefix, safeLimit);
    const byName = new Map<string, ListedMediaFile>();
    for (const f of r2Files) {
      byName.set(f.name, f);
    }

    // Merge legacy/backup objects from Supabase Storage if not yet in R2
    try {
      const { data: sbData } = await supabase.storage.from(params.bucket).list(cleanPrefix, {
        limit: safeLimit,
        sortBy: { column: "name", order: "asc" },
      });
      for (const sf of sbData ?? []) {
        if (!sf?.name || byName.has(sf.name)) continue;
        const rel = cleanPrefix ? `${cleanPrefix.replace(/\/+$/, "")}/${sf.name}` : sf.name;
        if (isPrivateSupabaseMedia(params.bucket, rel)) continue;
        if (sf.id !== null) {
          const { data: u } = supabase.storage.from(params.bucket).getPublicUrl(rel);
          byName.set(sf.name, {
            ...sf,
            publicUrl: u.publicUrl,
            provider: "supabase",
          });
        } else {
          byName.set(sf.name, sf);
        }
      }
    } catch {
      // If Supabase Storage is quota-restricted, still serve R2 list seamlessly
    }

    const merged = Array.from(byName.values())
      .sort((a, b) => a.name.localeCompare(b.name))
      .slice(0, safeLimit);
    return { files: merged, provider: "r2" };
  }

  const { data, error } = await supabase.storage.from(params.bucket).list(cleanPrefix, {
    limit: safeLimit,
    sortBy: { column: "name", order: "asc" },
  });
  if (error) throw error;
  return { files: data ?? [], provider: "supabase" };
}

export async function deleteMediaWithFallback(
  supabase: any,
  params: {
    bucket: string;
    paths: string[];
    deleteSupabaseBackup?: boolean;
    r2Overrides?: Partial<R2Config>;
  },
): Promise<{ deleted: string[]; provider: "r2" | "supabase" }> {
  const cleanPaths = params.paths.map(sanitizeObjectPath);
  if (cleanPaths.length === 0) return { deleted: [], provider: "supabase" };

  const allPrivate = cleanPaths.every((p) => isPrivateSupabaseMedia(params.bucket, p));
  if (allPrivate) {
    const { error } = await supabase.storage.from(params.bucket).remove(cleanPaths);
    if (error) throw error;
    return { deleted: cleanPaths, provider: "supabase" };
  }

  const r2Config = resolveR2Config(params.r2Overrides);
  if (r2Config) {
    for (const p of cleanPaths) {
      if (isPrivateSupabaseMedia(params.bucket, p)) {
        const { error } = await supabase.storage.from(params.bucket).remove([p]);
        if (error) throw error;
        continue;
      }
      const r2Key = buildR2ObjectKey(params.bucket, p);
      const delResp = await signedR2Fetch(r2Config, {
        method: "DELETE",
        r2Key,
      });
      if (!delResp.ok && delResp.status !== 404) {
        const errBody = await delResp.text().catch(() => "");
        throw new Error(`R2 DeleteObject failed (${delResp.status}): ${errBody.slice(0, 240)}`);
      }
    }

    // Respect the 14-day backup retention rule: do NOT delete Supabase copies unless explicitly approved
    if (params.deleteSupabaseBackup === true && !r2Config.keepSupabaseBackup) {
      const publicPaths = cleanPaths.filter((p) => !isPrivateSupabaseMedia(params.bucket, p));
      if (publicPaths.length > 0) {
        await supabase.storage.from(params.bucket).remove(publicPaths);
      }
    }

    return { deleted: cleanPaths, provider: "r2" };
  }

  const { error } = await supabase.storage.from(params.bucket).remove(cleanPaths);
  if (error) throw error;
  return { deleted: cleanPaths, provider: "supabase" };
}
