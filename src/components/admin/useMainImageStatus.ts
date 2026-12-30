import { useEffect, useMemo, useState } from "react";

type State = "VALID" | "INVALID" | "MISSING" | "CHECKING" | "UNKNOWN";
type Row = { image_url?: string | null };

export function probeMainImage(url: string, signal: AbortSignal): Promise<State> {
  return new Promise(resolve => {
    const image = new Image();
    let done = false;
    const finish = (value: State) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      signal.removeEventListener("abort", cancel);
      image.onload = image.onerror = null;
      image.removeAttribute("src");
      resolve(value);
    };
    const cancel = () => finish("UNKNOWN");
    const timer = setTimeout(cancel, 20000);
    if (signal.aborted) return cancel();
    signal.addEventListener("abort", cancel, { once: true });
    image.referrerPolicy = "no-referrer";
    image.fetchPriority = "low";
    image.onload = () => finish(image.naturalWidth > 1 && image.naturalHeight > 1 ? "VALID" : "INVALID");
    image.onerror = () => finish(navigator.onLine === false ? "UNKNOWN" : "INVALID");
    image.src = url;
  });
}

// Keep checks independent of historical supplier audits and manual photo review.
export function useMainImageStatus(rows: Row[]) {
  const [results, setResults] = useState(new Map<string, State>());
  useEffect(() => {
    const controller = new AbortController();
    const urls = Array.from(new Set(rows.map(r => r.image_url?.trim() || "").filter(Boolean)));
    const next = new Map<string, State>();
    let index = 0;
    let dirty = false;
    const flush = () => {
      if (dirty && !controller.signal.aborted) setResults(new Map(next));
      dirty = false;
    };
    setResults(new Map());
    const worker = async () => {
      while (!controller.signal.aborted && index < urls.length) {
        const url = urls[index++];
        const result = await probeMainImage(url, controller.signal);
        next.set(url, result);
        dirty = true;
      }
    };
    const interval = setInterval(flush, 750);
    void Promise.all(Array.from({ length: Math.min(4, urls.length) }, worker))
      .then(() => { clearInterval(interval); flush(); });
    return () => { clearInterval(interval); controller.abort(); };
  }, [rows]);
  return useMemo(() => (row?: Row): State => {
    if (!row) return "UNKNOWN";
    const url = row.image_url?.trim();
    return url ? results.get(url) ?? "CHECKING" : "MISSING";
  }, [results]);
}

export const needsImage = (state: State) => state === "MISSING" || state === "INVALID";
