// Private order history remains immutable. Changes are append-only and revision checked.
const check=(ok,code=400)=>{ if(!ok)throw code; };
const only=(source,keys)=>Object.fromEntries(keys.split(' ').filter(k=>source[k]!=null).map(k=>[k,source[k]]));
const version=(db,kind,id)=>db.prepare('SELECT body,rev FROM admin_versions WHERE kind=? AND ref=? ORDER BY rev DESC LIMIT 1').bind(kind,id).first();
async function append(db,kind,id,rev,body) {
  check(Number.isSafeInteger(rev)&&rev>=0);
  const added=await db.prepare('INSERT INTO admin_versions(kind,ref,rev,body) VALUES(?,?,?,?) ON CONFLICT DO NOTHING RETURNING rev')
    .bind(kind,id,rev+1,JSON.stringify(body)).first();
  check(added,409);
}
export async function definitions(db) {
  const edit=await version(db,'bundles','list');
  const saved=edit||await db.prepare("SELECT body FROM bundle_archive WHERE id='bundles'").first();
  check(saved,503);
  return {bundles:JSON.parse(saved.body),rev:edit?.rev||0};
}
async function mapped(db,bundles) {
  const ids=[],slugs=[];
  for(const b of bundles)for(const i of b.items||[]){
    if(i.productId)ids.push(i.productId);
    if(i.slug)slugs.push(i.slug);
  }
  const rows=(await db.prepare('SELECT * FROM commerce_stock WHERE product IN (SELECT value FROM json_each(?)) OR slug IN (SELECT value FROM json_each(?))')
    .bind(JSON.stringify(ids),JSON.stringify(slugs)).all()).results;
  return bundles.map(b=>{
    const group=new Map();
    let resolved=!!b.items?.length;
    for(const i of b.items||[]){
      const p=rows.find(x=>x.product===i.productId)||rows.find(x=>x.slug===i.slug);
      const qty=Number(i.qty);
      if(!p||!Number.isSafeInteger(qty)||qty<=0){resolved=false;continue;}
      group.set(p.slug,{...p,qty:(group.get(p.slug)?.qty||0)+qty});
    }
    const items=[...group.values()];
    const available=resolved && items.every(p=>p.quantity>=p.qty);
    return {b,items,resolved,available};
  });
}
export async function publicBundles(db){
  const {bundles}=await definitions(db);
  const groups=await mapped(db,bundles);
  return groups.map(({b,available,resolved,items})=>({
    ...only(b,'id nameEn nameAr descEn descAr devicesEn devicesAr difficulty badges installTimeEn installTimeAr popular'),
    freeInstallation:true,available,resolved,
    priceEgp:resolved?items.reduce((sum,r)=>sum+r.minor*r.qty,0)/100:0,
    items:resolved?items.map(p=>({qty:p.qty,slug:p.slug,nameMatch:p.label,productId:'saved:'+p.slug,price:p.minor/100})):[],
  }));
}
export async function verifyBundle(db,id,cart){
  if(id==null)return null;
  check(typeof id==='string' && id.length>0);
  const b=(await definitions(db)).bundles.find(b=>b.id===id);
  check(b,409);
  const [group]=await mapped(db,[b]);
  check(group.available && cart.length===group.items.length &&
    group.items.every(p=>cart.some(i=>i.slug===p.slug && i.quantity===p.qty && i.minor===p.minor)),409);
  return b.id;
}
const source=`WITH sources AS (
 SELECT id,placed,NULL AS body,details,lines,state,total FROM commerce_orders
 UNION ALL SELECT id,coalesce(unixepoch(json_extract(body,'$.created_at')),0),body,NULL,NULL,NULL,NULL FROM order_archive
 UNION ALL SELECT ref,changed,body,NULL,NULL,NULL,NULL FROM admin_versions WHERE kind='manual' AND rev=1
) SELECT s.*,v.rev,v.body AS edit FROM sources s LEFT JOIN admin_versions v
 ON v.kind='order' AND v.ref=s.id AND v.rev=(SELECT MAX(rev) FROM admin_versions WHERE kind='order' AND ref=s.id)`;
