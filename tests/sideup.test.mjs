import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findMerchantShipment, createMerchantClient, readSideUpRuntimeEnv, syncOrderToSideUp, testSideUpConnection, triggerSideUpSyncAsync } from '../supabase/functions/_shared/sideup.ts';
import { pollSideUp, refreshSideUpLocations } from '../supabase/functions/_shared/sideup-operations.ts';

let counter = 0;
const env = () => ({
  baseUrl: 'https://portal.beta.eg.sideup.co/api/merchants',
  email: `mock-merchant-${++counter}@example.invalid`,
  password: 'mock-only-password',
});
const response = (data, status = 200) => Response.json(data, { status });
const token = (value = 'mock-only-token', expires_in = 3600) => response({ data: { access_token: value, expires_in } });
const route = (url) => new URL(url).pathname.replace('/api/merchants', '');

function mockDb({ mapped = true } = {}) {
  const order = {
    id: 'test-id', status: 'paid', updated_at: new Date().toISOString(), total: 650, sideup_shipment_id: null,
    shipping_address: { orderNumber: 'AZK-MOCK', customerName: 'Test Customer', phone: '01000000000',
      address: '123 Test Street', governorate: 'Cairo', city: 'Nasr City', paymentMethod: 'xpay' },
  };
  const logs = [];
  const history = [];
  const config = [
    { section: 'sideup', key: 'enabled', value: 'true' },
    { section: 'sideup', key: 'test_mode', value: 'true' },
  ];
  let rpcHandler;
  const db = {
    order, logs, history,
    setRpc(handler) { rpcHandler = handler; },
    rpc: async (...args) => rpcHandler(...args),
    from(table) {
      let changes;
      const query = {
        select() { return this; },
        eq() { return this; },
        in() { return this; },
        is() { return this; },
        or() { return this; },
        order() { return this; },
        limit() { return this; },
        update(fields) { changes = fields; return this; },
        insert(row) {
          (table === 'sideup_logs' ? logs : history).push(structuredClone(row));
          return Promise.resolve({ error: null });
        },
        maybeSingle() {
          if (table === 'orders') return { data: { ...order, shipping_address: { ...order.shipping_address } } };
          if (table === 'sideup_area_mappings') return { data: mapped ? {
            sideup_city_id: 1, sideup_area_id: 14, sideup_city_name: 'Cairo', sideup_area_name: 'Nasr City',
          } : null };
          if (table === 'sideup_areas') return { data: { id: 14 } };
          if (table === 'sideup_logs') return { data: logs.findLast(row => row.action === 'create_shipment') ?? null };
          throw new Error(`Unexpected table ${table}`);
        },
        then(resolve) {
          if (changes) {
            Object.assign(order, changes);
            return resolve({ data: [{ id: order.id }], error: null });
          }
          return resolve({ data: table === 'site_info' ? config : table === 'order_items'
            ? [{ product_name: 'Mock product', quantity: 1, price: 650 }] : [], error: null });
        },
      };
      return query;
    },
  };
  db.config = config;
  return db;
}

test('production automation sends only verified prepaid orders with zero COD', async () => {
  for (const [status, method, fields, expected] of [
    ['confirmed','instapay',{},0],
    ['paid','instapay',{isPaid:false},0],
    ['paid','instapay',{paymentStatus:'unpaid'},0],
    ['paid','instapay',{},1],
    ['processing','xpay',{},0],
    ['paid','xpay',{xpay:{paymentStatus:'paid',livemode:false}},0],
    ['cancelled','instapay',{isPaid:true,paymentStatus:'paid'},0],
    ['paid','cash',{isPaid:true,paymentStatus:'paid'},0],
    ['pending','instapay',{isPaid:true,paymentStatus:'paid'},1],
    ['paid','xpay',{isPaid:true,xpay:{paymentStatus:'paid',livemode:true}},1],
  ]) {
    const db = mockDb();
    db.config.find(x=>x.key==='test_mode').value='false';
    db.order.status = status;
    Object.assign(db.order.shipping_address, {paymentMethod:method}, fields);
    const sent = [];
    const result = await syncOrderToSideUp(db, db.order.id, {
      trigger:'auto_confirmed', envOverrides:{...env(),baseUrl:'https://merchant.example.invalid/api/merchants'},
      fetchImpl:async (url, init)=>{
        if (route(url)==='/login') return token();
        if (route(url)==='/order') return response({data:{items:[],last_page:1}});
        sent.push(JSON.parse(init.body));
        return response({message:'mock stop'},403);
      },
    });
    assert.equal(sent.length, expected, method + ' ' + status);
    if (expected) assert.equal(sent[0].zero_cash_collection,true);
    else assert.equal(result.code,'payment_not_verified');
  }
});

