// UNI-CO store directory and authenticated store creation.
// GET is public/read-only. POST relies on Supabase RLS for ownership checks.
export default async function handler(req, res) {
  const base = (process.env.SUPABASE_URL || '').replace(/\\/$/, '');
  const key = process.env.SUPABASE_ANON_KEY;
  if (!base || !key) {
    return res.status(503).json({ error: 'Store directory is not connected to Supabase yet.' });
  }

  if (req.method === 'POST') {
    const token = (req.headers.authorization || '').replace(/^Bearer\\s+/i, '').trim();
    if (!token || token === key) {
      return res.status(401).json({ error: 'Sign in first.' });
    }

    const body = req.body || {};
    const name = String(body.name || '').trim();
    const slug = String(body.slug || '').trim().toLowerCase()
      .replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
    const countryCode = String(body.countryCode || '').trim().toUpperCase();
    const currency = String(body.currency || '').trim().toUpperCase();

    if (name.length < 2 || name.length > 80 || slug.length < 3 || slug.length > 50) {
      return res.status(400).json({ error: 'Enter a store name and a unique 3–50 character web address.' });
    }
    if (!/^[A-Z]{2}$/.test(countryCode)) {
      return res.status(400).json({ error: 'Enter a valid two-letter country code, such as NG, GH, GB or US.' });
    }
    if (!/^[A-Z]{3}$/.test(currency)) {
      return res.status(400).json({ error: 'Enter a valid three-letter currency code, such as NGN, GHS, GBP or USD.' });
    }

    try {
      const auth = await fetch(base + '/auth/v1/user', {
        headers: { apikey: key, Authorization: 'Bearer ' + token }
      });
      if (!auth.ok) {
        return res.status(401).json({ error: 'Your session has expired. Sign in again.' });
      }
      const user = await auth.json();
      const response = await fetch(base + '/rest/v1/stores', {
        method: 'POST',
        headers: {
          apikey: key,
          Authorization: 'Bearer ' + token,
          'Content-Type': 'application/json',
          Prefer: 'return=representation'
        },
        body: JSON.stringify({
          name,
          slug,
          description: String(body.description || '').slice(0, 1000),
          country_code: countryCode,
          default_currency: currency,
          created_by: user.id,
          is_published: false
        })
      });
      const data = await response.json().catch(() => []);
      if (!response.ok) {
        return res.status(400).json({
          error: data.message || data.details || 'Store could not be created. The store URL may already be taken.'
        });
      }
      return res.status(201).json({ store: data[0] });
    } catch (error) {
      console.error('Create store:', error);
      return res.status(502).json({ error: 'Store could not be created.' });
    }
  }

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=60');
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
