import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type SiteInfoMap = Record<string, Record<string, string>>; // section -> key -> value

let cache: SiteInfoMap | null = null;
const listeners = new Set<(s: SiteInfoMap) => void>();
let initialLoad: Promise<SiteInfoMap> | null = null;

// A page mounts several readers together. Share their cold read, while leaving
// explicit refreshes (including admin edits) independent.
function primeSiteInfo() {
  if (!initialLoad) initialLoad = load().finally(() => { initialLoad = null; });
  return initialLoad;
}

async function load(): Promise<SiteInfoMap> {
  const { data, error } = await supabase.from("site_info").select("section, key, value");
  if (error || !data) return cache ?? {};
  const map: SiteInfoMap = {};
  for (const row of data) {
    if (!map[row.section]) map[row.section] = {};
    map[row.section][row.key] = row.value ?? "";
  }
  cache = map;
  listeners.forEach((l) => l(map));
  return map;
}

export function useSiteInfo() {
  const [info, setInfo] = useState<SiteInfoMap>(cache ?? {});

  useEffect(() => {
    listeners.add(setInfo);
    if (!cache) void primeSiteInfo();
    return () => {
      listeners.delete(setInfo);
    };
  }, []);

  return {
    info,
    get: (section: string, key: string, fallback = "") =>
      info[section]?.[key] ?? fallback,
    refresh: load,
  };
}

export function refreshSiteInfo() {
  return load();
}