test('parallel requests single-flight login and reuse the cached bearer', async () => {
  const db = mockDb();
  const credentials = env();
  let logins = 0;
  const request = createMerchantClient(db, credentials, async (url, init) => {
    if (route(url) === '/login') {
      logins++;
      assert.deepEqual(JSON.parse(init.body), { email: credentials.email, password: credentials.password });
      await new Promise(resolve => setTimeout(resolve, 10));
      return token();
    }
    assert.equal(init.headers.Authorization, 'Bearer mock-only-token');
    return response({ data: [] });
  });
  await Promise.all([request('/city', 'locations'), request('/city', 'locations')]);
  await request('/city', 'locations');
  assert.equal(logins, 1);
  const logged = JSON.stringify(db.logs);
  assert.ok(logged.includes('[REDACTED]'));
  assert.ok(!logged.includes(credentials.password));
  assert.ok(!logged.includes('mock-only-token'));
});

test('refreshes a token before expiry using the current bearer', async () => {
  const calls = [];
  const request = createMerchantClient(mockDb(), env(), async (url, init) => {
    const path = route(url);
    calls.push(path);
    if (path === '/login') return token('mock-first-token', 30);
    if (path === '/refresh') {
      assert.equal(init.headers.Authorization, 'Bearer mock-first-token');
      return token('mock-fresh-token');
    }
    return response({ data: [] });
  });
  await request('/city', 'locations');
  await request('/city', 'locations');
  assert.deepEqual(calls, ['/login', '/city', '/refresh', '/city']);
});

test('refresh denial stops without a blind login', async () => {
  const calls = [];
  const request = createMerchantClient(mockDb(), env(), async url => {
    const path = route(url);
    calls.push(path);
    if (path === '/login') return token('mock-expiring', 30);
    if (path === '/refresh') return response({ message: 'Refresh denied' }, 403);
    return response({ data: [] });
  });
  await request('/city', 'locations');
  await assert.rejects(request('/city', 'locations'), /403: Refresh denied/);
  assert.deepEqual(calls, ['/login', '/city', '/refresh']);
});

test('401 re-authenticates once and returns a second 401 without another login', async () => {
  const calls = [];
  const request = createMerchantClient(mockDb(), env(), async (url) => {
    const path = route(url);
    calls.push(path);
    return path === '/login' ? token(`mock-token-${calls.length}`) : response({}, 401);
  });
  assert.equal((await request('/city', 'locations')).status, 401);
  assert.deepEqual(calls, ['/login', '/city', '/login', '/city']);
});

test('an unmapped order is flagged without any SideUp request', async () => {
  const db = mockDb({ mapped: false });
  let calls = 0;
  const result = await syncOrderToSideUp(db, db.order.id, {
    envOverrides: env(), fetchImpl: async () => { calls++; throw new Error('Unexpected request'); },
  });
  assert.equal(result.code, 'missing_sideup_area_mapping');
  assert.equal(db.order.delivery_status, result.code);
  assert.equal(calls, 0);
});

