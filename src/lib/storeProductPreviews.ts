import {supabase} from '@/integrations/supabase/client';

// Optional previews never block the original file if the browser lacks a WebP encoder.
export async function storeProductPreviews(file:File, publicUrl:string, adminToken:string){
  let bitmap:ImageBitmap|undefined;
  try{
    const url=new URL(publicUrl);
    if(url.origin!=='https://azka-media.azka-worker-cli.workers.dev'||!url.pathname.startsWith('/product-images/')||
      !/^image\/(png|jpeg|webp|avif)$/i.test(file.type))return publicUrl;
    const key=decodeURIComponent(url.pathname.slice('/product-images/'.length));
    bitmap=await createImageBitmap(file);
    for(const size of [400,800]){
      const scale=Math.min(1,size/Math.max(bitmap.width,bitmap.height));
      const canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(bitmap.width*scale));
      canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      const ctx=canvas.getContext('2d');
      if(!ctx)return publicUrl;
      ctx.imageSmoothingQuality='high';
      ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
      const encoded=canvas.toDataURL('image/webp',size===400?0.74:0.82);
      if(!encoded.startsWith('data:image/webp;base64,'))return publicUrl;
      const {data,error}=await supabase.functions.invoke('admin-write',{
        headers:{Authorization:'Bearer '+adminToken},
        body:{action:'upload-file',bucket:'product-images',filename:'_webp/'+size+'/'+key+'.webp',
          base64:encoded.split(',')[1],mimeType:'image/webp',cacheControl:'2592000'}
      });
      if(error||!data?.success||!String(data.publicUrl).startsWith(url.origin+'/product-images/_webp/'))return publicUrl;
    }
    url.searchParams.set('azkaSizes','1');
    return url.toString();
  }catch{return publicUrl;}
  finally{bitmap?.close();}
}
