// Per-instance abuse guard. The upstream provider remains the authoritative quota.
const requestWindows = new Map();
function isRateLimited(req, limit) {
  const ip = String(req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || 'unknown').split(',')[0].trim().slice(0, 80);
  const now = Date.now();
  let bucket = requestWindows.get(ip);
  if (!bucket || now - bucket.startedAt >= 60000) {
    if (requestWindows.size > 2000) requestWindows.clear();
    requestWindows.set(ip, { startedAt: now, count: 1 });
    return false;
  }
  bucket.count += 1;
  return bucket.count > limit;
}

// Server-side public web search for UNI-CO AI.
// Configure TAVILY_API_KEY in Vercel. The key is never sent to the browser.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (isRateLimited(req, 12)) {
    res.setHeader('Retry-After', '60');
    return res.status(429).json({ error: 'Too many requests. Please wait a minute and try again.' });
  }

  const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
  if (!query || query.length < 2 || query.length > 400) {
    return res.status(400).json({ error: 'Enter a search query between 2 and 400 characters.' });
  }

  // Tavily supports rate-limited keyless Search/Extract. Prefer a configured
  // server-side key when present; otherwise use keyless mode without blocking setup.
  const apiKey = process.env.TAVILY_API_KEY;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: apiKey
        ? { 'Content-Type': 'application/json', Authorization: 'Bearer ' + apiKey }
        : { 'Content-Type': 'application/json', 'X-Tavily-Access-Mode': 'keyless', 'X-Client-Source': 'uni-co-store' },
      signal: controller.signal,
      body: JSON.stringify({
        query,
        search_depth: 'basic',
        topic: 'general',
        max_results: 8,
        include_answer: true,
        include_raw_content: true,
        include_images: false
      })
    });

    if (!response.ok) {
      console.error('UNI-CO web search provider returned status:', response.status);
      return res.status(502).json({ error: 'The internet search provider could not complete this search. Please try again.' });
    }

    const data = await response.json();
    const results = (Array.isArray(data.results) ? data.results : []).slice(0, 8)
      .filter(item => typeof item.url === 'string' && /^https:\/\//i.test(item.url))
      .map(item => ({
        title: String(item.title || 'Web result').slice(0, 180),
        url: item.url,
        content: String(item.raw_content || item.content || '').slice(0, 1800),
        score: Number.isFinite(Number(item.score)) ? Number(item.score) : null,
        published_date: item.published_date || null
      }));

    return res.status(200).json({
      provider: 'Tavily',
      access_mode: apiKey ? 'authenticated' : 'keyless',
      query,
      answer: typeof data.answer === 'string' ? data.answer.slice(0, 2500) : '',
      results
    });
  } catch (error) {
    const timedOut = error?.name === 'AbortError';
    return res.status(502).json({
      error: timedOut ? 'Internet search took too long. Please try again.' : 'Internet search is temporarily unavailable.'
    });
  } finally {
    clearTimeout(timeout);
  }
}
