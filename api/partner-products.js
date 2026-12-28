// Authorized partner catalogue feeds for UNI-CO STORE.
// Configure UNICO_PARTNER_FEEDS as a JSON array of:
// [{ "id":"partner-id", "name":"Partner Store", "feed_url":"https://partner.example/catalogue.json", "country_code":"NG", "currency":"NGN" }]
// Each feed must be supplied/approved by its owner and return { "products": [...] }.
// Set UNICO_PARTNER_ALLOWED_HOSTS to comma-separated partner domains.
// Never scrape storefront pages or accept feed URLs from public requests.
function validHttpsUrl(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
    const isIpAddress = /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(':');
    return url.protocol === 'https:' && !url.username && !url.password &&
      !isIpAddress && host !== 'localhost' && !host.endsWith('.localhost') && !host.endsWith('.local') && !host.endsWith('.internal');
  } catch { return false; }
}

function isAllowedFeedUrl(value, allowedHosts) {
  if (!validHttpsUrl(value) || !allowedHosts.length) return false;
  try {
    const host = new URL(value).hostname.toLowerCase().replace(/\.$/, '');
    return allowedHosts.some(allowed => host === allowed || host.endsWith('.' + allowed));
  } catch { return false; }
}

async function readPartnerFeed(response, maxBytes = 2_000_000) {
  const declaredLength = Number(response.headers?.get?.('content-length') || 0);
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    throw new Error('Partner feed exceeds the maximum response size.');
  }
  if (response.body && typeof response.body.getReader === 'function') {
    const reader = response.body.getReader();
    const chunks = [];
    let total = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > maxBytes) {
          await reader.cancel();
          throw new Error('Partner feed exceeds the maximum response size.');
        }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock?.();
    }
    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  const payload = await response.json();
  if (JSON.stringify(payload).length > maxBytes) {
    throw new Error('Partner feed exceeds the maximum response size.');
  }
  return payload;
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
  if (!id || !name || name.length > 180 || !Number.isFinite(price) || price < 0 ||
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

  const allowedHosts = String(process.env.UNICO_PARTNER_ALLOWED_HOSTS || '')
    .split(',').map(host => host.trim().toLowerCase().replace(/^\.+|\.+$/g, ''))
    .filter(host => host && /^[a-z0-9.-]{3,253}$/.test(host) && !host.startsWith('-') && !host.endsWith('-'));
  const configured = partners.filter(p =>
    p && /^[a-z0-9_-]{2,40}$/i.test(String(p.id || '')) &&
    String(p.name || '').trim() && isAllowedFeedUrl(p.feed_url, allowedHosts)
  );
  const results = await Promise.all(configured.map(async partner => {
    try {
      const response = await fetch(partner.feed_url, {
        headers: { Accept: 'application/json' },
        redirect: 'error',
        signal: AbortSignal.timeout(8000)
      });
      if (!response.ok) throw new Error('Feed returned HTTP ' + response.status);
      const contentType = response.headers?.get?.('content-type');
      if (contentType && !/(?:application\/(?:[a-z0-9.+-]*\+)?json)(?:;|$)/i.test(contentType)) {
        throw new Error('Feed response must use a JSON content type.');
      }
      const payload = await readPartnerFeed(response);
      const rows = Array.isArray(payload) ? payload : payload.products;
      if (!Array.isArray(rows)) throw new Error('Feed must contain a products array.');
      return {
        partner: partner.name,
        products: rows.slice(0, 250).map(item => normalizeProduct(item, partner)).filter(Boolean),
        error: null
      };
    } catch (error) {
      console.error('UNI-CO partner feed failed:', partner.name, error.message);
      return { partner: partner.name, products: [], error: 'Feed temporarily unavailable.' };
    }
  }));

  return res.status(200).json({
    source: 'authorized_partner_feeds',
    configured_partners: configured.length,
    partners: results.map(({ partner, products, error }) => ({ partner, product_count: products.length, error })),
    products: results.flatMap(result => result.products)
  });
}
