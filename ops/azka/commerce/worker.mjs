import {manage,publicBundles,verifyBundle} from './manage.mjs';
import { XPAY_API_BASE, verifyXPayWebhookSignature, timingSafeEqualHex, normalizeEgyptianPhone } from './xpay.mjs';

const site='https://www.azkasmart.com';
const now=()=>Math.floor(Date.now()/1000);
const encode=s=>new TextEncoder().encode(s);
async function digest(s) {
  const result=await crypto.subtle.digest('SHA-256',encode(s));
  return Array.from(new Uint8Array(result),x=>x.toString(16).padStart(2,'0')).join('');
}
function requireThat(condition,status=400) { if (!condition) throw status; }
const validId=s=>typeof s==='string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(s);
function text(s,min,max) {
  requireThat(typeof s==='string' && s.trim().length>=min && s.length<=max);
  return s.trim();
}
function settings(env) {
  const config=JSON.parse(env.PUBLIC_PAYMENT);
  const card=Boolean(config.xpay_enabled==='true' && config.xpay_mode==='live' &&
    config.xpay_publishable_key?.startsWith('pk_live_') && env.CARD?.startsWith('sk_live_') && env.HOOK?.startsWith('whsec_'));
  const transfer=config.instapay_enabled==='true' && !!config.instapay_address?.trim();
  return {...config,xpay_enabled:String(card),xpay_secret_configured:String(card),instapay_enabled:String(transfer)};
}
async function quote(env,cart) {
  requireThat(Array.isArray(cart) && cart.length>0 && cart.length<=40);
  const slugs=cart.map(x=>text(x.slug,1,180));
  requireThat(new Set(slugs).size===slugs.length);
  const rows=await env.DB.prepare('SELECT * FROM commerce_stock WHERE slug IN (SELECT value FROM json_each(?))')
    .bind(JSON.stringify(slugs)).all();
  const lines=cart.map(({slug,quantity,minor})=>{
    const row=rows.results.find(r=>r.slug===slug);
    requireThat(row && row.minor===minor && Number.isSafeInteger(quantity) && quantity>0 && quantity<=row.quantity,409);
    return {slug,quantity,price:minor/100,product_name:row.label,product_id:row.product};
  });
  return {lines,subtotal:cart.reduce((n,x)=>n+x.minor*x.quantity,0)};
}
async function session(env,order) {
  requireThat(order.state==='pending_payment' && order.placed>now()-1800,409);
  const {email,shipping_address:a,locale}=JSON.parse(order.details);
  const body={mode:'payment',uiMode:'embedded',locale,
    afterCompletion:{type:'redirect',redirect:{url:site+'/order-confirmation?orderId='+order.id+'&session_id={CHECKOUT_SESSION_ID}'}},
    lineItems:[{priceData:{currency:'EGP',unitAmount:order.total,productData:{name:'AzkaSmart '+order.id.slice(3,11)}},quantity:1}],
    customerDetails:{name:a.firstName+' '+a.lastName,email,phone:normalizeEgyptianPhone(a.phone)},
    metadata:{azka_order_id:order.id,order_ref:order.id.slice(3,11).toUpperCase(),mode:'live'}};
  const res=await fetch(XPAY_API_BASE+'/checkout/sessions',{method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),
    headers:{Authorization:'Bearer '+env.CARD,'Content-Type':'application/json','Idempotency-Key':'azka-'+order.id+'-'+order.total+'-live'},body:JSON.stringify(body)});
  requireThat(res.ok,502);
  const data=await res.json();
  requireThat(data.id && data.clientSecret && (!order.session || order.session===data.id) &&
    (data.amountTotal==null || Number(data.amountTotal)===order.total) && (!data.currency || data.currency.toUpperCase()==='EGP'),502);
  const updated=await env.DB.prepare("UPDATE commerce_orders SET session=? WHERE id=? AND state='pending_payment' AND (session IS NULL OR session=?) RETURNING id")
    .bind(data.id,order.id,data.id).first();
  requireThat(updated,409);
  return {success:true,clientSecret:data.clientSecret,sessionId:data.id};
}
async function create(env,req,b) {
  requireThat(validId(b.key) && validId(b.proof) && ['instapay','xpay'].includes(b.method));
  const config=settings(env);
  requireThat(config[b.method+'_enabled']==='true',503);
  const id='cf-'+b.key;
  const fingerprint=await digest(JSON.stringify(b));
  let order=await env.DB.prepare('SELECT * FROM commerce_orders WHERE id=?').bind(id).first();
  if(!order) {
    const {lines,subtotal}=await quote(env,b.cart);
    const bundleId=await verifyBundle(env.DB,b.bundleId,b.cart);
    const freeWithBundle=!!bundleId && b.address.governorate==='Cairo';
    const shipping=subtotal>5000000?0:20000;
    const install=b.install && !freeWithBundle?Math.max(1500,Math.round(subtotal/500))*100:0;
    const base=subtotal+shipping+install;
    const fee=b.method==='xpay'?Math.round(base*Number(config.xpay_card_fee_percent||0)/100+Number(config.xpay_card_fee_fixed||0)*100):0;
    requireThat(Number.isSafeInteger(base+fee) && fee>=0 && b.total===base+fee,409);
    const a=b.address;
    const email=text(b.email,5,255);
    requireThat(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));
    const image=b.receipt||'';
    requireThat(!image || (b.method==='instapay' && typeof image==='string' && image.length<=320000 &&
      image.startsWith('/9j/') && /^[A-Za-z0-9+/]+=*$/.test(image) && atob(image).endsWith('\xff\xd9')));
    const details={email,locale:b.language==='ar'?'ar':'en',shipping_address:{
      firstName:text(a.firstName,2,50),lastName:text(a.lastName,2,50),phone:text(a.phone,10,20),
      address:text(a.address,5,200),city:text(a.city,2,100),governorate:text(a.governorate,2,100),notes:text(a.notes||'',0,500),
      paymentMethod:b.method,shippingCost:shipping/100,cardFee:fee/100,
      installation:{bundleId,freeWithBundle,requested:!!b.install,fee:install/100},privateReceipt:!!image,instapayReference:b.method==='instapay'?text(b.reference,image?0:1,160):''}};
    const client=await digest(env.SALT+req.headers.get('CF-Connecting-IP'));
    // One atomic INSERT and its trigger reserve all stock. Replays never decrement twice.
    await env.DB.prepare('INSERT INTO commerce_orders(id,fingerprint,proof,placed,client,total,method,state,details,lines,receipt) VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING')
      .bind(id,fingerprint,await digest(b.proof),now(),client,b.total,b.method,b.method==='xpay'?'pending_payment':'pending',JSON.stringify(details),JSON.stringify(lines),image).run();
    order=await env.DB.prepare('SELECT * FROM commerce_orders WHERE id=?').bind(id).first();
  }
  requireThat(order && timingSafeEqualHex(order.fingerprint,fingerprint),409);
  return {id,session:b.method==='xpay'?await session(env,order):null};
}
async function webhook(env,req) {
  requireThat(env.HOOK,503);
  const checked=await verifyXPayWebhookSignature(await req.text(),req.headers.get('XPay-Signature'),env.HOOK);
  requireThat(checked.valid,401);
  const event=checked.event;
  const obj=event.data?.object;
  const id=obj?.metadata?.azka_order_id;
  if(!['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(event.type) ||
     !id?.startsWith('cf-') || obj.paymentStatus!=='paid')return {received:true};
  requireThat(event.livemode===true && event.id && obj.currency?.toUpperCase()==='EGP' && Number.isSafeInteger(obj.amountTotal));
  const sid=obj.checkoutSessionId || obj.id;
  requireThat(typeof sid==='string' && sid.length>0);
  const paid=await env.DB.prepare("UPDATE commerce_orders SET state='paid',event=COALESCE(event,?) WHERE method='xpay' AND id=? AND session=? AND total=? RETURNING id")
    .bind(event.id,id,sid,obj.amountTotal).first();
  requireThat(paid,409);
  return {received:true};
}
async function admin(env,req,path,url) {
  const auth=req.headers.get('Authorization')||'';
  requireThat(env.ADMIN_HASH && auth.startsWith('Bearer ') && timingSafeEqualHex(await digest(auth.slice(7)),env.ADMIN_HASH),401);
  if(path==='/admin/check')return {success:true};
  if(path==='/admin/receipt') {
    const row=await env.DB.prepare('SELECT receipt FROM commerce_orders WHERE id=?').bind(url.searchParams.get('id')).first();
    requireThat(row?.receipt,404);
    return {image:row.receipt};
  }
  return manage(env.DB,req,path,url);
}
export default {
  async fetch(req,env) {
    const url=new URL(req.url),path=url.pathname,origin=req.headers.get('Origin');
    const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Vary':'Origin'};
    if([site,'https://azkasmart.com'].includes(origin))Object.assign(headers,{'Access-Control-Allow-Origin':origin,
      'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'content-type, authorization'});
    const send=value=>Response.json(value,{headers});
    try {
      if(req.method==='OPTIONS')return new Response(null,{headers,status:204});
      if(req.method==='POST' && path==='/xpay-webhook')return send(await webhook(env,req));
      if(req.method==='GET' && path==='/health'){
        requireThat(await env.DB.prepare('SELECT 1 AS ok FROM commerce_stock LIMIT 1').first(),503);
        const s=settings(env);
        return send({backend:'azka-d1-v1',active:env.ARMED==='yes' && env.ACTIVE==='yes',admin:!!env.ADMIN_HASH,xpay:s.xpay_enabled==='true',instapay:s.instapay_enabled==='true'});
      }
      if((req.method==='GET'||(req.method==='POST' && path==='/admin/edit' && headers['Access-Control-Allow-Origin'])) && path.startsWith('/admin/'))return send(await admin(env,req,path,url));
      if(req.method==='POST' && path==='/status'){
        const b=await req.json();
        const row=await env.DB.prepare('SELECT id,state,total,proof,session FROM commerce_orders WHERE id=?').bind(b.id).first();
        requireThat(row && ((validId(b.proof) && timingSafeEqualHex(row.proof,await digest(b.proof))) ||
          (row.session && row.session===b.sessionId)),404);
        const change=await env.DB.prepare("SELECT body FROM admin_versions WHERE kind='order' AND ref=? ORDER BY rev DESC LIMIT 1").bind(row.id).first();
        const update=JSON.parse(change?.body||'{}');
        const paid=row.state==='paid'||update.paymentStatus==='paid';
        return send({id:row.id,status:update.status||(paid?'paid':row.state),total:row.total/100,isPaid:paid});
      }
      requireThat(env.ARMED==='yes' && env.ACTIVE==='yes',503);
      if(req.method==='GET' && path==='/bundles')return send({bundles:await publicBundles(env.DB)});
      if(req.method==='GET' && path==='/quote') {
        const cart=JSON.parse(url.searchParams.get('cart'));
        const {subtotal}=await quote(env,cart);
        const bundleId=await verifyBundle(env.DB,url.searchParams.get('bundle'),cart);
        return send({backend:'azka-d1-v1',payment:settings(env),bundleId,subtotal,
          shipping:subtotal>5000000?0:20000,cairoInstallation:bundleId?0:Math.max(1500,Math.round(subtotal/500))*100});
      }
      requireThat(req.method==='POST' && path==='/order',404);
      requireThat(headers['Access-Control-Allow-Origin'] && req.headers.get('Content-Type')==='application/json' &&
        Number(req.headers.get('Content-Length'))<=340000);
      return send(await create(env,req,await req.json()));
    } catch(e) {
      return new Response(null,{headers,status:Number.isInteger(e)?e:503});
    }
  }
};
