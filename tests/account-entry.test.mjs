import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../pages.js', import.meta.url), 'utf8');
const start = source.indexOf('  const account = () => {');
const end = source.indexOf('\n  const seller = () => {', start);
const accountRoute = source.slice(start, end);

test('customer account page opens the existing signup and sign-in flows', () => {
  assert.ok(start >= 0 && end > start, 'account route should exist');
  assert.match(accountRoute, /id="accountCreateButton"/);
  assert.match(accountRoute, /id="accountSignInButton"/);
  assert.match(accountRoute, /window\.openUniCoAccount\?\.\('signup'\)/);
  assert.match(accountRoute, /window\.openUniCoAccount\?\.\('login'\)/);
  assert.doesNotMatch(accountRoute, /Customer account centre is not live yet/);
  assert.match(accountRoute, /Order history, saved addresses and live checkout will appear when those marketplace services are released/);
});