test('duplicate creation recovers the exact code and subsequent sends issue no requests', async () => {
  const db = mockDb();
  const calls = [];
  const options = {
    envOverrides: env(),
    fetchImpl: async (url, init) => {
      const path = route(url);
      calls.push(path);
      if (path === '/login') return token();
      if (path === '/order/store') {
        const payload = JSON.parse(init.body);
        assert.equal(payload.shipment_code, 'AZK-MOCK');
        assert.equal(payload.zero_cash_collection, true);
        assert.equal(payload.area_id, 14);
        assert.deepEqual(Object.keys(payload).sort(),
          ['address', 'area_id', 'name', 'phone', 'shipment_code', 'zero_cash_collection']);
        return response({ message: 'Shipment code already exists' }, 422);
      }
      assert.equal(path, '/order');
      assert.equal(new URL(url).searchParams.get('keyword'), 'AZK-MOCK');
      return response({ data: { items: [
        { id: 999, shipment_code: 'AZK-MOCK-OTHER' },
        { id: 12, shipment_code: 'AZK-MOCK', tracking_code: '00123', shipment_status: 'to_be_assigned' },
      ] } });
    },
  };
  const result = await syncOrderToSideUp(db, db.order.id, options);
  assert.equal(result.alreadySynced, true);
  assert.equal(db.order.sideup_shipment_id, '12');
  assert.equal(db.order.sideup_tracking_code, '00123');
  assert.equal(db.order.sideup_tracking_url, null);
  assert.equal((await syncOrderToSideUp(db, db.order.id, options)).alreadySynced, true);
  assert.deepEqual(calls, ['/login', '/order/store', '/order']);
});

test('poll hands known and unknown statuses to persistence with an explicit mutation rule', async () => {
  const db = mockDb();
  const originals = [
    { ...db.order, id: 'known', status: 'processing', sideup_shipment_id: '12', sideup_shipment_code: 'MOCK-KNOWN' },
    { ...db.order, id: 'unknown', status: 'paid', sideup_shipment_id: '13', sideup_shipment_code: 'MOCK-UNKNOWN' },
  ];
  const writes = [];
  db.setRpc((name, args) => {
    if (name === 'sideup_claim_poll_batch') return { data: originals };
    assert.equal(name, 'sideup_record_poll_status');
    writes.push(args);
    return { data: true };
  });
  const result = await pollSideUp(db, async url => {
    if (route(url) === '/login') return token();
    const code = new URL(url).searchParams.get('keyword');
    const known = code === 'MOCK-KNOWN';
    return response({ data: { items: [{ id: known ? 12 : 13, shipment_code: code,
      shipment_status: known ? 'to_be_delivered' : 'future_status' }] } });
  }, env());
  assert.equal(result.checked, 2);
  assert.equal(result.updated, 2);
  assert.equal(writes[0].next_status, 'shipped');
  assert.equal(writes[1].next_status, null);
  assert.equal(writes[1].known_status, false);
  assert.equal(writes[1].raw_status, 'future_status');
  assert.ok(db.logs.some(row => row.action === 'poll_summary'));
});

test('catalog refresh sends documented city and area routes and persists counts', async () => {
  const db = mockDb();
  const credentials = env();
  const previousEmail = process.env.SIDEUP_EMAIL;
  const previousPassword = process.env.SIDEUP_PASSWORD;
  process.env.SIDEUP_EMAIL = credentials.email;
  process.env.SIDEUP_PASSWORD = credentials.password;
  try {
    db.setRpc((name, args) => {
      assert.equal(name, 'sideup_replace_locations');
      assert.equal(args.cities[0].name_en, 'Cairo');
      assert.equal(args.areas[0].city_id, 1);
      assert.equal(args.areas[0].name_en, 'Nasr City');
      return {};
    });
    const result = await refreshSideUpLocations(db, async url => {
      switch (route(url)) {
        case '/login': return token();
        case '/city': return response({ data: [{ id: 1, name: 'Cairo' }] });
        case '/city/1/areas': return response({ data: [{ id: 14, name: 'Nasr City' }] });
        default: throw new Error('Unexpected request');
      }
    });
    assert.equal(result.cities, 1);
    assert.equal(result.areas, 1);
    assert.ok(result.refreshedAt);
  } finally {
    for (const [key, old] of [['SIDEUP_EMAIL', previousEmail], ['SIDEUP_PASSWORD', previousPassword]]) {
      if (old === undefined) delete process.env[key];
      else process.env[key] = old;
    }
  }
});

