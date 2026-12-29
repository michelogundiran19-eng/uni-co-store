import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../pages.js', import.meta.url), 'utf8');
const start = source.indexOf('  const account = () => {');
const end = source.indexOf('\n\n  const seller = () => {', start);
const accountRoute = source.slice(start, end);

test('customer account page presents Google-only sign-in', () => {
  assert.ok(start >= 0 && end > start, 'account route should exist');
  assert.match(accountRoute, /id="accountGoogleButton"/);
  assert.match(accountRoute, /Continue with Google/);
  assert.match(accountRoute, /Google account sign-in only/);
  assert.match(accountRoute, /window\.openUniCoAccount\?\.\('login'\)/);
  assert.doesNotMatch(accountRoute, /accountCreateButton|accountSignInButton/);
  assert.doesNotMatch(accountRoute, /id="(?:accountEmail|accountPassword|accountCreateButton|accountSignInButton)"/i);
  assert.doesNotMatch(accountRoute, /Facebook login|email sign-in form|magic-link button/i);
  assert.match(accountRoute, /checkout, payment collection, seller payouts and order history are not active yet/i);
});

test('seller login controls use Google only and are guarded until provider enablement', async () => {
  const seller = await readFile(new URL('../seller.js', import.meta.url), 'utf8');
  assert.match(seller, /settings\.external\?\.google===true/);
  assert.match(seller, /startSocialSignIn\('google'/);
  assert.doesNotMatch(seller, /startSocialSignIn\('(facebook|github|apple)'/);
});
