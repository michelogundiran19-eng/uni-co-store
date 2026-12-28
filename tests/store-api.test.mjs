import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../api/create-store.js', import.meta.url), 'utf8');
const handler = (await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'))).default;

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
const envKeys = ['SUPABASE_URL', 'SUPABASE_ANON_KEY'];
const originalEnv = Object.fromEntries(envKeys.map(key => [key, process.env[key]]));

test.beforeEach(() => {
  process.env.SUPABASE_URL = 'https://example-project.supabase.co';
  process.env.SUPABASE_ANON_KEY = 'test-publishable-key';
});
test.afterEach(() => {
  globalThis.fetch = originalFetch;
  for (const key of envKeys) {
    if (originalEnv[key] === undefined) delete process.env[key];
    else process.env[key] = originalEnv[key];
  }
});

test('store creation rejects unauthenticated requests before network access', async () => {
  let called = false;
  globalThis.fetch = async () => { called = true; throw new Error('unexpected request'); };
  const res = responseMock();
  await handler({ method: 'POST', headers: {}, body: {} }, res);
  assert.equal(res.statusCode, 401);
  assert.equal(called, false);
});

test('store creation validates and normalizes details before network access', async () => {
  let called = false;
  globalThis.fetch = async () => { called = true; throw new Error('unexpected request'); };
  const res = responseMock();
  await handler({
    method: 'POST',
    headers: { authorization: 'Bearer user-session-token' },
    body: { name: 'A', slug: 'a', description: 'Store', countryCode: 'NG', currency: 'NGN' }
  }, res);
  assert.equal(res.statusCode, 400);
  assert.equal(called, false);
});

test('store creation derives owner from verified identity and leaves new store private', async () => {
  const requests = [];
  globalThis.fetch = async (url, options = {}) => {
    requests.push({ url: String(url), options });
    if (String(url).endsWith('/auth/v1/user')) {
      return { ok: true, status: 200, json: async () => ({ id: 'verified-user-id' }) };
    }
    return {
      ok: true,
      status: 201,
      json: async () => [{ id: 'store-123', slug: 'my-first-store', created_by: 'verified-user-id', is_published: false }]
    };
  };
  const res = responseMock();
  await handler({
    method: 'POST',
    headers: { authorization: 'Bearer user-session-token' },
    body: {
      name: 'My First Store',
      slug: ' My First Store ',
      description: 'A short description',
      countryCode: 'ng',
      currency: 'ngn',
      created_by: 'attacker-controlled-user'
    }
  }, res);
  assert.equal(res.statusCode, 201);
  assert.equal(res.body.store.id, 'store-123');
  assert.equal(requests.length, 2);
  const payload = JSON.parse(requests[1].options.body);
  assert.equal(payload.slug, 'my-first-store');
  assert.equal(payload.created_by, 'verified-user-id');
  assert.equal(payload.is_published, false);
  assert.equal(requests[1].options.headers.Authorization, 'Bearer user-session-token');
});

test('store creation reports a duplicate slug clearly', async () => {
  globalThis.fetch = async url => {
    if (String(url).endsWith('/auth/v1/user')) {
      return { ok: true, status: 200, json: async () => ({ id: 'verified-user-id' }) };
    }
    return {
      ok: false,
      status: 409,
      json: async () => ({ code: '23505', message: 'duplicate key value violates unique constraint' })
    };
  };
  const res = responseMock();
  await handler({
    method: 'POST',
    headers: { authorization: 'Bearer user-session-token' },
    body: { name: 'My Store', slug: 'my-store', description: '', countryCode: 'NG', currency: 'NGN' }
  }, res);
  assert.equal(res.statusCode, 409);
  assert.match(res.body.error, /already taken/i);
});

test('store creation rejects unexpected methods', async () => {
  const res = responseMock();
  await handler({ method: 'GET', headers: {}, body: {} }, res);
  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.Allow, 'POST');
});


test('seller workspace uses the dedicated create-store route', async () => {
  const sellerSource = await readFile(new URL('../seller.js', import.meta.url), 'utf8');
  assert.match(sellerSource, /api\(['"]\/api\/create-store['"],\s*\{\s*method:\s*['"]POST['"]/);
  assert.doesNotMatch(sellerSource, /api\(['"]\/api\/stores['"],\s*\{\s*method:\s*['"]POST['"]/);
});