test('automatic trigger uses scoped server credential and reports HTTP rejection', async t => {
  const old = process.env.SIDEUP_SYNC_SECRET;
  process.env.SIDEUP_SYNC_SECRET = 'a'.repeat(64);
  let background, request;
  const warn = t.mock.method(console, 'warn', () => {});
  t.mock.method(globalThis,'fetch',async (_url, init) => {
    request = init;
    return response({success:false},401);
  });
  globalThis.EdgeRuntime = { waitUntil(task) { background = task; } };
  try {
    triggerSideUpSyncAsync({supabaseUrl:'https://example.invalid',serviceRoleKey:'privileged',
      orderId:'test-id',trigger:'auto_confirmed',betaOnly:true});
    await background;
    assert.equal(request.headers['X-SideUp-Sync'], 'a'.repeat(64));
    assert.equal(request.headers.Authorization, undefined);
    assert.equal(request.redirect,'error');
    assert.equal(JSON.parse(request.body).betaOnly,true);
    assert.deepEqual(warn.mock.calls[0].arguments,['SideUp trigger HTTP failure',401]);
  } finally {
    delete globalThis.EdgeRuntime;
    if (old === undefined) delete process.env.SIDEUP_SYNC_SECRET;
    else process.env.SIDEUP_SYNC_SECRET = old;
  }
});

test('checkout trigger returns immediately and handles a rejected background request', async t => {
  let background;
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('Mock SideUp network failure'); });
  globalThis.EdgeRuntime = { waitUntil(task) { background = task; } };
  try {
    assert.equal(triggerSideUpSyncAsync({
      supabaseUrl: 'https://checkout.example.invalid', serviceRoleKey: 'mock-service-role',
      orderId: 'test-id', trigger: 'auto_confirmed',
    }), undefined);
    assert.ok(background);
    await assert.doesNotReject(background);
  } finally {
    delete globalThis.EdgeRuntime;
  }
});

test('create 403 captures a safe vendor error, flags the order and stops after one request', async () => {
  const db = mockDb();
  const credentials = env();
  const loginToken = 'mock-403-bearer';
  let sends = 0;
  const result = await syncOrderToSideUp(db, db.order.id, {
    trigger: 'auto_confirmed', envOverrides: credentials,
    fetchImpl: async (url, init) => {
      if (route(url) === '/login') return token(loginToken);
      assert.equal(route(url), '/order/store');
      sends++;
      const payload = JSON.parse(init.body);
      return response({ message: `Order creation disabled for ${payload.name} ${credentials.password} Bearer ${loginToken}`,
        password: credentials.password, access_token: loginToken, phone: payload.phone, address: payload.address }, 403);
    },
  });
  assert.equal(sends, 1);
  assert.equal(db.order.delivery_status, 'sync_failed');
  assert.match(result.error, /SideUp 403: Order creation disabled/);
  const row = db.logs.find(log => log.action === 'create_shipment');
  assert.equal(row.response_status, 403);
  assert.equal(row.content_type, 'application/json');
  assert.ok(row.duration_ms >= 0);
  assert.equal(row.request_payload.phone, '***000');
  assert.equal(row.request_payload.zero_cash_collection, true);
  assert.equal(row.response_body.access_token, '[REDACTED]');
  const exposed = JSON.stringify([db.logs, result]);
  for (const privateValue of [credentials.password, loginToken, 'Test Customer', '01000000000', '123 Test Street']) {
    assert.ok(!exposed.includes(privateValue), 'Private data leaked');
  }
});

test('manual create re-logs in once on 401 and sends the stored phone format', async () => {
  const db = mockDb();
  db.order.shipping_address.phone = '+20 100 000 0000';
  let logins = 0;
  let sends = 0;
  const result = await syncOrderToSideUp(db, db.order.id, {
    trigger: 'retry', envOverrides: env(),
    fetchImpl: async (url, init) => {
      if (route(url) === '/login') return token(`mock-renewed-${++logins}`);
      sends++;
      assert.equal(JSON.parse(init.body).phone, '+20 100 000 0000');
      if (sends === 1) return response({ message: 'Expired' }, 401);
      assert.equal(init.headers.Authorization, 'Bearer mock-renewed-2');
      return response({ data: { id: 88, shipment_code: 'AZK-MOCK', tracking_code: '0042', shipment_status: 'to_be_assigned' } });
    },
  });
  assert.equal(result.success, true);
  assert.equal(logins, 2);
  assert.equal(sends, 2);
  assert.equal(db.order.sideup_shipment_id, '88');
  assert.equal(db.order.sideup_tracking_code, '0042');
});

