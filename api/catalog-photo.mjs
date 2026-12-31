import sharp from 'sharp';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

// Only public photo references from the audited snapshot. No caller supplied origin or path.
const [hosts,photos]=JSON.parse(readFileSync(join(process.cwd(),'catalog-assets','origins.json'),'utf8'));
const pending=new Map();
async function fetchPhoto([slot,path]){
  const host=hosts[slot];
  const url=new URL(path,'https://'+host);
  if(!host || url.protocol!=='https:' || url.host!==host || url.username || url.password)throw Error();
  const upstream=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(8500),headers:{Accept:'image/webp,image/jpeg,image/png,image/avif'}});
  const cap=12_000_000;
  if(!upstream.ok || !upstream.body || !/^image\/(webp|png|jpe?g|avif)(;|$)/i.test(upstream.headers.get('content-type')||'') || Number(upstream.headers.get('content-length'))>cap)throw Error();
  const chunks=[];let count=0;
  for await(const chunk of upstream.body){
    count+=chunk.byteLength;
    if(count>cap)throw Error();
    chunks.push(chunk);
  }
  return sharp(Buffer.concat(chunks),{limitInputPixels:36000000}).rotate().resize(640,640,{fit:'inside',withoutEnlargement:true}).webp({quality:79}).toBuffer();
}
export default async function handler(req,res){
  const fail=code=>{res.setHeader('Cache-Control','no-store');res.statusCode=code;res.end()};
  if(req.method!=='GET')return fail(405);
  if(req.headers['sec-fetch-site']==='cross-site')return fail(403);
  const key=new URL(req.url,'https://localhost').searchParams.get('k')||'';
  if(!/^[0-9a-f]{24}$/.test(key)||!Object.hasOwn(photos,key))return fail(404);
  try{
    if(!pending.has(key))pending.set(key,fetchPhoto(photos[key]).finally(()=>pending.delete(key)));
    const image=await pending.get(key);
    res.setHeader('Content-Type','image/webp');
    res.setHeader('Cache-Control','public, max-age=86400');
    res.setHeader('CDN-Cache-Control','public, s-maxage=604800, stale-while-revalidate=86400');
    res.end(image);
  }catch{return fail(502)}
}
