import { randomUUID } from 'node:crypto';
import { parseTokenPacks } from '../lib/token-payments.js';

function respond(res, status, data) {
  return res.status(status).json(data);
}

async function supabaseRequest(base, serviceKey, path, options = {}) {
  return fetch(base.replace(/\/$/, '') + path, {
    ...options,
    headers: {
      apikey: serviceKey,
      Authorization: 'Bearer ' + serviceKey,
      Accept: 'application/json',
      ...(options.headers || {})
    }
  });
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return respond(res, 405, { error: 'Method not allowed' });
  }

  if (process.env.UNICO_TOKEN_PAYMENTS_ENABLED !== 'true') {
    return respond(res, 503, { error: 'Token purchases are not enabled yet.' });
  }

  const base = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const paystackSecret = process.env.PAYSTACK_SECRET_KEY;
  const siteUrl = process.env.UNICO_PUBLIC_URL || 'https://uni-co-store.vercel.app';
  const currencies = String(process.env.PAYSTACK_ALLOWED_CURRENCIES || 'NGN,USD')
    .split(',').map(v => v.trim().toUpperCase()).filter(v => /^[A-Z]{3}$/.test(v));
  if (!base || !anonKey || !serviceKey || !paystackSecret || !paystackSecret.startsWith('sk_')) {
    return respond(res, 503, { error: 'Secure token payments are not configured.' });
  }

  const token = String(req.headers?.authorization || '').replace(/^Bearer\s+/i, '').trim();
  if (!token || token === anonKey) return respond(res, 401, { error: 'Sign in to continue.' });

  try {
    const authResponse = await fetch(base.replace(/\/$/, '') + '/auth/v1/user', {
      headers: { apikey: anonKey, Authorization: 'Bearer ' + token },
      cache: 'no-store'
    });
    if (!authResponse.ok) return respond(res, 401, { error: 'Your session has expired. Sign in again.' });
    const user = await authResponse.json();
    if (!user?.id || !user?.email) return respond(res, 401, { error: 'A verified account email is required.' });

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const packId = String(body.pack_id || '');
    const currency = String(body.currency || '').trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(currency) || !currencies.includes(currency)) {
      return respond(res, 400, { error: 'That payment currency is not enabled for this merchant account.' });
    }
    const packs = parseTokenPacks(process.env.UNICO_TOKEN_PACKS_JSON, currencies);
    const pack = packs.find(item => item.id === packId);
    if (!pack || !pack.prices_minor[currency]) return respond(res, 400, { error: 'That token pack is not available in the selected currency.' });

    const site = new URL(siteUrl);
    if (site.protocol !== 'https:') return respond(res, 503, { error: 'The secure public site URL is not configured.' });
    const reference = 'UCO-' + randomUUID();
    const amountMinor = pack.prices_minor[currency];

    const attemptResponse = await supabaseRequest(base, serviceKey, '/rest/v1/token_payment_attempts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({
        user_id: user.id,
        provider: 'paystack',
        reference,
        token_pack_id: pack.id,
        token_amount: pack.tokens,
        amount_minor: amountMinor,
        currency,
        status: 'pending'
      })
    });
    if (!attemptResponse.ok) {
      console.error('Token payment attempt could not be stored:', attemptResponse.status);
      return respond(res, 502, { error: 'Could not prepare the token purchase. Please try again.' });
    }

    const initResponse = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + paystackSecret, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: user.email,
        amount: String(amountMinor),
        currency,
        reference,
        callback_url: site.origin + '/?token_payment=return',
        metadata: {
          purchase_type: 'unico_token_pack',
          token_pack_id: pack.id,
          token_amount: pack.tokens
        }
      })
    });
    const initData = await initResponse.json().catch(() => ({}));
    if (!initResponse.ok || initData.status !== true || !initData.data?.authorization_url) {
      await supabaseRequest(base, serviceKey, '/rest/v1/token_payment_attempts?reference=eq.' + encodeURIComponent(reference), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify({ status: 'failed', updated_at: new Date().toISOString() })
      }).catch(() => {});
      return respond(res, 502, { error: 'The payment provider could not start checkout. No tokens were added.' });
    }

    return respond(res, 200, {
      authorization_url: initData.data.authorization_url,
      reference,
      tokens: pack.tokens,
      currency,
      amount_minor: amountMinor,
      status: 'pending'
    });
  } catch (error) {
    console.error('Token checkout initialization failed:', error?.name || 'unknown');
    return respond(res, 502, { error: 'Could not start token checkout. Please try again.' });
  }
}
