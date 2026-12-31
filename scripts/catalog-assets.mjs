// Materialize only the approved catalogue projection and prepared WebP photos.
import {readFileSync,mkdirSync,writeFileSync,readdirSync} from 'node:fs';
const read = path => JSON.parse(readFileSync(path,'utf8'));
const listing = read('src/data/backup-catalogue.json');
const details = read('src/data/retail-media.json');
const photos = new Map(), descriptions = new Map();
for(const file of readdirSync('catalog-assets')){
  if(!/^(descriptions|images)-\d+\.json$/.test(file))continue;
  const target=file.startsWith('images')?photos:descriptions;
  for(const [key,val] of Object.entries(read('catalog-assets/'+file))){
    if(target.has(key)) throw Error('Duplicate catalogue key');
    target.set(key,val);
  }
}
if(listing.length!==2989 || descriptions.size!==listing.length || Object.keys(details).length!==listing.length)throw Error('Incomplete retail data');
mkdirSync('public/catalog-photos',{recursive:true});
mkdirSync('public/catalog-descriptions',{recursive:true});
for(const [route] of listing){
  if(!/^[a-z0-9_-]+$/i.test(route) || !details[route] || !descriptions.get(route)?.[0])throw Error('Missing product data');
  const picture=details[route][2];
  if(picture.startsWith('/catalog-photos/')){
    const hash=/^\/catalog-photos\/([a-f0-9]{24})\.webp$/.exec(picture)?.[1];
    if(!hash || !photos.has(hash)) throw Error('Missing prepared photo');
    const data=Buffer.from(photos.get(hash),'base64');
    if(data.toString('ascii',8,12)!=='WEBP')throw Error('Invalid WebP');
    writeFileSync('public'+picture,data);
  }
  writeFileSync('public/catalog-descriptions/'+route+'.json',JSON.stringify(descriptions.get(route)));
}
console.log('Retail data ready',listing.length,photos.size);
