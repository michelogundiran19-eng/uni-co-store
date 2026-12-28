// Public store directory and authenticated store creation.
export default async function handler(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const base = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
  const key = process.env.SUPABASE_ANON_KEY;

  if (req.method === 'GET') {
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
      console.error('Store directory API:', error?.name || 'Error');
      return res.status(502).json({ error: 'Could not load published stores.' });
    }
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  res.setHeader('Cache-Control', 'no-store');
  if (!base || !key) return res.status(503).json({ error: 'Supabase is not connected.' });

  const token = String(req.headers?.authorization || '').replace(/^Bearer\s+/i, '').trim();
  if (!token || token === key) return res.status(401).json({ error: 'Sign in first.' });

  let body = req.body;
  if (typeof body === 'string') {
    if (body.length > 8000) return res.status(413).json({ error: 'Store details are too large.' });
    try { body = JSON.parse(body); } catch { return res.status(400).json({ error: 'Enter valid store details.' }); }
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({ error: 'Enter valid store details.' });
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const slugInput = typeof body.slug === 'string' ? body.slug.trim() : '';
  const slug = slugInput.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);
  const countryCode = typeof body.countryCode === 'string' ? body.countryCode.trim().toUpperCase() : '';
  const currency = typeof body.currency === 'string' ? body.currency.trim().toUpperCase() : '';

  if (name.length < 2 || name.length > 80 || description.length > 1000 ||
      slug.length < 3 || !/^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$/.test(slug) ||
      !/^[A-Z]{2}$/.test(countryCode) || !/^[A-Z]{3}$/.test(currency)) {
    return res.status(400).json({
      error: 'Check the store name, web address, description, two-letter country code and three-letter currency code.'
    });
  }

  try {
    // Owner identity comes from the verified Supabase session, never from browser input.
    const identity = await fetch(base + '/auth/v1/user', {
      headers: { apikey: key, Authorization: 'Bearer ' + token }
    });
    if (!identity.ok) return res.status(401).json({ error: 'Your sign-in session is invalid or expired.' });
    const user = await identity.json();
    if (!user?.id) return res.status(401).json({ error: 'Your sign-in session could not be verified.' });

    const response = await fetch(base + '/rest/v1/stores', {
      method: 'POST',
      headers: {
        apikey: key,
        Authorization: 'Bearer ' + token,
        'Content-Type': 'application/json',
        Prefer: 'return=representation'
      },
      body: JSON.stringify({
        slug, name, description,
        country_code: countryCode,
        default_currency: currency,
        created_by: user.id,
        is_published: false
      })
    });
    const result = await response.json().catch(() => []);
    if (!response.ok) {
      if (response.status === 409 || result.code === '23505') {
        return res.status(409).json({ error: 'That store web address is already in use. Choose another one.' });
      }
      if (response.status === 401 || response.status === 403) {
        return res.status(403).json({ error: 'Your account does not have permission to create this store.' });
      }
      console.error('Store creation rejected:', response.status, String(result.code || 'database_error'));
      return res.status(400).json({ error: 'The store could not be created. Check the details and try again.' });
    }
    const store = Array.isArray(result) ? result[0] : null;
    if (!store?.id) return res.status(502).json({ error: 'The store service returned an incomplete response. Please refresh your dashboard.' });
    // A database trigger grants the verified creator the owner role in the same transaction.
    return res.status(201).json({ store });
  } catch (error) {
    console.error('Store creation API:', error?.name || 'Error');
    return res.status(502).json({ error: 'The store could not be created right now. Please try again.' });
  }
}
