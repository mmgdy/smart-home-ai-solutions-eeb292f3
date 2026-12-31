import { createHash } from 'node:crypto';

// Fixed upstream. No cookies, request parameters or authorization are forwarded.
const upstream='https://azka-catalogue-31dec26.azka-worker-cli.workers.dev/v1/catalogue.json';
const digest='1df1f5f178c011f7b8232b8afc08ac2b42e5894cc822941bb388c99b6d8b731f';
export default async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  if (req.method!=='GET') return res.status(405).end();
  try {
    const response=await fetch(upstream,{redirect:'error',signal:AbortSignal.timeout(5500)});
    if (response.status!==200 || response.headers.get('x-azka-source')!=='D1-2026-12-30') throw Error();
    const body=Buffer.from(await response.arrayBuffer());
    if (body.length!==360424 || createHash('sha256').update(body).digest('hex')!==digest) throw Error();
    res.setHeader('Content-Type','application/json; charset=utf-8');
    res.setHeader('X-Azka-Source','D1-2026-12-30');
    res.setHeader('X-Robots-Tag','noindex');
    res.setHeader('Cache-Control','public, max-age=60, s-maxage=300');
    return res.status(200).end(body);
  } catch {
    return res.status(503).end();
  }
}
