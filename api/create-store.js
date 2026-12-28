// Creates a seller store; the database trigger assigns the verified creator as owner.
export default async function handler(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const base = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
  const key = process.env.SUPABASE_ANON_KEY;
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
      slug.length < 3 || !/^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$/.test(slug)) {
    return res.status(400).json({ error: 'Enter a store name and a valid 3–50 character web address. Keep the description under 1,000 characters.' });
  }
  if (!/^[A-Z]{2}$/.test(countryCode)) {
    return res.status(400).json({ error: 'Enter your country as a valid two-letter country code.' });
  }
  if (!/^[A-Z]{3}$/.test(currency)) {
    return res.status(400).json({ error: 'Enter a valid three-letter currency code.' });
  }

  try {
    // Never trust a user ID sent in the request body.
    const auth = await fetch(base + '/auth/v1/user', {
      headers: { apikey: key, Authorization: 'Bearer ' + token },
      signal: AbortSignal.timeout(10000)
    });
    if (!auth.ok) return res.status(401).json({ error: 'Your session has expired. Sign in again.' });
    const user = await auth.json();
    if (!user?.id) return res.status(401).json({ error: 'Your sign-in session could not be verified.' });

    const response = await fetch(base + '/rest/v1/stores', {
      method: 'POST',
      headers: {
        apikey: key,
        Authorization: 'Bearer ' + token,
        'Content-Type': 'application/json',
        Prefer: 'return=representation'
      },
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({
        name,
        slug,
        description,
        country_code: countryCode,
        default_currency: currency,
        created_by: user.id,
        is_published: false
      })
    });
    const data = await response.json().catch(() => []);
    if (!response.ok) {
      if (response.status === 409 || data.code === '23505') {
        return res.status(409).json({ error: 'That store web address is already taken. Choose another one.' });
      }
      if (response.status === 401 || response.status === 403) {
        return res.status(403).json({ error: 'Your account does not have permission to create this store.' });
      }
      console.error('Create store rejected:', response.status, String(data.code || 'database_error'));
      return res.status(400).json({ error: 'Store could not be created. Check the details and try again.' });
    }
    const store = Array.isArray(data) ? data[0] : null;
    if (!store?.id) return res.status(502).json({ error: 'The store service returned an incomplete response. Refresh your dashboard.' });
    return res.status(201).json({ store });
  } catch (error) {
    console.error('Create store:', error?.name || 'Error');
    return res.status(502).json({ error: 'Store could not be created right now. Please try again.' });
  }
}
