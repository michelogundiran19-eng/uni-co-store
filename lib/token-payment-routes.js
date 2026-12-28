import { randomUUID } from 'node:crypto';
import { parseTokenPacks, readRawBody, verifyPaystackSignature } from './token-payments.js';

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

export async function handleTokenCheckout(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (process.env.UNICO_TOKEN_PAYMENTS_ENABLED !== 'true') {
    return respond(res, 503, { error: 'Token purchases are not enabled yet.' });
  }

  const base = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const paystackSecret = process.env.PAYSTACK_SECRET_KEY;
  const webhookSecret = process.env.PAYSTACK_WEBHOOK_SECRET;
  const siteUrl = process.env.UNICO_PUBLIC_URL || 'https://uni-co-store.vercel.app';
  const configuredCurrencies = String(process.env.PAYSTACK_ALLOWED_CURRENCIES || '')
    .split(',').map(v => v.trim().toUpperCase());
  const currencies = configuredCurrencies.filter(v => ['NGN', 'USD'].includes(v));
  if (!base || !anonKey || !serviceKey || !paystackSecret?.startsWith('sk_') || !webhookSecret) {
    return respond(res, 503, { error: 'Secure token payments are not configured.' });
  }
  if (!currencies.length) {
    return respond(res, 503, { error: 'No payment currencies have been approved and enabled for this merchant account.' });
  }

  const token = String(req.headers?.authorization || '').replace(/^Bearer\s+/i, '').trim();
  if (!token || token === anonKey) return respond(res, 401, { error: 'Sign in to continue.' });

  let body;
  try {
    const raw = await readRawBody(req, 8192);
    body = JSON.parse(raw.toString('utf8'));
  } catch {
    return respond(res, 400, { error: 'Enter valid token purchase details.' });
  }

  try {
    const authResponse = await fetch(base.replace(/\/$/, '') + '/auth/v1/user', {
      headers: { apikey: anonKey, Authorization: 'Bearer ' + token },
      cache: 'no-store'
    });
    if (!authResponse.ok) return respond(res, 401, { error: 'Your session has expired. Sign in again.' });
    const user = await authResponse.json();
    if (!user?.id || !user?.email) return respond(res, 401, { error: 'A verified account email is required.' });

    const packId = String(body?.pack_id || '');
    const currency = String(body?.currency || '').trim().toUpperCase();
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

export async function handlePaystackWebhook(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  let rawBody;
  try { rawBody = await readRawBody(req); }
  catch { return respond(res, 400, { error: 'Invalid webhook body.' }); }
  if (!rawBody.length) return respond(res, 400, { error: 'Invalid webhook body.' });

  const webhookSecret = process.env.PAYSTACK_WEBHOOK_SECRET;
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!verifyPaystackSignature(rawBody, req.headers || {}, webhookSecret, secretKey)) {
    return respond(res, 401, { error: 'Invalid payment signature.' });
  }

  let event;
  try { event = JSON.parse(rawBody.toString('utf8')); }
  catch { return respond(res, 400, { error: 'Invalid webhook event.' }); }

  if (event?.event !== 'charge.success') return respond(res, 200, { received: true });
  const reference = String(event?.data?.reference || '');
  if (!/^UCO-[0-9a-f-]{36}$/i.test(reference)) return respond(res, 200, { received: true });

  const base = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !serviceKey || !secretKey) return respond(res, 503, { error: 'Payment settlement is not configured.' });

  try {
    const verificationResponse = await fetch('https://api.paystack.co/transaction/verify/' + encodeURIComponent(reference), {
      headers: { Authorization: 'Bearer ' + secretKey, Accept: 'application/json' },
      cache: 'no-store'
    });
    const verification = await verificationResponse.json().catch(() => ({}));
    if (!verificationResponse.ok || verification.status !== true || verification.data?.status !== 'success') {
      return respond(res, 200, { received: true, settled: false });
    }

    const attemptResponse = await supabaseRequest(base, serviceKey, '/rest/v1/token_payment_attempts?reference=eq.' + encodeURIComponent(reference) + '&select=reference,token_amount,amount_minor,currency,status,provider', {
      headers: { Accept: 'application/vnd.pgrst.object+json' }
    });
    if (!attemptResponse.ok) {
      console.error('Verified token payment has no readable payment attempt:', attemptResponse.status);
      return respond(res, 200, { received: true, settled: false });
    }
    const attempt = await attemptResponse.json();
    const paid = verification.data;
    if (attempt.provider !== 'paystack' || attempt.status !== 'pending'
      || Number(paid.amount) !== Number(attempt.amount_minor)
      || String(paid.currency || '').toUpperCase() !== String(attempt.currency).trim().toUpperCase()
      || String(paid.reference) !== reference) {
      return respond(res, 200, { received: true, settled: false });
    }

    const creditResponse = await supabaseRequest(base, serviceKey, '/rest/v1/rpc/credit_unico_tokens_from_verified_payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        p_reference: reference,
        p_provider: 'paystack',
        p_provider_transaction_id: String(paid.id)
      })
    });
    if (!creditResponse.ok) {
      console.error('Verified token payment was not credited:', creditResponse.status);
      return respond(res, 500, { received: true, settled: false });
    }
    return respond(res, 200, { received: true, settled: true });
  } catch (error) {
    console.error('Paystack webhook processing failed:', error?.name || 'unknown');
    return respond(res, 500, { received: true, settled: false });
  }
}
