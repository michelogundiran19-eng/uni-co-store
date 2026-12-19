// Public store directory used by the seller's destination-store picker.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=60');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const base = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
  const key = process.env.SUPABASE_ANON_KEY;
  if (!base || !key) return res.status(503).json({ error: 'Store directory is not connected to Supabase yet.' });
  try {
    const url = new URL(base + '/rest/v1/stores');
    url.search = new URLSearchParams({
      select: 'id,name,slug,description,logo_url,country_code,default_currency,created_at',
      is_published: 'eq.true',
      order: 'name.asc',
      limit: '500'
    }).toString();
    const response = await fetch(url, { headers: { apikey: key, Authorization: 'Bearer ' + key } });
    if (!response.ok) throw new Error('Store directory query failed');
    return res.status(200).json({ source: 'supabase', stores: await response.json() });
  } catch (error) {
    console.error('Store directory API:', error);
    return res.status(502).json({ error: 'Could not load published stores.' });
  }
}
