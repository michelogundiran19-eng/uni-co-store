/* Public directory of actual published UNI-CO stores. No sample sellers are fabricated. */
(() => {
  const grid = document.getElementById('storeDirectoryGrid');
  const search = document.getElementById('storeDirectorySearch');
  const count = document.getElementById('storeDirectoryCount');
  const empty = document.getElementById('storeDirectoryEmpty');
  if (!grid || !search || !count || !empty) return;

  let stores = [];
  let filter = 'all';
  const $ = id => document.getElementById(id);

  function makeCard(store) {
    const card = document.createElement('article');
    card.className = 'store-directory-card';
    const mark = document.createElement('div');
    mark.className = 'store-directory-mark';
    mark.textContent = String(store.name || 'U').trim().slice(0, 1).toUpperCase();
    const info = document.createElement('div');
    info.className = 'store-directory-info';
    const title = document.createElement('h3');
    title.textContent = store.name || 'UNI-CO store';
    const location = document.createElement('p');
    location.textContent = [store.country_code, store.default_currency].filter(Boolean).join(' · ') || 'Location not provided';
    const meta = document.createElement('div');
    meta.className = 'store-directory-meta';
    const type = document.createElement('span');
    type.className = 'store-type-badge';
    type.textContent = store.store_type === 'business' ? 'Business / company' : 'Independent seller';
    meta.append(type);
    if (store.verification_status === 'verified') {
      const verified = document.createElement('span');
      verified.className = 'store-verified-badge';
      verified.textContent = '✓ Verified business';
      meta.append(verified);
    }
    info.append(title, location, meta);
    card.append(mark, info);
    return card;
  }

  function render() {
    const term = search.value.trim().toLocaleLowerCase();
    const visible = stores.filter(store => {
      const matchesType = filter === 'all' || (store.store_type || 'individual') === filter;
      const text = [store.name, store.description, store.country_code, store.default_currency].filter(Boolean).join(' ').toLocaleLowerCase();
      return matchesType && text.includes(term);
    });
    grid.replaceChildren(...visible.map(makeCard));
    empty.hidden = visible.length > 0;
    empty.textContent = stores.length
      ? 'No stores match your search. Try another name or store type.'
      : 'No stores have been published yet. Independent sellers and companies can open a store here.';
    count.textContent = stores.length + (stores.length === 1 ? ' published store' : ' published stores');
  }

  search.addEventListener('input', render);
  document.querySelectorAll('[data-store-filter]').forEach(button => {
    button.addEventListener('click', () => {
      filter = button.dataset.storeFilter;
      document.querySelectorAll('[data-store-filter]').forEach(item => item.classList.toggle('active', item === button));
      render();
    });
  });
  ['sellerStart', 'heroOpenStore', 'directoryOpenStore'].forEach(id => {
    const button = $(id);
    if (button) button.addEventListener('click', () => $('sellerStart')?.click());
  });

  fetch('/api/stores', { headers: { Accept: 'application/json' }, cache: 'no-store' })
    .then(async response => {
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Store directory is not connected yet.');
      return data;
    })
    .then(data => { stores = Array.isArray(data.stores) ? data.stores : []; render(); })
    .catch(() => {
      stores = [];
      grid.replaceChildren();
      empty.hidden = false;
      empty.textContent = 'The store directory is temporarily unavailable. Please try again later.';
      count.textContent = 'Store directory unavailable';
    });
})();
