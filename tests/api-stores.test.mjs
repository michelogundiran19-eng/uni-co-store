import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../api/stores.js', import.meta.url), 'utf8');
const { default: handler } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));

function responseMock() {
  return {
    statusCode: 200,
    headers: {},
    body: undefined,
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
  if (originalUrl === undefined) delete process.env.SUPABASE_URL;
  else process.env.SUPABASE_URL = originalUrl;
  if (originalKey === undefined) delete process.env.SUPABASE_ANON_KEY;
  else process.env.SUPABASE_ANON_KEY = originalKey;
});

test('public config is no-store and exposes only the publishable anon key', async () => {
  const res = responseMock();
  await handler({ method: 'GET', query: { config: '1' } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.headers['Cache-Control'], 'no-store');
  assert.deepEqual(res.body, {
    configured: true,
    url: 'https://example.supabase.co',
    anonKey: 'public-anon-test-key'
  });
  assert.equal(Object.keys(res.body).some(key => /service|secret|private/i.test(key)), false);
});

test('store creation rejects missing authentication before network access', async () => {
  let called = false;
  globalThis.fetch = async () => { called = true; throw new Error('must not call fetch'); };
  const res = responseMock();
  await handler({ method: 'POST', headers: {}, body: {} }, res);
  assert.equal(res.statusCode, 401);
  assert.equal(called, false);
});

test('store creation validates required fields before network access', async () => {
  let called = false;
  globalThis.fetch = async () => { called = true; throw new Error('must not call fetch'); };
  const res = responseMock();
  await handler({ method: 'POST', headers: { authorization: 'Bearer user-token' }, body: {
    name: 'A', slug: 'x', countryCode: 'Nigeria', currency: 'Naira'
  } }, res);
  assert.equal(res.statusCode, 400);
  assert.equal(called, false);
});

test('store creation derives ownership from the verified Supabase identity', async () => {
  const calls = [];
  globalThis.fetch = async (url, options = {}) => {
    calls.push({ url: String(url), options });
    if (String(url).endsWith('/auth/v1/user')) {
      return { ok: true, json: async () => ({ id: 'verified-user-id' }) };
    }
    return {
      ok: true,
      json: async () => [{
        id: 'store-id',
        name: 'Example Store',
        slug: 'example-store',
        created_by: 'verified-user-id',
        is_published: false
      }]
    };
  };
  const res = responseMock();
  await handler({ method: 'POST', headers: { authorization: 'Bearer valid-user-token' }, body: {
    name: 'Example Store',
    slug: 'example-store',
    countryCode: 'NG',
    currency: 'NGN',
    created_by: 'attacker-controlled-id',
    is_published: true
  } }, res);
  assert.equal(res.statusCode, 201);
  assert.equal(calls.length, 2);
  const inserted = JSON.parse(calls[1].options.body);
  assert.equal(inserted.created_by, 'verified-user-id');
  assert.equal(inserted.is_published, false);
  assert.equal(inserted.name, 'Example Store');
  assert.equal(calls[1].options.headers.Authorization, 'Bearer valid-user-token');
});

test('public store directory returns only rows provided by the published-store query', async () => {
  let requested;
  globalThis.fetch = async (url, options) => {
    requested = { url: String(url), options };
    return { ok: true, json: async () => [] };
  };
  const res = responseMock();
  await handler({ method: 'GET', query: {} }, res);
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { source: 'supabase', stores: [] });
  const query = new URL(requested.url).searchParams;
  assert.equal(query.get('is_published'), 'eq.true');
  assert.match(requested.options.headers.Authorization, /^Bearer /);
});

test('unsupported methods are rejected', async () => {
  const res = responseMock();
  await handler({ method: 'DELETE', query: {} }, res);
  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.Allow, 'GET, POST');
});
