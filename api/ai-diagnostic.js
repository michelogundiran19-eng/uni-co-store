// Temporary preview-only diagnostic. Remove after verifying AI and web search.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (process.env.VERCEL_ENV !== 'preview') return res.status(404).json({ error: 'Not found' });
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const results = { ai: { ok: false }, search: { ok: false } };
  const gatewayUrl = process.env.UNICO_AI_GATEWAY_URL;
  const gatewayToken = process.env.UNICO_AI_GATEWAY_TOKEN;

  if (gatewayUrl && gatewayToken) {
    try {
      const url = new URL(gatewayUrl);
      if (url.protocol !== 'https:') throw new Error('Invalid gateway URL');
      const response = await fetch(url.href.replace(/\\/$/, ''), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-unico-ai-token': gatewayToken },
        signal: AbortSignal.timeout(28000),
        body: JSON.stringify({ query: 'Reply with exactly: UNI-CO AI test passed.', context: {} })
      });
      const data = await response.json().catch(() => ({}));
      results.ai = {
        ok: response.ok && typeof data.answer === 'string' && data.answer.trim().length > 0,
        status: response.status,
        provider: data.provider || null,
        model: data.model || null,
        answer_received: typeof data.answer === 'string' && data.answer.trim().length > 0,
        error: typeof data.error === 'string' ? data.error : null
      };
    } catch (error) {
      results.ai = { ok: false, error: error?.name || 'Gateway request failed' };
    }
  } else {
    results.ai = { ok: false, error: 'Preview gateway environment is missing' };
  }

  try {
    const response = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Tavily-Access-Mode': 'keyless' },
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({ query: 'Tavily keyless search API test', search_depth: 'basic', max_results: 2, include_answer: true })
    });
    const data = await response.json().catch(() => ({}));
    results.search = {
      ok: response.ok && Array.isArray(data.results),
      status: response.status,
      provider: 'Tavily keyless',
      result_count: Array.isArray(data.results) ? data.results.length : 0,
      error: typeof data.error === 'string' ? data.error : null
    };
  } catch (error) {
    results.search = { ok: false, error: error?.name || 'Search request failed' };
  }

  return res.status(200).json({ environment: 'preview', ...results });
}
