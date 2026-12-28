import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../api/partner-products.js', import.meta.url), 'utf8');
const { default: handler } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));

function responseMock() {
  return {
    statusCode: 200, headers: {}, body: undefined,
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(value) { this.body = value; return this; }
  };
}

const originalFetch = globalThis.fetch;
const originalFeeds = process.env.UNICO_PARTNER_FEEDS;
const originalHosts = process.env.UNICO_PARTNER_ALLOWED_HOSTS;
test.beforeEach(() => {
  delete process.env.UNICO_PARTNER_FEEDS;
  delete process.env.UNICO_PARTNER_ALLOWED_HOSTS;
});
test.afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalFeeds === undefined) delete process.env.UNICO_PARTNER_FEEDS;
  else process.env.UNICO_PARTNER_FEEDS = originalFeeds;
  if (originalHosts === undefined) delete process.env.UNICO_PARTNER_ALLOWED_HOSTS;
  else process.env.UNICO_PARTNER_ALLOWED_HOSTS = originalHosts;
});

test('partner catalogue rejects non-GET methods without fetching feeds', async () => {
  let called = false;
  globalThis.fetch = async () => { called = true; throw new Error('must not fetch'); };
  const res = responseMock();
  await handler({ method: 'POST' }, res);
  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.Allow, 'GET');
  assert.equal(called, false);
});

test('partner feeds are not fetched unless their host is explicitly allowlisted', async () => {
  process.env.UNICO_PARTNER_FEEDS = JSON.stringify([{ id: 'partner-a', name: 'Partner A', feed_url: 'https://catalog.partner.example/feed.json', currency: 'USD' }]);
  let called = false;
  globalThis.fetch = async () => { called = true; throw new Error('must not fetch'); };
  const res = responseMock();
  await handler({ method: 'GET' }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.configured_partners, 0);
  assert.deepEqual(res.body.products, []);
  assert.equal(called, false);
});

test('allowlisted partner feeds reject redirects and normalize only valid HTTPS listings', async () => {
  process.env.UNICO_PARTNER_ALLOWED_HOSTS = 'partner.example';
  process.env.UNICO_PARTNER_FEEDS = JSON.stringify([{ id: 'partner-a', name: 'Partner A', feed_url: 'https://catalog.partner.example/feed.json', currency: 'USD' }]);
  let request;
  globalThis.fetch = async (url, options) => {
    request = { url: String(url), options };
    return {
      ok: true,
      json: async () => ({ products: [
        { id: 'good', name: 'Valid product', price: 12.5, stock_quantity: 2, image_url: 'https://cdn.partner.example/good.jpg', product_url: 'https://shop.partner.example/good' },
        { id: 'bad', name: 'Unsafe image', price: 9, stock_quantity: 1, image_url: 'http://cdn.partner.example/bad.jpg', product_url: 'https://shop.partner.example/bad' }
      ] })
    };
  };
  const res = responseMock();
  await handler({ method: 'GET' }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.configured_partners, 1);
  assert.equal(res.body.products.length, 1);
  assert.equal(res.body.products[0].id, 'partner:partner-a:good');
  assert.equal(res.body.products[0].is_external_partner, true);
  assert.equal(request.options.redirect, 'error');
});

test('partner feed configuration blocks IP, localhost and embedded-credential URLs', async () => {
  process.env.UNICO_PARTNER_ALLOWED_HOSTS = 'partner.example';
  process.env.UNICO_PARTNER_FEEDS = JSON.stringify([
    { id: 'one', name: 'IP', feed_url: 'https://127.0.0.1/feed' },
    { id: 'two', name: 'Local', feed_url: 'https://localhost/feed' },
    { id: 'four', name: 'Subdomain local', feed_url: 'https://service.localhost/feed' },
    { id: 'three', name: 'Credentials', feed_url: 'https://user:pass@partner.example/feed' }
  ]);
  let called = false;
  globalThis.fetch = async () => { called = true; throw new Error('must not fetch'); };
  const res = responseMock();
  await handler({ method: 'GET' }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.configured_partners, 0);
  assert.equal(called, false);
});


test('partner catalogue rejects oversized declared feed responses', async () => {
  process.env.UNICO_PARTNER_ALLOWED_HOSTS = 'partner.example';
  process.env.UNICO_PARTNER_FEEDS = JSON.stringify([{ id: 'partner-a', name: 'Partner A', feed_url: 'https://catalog.partner.example/feed.json', currency: 'USD' }]);
  globalThis.fetch = async () => ({
    ok: true,
    headers: { get(name) { return name === 'content-length' ? '3000000' : 'application/json'; } },
    json: async () => ({ products: [] })
  });
  const res = responseMock();
  await handler({ method: 'GET' }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.products.length, 0);
  assert.equal(res.body.partners[0].error, 'Feed temporarily unavailable.');
});
