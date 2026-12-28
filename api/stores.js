import { handleTokenCheckout, handlePaystackWebhook } from '../lib/token-payment-routes.js';

export const config = { api: { bodyParser: false } };

// Public store directory and the shared payment multiplexer. Reusing this
// existing Vercel function keeps the Hobby deployment under its 12-function cap.
export default async function handler(req, res) {
  const action = String(req.query?.action || '');
  if (req.method === 'POST' && action === 'token-checkout') {
    return handleTokenCheckout(req, res);
  }
  if (req.method === 'POST' && action === 'paystack-webhook') {
    return handlePaystackWebhook(req, res);
  }

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const base = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
  const key = process.env.SUPABASE_ANON_KEY;
  if (req.query?.config === '1') {
    res.setHeader('Cache-Control', 'no-store');
    if (!base || !key) return res.status(503).json({ configured: false, error: 'Supabase connection is not configured.' });
    return res.status(200).json({ configured: true, url: base, anonKey: key });
  }
  res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=60');
  if (!base || !key) return res.status(503).json({ error: 'Store directory is not connected to Supabase yet.' });
  try {
    const stores = [];
    const pageSize = 1000;
    for (let offset = 0; ; offset += pageSize) {
      const url = new URL(base + '/rest/v1/stores');
      url.search = new URLSearchParams({
        select: 'id,name,slug,description,logo_url,country_code,default_currency,created_at',
        is_published: 'eq.true',
        order: 'name.asc,id.asc'
      }).toString();
      const response = await fetch(url, {
        headers: {
          apikey: key,
          Authorization: 'Bearer ' + key,
          'Range-Unit': 'items',
          Range: offset + '-' + (offset + pageSize - 1)
        }
      });
      if (!response.ok) throw new Error('Store directory query failed');
      const page = await response.json();
      if (!Array.isArray(page)) throw new Error('Store directory returned an invalid response');
      stores.push(...page);
      if (page.length < pageSize) break;
    }
    return res.status(200).json({ source: 'supabase', stores });
  } catch (error) {
    console.error('Store directory API:', error);
    return res.status(502).json({ error: 'Could not load published stores.' });
  }
}
