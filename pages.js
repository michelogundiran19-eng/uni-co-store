(() => {
  const main = document.querySelector('main');
  const products = document.getElementById('products');
  const header = document.querySelector('.site-header');
  if (!main || !products || !header) return;

  const originalProducts = products;
  const routeHost = document.createElement('div');
  routeHost.id = 'routeView';
  main.replaceChildren(routeHost);

  const nav = document.createElement('nav');
  nav.className = 'market-nav';
  nav.setAttribute('aria-label', 'Main navigation');
  nav.innerHTML = [
    ['Home', '#/home'], ['Discover', '#/discover'], ['Companies', '#/companies'],
    ['Connect a store', '#/connect'], ['Cart', '#/cart'], ['Seller dashboard', '#/seller'],
    ['My account', '#/account'], ['UNI-CO AI', '#/ai']
  ].map(([label, href]) => '<a href="' + href + '">' + label + '</a>').join('');
  header.insertAdjacentElement('afterend', nav);

  const home = () => {
    routeHost.innerHTML = '<section class="market-hero"><div class="market-hero-copy"><span class="eyebrow">ONE MARKETPLACE. MANY STORES.</span><h1>Discover more.<br><em>Shop without borders.</em></h1><p>Explore products from independent sellers and connected stores in one place. When sellers approve sharing, their products can reach customers across the UNI-CO marketplace.</p><div class="market-hero-actions"><a class="primary-btn" href="#/discover">Explore products <span>→</span></a><a class="outline-btn" href="#/connect">Bring your store <span>↗</span></a></div><div class="market-proof"><span>✦</span> A connected marketplace built for buyers and sellers.</div></div><div class="market-hero-art"><div class="market-orbit"></div><div class="market-glass-card"><small>THE WORLD, IN ONE STORE</small><b>UNI-CO<br>STORE</b><span>DISCOVER · CONNECT · GROW</span></div><div class="market-float market-float-a">✦ <span>One global catalogue</span></div><div class="market-float market-float-b">◇ <span>Seller-approved sharing</span></div></div></section><section class="market-benefits"><div><b>01</b><span>Discover products</span></div><div><b>02</b><span>Explore companies</span></div><div><b>03</b><span>Connect your store</span></div><div><b>04</b><span>Shop across stores</span></div></section><section class="market-section"><div class="market-section-heading"><div><span class="eyebrow">START EXPLORING</span><h2>Everything begins here.</h2><p>Find products, discover sellers or bring your own store into UNI-CO.</p></div></div><div class="market-feature-grid"><a href="#/discover"><span>⌕</span><b>Discover products</b><small>Search the shared catalogue.</small></a><a href="#/companies"><span>▦</span><b>Explore companies</b><small>Find participating businesses.</small></a><a href="#/connect"><span>◇</span><b>Connect your store</b><small>Start building your presence.</small></a></div></section>';
  };

  const discover = () => {
    routeHost.innerHTML = '<section class="market-page-heading"><span class="eyebrow">THE UNI-CO CATALOGUE</span><h1>Discover products</h1><p>Search products published by UNI-CO sellers and approved partner feeds.</p></section>';
    routeHost.appendChild(originalProducts);
  };

  const companies = () => {
    routeHost.innerHTML = '<section class="market-page-heading"><span class="eyebrow">MEET THE SELLERS</span><h1>Explore companies</h1><p>Discover businesses participating in the UNI-CO marketplace.</p></section><section class="company-directory"><label class="company-directory-search"><span>⌕</span><input id="companySearch" type="search" placeholder="Search stores or businesses..." aria-label="Search stores or businesses"></label><p class="company-directory-status" id="companyDirectoryStatus" role="status" aria-live="polite">Loading published stores…</p><div class="company-directory-grid" id="companyDirectoryGrid"></div></section>';
    const grid = document.getElementById('companyDirectoryGrid');
    const status = document.getElementById('companyDirectoryStatus');
    const search = document.getElementById('companySearch');
    let stores = [];
    const renderStores = () => {
      const term = search.value.trim().toLocaleLowerCase();
      const visible = stores.filter(store =>
        [store.name, store.description, store.country_code, store.slug]
          .filter(Boolean).join(' ').toLocaleLowerCase().includes(term)
      );
      grid.replaceChildren();
      visible.forEach(store => {
        const card = document.createElement('article');
        card.className = 'company-directory-card';
        const mark = document.createElement('span');
        mark.className = 'company-directory-mark';
        mark.textContent = String(store.name || 'U').trim().slice(0, 1).toUpperCase();
        const name = document.createElement('h2');
        name.textContent = store.name || 'UNI-CO store';
        const description = document.createElement('p');
        description.textContent = store.description || 'A participating store on the UNI-CO marketplace.';
        const meta = document.createElement('small');
        const details = [store.country_code, store.default_currency].filter(Boolean);
        meta.textContent = details.join(' · ') || 'Participating store';
        const slug = document.createElement('span');
        slug.className = 'company-directory-slug';
        slug.textContent = 'uni-co.store/' + String(store.slug || '');
        card.append(mark, name, description, meta, slug);
        grid.append(card);
      });
      status.textContent = visible.length
        ? visible.length + (visible.length === 1 ? ' published store' : ' published stores')
        : stores.length
          ? 'No stores match that search. Try another name.'
          : 'No stores have been published yet. Once a seller publishes a store, it will appear here.';
    };
    search.addEventListener('input', renderStores);
    fetch('/api/stores', { headers: { Accept: 'application/json' }, cache: 'no-store' })
      .then(async response => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || 'The store directory is temporarily unavailable.');
        stores = Array.isArray(data.stores) ? data.stores : [];
        renderStores();
      })
      .catch(error => {
        status.textContent = error.message || 'Could not load published stores. Please try again later.';
      });
  };

  const connect = () => {
    routeHost.innerHTML = '<section class="market-page-heading"><span class="eyebrow">GROW WITH UNI-CO</span><h1>Connect your store</h1><p>Bring your business into a marketplace where approved products can be discovered across participating stores.</p></section><section class="market-connect-grid"><article><span>01</span><h2>Create your UNI-CO seller account</h2><p>Use the seller workspace to sign in and set up your store profile.</p></article><article><span>02</span><h2>Add your products</h2><p>Publish product details, prices, stock and an optional secure image link.</p></article><article><span>03</span><h2>Request cross-store placement</h2><p>Choose participating stores. Their owners must approve each request before your product appears there.</p></article></section><section class="market-note"><b>External store integrations</b><p>Shopify and WooCommerce connections are not active yet. For now, the available seller workflow supports creating a UNI-CO store and adding products manually. We will only enable external imports through authorized integrations.</p><button class="primary-btn" id="connectSellerButton" type="button">Open seller setup <span>→</span></button></section>';
    document.getElementById('connectSellerButton')?.addEventListener('click', () => document.getElementById('sellerStart')?.click());
  };

  const cart = () => {
    routeHost.innerHTML = '<section class="market-page-heading"><span class="eyebrow">YOUR SHOPPING BAG</span><h1>Global cart</h1><p>Keep track of items you have added from the UNI-CO catalogue.</p></section><section class="market-empty"><div class="market-empty-icon">◇</div><h2>Your cart is ready</h2><p>Open your cart to review or remove items. Checkout and payment collection are not enabled yet.</p><button class="primary-btn" id="openGlobalCart" type="button">View cart <span>→</span></button></section>';
    document.getElementById('openGlobalCart')?.addEventListener('click', () => document.getElementById('cartBtn')?.click());
  };

  const account = () => {
    routeHost.innerHTML = '<section class="key-account-page"><div class="key-account-card"><div class="key-account-brand"><span class="brand-mark">U</span><span>UNI-CO <small>STORE</small></span></div><div class="eyebrow">YOUR ACCOUNT KEY</div><h1>No email. No password.<br><em>Just your key.</em></h1><p class="key-account-intro">Your four-word key is designed to be your account sign-in credential.</p><div class="key-preview-only" role="status">ACCOUNT KEY PREVIEW — secure key sign-in is not connected yet. No account will be created from this screen.</div><div class="key-words" id="accountKeyWords"><span><small>1</small><b>••••••</b></span><span><small>2</small><b>••••••</b></span><span><small>3</small><b>••••••</b></span><span><small>4</small><b>••••••</b></span><p>Key generation is disabled until secure server-side account recovery is ready.</p></div><div class="key-actions"><button type="button" class="key-action" disabled>▢ COPY</button><button type="button" class="key-action" disabled>↓ SAVE AS FILE</button></div><label class="key-confirm-label">Confirm your four words</label><div class="key-confirm-grid"><input aria-label="First word" placeholder="1  word" disabled><input aria-label="Second word" placeholder="2  word" disabled><input aria-label="Third word" placeholder="3  word" disabled><input aria-label="Fourth word" placeholder="4  word" disabled></div><label class="key-saved-check"><input type="checkbox" disabled><span>I have saved my account key</span></label><button type="button" class="key-continue" disabled>CONTINUE TO DASHBOARD</button><button type="button" class="key-existing" id="existingAccountKey">Already have a key? <span>→</span></button><p class="key-account-footnote" id="keyAccountMessage">We will only activate this after the secure account-key service is implemented and tested.</p></div></section>';
    document.getElementById('existingAccountKey')?.addEventListener('click', () => {
      const note = document.getElementById('keyAccountMessage');
      if (note) note.textContent = 'Key sign-in is not connected yet. Your existing seller email sign-in remains separate and unchanged.';
    });
  };

  const seller = () => {
    routeHost.innerHTML = '<section class="market-page-heading"><span class="eyebrow">SELLER WORKSPACE</span><h1>Manage your business</h1><p>Create stores, publish products and manage cross-store placement requests.</p></section><section class="market-empty"><div class="market-empty-icon">▣</div><h2>Open your seller workspace</h2><p>Sign in to access your stores and product tools.</p><button class="primary-btn" id="openSellerWorkspace" type="button">Open seller dashboard <span>→</span></button></section>';
    document.getElementById('openSellerWorkspace')?.addEventListener('click', () => document.getElementById('sellerStart')?.click());
  };

  const ai = () => {
    routeHost.innerHTML = '<section class="market-page-heading"><span class="eyebrow">YOUR MARKETPLACE COMPANION</span><h1>UNI-CO AI</h1><p>Ask about products, compare listings or research information from the public web.</p></section><section class="market-ai-card"><div class="market-ai-symbol">✦</div><h2>What are you looking for?</h2><p>UNI-CO AI can help search the marketplace catalogue and public web sources. Always check the original source before making a purchase.</p><button class="primary-btn" id="openMarketAI" type="button">Start chatting <span>→</span></button></section>';
    document.getElementById('openMarketAI')?.addEventListener('click', () => document.getElementById('unicoAiLaunch')?.click());
  };

  const routes = { home, discover, companies, connect, cart, account, seller, ai };
  function render() {
    const path = location.hash.replace(/^#\/?/, '').split('/')[0] || 'home';
    const route = routes[path] || home;
    route();
    nav.querySelectorAll('a').forEach(link => {
      const active = link.hash.replace(/^#\/?/, '').split('/')[0] === path;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
  window.addEventListener('hashchange', render);
  document.querySelector('.search-toggle')?.addEventListener('click', () => { location.hash = '#/discover'; });
  document.querySelector('.brand')?.setAttribute('href', '#/home');
  document.querySelector('footer .brand')?.setAttribute('href', '#/home');
  render();
})();