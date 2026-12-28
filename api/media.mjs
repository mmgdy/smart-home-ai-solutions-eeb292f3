import sharp from 'sharp';

const active=new Map();
async function resize(url,width){
  const result=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!result.ok || !/^image\/(png|jpe?g|webp|avif)$/i.test(result.headers.get('content-type')?.split(';')[0]||'')) throw Error();
  const bytes=Number(result.headers.get('content-length'));
  if(!bytes||bytes>12000000) throw Error();
  const source=Buffer.from(await result.arrayBuffer());
  return sharp(source,{limitInputPixels:36000000}).rotate()
    .resize(width,width,{fit:'inside',withoutEnlargement:true})
    .webp({quality:width===400?74:82}).toBuffer();
}

export default async function media(req,res){
  const fail=code=>{res.setHeader('Cache-Control','no-store');res.statusCode=code;res.end();};
  if(req.method!=='GET') return fail(405);
  if(req.headers['sec-fetch-site']==='cross-site') return fail(403);
  const query=new URL(req.url,'https://localhost').searchParams;
  const path=query.get('path')||'';
  const width=Number(query.get('w'));
  if(![400,800].includes(width)||!/^product-images\/[\w .()\/-]+\.(png|jpe?g|webp|avif)$/i.test(path)||path.includes('..')||path.length>500) return fail(400);
  const base=query.get('source')==='worker'?'https://azka-media.azka-worker-cli.workers.dev':process.env.MEDIA_ORIGIN || (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '')+'/storage/v1/object/public';
  if(!base.startsWith('https://')) return fail(503);
  const url=base+'/'+path.split('/').map(encodeURIComponent).join('/');
  const key=url+'#'+width;
  try{
    if(!active.has(key)) active.set(key,resize(url,width).finally(()=>active.delete(key)));
    const image=await active.get(key);
    res.setHeader('Content-Type','image/webp');
    res.setHeader('Cache-Control','public, max-age=2592000, immutable');
    res.setHeader('CDN-Cache-Control','public, s-maxage=2592000, stale-while-revalidate=86400');
    res.end(image);
  }catch{return fail(502);}
}
