// Authorized partner catalogue feeds for UNI-CO STORE.
// Configure UNICO_PARTNER_FEEDS as a JSON array of:
// [{ "id":"partner-id", "name":"Partner Store", "feed_url":"https://partner.example/catalogue.json", "country_code":"NG", "currency":"NGN" }]
// Each feed must be supplied/approved by its owner and return { "products": [...] }.
// Never scrape storefront pages or accept feed URLs from public requests.
const MAX_FEED_BYTES = 2 * 1024 * 1024;
const MAX_PARTNERS = 20;

function validHttpsUrl(value) {
  try {
    const url = new URL(String(value || ''));
    const host = url.hostname.toLowerCase();
    const blockedSuffixes = ['.localhost', '.local', '.internal', '.test', '.invalid', '.example'];
    const isIpv4Literal = /^(?:\\d{1,3}\\.){3}\\d{1,3}$/.test(host);
    const isIpv6Literal = host.startsWith('[') && host.endsWith(']');
    return url.protocol === 'https:' &&
      !url.username && !url.password &&
      (!url.port || url.port === '443') &&
      !isIpv4Literal && !isIpv6Literal &&
      host !== 'localhost' && host !== 'metadata' &&
      !blockedSuffixes.some(suffix => host.endsWith(suffix)) &&
      host.includes('.');
  } catch { return false; }
}

async function readJsonLimited(response) {
  const declaredSize = Number(response.headers.get('content-length') || 0);
  if (declaredSize > MAX_FEED_BYTES) throw new Error('Feed response is too large.');
  if (!response.body) {
    const text = await response.text();
    if (new TextEncoder().encode(text).byteLength > MAX_FEED_BYTES) throw new Error('Feed response is too large.');
    return JSON.parse(text);
  }

  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_FEED_BYTES) {
        await reader.cancel();
        throw new Error('Feed response is too large.');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}

function normalizeProduct(item, partner) {
  if (!item || typeof item !== 'object') return null;
  const id = String(item.id || item.sku || '').trim();
  const name = String(item.name || item.title || '').trim();
  const price = Number(item.price);
  const currency = String(item.currency || partner.currency || '').toUpperCase();
  const stock = item.stock_quantity == null
    ? (item.in_stock === false || item.availability === 'out_of_stock' ? 0 : 1)
    : Number(item.stock_quantity);
  const image = String(item.image_url || item.image || '').trim();
  const productUrl = String(item.url || item.product_url || '').trim();
  if (!id || id.length > 180 || !name || name.length > 180 ||
      !Number.isFinite(price) || price < 0 || price > 1e15 ||
      !/^[A-Z]{3}$/.test(currency) || !Number.isFinite(stock) || stock < 0 ||
      !validHttpsUrl(image) || !validHttpsUrl(productUrl)) return null;
  return {
    id: 'partner:' + partner.id + ':' + id,
    name,
    description: String(item.description || '').slice(0, 1200),
    category: String(item.category || 'Other').slice(0, 80),
    price,
    currency,
    stock_quantity: Math.floor(stock),
    images: [image],
    store: { id: 'partner:' + partner.id, name: partner.name, country_code: partner.country_code || null },
    original_seller_store: { id: 'partner:' + partner.id, name: partner.name },
    is_shared_listing: false,
    is_external_partner: true,
    partner_name: partner.name,
    partner_product_url: productUrl
  };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 's-maxage=120, stale-while-revalidate=300');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  let partners;
  try {
    partners = JSON.parse(process.env.UNICO_PARTNER_FEEDS || '[]');
    if (!Array.isArray(partners)) throw new Error('Partner feed configuration must be an array.');
  } catch {
    return res.status(500).json({ error: 'Partner catalogue configuration is invalid.' });
  }

  const configured = partners.slice(0, MAX_PARTNERS).filter(p =>
    p && /^[a-z0-9_-]{2,40}$/i.test(String(p.id || '')) &&
    String(p.name || '').trim() && validHttpsUrl(p.feed_url)
  );
  const results = await Promise.all(configured.map(async partner => {
    try {
      const response = await fetch(partner.feed_url, {
        method: 'GET',
        redirect: 'manual',
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(8000)
      });
      // Do not follow redirects: an approved public URL must not redirect the
      // server-side fetch into a private network or cloud metadata endpoint.
      if (response.status >= 300 && response.status < 400) throw new Error('Feed redirects are not accepted.');
      if (!response.ok) throw new Error('Feed returned HTTP ' + response.status);
      const payload = await readJsonLimited(response);
      const rows = Array.isArray(payload) ? payload : payload.products;
      if (!Array.isArray(rows)) throw new Error('Feed must contain a products array.');
      return {
        partner: String(partner.name).slice(0, 120),
        products: rows.slice(0, 250).map(item => normalizeProduct(item, partner)).filter(Boolean),
        error: null
      };
    } catch (error) {
      console.error('UNI-CO partner feed failed:', String(partner.name).slice(0, 80), error.message);
      return { partner: String(partner.name).slice(0, 120), products: [], error: 'Feed temporarily unavailable.' };
    }
  }));

  return res.status(200).json({
    source: 'authorized_partner_feeds',
    configured_partners: configured.length,
    partners: results.map(({ partner, products, error }) => ({ partner, product_count: products.length, error })),
    products: results.flatMap(result => result.products)
  });
}