test('HTML 403 is marked and truncated with encoded credentials removed', async () => {
  const db = mockDb();
  const credentials = { ...env(), password: 'mock&html-password' };
  let sends = 0;
  await syncOrderToSideUp(db, db.order.id, {
    trigger: 'retry', envOverrides: credentials,
    fetchImpl: async (url) => {
      if (route(url) === '/login') return token();
      sends++;
      return new Response(`<html><title>Access denied</title>mock&amp;html-password${'x'.repeat(3000)}`, {
        status: 403, headers: { 'content-type': 'text/html; charset=utf-8' },
      });
    },
  });
  const row = db.logs.find(log => log.action === 'create_shipment');
  assert.equal(sends, 1);
  assert.equal(row.content_type, 'text/html');
  assert.equal(row.response_body.non_json, true);
  assert.equal(row.response_body.excerpt.length, 1024);
  assert.match(row.response_body.excerpt, /Access denied/);
  assert.ok(!row.response_body.excerpt.includes('html-password'));
});

test('a manual retry does not back off and resend on 503', async () => {
  const db = mockDb();
  let sends = 0;
  await syncOrderToSideUp(db, db.order.id, {
    trigger: 'retry', envOverrides: env(),
    fetchImpl: async (url) => {
      if (route(url) === '/login') return token();
      sends++;
      return response({ message: 'Unavailable' }, 503);
    },
  });
  assert.equal(sends, 1);
});

test('diagnostic distinguishes denied login, likely permissions, field validation and non-JSON blocking', async () => {
  for (const [shipment, expected] of [
    [null, /denied login/],
    [{ response_status: 403, response_body: { code: 'agreements_required', missing: ['insurance_plan'] } }, /sends no insurance fields/],
    [{ response_status: 403, response_body: { code: 'agreements_required' } }, /requires account agreements/],
    [{ response_status: 403 }, /Account may not be activated/],
    [{ response_status: 403, response_body: { non_json: true } }, /gateway or CDN block/],
    [{ response_status: 422, field_errors: true }, /field validation errors/],
  ]) {
    const db = mockDb();
    const credentials = env();
    if (shipment) db.logs.push({ action: 'create_shipment', ...shipment });
    const calls = [];
    const diagnostic = await testSideUpConnection(db, async url => {
      const path = route(url);
      calls.push(path);
      if (path === '/login') return shipment ? token() : response({ message: `Denied ${credentials.password}` }, 401);
      return response({ data: { id: 1 } });
    }, credentials);
    assert.deepEqual(calls, shipment ? ['/login', '/city', '/profile'] : ['/login']);
    assert.match(diagnostic.interpretation, expected);
    assert.ok(!JSON.stringify(diagnostic).includes(credentials.password));
    assert.ok(!JSON.stringify(diagnostic).includes('mock-only-token'));
  }
});

test('base URL accepts a bare host and removes optional trailing slashes', () => {
  const base = 'https://portal.beta.eg.sideup.co/api/merchants';
  for (const form of ['portal.beta.eg.sideup.co', `${base}///`, 'https://portal.beta.eg.sideup.co/api/']) {
    assert.equal(readSideUpRuntimeEnv({ baseUrl: form }).baseUrl, base);
  }
  assert.throws(() => readSideUpRuntimeEnv({ baseUrl: 'http://portal.beta.eg.sideup.co' }), /requires an HTTPS/);
});

