import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createHash,randomUUID} from 'node:crypto';
import {computeXPaySignature} from './xpay.mjs';
import worker from './worker.mjs';
const db=new DatabaseSync(':memory:');
db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));
db.exec("INSERT INTO commerce_stock VALUES('one','a','Sample',115000,4),('two','b','Other',5000000,1)");
const auth=randomUUID(),env={DB:{prepare(sql){
  const query=db.prepare(sql);
  return {bind(...args){return {first:()=>query.get(...args),all:()=>({results:query.all(...args)}),run:()=>query.run(...args)}},first:()=>query.get()};
}},ADMIN_HASH:createHash('sha256').update(auth).digest('hex'),SALT:randomUUID(),ACTIVE:'no',ARMED:'yes',
  PUBLIC_PAYMENT:JSON.stringify({instapay_enabled:'true',instapay_address:'fixture',xpay_mode:'live',xpay_enabled:'true',xpay_publishable_key:'pk_live_fixture'}),
  CARD:'sk_live_'+randomUUID(),HOOK:'whsec_'+randomUUID()};
const cart=[{slug:'one',minor:115000,quantity:1}];
const b={cart,method:'instapay',proof:randomUUID(),key:randomUUID(),reference:'sample',total:285000,install:true,email:'test@example.invalid',
  address:{firstName:'Test',lastName:'User',phone:'00000000000',address:'Test only',city:'Test',governorate:'Test'}};
const request=(path,body,headers={})=>worker.fetch(new Request('https://example.invalid'+path,{
  method:body?'POST':'GET',body:body?JSON.stringify(body):undefined,
  headers:{Origin:'https://www.azkasmart.com','Content-Type':'application/json',...headers}}),env);
const order=payload=>request('/order',payload);
global.fetch=()=>{throw Error('network forbidden')};
assert.equal((await order(b)).status,503);
env.ACTIVE='yes';
assert.equal((await request('/admin/orders')).status,401);
assert.equal((await request('/admin/check',null,{Authorization:'Bearer '+auth})).status,200);
const info=await (await request('/quote?cart='+encodeURIComponent(JSON.stringify(cart)))).json();
assert.ok(!/quantity|stock|secret_key|whsec_|sk_live_|product_id/.test(JSON.stringify(info)));
for(const patch of [{total:1},{method:'cod'},{cart:[...cart,...cart]},{cart:[{...cart[0],minor:1}]},{cart:[{...cart[0],quantity:5}]},{reference:''}])
  assert.ok((await order({...b,...patch})).status>=400);
assert.equal(db.prepare('select count(*) n from commerce_orders').get().n,0);
assert.equal((await order({...b,receipt:'not-a-receipt'})).status,400);
b.receipt=btoa('\xff\xd8\xfffixture\xff\xd9');
const first=await (await order(b)).json();
assert.equal(first.id,'cf-'+b.key);
assert.deepEqual(await (await order(b)).json(),first);
assert.equal((await order({...b,reference:'changed'})).status,409);
const receipt='/admin/receipt?id='+first.id;
assert.equal((await request(receipt)).status,401);
assert.equal((await (await request(receipt,null,{Authorization:'Bearer '+auth})).json()).image,b.receipt);
delete b.receipt;
assert.equal(db.prepare("select quantity from commerce_stock where slug='one'").get().quantity,3);
assert.equal((await request('/status',{id:first.id,proof:randomUUID()})).status,404);
assert.equal((await (await request('/status',{id:first.id,proof:b.proof})).json()).status,'pending');
assert.equal((await order({...b,key:randomUUID(),cart:[{slug:'two',minor:5000000,quantity:1}],total:5020000,install:false})).status,200);
assert.equal((await order({...b,key:randomUUID(),cart:[{slug:'two',minor:5000000,quantity:1}],total:5020000,install:false})).status,409);
const card={...b,key:randomUUID(),method:'xpay',install:false,total:135000};
const intent=randomUUID();
global.fetch=async(url,options)=>{
  assert.equal(url,'https://api.xpay.app/checkout/sessions');
  assert.equal(JSON.parse(options.body).lineItems[0].priceData.unitAmount,135000);
  return Response.json({id:intent,clientSecret:'fixture',amountTotal:135000});
};
const reply=await (await order(card)).json();
assert.equal(reply.session.sessionId,intent);
const event={id:randomUUID(),type:'checkout.session.completed',livemode:true,data:{object:{metadata:{azka_order_id:reply.id},paymentStatus:'paid',currency:'EGP',amountTotal:1,id:intent}}};
assert.equal((await request('/xpay-webhook',event)).status,401);
async function signed() {
  const t=Math.floor(Date.now()/1000);
  const sig=await computeXPaySignature(JSON.stringify(event),t,env.HOOK);
  return request('/xpay-webhook',event,{'XPay-Signature':'t='+t+',v1='+sig});
}
assert.equal((await signed()).status,409);
event.data.object.amountTotal=135000;
event.data.object.id='wrong';
assert.equal((await signed()).status,409);
event.data.object.id=intent;
assert.equal((await signed()).status,200);
assert.equal((await signed()).status,200);
assert.equal((await (await request('/status',{id:reply.id,sessionId:intent})).json()).status,'paid');
const list=await (await request('/admin/orders',null,{Authorization:'Bearer '+auth})).json();
assert.equal(list.data.length,3);
assert.ok(!/proof|fingerprint|clientSecret/.test(JSON.stringify(list)));
assert.throws(()=>db.prepare("INSERT INTO commerce_orders SELECT 'race',fingerprint,proof,placed,client,total,method,state,details,lines,NULL,NULL,NULL FROM commerce_orders WHERE total=5020000").run());
assert.equal(db.prepare("select count(*) n from commerce_orders where id='race'").get().n,0);
console.log('Passed isolated checkout, stock rollback, retry, XPay, webhook, InstaPay and recovery authorization tests.');
