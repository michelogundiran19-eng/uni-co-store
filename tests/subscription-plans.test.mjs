import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const plans = await readFile(new URL('../subscription-plans.js', import.meta.url), 'utf8');
const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');
const styles = await readFile(new URL('../plans.css', import.meta.url), 'utf8');
const index = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const roadmap = await readFile(new URL('../ROADMAP.md', import.meta.url), 'utf8');

test('Google-only account messaging does not imply UNI-CO password login', () => {
  assert.match(index, /Google sign-in is being checked/);
  assert.match(index, /will never ask for your Google password or verification codes/);
  assert.doesNotMatch(index, /Never share your password or verification codes/);
});

test('subscription plans are registered in the production page', () => {
  assert.match(index, /plans\.css/);
  assert.match(index, /subscription-plans\.js/);
  assert.match(plans, /link\.href = '#\/plans'/);
  assert.match(plans, /window\.addEventListener\('hashchange', renderPlans\)/);
});

test('free tier stays free and paid plans cannot charge customers yet', () => {
  assert.match(plans, /<h2>Basic<\/h2>/);
  assert.match(plans, /<strong>Free<\/strong>/);
  assert.match(plans, /data-plan="free"/);
  assert.match(plans, /Premium billing coming soon/);
  assert.match(plans, /Business billing coming soon/);
  assert.match(plans, /disabled aria-disabled="true"/);
  assert.match(plans, /No subscription is being charged today/);
});

test('pricing is clearly described as indicative rather than a live offer', () => {
  assert.match(plans, /Prices are proposed launch prices/);
  assert.match(plans, /Not currently purchasable/);
  assert.match(plans, /Final prices, taxes, billing currency and availability/);
});

test('yearly and monthly price controls update accessible state', () => {
  assert.match(plans, /data-period="monthly"/);
  assert.match(plans, /data-period="yearly"/);
  assert.match(plans, /link\.href = '#\/plans'/);
  assert.match(plans, /plans\[plan\]\[period\]/);
  assert.match(styles, /plans-billing-switch/);
});

test('the business model does not introduce compulsory marketplace commission', () => {
  assert.match(plans, /No compulsory marketplace commission/);
  assert.match(roadmap, /no compulsory.*commission/i);
});

test('partner catalogue products go to the partner checkout, not the UNI-CO cart', () => {
  assert.match(app, /if \(product\.is_external_partner === true\)/);
  assert.match(app, /View at partner store/);
  assert.match(app, /partner_product_url/);
  assert.match(app, /noopener noreferrer/);
  assert.match(app, /Add to UNI-CO cart/);
});
