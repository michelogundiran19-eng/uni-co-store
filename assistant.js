/* UNI-CO AI: marketplace catalogue + public internet research. */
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
        link.href = source.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
        link.textContent = source.title || 'Open source';
        const snippet = document.createElement('span'); snippet.textContent = source.content || '';
        card.append(link); if (snippet.textContent) card.append(snippet); node.append(card);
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
  const searchWeb = async query => {
    const response = await fetch('/api/ai-search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'Internet search is unavailable.');
    return data;
  };
  const handle = async q => {
    const query = norm(q);
    const words = tokens(q);
    const matching = catalogue.map(p => ({ p, s: score(p, words) }))
      .filter(x => x.s > 0).sort((a, b) => b.s - a.s).map(x => x.p);
    const budget = parseBudget(q);
    const compare = /\b(compare|comparison|cheapest|lowest price|prices)\b/.test(query);
    const recommend = /\b(recommend|suggest|best|good|buy|choose|budget)\b/.test(query) || budget !== null;
    const all = /\b(all products|available products|what products|show products|find products)\b/.test(query);

    let localItems = [];
    let localIntro = '';
    if (compare) {
      localItems = (matching.length ? matching : catalogue).slice().sort((a, b) => Number(a.price) - Number(b.price)).slice(0, 5);
      if (localItems.length) localIntro = 'UNI-CO catalogue matches, ordered from lowest listed price. Confirm that specifications are comparable before choosing.';
    } else if (recommend) {
      let list = matching.length ? matching : catalogue.slice();
      if (budget !== null) list = list.filter(p => Number(p.price) <= budget);
      localItems = list.slice().sort((a, b) => Number(a.price) - Number(b.price)).slice(0, 5);
      if (localItems.length) localIntro = 'These are the closest matches in UNI-CO STORE, sorted by listed price.';
      else if (catalogue.length) localIntro = 'I could not find a matching UNI-CO listing within that budget.';
    } else if (all) {
      localItems = catalogue.slice(0, 5);
      if (localItems.length) localIntro = 'Products currently listed in the UNI-CO catalogue.';
    } else if (matching.length) {
      localItems = matching.slice(0, 3);
      const p = localItems[0];
      localIntro = 'I found a likely UNI-CO listing. ' + [p.description, p.category ? 'Category: ' + p.category : '', p.condition ? 'Condition: ' + p.condition : '', Number(p.stock_quantity) > 0 ? 'Listed in stock' : 'Availability not confirmed'].filter(Boolean).join(' ') + ' Details are limited to what the seller listing provides.';
    } else if (!catalogue.length) {
      localIntro = 'The UNI-CO catalogue is empty or unavailable right now; I will still check the public internet.';
    } else {
      localIntro = 'I did not find a matching product in the current UNI-CO catalogue, so I am checking the public internet too.';
    }

    try {
      const web = await searchWeb(q);
      const parts = [];
      if (localIntro) parts.push(localIntro);
      if (web.answer) parts.push('Internet research: ' + web.answer);
      else if (web.results?.length) parts.push('I found these relevant public webpages. Open the sources to read more.');
      if (!web.results?.length && !web.answer) parts.push('The search returned no useful public webpages.');
      addMessage(parts.join('\n\n'), 'assistant', localItems, web.results || []);
    } catch (error) {
      const message = error.message || 'Internet search is temporarily unavailable.';
      const parts = [];
      if (localIntro) parts.push(localIntro);
      parts.push(message);
      if (localItems.length) parts.push('Here are the UNI-CO marketplace results I could retrieve.');
      addMessage(parts.join('\n\n'), 'assistant', localItems);
    }
  };
  const submit = q => {
    const text = q.trim();
    if (!text || busy) return;
    addMessage(text, 'user');
    input.value = '';
    busy = true; input.disabled = true;
    const send = form.querySelector('button[type="submit"]'); if (send) send.disabled = true;
    addMessage('Searching UNI-CO STORE and the public internet…', 'assistant');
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
    fetch('/api/products', { headers: { Accept: 'application/json' }, cache: 'no-store' }),
    fetch('/api/partner-products', { headers: { Accept: 'application/json' }, cache: 'no-store' })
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
