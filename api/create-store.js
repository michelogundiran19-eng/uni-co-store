// Creates a seller store; database trigger assigns creator as owner.
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const base = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
  const key = process.env.SUPABASE_ANON_KEY;
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
  const body = req.body || {};
  if (!base || !key) return res.status(503).json({ error: 'Supabase is not connected.' });
  if (!token || token === key) return res.status(401).json({ error: 'Sign in first.' });

  const name = String(body.name || '').trim();
  const slug = String(body.slug || '').trim().toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  const countryCode = String(body.countryCode || '').trim().toUpperCase();
  const currency = String(body.currency || '').trim().toUpperCase();
  const storeType = String(body.storeType || 'individual').trim().toLowerCase();
  if (name.length < 2 || name.length > 80 || slug.length < 3 || slug.length > 50) {
    return res.status(400).json({ error: 'Enter a store name and a unique 3–50 character web address.' });
  }
  if (!/^[A-Z]{2}$/.test(countryCode)) return res.status(400).json({ error: 'Enter your country as a valid two-letter country code, such as NG, GH, GB or US.' });
  if (!/^[A-Z]{3}$/.test(currency)) return res.status(400).json({ error: 'Enter a valid three-letter currency code, such as NGN, GHS, GBP or USD.' });
  if (!['individual', 'business'].includes(storeType)) return res.status(400).json({ error: 'Choose individual seller or business/company.' });

  try {
    const auth = await fetch(base + '/auth/v1/user', { headers: { apikey: key, Authorization: 'Bearer ' + token } });
    if (!auth.ok) return res.status(401).json({ error: 'Your session has expired. Sign in again.' });
    const user = await auth.json();
    const response = await fetch(base + '/rest/v1/stores', {
      method: 'POST',
      headers: { apikey: key, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', Prefer: 'return=representation' },
      body: JSON.stringify({
        name,
        slug,
        description: String(body.description || '').slice(0, 1000),
        country_code: countryCode,
        default_currency: currency,
        store_type: storeType,
        created_by: user.id,
        is_published: false
      })
    });
    const data = await response.json().catch(() => []);
    if (!response.ok) return res.status(400).json({ error: data.message || data.details || 'Store could not be created. The store URL may already be taken.' });
    return res.status(201).json({ store: data[0] });
  } catch (error) {
    console.error('Create store:', error);
    return res.status(502).json({ error: 'Store could not be created.' });
  }
}
