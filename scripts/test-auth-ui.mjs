import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const html = readFileSync('index.html', 'utf8');
const seller = readFileSync('seller.js', 'utf8');

assert.match(html, /id="sellerAuthForm"/, 'seller sign-in form must exist');
assert.match(html, /id="sellerEmail"[^>]*type="email"/, 'sign-in must collect an email address');
assert.doesNotMatch(html, /type=["']password["']/i, 'password fields must not be present in passwordless auth');
assert.doesNotMatch(html, /sellerResendConfirmation|Resend confirmation email/i, 'obsolete confirmation resend control must not return');
assert.match(seller, /\/auth\/v1\/otp/, 'email sign-in must use Supabase OTP/magic-link endpoint');
assert.match(seller, /create_user:\s*mode\s*===\s*['"]signup['"]/, 'signup and sign-in must be distinguished');
assert.match(seller, /grant_type=refresh_token/, 'session refresh must be supported');
assert.match(seller, /\/auth\/v1\/logout/, 'sign-out must revoke the auth session');
assert.ok(seller.includes("otpUrl.searchParams.set('redirect_to',SITE_URL)"), 'email-link callback must use Supabase GoTrue redirect_to query parameter');


assert.match(seller, /Google.*Apple.*Facebook/s, 'common social providers must be listed for setup');
assert.match(seller, /button\.disabled=true/, 'unconfigured social providers must never appear clickable');
assert.match(seller, /setup required/, 'unconfigured providers must be clearly labelled');

console.log('PASS passwordless email and social-provider setup UI checks');
