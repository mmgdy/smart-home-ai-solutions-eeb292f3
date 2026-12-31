// The recovery endpoint is read-only. Accept only the exact pre-approved retail projection.
// Never promote this data to live price, inventory, checkout or admin state.
const endpoint = 'https://azka-catalogue-31dec26.azka-worker-cli.workers.dev/v1/catalogue.json';
const digest = '1df1f5f178c011f7b8232b8afc08ac2b42e5894cc822941bb388c99b6d8b731f';

export async function recoveryRows(): Promise<string[][]> {
  if (typeof window !== 'undefined' && ['azkasmart.com','www.azkasmart.com'].includes(window.location.hostname)) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 1400);
    try {
      const response = await fetch(endpoint, {
        credentials:'omit', referrerPolicy:'no-referrer', redirect:'error', signal:controller.signal,
      });
      if (response.ok) {
        const bytes = await response.arrayBuffer();
        const hash = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
        if (Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('') === digest) {
          return JSON.parse(new TextDecoder().decode(bytes));
        }
      }
    } catch {
      // An offline or disabled Worker must leave the local catalogue usable.
    } finally {
      window.clearTimeout(timer);
    }
  }
  return (await import('@/data/backup-catalogue.json')).default;
}
