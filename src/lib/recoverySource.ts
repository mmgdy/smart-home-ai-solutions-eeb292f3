// The recovery endpoint is read-only. Accept only the exact pre-approved retail projection.
// Never promote this data to live price, inventory, checkout or admin state.
const endpoint = '/api/recovery-catalogue';
const digest = '1df1f5f178c011f7b8232b8afc08ac2b42e5894cc822941bb388c99b6d8b731f';

export async function recoveryRows(): Promise<string[][]> {
  if (typeof window !== 'undefined' && ['azkasmart.com','www.azkasmart.com'].includes(window.location.hostname)) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 7000);
    try {
      const response = await fetch(endpoint, {
        credentials:'omit', referrerPolicy:'no-referrer', redirect:'error', signal:controller.signal,
      });
      if (response.ok && response.headers.get('x-azka-source') === 'D1-2026-12-30') {
        const bytes = await response.arrayBuffer();
        const hash = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
        if (Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('') === digest) {
          const rows = JSON.parse(new TextDecoder().decode(bytes));
          document.documentElement.dataset.retailSource = 'D1';
          return rows;
        }
      }
    } catch {
      // An offline or disabled Worker must leave the local catalogue usable.
    } finally {
      window.clearTimeout(timer);
    }
  }
  if (typeof document !== 'undefined') document.documentElement.dataset.retailSource = 'local';
  return (await import('@/data/backup-catalogue.json')).default;
}
