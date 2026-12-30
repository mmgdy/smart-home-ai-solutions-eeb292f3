import { useCallback, useEffect, useState } from 'react';
import { useSiteInfo } from '@/hooks/useSiteInfo';

export const MAINTENANCE_WHATSAPP_DISPLAY = '01501896456';
export const MAINTENANCE_WHATSAPP_URL = 'https://wa.me/201501896456';

export const MAINTENANCE_SITE_INFO_CACHE_KEY = 'azka_maintenance_flag_cache';
export const MAINTENANCE_ENV_CACHE_KEY = 'azka_maintenance_env_cache';
export const MAINTENANCE_DISMISS_SESSION_KEY = 'azka_maintenance_banner_dismissed';
export const MAINTENANCE_UPDATED_EVENT = 'azka-maintenance-updated';

export function parseMaintenanceFlag(raw: string | boolean | null | undefined): boolean | null {
  if (typeof raw === 'boolean') return raw;
  if (raw == null) return null;
  const normalized = String(raw).trim().toLowerCase();
  if (!normalized) return null;
  if (['true', '1', 'on', 'yes'].includes(normalized)) return true;
  if (['false', '0', 'off', 'no'].includes(normalized)) return false;
  return null;
}

const BUILD_ENV_FLAG: boolean | null = parseMaintenanceFlag(
  import.meta.env.VITE_MAINTENANCE_BANNER as string | undefined,
);

let runtimeEnvFlag: boolean | null | undefined = undefined;
let runtimeEnvPromise: Promise<boolean | null> | null = null;
const envListeners = new Set<(val: boolean | null) => void>();

function readCachedFlag(storageKey: string): boolean | null {
  if (typeof window === 'undefined') return null;
  try {
    return parseMaintenanceFlag(window.localStorage.getItem(storageKey));
  } catch {
    return null;
  }
}

function writeCachedFlag(storageKey: string, value: boolean | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (value === null) {
      window.localStorage.removeItem(storageKey);
    } else {
      window.localStorage.setItem(storageKey, value ? 'true' : 'false');
    }
  } catch {
    // Ignore storage quota / private mode failures
  }
}

async function fetchRuntimeEnvFlag(): Promise<boolean | null> {
  if (runtimeEnvFlag !== undefined) return runtimeEnvFlag;
  if (runtimeEnvPromise) return runtimeEnvPromise;

  runtimeEnvPromise = (async () => {
    try {
      const response = await fetch('/api/maintenance-status', {
        method: 'GET',
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) {
        runtimeEnvFlag = null;
        return null;
      }
      const payload = await response.json();
      const parsed = parseMaintenanceFlag(payload?.enabled);
      runtimeEnvFlag = parsed;
      writeCachedFlag(MAINTENANCE_ENV_CACHE_KEY, parsed);
      envListeners.forEach((listener) => listener(parsed));
      return parsed;
    } catch {
      runtimeEnvFlag = null;
      return null;
    } finally {
      runtimeEnvPromise = null;
    }
  })();

  return runtimeEnvPromise;
}

export function notifyMaintenanceFlagChanged(nextEnabled: boolean): void {
  writeCachedFlag(MAINTENANCE_SITE_INFO_CACHE_KEY, nextEnabled);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent(MAINTENANCE_UPDATED_EVENT, { detail: { enabled: nextEnabled } }),
    );
  }
}

export interface MaintenanceBannerState {
  enabled: boolean;
  envOverride: boolean | null;
  siteInfoFlag: boolean | null;
  refreshEnvFlag: () => Promise<boolean | null>;
}

/**
 * Resolves whether the temporary maintenance banner and friendly /products fallback are active.
 *
 * Precedence:
 * 1. Explicit runtime `/api/maintenance-status` (`MAINTENANCE_BANNER` / `VITE_MAINTENANCE_BANNER`)
 *    or build-time `VITE_MAINTENANCE_BANNER` environment variable.
 * 2. Live Admin Settings flag in `site_info` (`section: 'maintenance'`, `key: 'banner_enabled'`),
 *    cached locally so reloading when OFF never flashes the banner.
 * 3. Default OFF until an authoritative flag explicitly enables maintenance.
 */
export function useMaintenanceBanner(): MaintenanceBannerState {
  const { get } = useSiteInfo();
  const rawSiteInfoValue = get('maintenance', 'banner_enabled', '');
  const liveSiteInfoFlag = parseMaintenanceFlag(rawSiteInfoValue);

  const [cachedSiteFlag, setCachedSiteFlag] = useState<boolean | null>(() =>
    null,
  );

  const [envFlag, setEnvFlag] = useState<boolean | null>(() => {
    if (runtimeEnvFlag !== undefined) return runtimeEnvFlag;
    return null;
  });

  const [statusReady, setStatusReady] = useState(runtimeEnvFlag !== undefined);

  useEffect(() => {
    if (liveSiteInfoFlag !== null) {
      writeCachedFlag(MAINTENANCE_SITE_INFO_CACHE_KEY, liveSiteInfoFlag);
      setCachedSiteFlag(liveSiteInfoFlag);
    }
  }, [liveSiteInfoFlag]);

  useEffect(() => {
    const onEnvUpdate = (next: boolean | null) => {
      setEnvFlag(next ?? BUILD_ENV_FLAG);
    };
    envListeners.add(onEnvUpdate);
    let active = true;
    fetchRuntimeEnvFlag().then((next) => {
      if (active) {
        setEnvFlag(next ?? BUILD_ENV_FLAG);
        setStatusReady(true);
      }
    });

    const onCustomUpdate = (event: Event) => {
      const detail = (event as CustomEvent<{ enabled?: boolean }>)?.detail;
      if (typeof detail?.enabled === 'boolean') {
        setCachedSiteFlag(detail.enabled);
      } else {
        setCachedSiteFlag(readCachedFlag(MAINTENANCE_SITE_INFO_CACHE_KEY));
      }
    };
    window.addEventListener(MAINTENANCE_UPDATED_EVENT, onCustomUpdate);

    return () => {
      active = false;
      envListeners.delete(onEnvUpdate);
      window.removeEventListener(MAINTENANCE_UPDATED_EVENT, onCustomUpdate);
    };
  }, []);

  const refreshEnvFlag = useCallback(async () => {
    runtimeEnvFlag = undefined;
    const next = await fetchRuntimeEnvFlag();
    setEnvFlag(next ?? BUILD_ENV_FLAG);
    return next;
  }, []);

  const effectiveEnvOverride = envFlag ?? BUILD_ENV_FLAG;
  const effectiveSiteInfoFlag = liveSiteInfoFlag ?? cachedSiteFlag;

  let enabled = false;
  if (effectiveEnvOverride !== null) {
    enabled = effectiveEnvOverride;
  } else if (effectiveSiteInfoFlag !== null) {
    enabled = effectiveSiteInfoFlag;
  }

  return {
    enabled: statusReady && enabled,
    envOverride: effectiveEnvOverride,
    siteInfoFlag: effectiveSiteInfoFlag,
    refreshEnvFlag,
  };
}
