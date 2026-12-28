import { SUPABASE_URL } from '@/integrations/supabase/config';

export function responsiveMedia(src:string){
  const cdn='https://azka-media.azka-worker-cli.workers.dev';
  const prefix=[SUPABASE_URL+'/storage/v1/object/public/',cdn+'/'].find(base=>src.startsWith(base));
  if(!prefix)return;
  try{
    const path=decodeURIComponent(src.slice(prefix.length).split('?')[0]);
    if(!/^product-images\/[\w .()\/-]+\.(png|jpe?g|webp|avif)$/i.test(path)||path.includes('..'))return;
    if(prefix===cdn+'/' && new URL(src).searchParams.get('azkaSizes')==='1'){
      const key=new URL(src).pathname.slice('/product-images/'.length);
      return {small:cdn+'/product-images/_webp/400/'+key+'.webp',large:cdn+'/product-images/_webp/800/'+key+'.webp'};
    }
    const base='/api/media?path='+encodeURIComponent(path)+(prefix===cdn+'/'?'&source=worker':'');
    return {small:base+'&w=400',large:base+'&w=800'};
  }catch{return;}
}
