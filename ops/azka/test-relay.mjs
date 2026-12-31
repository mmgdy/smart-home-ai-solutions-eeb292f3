import assert from 'node:assert/strict';
import fs from 'node:fs';
import handler from '../../api/recovery-catalogue.mjs';
const publicBytes=fs.readFileSync(new URL('../../src/data/backup-catalogue.json',import.meta.url));
for(const [method,bytes,source,expected] of [
 ['GET',publicBytes,'D1-2026-12-30',200],['POST',publicBytes,'D1-2026-12-30',405],
 ['GET',publicBytes,'',503],['GET',Buffer.alloc(publicBytes.length),'D1-2026-12-30',503]
]) {
  global.fetch=async (url,options)=>{
    assert.equal(url,'https://azka-catalogue-31dec26.azka-worker-cli.workers.dev/v1/catalogue.json');
    assert.equal(options.headers,undefined);
    return new Response(bytes,{headers:{'X-Azka-Source':source}});
  };
  const res={headers:{},setHeader(k,v){this.headers[k]=v},status(code){this.code=code;return this},end(data){this.data=data}};
  await handler({method},res);
  assert.equal(res.code,expected);
  assert.deepEqual(res.data,expected===200?publicBytes:undefined);
}
console.log('Relay checks passed');
