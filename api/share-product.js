// Authenticated, atomic product distribution to stores the seller manages.
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const base = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
  const key = process.env.SUPABASE_ANON_KEY;
  const authorization = req.headers.authorization || '';
  const token = authorization.replace(/^Bearer\s+/i, '').trim();
  if (!base || !key) return res.status(503).json({ error: 'Supabase is not connected yet.' });
  if (!token || token === key) return res.status(401).json({ error: 'Sign in to the original seller account before publishing.' });

  const { productId, storeIds } = req.body || {};
  if (typeof productId !== 'string' || !Array.isArray(storeIds) || storeIds.length < 1 || storeIds.length > 100 ||
      storeIds.some(id => typeof id !== 'string') || new Set(storeIds).size !== storeIds.length) {
    return res.status(400).json({ error: 'Provide one product and between 1 and 100 distinct destination stores.' });
  }

  const headers = { apikey: key, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };
  try {
    // Validate the caller's access token with Supabase Auth before invoking the RLS-protected RPC.
    const identity = await fetch(base + '/auth/v1/user', { headers: { apikey: key, Authorization: 'Bearer ' + token } });
    if (!identity.ok) return res.status(401).json({ error: 'Your sign-in session is invalid or expired. Sign in again.' });

    const response = await fetch(base + '/rest/v1/rpc/request_product_distribution', {
      method: 'POST',
      headers,
      body: JSON.stringify({ target_product_id: productId, target_store_ids: storeIds })
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error('Product distribution RPC failed:', response.status, JSON.stringify(payload).slice(0, 500));
      return res.status(403).json({ error: payload.message || 'Could not publish to those stores. Check that you manage the product and every selected destination store.' });
    }
    return res.status(200).json({ success: true, placements: payload, message: 'Requests sent to the selected stores. Their owners must approve before the listing appears.' });
  } catch (error) {
    console.error('Product distribution API:', error);
    return res.status(502).json({ error: 'Product distribution could not be completed. Please try again.' });
  }
}
