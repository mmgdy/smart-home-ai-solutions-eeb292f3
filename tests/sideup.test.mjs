import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMerchantClient, syncOrderToSideUp, triggerSideUpSyncAsync } from '../supabase/functions/_shared/sideup.ts';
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
    id: 'test-id', status: 'paid', total: 650, sideup_shipment_id: null,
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
          throw new Error(`Unexpected table ${table}`);
        },
        then(resolve) {
          if (changes) {
            Object.assign(order, changes);
            return resolve({ data: [{ id: order.id }], error: null });
          }
          return resolve({ data: table === 'site_info' ? config : [], error: null });
        },
      };
      return query;
    },
  };
  return db;
}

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
          ['address', 'area_id', 'item_description', 'name', 'order_notes', 'phone', 'shipment_code', 'zero_cash_collection']);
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
