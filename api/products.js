// Public, read-only marketplace catalogue with original-seller ownership.
// A shared listing is displayed under the receiving store while retaining the
// original product ID, seller_store_id, price and stock as the source of truth.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 's-maxage=20, stale-while-revalidate=40');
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
    const base = supabaseUrl.replace(/\\/$/, '');
    const headers = { apikey: anonKey, Authorization: 'Bearer ' + anonKey };
    const requestRows = async (table, params, label) => {
      const url = new URL(base + '/rest/v1/' + table);
      url.search = new URLSearchParams(params).toString();
      const response = await fetch(url, { headers });
      if (!response.ok) {
        const detail = await response.text();
        console.error('Supabase ' + label + ' query failed:', response.status, detail.slice(0, 500));
        throw new Error(label + ' query failed');
      }
      return response.json();
    };

    const products = await requestRows('products', {
      select: 'id,seller_store_id,name,description,category,condition,price,currency,stock_quantity,images,created_at',
      status: 'eq.active',
      stock_quantity: 'gt.0',
      order: 'created_at.desc',
      limit: '100'
    }, 'product');

    if (!Array.isArray(products) || products.length === 0) {
      return res.status(200).json({ source: 'supabase', products: [] });
    }

    const productIds = [...new Set(products.map(p => p.id).filter(Boolean))];
    const originalStoreIds = [...new Set(products.map(p => p.seller_store_id).filter(Boolean))];
    const shares = await requestRows('product_shares', {
      select: 'product_id,displaying_store_id',
      product_id: 'in.(' + productIds.join(',') + ')'
    }, 'product-share');

    const displayStoreIds = [...new Set((shares || []).map(s => s.displaying_store_id).filter(Boolean))];
    const allStoreIds = [...new Set([...originalStoreIds, ...displayStoreIds])];
    if (allStoreIds.length === 0) {
      return res.status(200).json({ source: 'supabase', products: [] });
    }

    const stores = await requestRows('stores', {
      select: 'id,name,slug,country_code,default_currency,is_published',
      id: 'in.(' + allStoreIds.join(',') + ')'
    }, 'store');
    const publishedStores = new Map(
      (stores || []).filter(store => store.is_published === true).map(store => [store.id, store])
    );

    const sharesByProduct = new Map();
    for (const share of shares || []) {
      const store = publishedStores.get(share.displaying_store_id);
      if (!store) continue;
      if (!sharesByProduct.has(share.product_id)) sharesByProduct.set(share.product_id, []);
      sharesByProduct.get(share.product_id).push(store);
    }

    // Return the original store's listing when published, plus one listing for
    // each explicitly authorized published destination store. Never clone stock.
    const catalogue = [];
    for (const product of products) {
      const originalStore = publishedStores.get(product.seller_store_id) || null;
      const destinations = sharesByProduct.get(product.id) || [];
      const placements = [];
      if (originalStore) placements.push(originalStore);
      for (const destination of destinations) {
        if (!placements.some(store => store.id === destination.id)) placements.push(destination);
      }
      for (const displayStore of placements) {
        catalogue.push({
          ...product,
          store: displayStore,
          original_seller_store: originalStore,
          is_shared_listing: displayStore.id !== product.seller_store_id
        });
      }
    }

    return res.status(200).json({ source: 'supabase', products: catalogue });
  } catch (error) {
    console.error('Catalogue API error:', error);
    return res.status(502).json({
      error: 'The live catalogue could not be loaded. Check the Supabase migrations, table access and connection settings.'
    });
  }
}
