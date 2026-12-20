/* UNI-CO AI: one clear answer, friendly language, web research and marketplace context. */
(() => {
  const launch = document.getElementById('unicoAiLaunch');
  const panel = document.getElementById('unicoAiPanel');
  const close = document.getElementById('unicoAiClose');
  const form = document.getElementById('unicoAiForm');
  const input = document.getElementById('unicoAiInput');
  const messages = document.getElementById('unicoAiMessages');
  if (!launch || !panel || !form || !input || !messages) return;

  let catalogue = [];
  let history = [];
  let busy = false;

  const money = product => {
    const amount = Number(product.price);
    if (!Number.isFinite(amount)) return 'Price unavailable';
    try {
      return new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency: product.currency || 'NGN',
        maximumFractionDigits: 2
      }).format(amount);
    } catch {
      return String(product.currency || '') + ' ' + amount.toLocaleString();
    }
  };

  const addMessage = (text, who = 'assistant', products = [], sources = []) => {
    const node = document.createElement('div');
    node.className = 'unico-ai-message ' + who;
    const paragraph = document.createElement('p');
    paragraph.textContent = text;
    node.append(paragraph);

    products.slice(0, 4).forEach(product => {
      const card = document.createElement('div');
      card.className = 'unico-ai-result';
      const name = document.createElement('b');
      name.textContent = product.name || 'Product';
      const price = document.createElement('span');
      price.textContent = money(product);
      const detail = document.createElement('span');
      detail.textContent = [
        product.category,
        product.store?.name ? 'Store: ' + product.store.name : '',
        Number(product.stock_quantity) > 0 ? 'Listed in stock' : ''
      ].filter(Boolean).join(' · ');
      card.append(name, price);
      if (detail.textContent) card.append(detail);
      node.append(card);
    });

    if (sources.length) {
      const heading = document.createElement('strong');
      heading.className = 'unico-ai-sources-heading';
      heading.textContent = 'Sources';
      node.append(heading);
      sources.slice(0, 5).forEach(source => {
        const card = document.createElement('div');
        card.className = 'unico-ai-result unico-ai-web-result';
        const link = document.createElement('a');
        link.href = source.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = source.title || 'Open source';
        const snippet = document.createElement('span');
        snippet.textContent = source.content || '';
        card.append(link);
        if (snippet.textContent) card.append(snippet);
        node.append(card);
      });
    }
    messages.append(node);
    messages.scrollTop = messages.scrollHeight;
    return node;
  };

  const normalize = value => String(value || '')
    .toLocaleLowerCase()
    .replace(/[^a-z0-9\s₦]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const getMatches = query => {
    const words = normalize(query).split(' ')
      .filter(word => word.length > 2 && ![
        'the', 'and', 'for', 'with', 'from', 'show', 'find',
        'products', 'product', 'please', 'available', 'compare'
      ].includes(word));
    if (!words.length) return [];
    return catalogue.map(product => {
      const name = normalize(product.name);
      const details = normalize([
        product.name, product.description, product.category
      ].join(' '));
      const score = words.reduce((total, word) =>
        total + (details.includes(word) ? (name.includes(word) ? 3 : 1) : 0), 0);
      return { product, score };
    }).filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map(item => item.product);
  };

  const isGreeting = query =>
    /^(hi|hello|hey|good morning|good afternoon|good evening|how are you|what's up|whats up)[!.?\s]*$/i.test(query.trim());
  const isThanks = query =>
    /^(thanks|thank you|thx|thank u)[!.?\s]*$/i.test(query.trim());

  const askAssistant = async query => {
    const matches = getMatches(query);
    const response = await fetch('/api/ai-search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        messages: [...history, { role: 'user', content: query }].slice(-8),
        products: matches
      })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'I’m having trouble answering right now.');
    return { ...data, products: matches };
  };

  const submit = async value => {
    const query = String(value || '').trim();
    if (!query || busy) return;

    addMessage(query, 'user');
    input.value = '';

    if (isGreeting(query)) {
      const answer = 'Hi! 😊 I’m UNI-CO AI. I can help you find products, compare options and answer questions. What can I help you with?';
      addMessage(answer);
      history.push({ role: 'user', content: query }, { role: 'assistant', content: answer });
      return;
    }
    if (isThanks(query)) {
      const answer = 'You’re welcome! 😊 I’m here whenever you need a hand.';
      addMessage(answer);
      history.push({ role: 'user', content: query }, { role: 'assistant', content: answer });
      return;
    }

    busy = true;
    input.disabled = true;
    const send = form.querySelector('button[type="submit"]');
    if (send) send.disabled = true;
    const loading = addMessage('Let me check that for you…');
    try {
      const result = await askAssistant(query);
      loading.remove();
      addMessage(result.answer || 'I couldn’t find a clear answer. Try asking another way.', 'assistant', result.products, result.sources || []);
      history.push(
        { role: 'user', content: query },
        { role: 'assistant', content: result.answer || '' }
      );
      history = history.slice(-8);
      if (result.setup_required) {
        const note = document.createElement('small');
        note.className = 'unico-ai-footnote';
        note.textContent = 'Web search is working. Full AI answers will be enabled when the website’s AI key is configured.';
        messages.append(note);
      }
    } catch (error) {
      loading.remove();
      addMessage(error.message || 'I’m having a little trouble right now. Please try again.');
    } finally {
      busy = false;
      input.disabled = false;
      if (send) send.disabled = false;
      input.focus();
    }
  };

  launch.addEventListener('click', () => {
    panel.hidden = false;
    input.focus();
  });
  close?.addEventListener('click', () => { panel.hidden = true; });
  form.addEventListener('submit', event => {
    event.preventDefault();
    submit(input.value);
  });
  document.querySelectorAll('[data-ai-prompt]').forEach(button => {
    button.addEventListener('click', () => submit(button.dataset.aiPrompt || ''));
  });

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
    catalogue = catalogue.filter(product => {
      const key = product?.id + '|' + String(product?.price) + '|' + String(product?.currency);
      if (!product?.id || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }).catch(() => {});
})();
