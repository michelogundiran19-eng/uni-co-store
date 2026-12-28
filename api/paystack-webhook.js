import { readRawBody, verifyPaystackSignature } from '../lib/token-payments.js';

export const config = { api: { bodyParser: false } };

function respond(res, status, data) {
  return res.status(status).json(data);
}

async function rest(base, serviceKey, path, options = {}) {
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

  const rawBody = await readRawBody(req).catch(() => null);
  if (!rawBody) return respond(res, 400, { error: 'Invalid webhook body.' });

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

    const attemptResponse = await rest(base, serviceKey, '/rest/v1/token_payment_attempts?reference=eq.' + encodeURIComponent(reference) + '&select=reference,token_amount,amount_minor,currency,status,provider', {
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

    const creditResponse = await rest(base, serviceKey, '/rest/v1/rpc/credit_unico_tokens_from_verified_payment', {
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