test('live retry checks the merchant first and never replays a create', async () => {
  const empty = { items: [], last_page: 1, total: 0 };
  for (const [data, status, expectedPosts] of [
    [{ items: [{ shipment_code: 'AZK-MOCK', id: 12, tracking_code: '123' }] }, 200, 0],
    [{ items: [] }, 200, 0],
    [{ ...empty, last_page: 2 }, 200, 0],
    [{ ...empty, total: 1 }, 200, 0],
    [empty, 401, 1], [empty, 503, 1], [empty, 200, 1],
  ]) {
    const db = mockDb();
    db.config.find(x => x.key === 'test_mode').value = 'false';
    db.order.shipping_address.paymentMethod = 'instapay';
    const calls = [];
    const result = await syncOrderToSideUp(db, db.order.id, {
      trigger: 'retry', envOverrides: {...env(), baseUrl: 'https://merchant.example.invalid'},
      fetchImpl: async (url, init) => {
        const path = route(url);
        calls.push(path);
        if (path === '/login') return token();
        if (path === '/order') return response({data});
        assert.deepEqual(Object.keys(JSON.parse(init.body)).sort(),
          ['address','area_id','name','phone','shipment_code','zero_cash_collection']);
        return response({data:{shipment_code:'AZK-MOCK',id:54}}, status);
      },
    });
    assert.deepEqual(calls, ['/login','/order', ...(expectedPosts ? ['/order/store'] : [])]);
    assert.equal(db.order.sideup_shipment_id, data.items.length ? '12' : expectedPosts && status === 200 ? '54' : null);
    if (data.items.length) assert.equal(result.alreadySynced, true);
  }
});

test('Egypt uses production for legacy settings and pauses creates in Test Mode', async () => {
  const previous = process.env.SIDEUP_API_BASE_URL;
  try {
    for (const base of ['', 'portal.beta.eg.sideup.co', 'https://portal.eg.sideup.co/api/merchants/']) {
      process.env.SIDEUP_API_BASE_URL = base;
      assert.equal(readSideUpRuntimeEnv().baseUrl, 'https://portal.eg.sideup.co/api/merchants');
      const db = mockDb();
      let requests = 0;
      const result = await syncOrderToSideUp(db, db.order.id, {
        fetchImpl: async () => { requests++; throw new Error('Unexpected request'); },
      });
      assert.equal(result.code, 'production_requires_live_mode');
      assert.equal(requests, 0);
    }
    process.env.SIDEUP_API_BASE_URL = 'https://merchant.example.invalid';
    assert.throws(() => readSideUpRuntimeEnv(), /Unexpected SideUp/);
  } finally {
    if (previous === undefined) delete process.env.SIDEUP_API_BASE_URL;
    else process.env.SIDEUP_API_BASE_URL = previous;
  }
});

test('live lookup distinguishes complete zero results from denials and contradictory metadata', async () => {
  const check = (body, status = 200) => findMerchantShipment(async () => ({status,body}), 'AZK-MOCK', undefined, 'test-id', true);
  for (const body of [
    {data:{items:[],pagination:{total:0}}},
    {data:{items:[]},meta:{total:'0',last_page:0,current_page:1}},
    {data:{items:[],total:0}},
  ]) assert.equal(await check(body), null);
  const empty = {items:[],total:0,last_page:1};
  for (const body of [
    {data:{...empty,meta:{total:1}}}, {data:{...empty,total:false}},
    {data:empty,links:{next:'page2'}}, {data:empty,success:false},
    {data:{...empty,items:[{shipment_code:'other',id:2}]}},
    {data:{...empty,items:[{shipment_code:'AZK-MOCK'}]}}, {data:{items:[]}},
    {data:{...empty,current_page:2}}, {data:empty,error:'denied'},
  ]) await assert.rejects(check(body), /No creation attempted/);
  await assert.rejects(check({data:empty},403), /HTTP 403.*forbidden/);
  let page = 0;
  const found = await findMerchantShipment(async () => ({ status:200, body:{data:{
    current_page:++page, last_page:2, items:[{id:page,shipment_code:page===1?'OTHER':'AZK-MOCK'}],
  }}}), 'AZK-MOCK', undefined, 'test-id', true);
  assert.equal(found.id,2);
});
