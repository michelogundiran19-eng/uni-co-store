// Public, read-only product catalogue. Uses only the Supabase anon key.
// Row Level Security remains the authority for which products are visible.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=60');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) {
    return res.status(503).json({
      error: 'Supabase is not connected. Add SUPABASE_URL and SUPABASE_ANON_KEY in Vercel project environment variables.'
    });
  }

  try {
    const base = supabaseUrl.replace(/\/$/, '');
    const headers = { apikey: anonKey, Authorization: 'Bearer ' + anonKey };
    const productUrl = new URL(base + '/rest/v1/products');
    productUrl.search = new URLSearchParams({
      select: 'id,seller_store_id,name,description,category,condition,price,currency,stock_quantity,images,created_at',
      status: 'eq.active',
      stock_quantity: 'gt.0',
      order: 'created_at.desc',
      limit: '100'
    }).toString();

    const productResponse = await fetch(productUrl, { headers });
    if (!productResponse.ok) {
      const detail = await productResponse.text();
      console.error('Supabase product query failed:', productResponse.status, detail.slice(0, 500));
      return res.status(502).json({ error: 'The seller catalogue could not be loaded. Check that the database migrations are applied.' });
    }
    const rows = await productResponse.json();
    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(200).json({ source: 'supabase', products: [] });
    }

    const storeIds = [...new Set(rows.map(row => row.seller_store_id).filter(Boolean))];
    const storeUrl = new URL(base + '/rest/v1/stores');
    storeUrl.search = new URLSearchParams({
      select: 'id,name,slug,country_code,default_currency',
      id: 'in.(' + storeIds.join(',') + ')',
      is_published: 'eq.true'
    }).toString();
    const storeResponse = await fetch(storeUrl, { headers });
    if (!storeResponse.ok) {
      const detail = await storeResponse.text();
      console.error('Supabase store query failed:', storeResponse.status, detail.slice(0, 500));
      return res.status(502).json({ error: 'Published store information could not be loaded.' });
    }
    const stores = await storeResponse.json();
    const storeMap = new Map(stores.map(store => [store.id, store]));
    const products = rows
      .filter(row => storeMap.has(row.seller_store_id))
      .map(row => ({
        ...row,
        store: storeMap.get(row.seller_store_id)
      }));

    return res.status(200).json({ source: 'supabase', products });
  } catch (error) {
    console.error('Catalogue API error:', error);
    return res.status(500).json({ error: 'The product catalogue is temporarily unavailable.' });
  }
}
