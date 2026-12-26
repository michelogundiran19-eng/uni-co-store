/* UNI-CO AI: friendly, simple marketplace help + public internet research. */
(() => {
  const launch = document.getElementById('unicoAiLaunch');
  const panel = document.getElementById('unicoAiPanel');
  const close = document.getElementById('unicoAiClose');
  const form = document.getElementById('unicoAiForm');
  const input = document.getElementById('unicoAiInput');
  const messages = document.getElementById('unicoAiMessages');
  if (!launch || !panel || !form || !input || !messages) return;

  let catalogue = [];
  let busy = false;
  const conversationHistory = [];
  const money = p => {
    const n = Number(p.price);
    if (!Number.isFinite(n)) return 'Price unavailable';
    try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: p.currency || 'NGN', maximumFractionDigits: 2 }).format(n); }
    catch { return String(p.currency || '') + ' ' + n.toLocaleString(); }
  };
  const addMessage = (text, who = 'assistant', items = [], sources = []) => {
    const node = document.createElement('div');
    node.className = 'unico-ai-message ' + who;
    node.textContent = text;
    if (items.length) {
      items.slice(0, 5).forEach(p => {
        const card = document.createElement('div'); card.className = 'unico-ai-result';
        const name = document.createElement('b'); name.textContent = p.name || 'Unnamed product';
        const price = document.createElement('span'); price.textContent = money(p);
        const desc = document.createElement('span');
        desc.textContent = [p.category, p.description, p.store?.name ? 'Store: ' + p.store.name : ''].filter(Boolean).join(' · ').slice(0, 220);
        card.append(name, price); if (desc.textContent) card.append(desc); node.append(card);
      });
    }
    if (sources.length) {
      const heading = document.createElement('strong');
      heading.className = 'unico-ai-sources-heading';
      heading.textContent = 'Internet sources';
      node.append(heading);
      sources.slice(0, 6).forEach(source => {
        const card = document.createElement('div'); card.className = 'unico-ai-result unico-ai-web-result';
        const link = document.createElement('a');
        let safeUrl = '';
        try {
          const parsedUrl = new URL(String(source.url || ''));
          if (parsedUrl.protocol === 'https:') safeUrl = parsedUrl.href;
        } catch {}
        if (!safeUrl) return;
        link.href = safeUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.referrerPolicy = 'no-referrer';
        link.textContent = String(source.title || 'Open source').slice(0, 180);
        const snippet = document.createElement('span');
        snippet.textContent = String(source.content || '').slice(0, 500);
        card.append(link);
        if (snippet.textContent) card.append(snippet);
        node.append(card);
      });
    }
    messages.append(node); messages.scrollTop = messages.scrollHeight;
  };
  const norm = s => String(s || '').toLocaleLowerCase().replace(/[^a-z0-9\s₦]/g, ' ').replace(/\s+/g, ' ').trim();
  const tokens = s => norm(s).split(' ').filter(w => w.length > 2 && !['the','and','for','with','from','show','find','products','product','please','available','internet','search','online'].includes(w));
  const score = (p, words) => {
    const hay = norm([p.name, p.description, p.category].join(' '));
    return words.reduce((n, w) => n + (hay.includes(w) ? (norm(p.name).includes(w) ? 3 : 1) : 0), 0);
  };
  const parseBudget = q => {
    const m = q.match(/(?:under|below|less than|max(?:imum)?|budget(?: of)?|within|₦|ngn\s*)(?:\s*₦?\s*)?([\d,]+(?:\.\d+)?)\s*(k|m)?/i);
    if (!m) return null;
    let v = Number(m[1].replace(/,/g, ''));
    if (m[2]?.toLowerCase() === 'k') v *= 1000;
    if (m[2]?.toLowerCase() === 'm') v *= 1000000;
    return v;
  };
  const fetchWithTimeout = async (url, options = {}, timeoutMs = 20000) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, { ...options, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  };
  const searchWeb = async query => {
    const response = await fetchWithTimeout('/api/ai-search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query })
    }, 14000);
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'Internet search is unavailable.');
    return data;
  };
  const isGreeting = q => /^(hi|hello|hey|good morning|good afternoon|good evening|how are you|what's up|whats up)[!.?\s]*$/i.test(String(q || '').trim());
  const isThanks = q => /^(thanks|thank you|thx|thank u)[!.?\s]*$/i.test(String(q || '').trim());
  // Search the public web for factual questions by default. Keep greetings,
  // writing/translation tasks, calculations, and UNI-CO catalogue lookups local.
  const needsWebSearch = q => {
    const s = String(q || '').trim();
    if (!s || isGreeting(s) || isThanks(s)) return false;
    if (/\b(write|draft|rewrite|translate|summarize|summary|poem|story|caption|email|message|calculate|solve|simplify|factor|homework|brainstorm)\b/i.test(s) &&
        !/\b(latest|today|current|recent|news|verify|research|source|internet)\b/i.test(s)) return false;
    if (/\b(uni[- ]co|catalogue|catalog|my store|our store|product listing|stock quantity|seller dashboard)\b/i.test(s)) return false;
    return true;
  };
  const askAI = async (query, context) => {
    const response = await fetchWithTimeout('/api/ai-answer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query, context })
    }, 35000);
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'UNI-CO AI could not prepare an answer.');
    return {
      answer: String(data.answer || '').trim(),
      sources: Array.isArray(data.sources) ? data.sources : []
    };
  };
  const handle = async q => {
    if (isGreeting(q)) {
      addMessage('Hi! I’m UNI-CO AI. I can answer questions, help you find products and search for current information. What would you like to know?', 'assistant');
      return;
    }
    if (isThanks(q)) {
      addMessage('You’re welcome! Let me know if you need anything else.', 'assistant');
      return;
    }
    const query = norm(q);
    const words = tokens(q);
    const matching = catalogue.map(p => ({ p, s: score(p, words) }))
      .filter(x => x.s > 0).sort((a, b) => b.s - a.s).map(x => x.p);
    const budget = parseBudget(q);
    const compare = /\b(compare|comparison|cheapest|lowest price|prices)\b/.test(query);
    const recommend = /\b(recommend|suggest|best|good|buy|choose|budget)\b/.test(query) || budget !== null;
    const all = /\b(all products|available products|what products|show products|find products)\b/.test(query);
    let localItems = [];
    if (compare) {
      localItems = (matching.length ? matching : catalogue).slice().sort((a, b) => Number(a.price) - Number(b.price)).slice(0, 5);
    } else if (recommend) {
      let list = matching.length ? matching : catalogue.slice();
      if (budget !== null) list = list.filter(p => Number(p.price) <= budget);
      localItems = list.slice().sort((a, b) => Number(a.price) - Number(b.price)).slice(0, 5);
    } else if (all) {
      localItems = catalogue.slice(0, 5);
    } else if (matching.length) {
      localItems = matching.slice(0, 3);
    }

    let web = null;
    try {
      if (needsWebSearch(q)) {
        // Tavily is an optional first search provider. If it is unavailable,
        // the Gemini backend can still use Google Search grounding.
        try { web = await searchWeb(q); } catch { web = null; }
      }
      const productContext = localItems.map(p => ({
        name: p.name, price: money(p), category: p.category || '',
        description: String(p.description || '').slice(0, 240),
        availability: Number(p.stock_quantity) > 0 ? 'listed in stock' : 'not confirmed'
      }));
      const webContext = web ? {
        answer: web.answer || '',
        sources: (web.results || []).slice(0, 6).map(s => ({
          title: s.title, url: s.url, summary: s.content
        }))
      } : null;
      const aiResult = await askAI(q, { products: productContext, web: webContext, history: conversationHistory.slice(-8) });
      conversationHistory.push({ role: 'user', text: q });
      conversationHistory.push({ role: 'assistant', text: aiResult.answer });
      if (conversationHistory.length > 12) conversationHistory.splice(0, conversationHistory.length - 12);
      const sources = [...(web?.results || []), ...(aiResult.sources || [])];
      const uniqueSources = [...new Map(sources.filter(s => s && s.url).map(s => [s.url, s])).values()].slice(0, 8);
      addMessage(aiResult.answer || 'I couldn’t prepare a clear answer. Please try asking in a different way.', 'assistant', localItems, uniqueSources);
    } catch (error) {
      const detail = error.name === 'AbortError' ? 'The request took too long.' : (error.message || 'UNI-CO AI is temporarily unavailable.');
      // Never turn a general help question into an unrelated public-web search.
      // Only run web search when the user explicitly asks for current information.
      let fallbackWeb = web;
      if (!fallbackWeb && needsWebSearch(q)) {
        try { fallbackWeb = await searchWeb(q); } catch { fallbackWeb = null; }
      }
      const providerMissing = /not connected yet|not connected to an AI provider|provider key|not configured/i.test(detail);
      if (fallbackWeb?.answer || fallbackWeb?.results?.length) {
        const note = providerMissing
          ? 'I can search the web, but my answer engine is not connected yet.'
          : 'Here is a short web-search summary:';
        const rawSummary = String(fallbackWeb.answer || '').replace(/\s+/g, ' ').trim();
        const shortSummary = rawSummary
          ? rawSummary.split(/(?<=[.!?])\s+/).slice(0, 3).join(' ').slice(0, 620)
          : '';
        const excerpts = (fallbackWeb.results || []).slice(0, 2)
          .map(source => String(source.title || 'Source') + ': ' + String(source.content || '').replace(/\s+/g, ' ').slice(0, 180))
          .filter(Boolean).join('\n');
        const research = shortSummary || excerpts || 'I could not get a clear result. Please try again.';
        addMessage(note + '\n' + research, 'assistant', localItems, fallbackWeb.results || []);
      } else if (localItems.length) {
        const summary = localItems.slice(0, 5).map(p => p.name + ' — ' + money(p)).join('\n');
        addMessage('The conversational AI engine is not connected yet, but I found these matching UNI-CO listings:\n' + summary + '\nPlease check each listing for its current stock and details.', 'assistant', localItems);
      } else if (/what can you help|what do you do|how can you help|your capabilities/i.test(q)) {
        addMessage('I can help you find products listed on UNI-CO STORE, compare their displayed prices, check listing details, explain marketplace features, and search the public web for current information. Full open-ended AI conversations are not enabled until an AI provider is connected.', 'assistant');
      } else {
        addMessage('I can help with UNI-CO product discovery and public-web research, but the full conversational AI provider is not connected yet. I have not searched unrelated websites for this question. Please try a product search or a current-information question.', 'assistant');
      }
    }
  };
  const submit = q => {
    const text = q.trim();
    if (!text || busy) return;
    addMessage(text, 'user');
    input.value = '';
    busy = true; input.disabled = true;
    const send = form.querySelector('button[type="submit"]'); if (send) send.disabled = true;
    addMessage('One moment, I’m looking that up…', 'assistant');
    const loading = messages.lastElementChild;
    handle(text).finally(() => {
      if (loading?.parentNode) loading.remove();
      busy = false; input.disabled = false; if (send) send.disabled = false; input.focus();
    });
  };

  launch.addEventListener('click', () => { panel.hidden = false; input.focus(); });
  close?.addEventListener('click', () => { panel.hidden = true; });
  form.addEventListener('submit', e => { e.preventDefault(); submit(input.value); });
  document.querySelectorAll('[data-ai-prompt]').forEach(button => button.addEventListener('click', () => submit(button.dataset.aiPrompt || '')));

  Promise.allSettled([
    fetchWithTimeout('/api/products', { headers: { Accept: 'application/json' }, cache: 'no-store' }, 9000),
    fetchWithTimeout('/api/partner-products', { headers: { Accept: 'application/json' }, cache: 'no-store' }, 9000)
  ]).then(async results => {
    for (const result of results) {
      if (result.status !== 'fulfilled' || !result.value.ok) continue;
      const data = await result.value.json().catch(() => ({}));
      if (Array.isArray(data.products)) catalogue.push(...data.products);
    }
    const seen = new Set();
    catalogue = catalogue.filter(p => p && p.id && !seen.has(p.id + '|' + String(p.price) + '|' + String(p.currency)) && seen.add(p.id + '|' + String(p.price) + '|' + String(p.currency)));
  }).catch(() => {});
})();
