import { createHmac, timingSafeEqual } from 'node:crypto';

export function parseTokenPacks(raw, allowedCurrencies = ['NGN', 'USD']) {
  if (!raw || raw.length > 20000) return [];
  let parsed;
  try { parsed = JSON.parse(raw); } catch { return []; }
  if (!Array.isArray(parsed) || parsed.length > 30) return [];
  const allowed = new Set(allowedCurrencies.filter(code => /^[A-Z]{3}$/.test(code)));
  const seen = new Set();
  const packs = [];
  for (const item of parsed) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const id = String(item.id || '');
    const tokens = Number(item.tokens);
    if (!/^[a-z0-9][a-z0-9_-]{1,39}$/i.test(id) || seen.has(id)) continue;
    if (!Number.isSafeInteger(tokens) || tokens < 1 || tokens > 1000000000) continue;
    const prices = {};
    if (!item.prices_minor || typeof item.prices_minor !== 'object' || Array.isArray(item.prices_minor)) continue;
    for (const [currency, amount] of Object.entries(item.prices_minor)) {
      if (!allowed.has(currency)) continue;
      const minor = Number(amount);
      if (Number.isSafeInteger(minor) && minor > 0 && minor <= 100000000000) prices[currency] = minor;
    }
    if (!Object.keys(prices).length) continue;
    seen.add(id);
    packs.push({ id, tokens, prices_minor: prices });
  }
  return packs;
}

function safeHexEqual(expectedHex, providedHex) {
  if (!/^[a-f0-9]{128}$/i.test(expectedHex) || !/^[a-f0-9]{128}$/i.test(providedHex)) return false;
  const expected = Buffer.from(expectedHex, 'hex');
  const provided = Buffer.from(providedHex, 'hex');
  return expected.length === provided.length && timingSafeEqual(expected, provided);
}

export function verifyPaystackSignature(rawBody, headers, webhookSecret, secretKey, nowMs = Date.now()) {
  const newSignature = headers?.['paystack-signature'] || headers?.['Paystack-Signature'];
  if (typeof newSignature === 'string' && webhookSecret) {
    const parts = newSignature.split(',').map(part => part.trim());
    const timestampPart = parts.find(part => part.startsWith('t='));
    const timestamp = timestampPart ? Number(timestampPart.slice(2)) : NaN;
    const signatures = parts.filter(part => part.startsWith('v1=')).map(part => part.slice(3).split(':').at(-1));
    if (!Number.isFinite(timestamp) || Math.abs(Math.floor(nowMs / 1000) - timestamp) > 300) return false;
    const expected = createHmac('sha512', webhookSecret).update(String(timestamp) + '.' ).update(rawBody).digest('hex');
    return signatures.some(signature => safeHexEqual(expected, signature));
  }

  const legacySignature = headers?.['x-paystack-signature'] || headers?.['X-Paystack-Signature'];
  if (typeof legacySignature === 'string' && secretKey) {
    const expected = createHmac('sha512', secretKey).update(rawBody).digest('hex');
    return safeHexEqual(expected, legacySignature);
  }
  return false;
}

export async function readRawBody(req, limit = 1024 * 1024) {
  if (Buffer.isBuffer(req.body)) {
    if (req.body.length > limit) throw new Error('Request body is too large');
    return req.body;
  }
  if (typeof req.body === 'string') {
    const body = Buffer.from(req.body);
    if (body.length > limit) throw new Error('Request body is too large');
    return body;
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    const part = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += part.length;
    if (size > limit) throw new Error('Request body is too large');
    chunks.push(part);
  }
  return Buffer.concat(chunks);
}
