import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const helperText = await readFile(new URL('../lib/token-payments.js', import.meta.url), 'utf8');
const helper = await import('data:text/javascript;base64,' + Buffer.from(helperText).toString('base64'));

test('token pack config accepts only unique, positive, allowlisted prices', () => {
  const packs = helper.parseTokenPacks(JSON.stringify([
    { id: 'starter', tokens: 100, prices_minor: { NGN: 250000, USD: 1000, EUR: 500 } },
    { id: 'starter', tokens: 999, prices_minor: { NGN: 1 } },
    { id: 'bad', tokens: 0, prices_minor: { NGN: 100 } },
    { id: 'no-price', tokens: 10, prices_minor: { EUR: 100 } }
  ]), ['NGN', 'USD']);
  assert.deepEqual(packs, [{ id: 'starter', tokens: 100, prices_minor: { NGN: 250000, USD: 1000 } }]);
});

test('new Paystack webhook signature checks timestamp and raw body', () => {
  const secret = 'whsec_unit_test_secret';
  const body = Buffer.from('{"event":"charge.success","data":{"reference":"UCO-example"}}');
  const timestamp = Math.floor(Date.now() / 1000);
  const digest = createHmac('sha512', secret).update(String(timestamp) + '.').update(body).digest('hex');
  const headers = { 'paystack-signature': 't=' + timestamp + ',v1=whk_test:' + digest };
  assert.equal(helper.verifyPaystackSignature(body, headers, secret, ''), true);
  assert.equal(helper.verifyPaystackSignature(Buffer.from(body.toString() + ' '), headers, secret, ''), false);
  assert.equal(helper.verifyPaystackSignature(body, { 'paystack-signature': 't=' + (timestamp - 600) + ',v1=whk_test:' + digest }, secret, ''), false);
});

test('legacy X-Paystack-Signature is accepted only with the API secret', () => {
  const secret = 'sk_test_unit_secret';
  const body = Buffer.from('{"event":"charge.success"}');
  const digest = createHmac('sha512', secret).update(body).digest('hex');
  assert.equal(helper.verifyPaystackSignature(body, { 'x-paystack-signature': digest }, '', secret), true);
  assert.equal(helper.verifyPaystackSignature(body, { 'x-paystack-signature': '0'.repeat(128) }, '', secret), false);
});

test('payment handlers are multiplexed into the existing stores function to fit the free deployment limit', async () => {
  const stores = await readFile(new URL('../api/stores.js', import.meta.url), 'utf8');
  const routes = await readFile(new URL('../lib/token-payment-routes.js', import.meta.url), 'utf8');
  assert.match(stores, /action === 'token-checkout'/);
  assert.match(stores, /action === 'paystack-webhook'/);
  assert.match(stores, /bodyParser: false/);
  assert.match(routes, /UNICO_TOKEN_PAYMENTS_ENABLED !== 'true'/);
  assert.match(routes, /UNICO_TOKEN_PACKS_JSON/);
  assert.match(routes, /\/auth\/v1\/user/);
  assert.match(routes, /\/transaction\/verify\//);
  assert.match(routes, /credit_unico_tokens_from_verified_payment/);
  assert.doesNotMatch(routes, /body\.amount|body\.tokens/);
  assert.match(routes, /PAYSTACK_ALLOWED_CURRENCIES/);
});
