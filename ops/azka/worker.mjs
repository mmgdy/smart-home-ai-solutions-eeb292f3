// This module has no arbitrary SQL, inventory, order, admin, or payment endpoint.
const path = '/v1/catalogue.json';
const digest = '1df1f5f178c011f7b8232b8afc08ac2b42e5894cc822941bb388c99b6d8b731f';
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method !== 'GET') return new Response(null, {status:405});
    if (url.pathname !== path || url.search) return new Response(null, {status:404});
    const key = new Request(url.origin + path + '?revision=' + digest);
    const cache = caches.default;
    try {
      const hit = await cache.match(key);
      if (hit) return hit;
      const snapshot = await env.DB.prepare(
        'SELECT body FROM storefront WHERE revision=?'
      ).bind(digest).first();
      if (!snapshot?.body) throw Error();
      const body = new TextEncoder().encode(snapshot.body);
      const hash = new Uint8Array(await crypto.subtle.digest('SHA-256',body));
      if (Array.from(hash,x=>x.toString(16).padStart(2,'0')).join('') !== digest) throw Error();
      const reply = new Response(body, {headers:{
        'Content-Type':'application/json; charset=utf-8','Cache-Control':'public, max-age=300',
        'X-Content-Type-Options':'nosniff','Access-Control-Allow-Origin':'*',
        'X-Robots-Tag':'noindex','X-Azka-Source':'D1-2026-12-30'
      }});
      ctx.waitUntil(cache.put(key,reply.clone()));
      return reply;
    } catch {
      return new Response(null,{status:503,headers:{'Cache-Control':'no-store'}});
    }
  }
};