function record(row){
  const edit=JSON.parse(row.edit||'{}');
  const order=edit.manual|| (row.body?JSON.parse(row.body):{
    id:row.id,created_at:new Date(row.placed*1000).toISOString(),total:row.total/100,
    status:row.state,...JSON.parse(row.details),order_items:JSON.parse(row.lines)
  });
  const sa=order.shipping_address||{};
  const paid=row.state==='paid'||order.status==='paid'||sa.xpay?.paymentStatus==='paid'||sa.isPaid;
  const payment=edit.paymentStatus||sa.paymentStatus||(paid?'paid':'unpaid');
  return {...order,rev:row.rev||0,status:edit.status||order.status,
    shipping_address:{...sa,isPaid:payment==='paid',paymentStatus:payment},
    order_items:order.order_items.map((l,n)=>({...l,id:l.id||order.id+'-'+n}))};
}
async function get(db,id){
  const row=await db.prepare(source+' WHERE s.id=?').bind(id).first();
  check(row,404);
  return record(row);
}
function manual(input,id,prior){
  const string=(s,max)=>{check(typeof s==='string' && s.length<=max);return s.trim()};
  const money=n=>{check(typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=1e8);return Math.round(n*100)};
  check(Array.isArray(input.items)&&input.items.length>0&&input.items.length<=100);
  const items=input.items.map((i,n)=>{
    check(Number.isSafeInteger(i.quantity)&&i.quantity>0&&i.quantity<10000);
    return {id:id+'-'+n,product_id:i.productId||null,product_name:string(i.productName,400),quantity:i.quantity,price:money(i.unitPrice)/100};
  });
  check(['instapay','xpay'].includes(input.paymentMethod)&&['paid','unpaid','partially_paid'].includes(input.paymentStatus));
  check(['new','confirmed','shipped','delivered','cancelled'].includes(input.orderStatus));
  const total=items.reduce((a,i)=>a+Math.round(i.price*100)*i.quantity,0)+money(input.shippingFee)-money(input.discount);
  check(total>0&&Number.isSafeInteger(total));
  return {id,order_items:items,total:total/100,status:input.orderStatus,created_at:prior?.created_at||new Date().toISOString(),
    email:prior?.email||'',shipping_address:{...prior?.shipping_address,isManual:true,source:'manual',customerName:string(input.customerName,160),
      phone:string(input.customerPhone||'',40),address:string(input.deliveryAddress||'',500),notes:string(input.notes||'',1000),
      discount:input.discount,shippingFee:input.shippingFee,paymentMethod:input.paymentMethod,paymentStatus:input.paymentStatus,
      isPaid:input.paymentStatus==='paid',orderStatus:input.orderStatus}};
}
export async function manage(db,req,path,url){
  if(req.method==='GET'){
    if(path==='/admin/bundles')return definitions(db);
    if(path==='/admin/order')return {order:await get(db,url.searchParams.get('id'))};
    if(path==='/admin/inventory'){
      const offset=Number(url.searchParams.get('offset')||0);
      check(Number.isSafeInteger(offset)&&offset>=0);
      const data=(await db.prepare(`SELECT i.id, i.route slug, i.name, i.category, i.brand, i.protocol,
        CAST(i.price_egp AS REAL) price, i.hidden, s.quantity stock
        FROM inventory i LEFT JOIN commerce_stock s ON i.id=s.product
        ORDER BY i.id LIMIT 400 OFFSET ?`).bind(offset).all()).results;
      return {data};
    }
    if(path==='/admin/catalog'){
      const data=(await db.prepare('SELECT product AS id,slug,label AS name,minor/100.0 AS price,quantity AS stock FROM commerce_stock ORDER BY slug LIMIT 400 OFFSET ?')
        .bind(Number(url.searchParams.get('offset')||0)).all()).results;
      return {data};
    }
    if(path==='/admin/ready'){
      const flags=await db.prepare('SELECT EXISTS(SELECT 1 FROM order_archive) AS history, EXISTS(SELECT 1 FROM bundle_archive) AS bundles').first();
      return {history:!!flags.history,bundles:!!flags.bundles,version:2};
    }
    check(path==='/admin/orders',404);
    const offset=Number(url.searchParams.get('offset')||0);
    check(Number.isSafeInteger(offset)&&offset>=0);
    const rows=await db.prepare(source+" WHERE coalesce(json_extract(v.body,'$.removed'),0)=0 ORDER BY placed DESC,s.id LIMIT 50 OFFSET ?").bind(offset).all();
    return {success:true,data:rows.results.map(record)};
  }
  check(path==='/admin/edit'&&req.method==='POST'&&req.headers.get('Content-Type')==='application/json'&&Number(req.headers.get('Content-Length'))<=120000,405);
  const {action,id,rev,input}=await req.json();
  if(action==='stock'){
    check(typeof id==='string'&&Number.isSafeInteger(input)&&input>=0&&input<=1000000&&Number.isSafeInteger(rev)&&rev>=0);
    // The compare-and-set shares a transaction with the audit row. A concurrent reservation wins.
    const [,result]=await db.batch([
      db.prepare("INSERT INTO admin_versions(kind,ref,rev,body) SELECT 'stock',product,1+coalesce((SELECT max(rev) FROM admin_versions WHERE kind='stock' AND ref=?),0),json_object('before',quantity,'after',?) FROM commerce_stock WHERE product=? AND quantity=?").bind(id,input,id,rev),
      db.prepare('UPDATE commerce_stock SET quantity=? WHERE product=? AND quantity=? RETURNING quantity').bind(input,id,rev)
    ]);
    check(result.results.length===1,409);
    return {success:true};
  }
  if(action==='bundles'){
    const current=await definitions(db);
    check(current.rev===rev&&Array.isArray(input)&&input.length>0&&input.length<=40,409);
    check(new Set(input.map(b=>b.id)).size===input.length);
    for(const b of input)check(/^[a-zA-Z0-9_-]{1,100}$/.test(b.id)&&typeof b.nameEn==='string'&&b.nameEn.trim()&&Array.isArray(b.items)&&b.items.length<=40);
    for(const group of await mapped(db,input)){
      if(group.resolved)continue;
      // A blocked bundle may remain on file while other complete kits are edited.
      const old=current.bundles.find(b=>b.id===group.b.id);
      const refs=b=>JSON.stringify((b.items||[]).map(i=>[i.productId||'',i.slug||'',Number(i.qty)]));
      check(old && refs(old)===refs(group.b),409);
    }
    await append(db,'bundles','list',rev,input);
    return {success:true,rev:rev+1};
  }
  if(action==='manual'&&!id){
    const key=crypto.randomUUID();
    const order=manual(input,key);
    await append(db,'manual',key,0,order);
    return {order:{...order,rev:0}};
  }
  const order=await get(db,id);
  check(order.rev===rev,409);
  const sa=order.shipping_address;
  const isManual=sa.isManual||sa.source==='manual';
  const edit=JSON.parse((await version(db,'order',id))?.body||'{}');
  check(!edit.removed,409);
  if(action==='status'){
    check(['new','confirmed','processing','shipped','delivered','returned','cancelled','pending'].includes(input));
    if(!isManual && ['confirmed','processing','shipped','delivered'].includes(input))check(sa.paymentStatus==='paid',409);
    edit.status=input;
  }else if(action==='payment'){
    check((sa.paymentMethod==='instapay'||isManual)&&['paid','unpaid','partially_paid'].includes(input));
    edit.paymentStatus=input;
  }else if(action==='manual'&&isManual){
    edit.manual=manual(input,id,order);
    delete edit.status;delete edit.paymentStatus;
  }else if(action==='remove'&&isManual){
    edit.removed=true;
  }else throw 400;
  await append(db,'order',id,rev,edit);
  return {success:true,order:await get(db,id)};
}
