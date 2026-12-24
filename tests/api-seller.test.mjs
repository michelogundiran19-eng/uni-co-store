import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

async function load(path) {
  const source = await readFile(new URL(path, import.meta.url), 'utf8');
  return (await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'))).default;
}
const createProduct = await load('../api/create-product.js');
const publishStore = await load('../api/publish-store.js');

function responseMock() {
  return {
    statusCode: 200, headers: {}, body: undefined,
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(value) { this.body = value; return this; }
  };
}
const originalFetch = globalThis.fetch;
const originalUrl = process.env.SUPABASE_URL;
const originalKey = process.env.SUPABASE_ANON_KEY;
test.beforeEach(() => {
  process.env.SUPABASE_URL = 'https://example.supabase.co';
  process.env.SUPABASE_ANON_KEY = 'public-anon-test-key';
});
test.afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalUrl === undefined) delete process.env.SUPABASE_URL; else process.env.SUPABASE_URL = originalUrl;
  if (originalKey === undefined) delete process.env.SUPABASE_ANON_KEY; else process.env.SUPABASE_ANON_KEY = originalKey;
});

test('product creation rejects unauthenticated requests', async () => {
  let called = false;
  globalThis.fetch = async () => { called = true; throw new Error('must not call fetch'); };
  const res = responseMock();
  await createProduct({ method: 'POST', headers: {}, body: {} }, res);
  assert.equal(res.statusCode, 401);
  assert.equal(called, false);
});

test('product creation validates payload before querying Supabase', async () => {
  let called = false;
  globalThis.fetch = async () => { called = true; throw new Error('must not call fetch'); };
  const res = responseMock();
  await createProduct({ method: 'POST', headers: { authorization: 'Bearer token' }, body: {
    storeId: 'store-id', name: 'X', description: '', price: -1, stock: -2,
    currency: 'N', condition: 'unknown', images: []
  } }, res);
  assert.equal(res.statusCode, 400);
  assert.equal(called, false);
});

test('product creation binds creator to the verified Supabase user', async () => {
  const calls = [];
  globalThis.fetch = async (url, options = {}) => {
    calls.push({ url: String(url), options });
    if (String(url).endsWith('/auth/v1/user')) return { ok: true, json: async () => ({ id: 'verified-seller-id' }) };
    return { ok: true, json: async () => [{ id: 'product-id', created_by: 'verified-seller-id' }] };
  };
  const res = responseMock();
  await createProduct({ method: 'POST', headers: { authorization: 'Bearer seller-token' }, body: {
    storeId: 'seller-store-id', name: 'A real item', description: 'Description',
    category: 'Books', condition: 'new', price: 12.5, currency: 'NGN',
    stock: 4, images: ['https://images.example/item.jpg'], createdBy: 'attacker-id'
  } }, res);
  assert.equal(res.statusCode, 201);
  assert.equal(calls.length, 2);
  const inserted = JSON.parse(calls[1].options.body);
  assert.equal(inserted.created_by, 'verified-seller-id');
  assert.equal(inserted.seller_store_id, 'seller-store-id');
  assert.equal(inserted.status, 'active');
  assert.equal(calls[1].options.headers.Authorization, 'Bearer seller-token');
});

test('store publishing rejects unauthenticated requests', async () => {
  let called = false;
  globalThis.fetch = async () => { called = true; throw new Error('must not call fetch'); };
  const res = responseMock();
  await publishStore({ method: 'POST', headers: {}, body: { storeId: 'store-id' } }, res);
  assert.equal(res.statusCode, 401);
  assert.equal(called, false);
});

test('store publishing asks Supabase RLS to authorize the signed-in seller', async () => {
  let call;
  globalThis.fetch = async (url, options = {}) => {
    call = { url: String(url), options };
    return { ok: true, json: async () => [{ id: 'store-id', is_published: true }] };
  };
  const res = responseMock();
  await publishStore({ method: 'POST', headers: { authorization: 'Bearer seller-token' }, body: { storeId: 'store-id' } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(call.options.method, 'PATCH');
  assert.equal(call.options.headers.Authorization, 'Bearer seller-token');
  assert.deepEqual(JSON.parse(call.options.body), { is_published: true });
});
