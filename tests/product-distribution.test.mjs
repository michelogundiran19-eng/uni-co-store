import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

async function load(path) {
  const source = await readFile(new URL(path, import.meta.url), 'utf8');
  return (await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'))).default;
}
const shareProduct = await load('../api/share-product.js');
const reviewShare = await load('../api/review-share.js');
const shareRequests = await load('../api/share-requests.js');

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

test('product distribution rejects unsupported methods and unauthenticated callers', async () => {
  let called = false;
  globalThis.fetch = async () => { called = true; throw new Error('must not fetch'); };
  const methodRes = responseMock();
  await shareProduct({ method: 'GET', headers: {}, body: {} }, methodRes);
  assert.equal(methodRes.statusCode, 405);
  assert.equal(methodRes.headers.Allow, 'POST');
  const authRes = responseMock();
  await shareProduct({ method: 'POST', headers: {}, body: {} }, authRes);
  assert.equal(authRes.statusCode, 401);
  assert.equal(called, false);
});

test('product distribution validates destination stores before contacting Supabase', async () => {
  let called = false;
  globalThis.fetch = async () => { called = true; throw new Error('must not fetch'); };
  for (const body of [
    { productId: 'product-id', storeIds: [] },
    { productId: 'product-id', storeIds: ['store-a', 'store-a'] },
    { productId: 'product-id', storeIds: ['store-a', 7] },
    { productId: 4, storeIds: ['store-a'] }
  ]) {
    const res = responseMock();
    await shareProduct({ method: 'POST', headers: { authorization: 'Bearer seller-token' }, body }, res);
    assert.equal(res.statusCode, 400);
  }
  assert.equal(called, false);
});

test('product distribution validates the seller session then forwards the RLS JWT to the atomic RPC', async () => {
  const calls = [];
  globalThis.fetch = async (url, options = {}) => {
    calls.push({ url: String(url), options });
    if (String(url).endsWith('/auth/v1/user')) return { ok: true, json: async () => ({ id: 'verified-seller-id' }) };
    return { ok: true, json: async () => [{ request_id: 'request-1', status: 'pending' }] };
  };
  const res = responseMock();
  await shareProduct({ method: 'POST', headers: { authorization: 'Bearer seller-session' }, body: {
    productId: 'product-id', storeIds: ['store-a', 'store-b']
  } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(calls.length, 2);
  assert.equal(calls[1].url, 'https://example.supabase.co/rest/v1/rpc/request_product_distribution');
  assert.equal(calls[1].options.headers.Authorization, 'Bearer seller-session');
  assert.deepEqual(JSON.parse(calls[1].options.body), { target_product_id: 'product-id', target_store_ids: ['store-a', 'store-b'] });
  assert.equal(res.body.success, true);
  assert.match(res.body.message, /must approve/i);
});

test('product distribution stops when Supabase rejects the seller token', async () => {
  const calls = [];
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    return { ok: false, json: async () => ({ message: 'invalid token' }) };
  };
  const res = responseMock();
  await shareProduct({ method: 'POST', headers: { authorization: 'Bearer invalid-session' }, body: {
    productId: 'product-id', storeIds: ['store-a']
  } }, res);
  assert.equal(res.statusCode, 401);
  assert.equal(calls.length, 1);
  assert.match(calls[0], /auth\/v1\/user$/);
});

test('destination review only accepts an authenticated-shaped decision and delegates authorization to RLS RPC', async () => {
  let request;
  globalThis.fetch = async (url, options = {}) => {
    request = { url: String(url), options };
    return { ok: true, json: async () => true };
  };
  const res = responseMock();
  await reviewShare({ method: 'POST', headers: { authorization: 'Bearer destination-session' }, body: { requestId: 'request-id', approve: true } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(request.url, 'https://example.supabase.co/rest/v1/rpc/review_product_share_request');
  assert.equal(request.options.headers.Authorization, 'Bearer destination-session');
  assert.deepEqual(JSON.parse(request.options.body), { target_request_id: 'request-id', approve: true });
});

test('destination review rejects missing authentication and malformed decisions', async () => {
  let called = false;
  globalThis.fetch = async () => { called = true; throw new Error('must not fetch'); };
  const missing = responseMock();
  await reviewShare({ method: 'POST', headers: {}, body: { requestId: 'request-id', approve: true } }, missing);
  assert.equal(missing.statusCode, 401);
  const invalid = responseMock();
  await reviewShare({ method: 'POST', headers: { authorization: 'Bearer seller-session' }, body: { requestId: 'request-id', approve: 'yes' } }, invalid);
  assert.equal(invalid.statusCode, 400);
  assert.equal(called, false);
});

test('incoming share requests require authentication and use the caller JWT for row-level security', async () => {
  let request;
  globalThis.fetch = async (url, options = {}) => {
    request = { url: String(url), options };
    return { ok: true, json: async () => [{ id: 'request-1', status: 'pending' }] };
  };
  const res = responseMock();
  await shareRequests({ method: 'GET', headers: { authorization: 'Bearer destination-session' } }, res);
  assert.equal(res.statusCode, 200);
  assert.match(request.url, /product_share_requests/);
  assert.equal(request.options.headers.Authorization, 'Bearer destination-session');
  assert.deepEqual(res.body.requests, [{ id: 'request-1', status: 'pending' }]);
});
