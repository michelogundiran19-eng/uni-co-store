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
    routeHost.innerHTML = "\n<div class=\"unico-home\">\n  <section class=\"unico-home-hero\" aria-labelledby=\"unico-home-title\">\n    <div class=\"unico-home-copy\">\n      <span class=\"unico-home-eyebrow\"><i></i> ONE MARKETPLACE. MANY STORES.</span>\n      <h1 id=\"unico-home-title\">A world of choice.<br><em>One place to discover.</em></h1>\n      <p class=\"unico-home-lead\">Explore products from independent sellers and participating businesses in one connected marketplace. Discover new stores, compare listings and find what matters to you.</p>\n      <div class=\"unico-home-actions\">\n        <a class=\"unico-home-primary\" href=\"#/discover\">Explore the marketplace <span aria-hidden=\"true\">↗</span></a>\n        <a class=\"unico-home-secondary\" href=\"#/connect\">Bring your store <span aria-hidden=\"true\">→</span></a>\n      </div>\n      <div class=\"unico-home-note\"><span aria-hidden=\"true\">✦</span> Product sharing is always controlled by the original seller.</div>\n    </div>\n    <div class=\"unico-home-art\" aria-label=\"UNI-CO STORE connected marketplace illustration\">\n      <div class=\"unico-home-ring unico-home-ring-one\"></div>\n      <div class=\"unico-home-ring unico-home-ring-two\"></div>\n      <div class=\"unico-home-panel\">\n        <div class=\"unico-home-panel-top\"><span class=\"unico-home-mark\">U</span><span>THE CONNECTED MARKETPLACE</span><span class=\"unico-home-live-dot\"></span></div>\n        <div class=\"unico-home-panel-brand\">UNI-CO<br><em>STORE</em></div>\n        <div class=\"unico-home-panel-line\"></div>\n        <div class=\"unico-home-panel-bottom\"><span>DISCOVER</span><b>·</b><span>CONNECT</span><b>·</b><span>GROW</span></div>\n      </div>\n      <div class=\"unico-home-float unico-home-float-top\"><span class=\"unico-home-float-symbol\">◇</span><span><b>One catalogue</b><small>Many participating stores</small></span></div>\n      <div class=\"unico-home-float unico-home-float-bottom\"><span class=\"unico-home-float-symbol\">✦</span><span><b>Seller-led sharing</b><small>Owners approve placement</small></span></div>\n      <div class=\"unico-home-art-caption\">SHOP SMARTER. CONNECT FURTHER.</div>\n    </div>\n  </section>\n\n  <section class=\"unico-home-benefits\" aria-label=\"Marketplace highlights\">\n    <div><span>01</span><b>Discover</b><small>Find products in one catalogue</small></div>\n    <div><span>02</span><b>Explore</b><small>Meet participating businesses</small></div>\n    <div><span>03</span><b>Connect</b><small>Bring your store to UNI-CO</small></div>\n    <div><span>04</span><b>Share</b><small>Keep sellers in control</small></div>\n  </section>\n\n  <section class=\"unico-home-discover\" aria-labelledby=\"unico-home-discover-title\">\n    <div class=\"unico-home-section-heading\">\n      <div><span class=\"unico-home-eyebrow\">YOUR NEXT DISCOVERY STARTS HERE</span><h2 id=\"unico-home-discover-title\">Explore UNI-CO</h2><p>Start with what you need today. There is a place for shoppers, sellers and growing businesses.</p></div>\n      <a href=\"#/discover\" class=\"unico-home-text-link\">Browse catalogue <span aria-hidden=\"true\">↗</span></a>\n    </div>\n    <div class=\"unico-home-cards\">\n      <a class=\"unico-home-card unico-home-card-products\" href=\"#/discover\">\n        <span class=\"unico-home-card-index\">01 / FOR EVERYDAY DISCOVERY</span><span class=\"unico-home-card-icon\">⌕</span>\n        <b>Discover products</b><p>Search the central catalogue and explore available listings from participating sellers.</p><span class=\"unico-home-card-link\">Explore products <i aria-hidden=\"true\">→</i></span>\n      </a>\n      <a class=\"unico-home-card unico-home-card-companies\" href=\"#/companies\">\n        <span class=\"unico-home-card-index\">02 / MEET THE BUSINESSES</span><span class=\"unico-home-card-icon\">▦</span>\n        <b>Explore companies</b><p>Find published stores and learn more about the businesses behind their listings.</p><span class=\"unico-home-card-link\">Meet the sellers <i aria-hidden=\"true\">→</i></span>\n      </a>\n      <a class=\"unico-home-card unico-home-card-sellers\" href=\"#/connect\">\n        <span class=\"unico-home-card-index\">03 / BUILT FOR SELLERS</span><span class=\"unico-home-card-icon\">◇</span>\n        <b>Connect your store</b><p>Create your seller presence and request approved placement across the marketplace.</p><span class=\"unico-home-card-link\">Get started <i aria-hidden=\"true\">→</i></span>\n      </a>\n    </div>\n  </section>\n\n  <section class=\"unico-home-how\" aria-labelledby=\"unico-home-how-title\">\n    <div class=\"unico-home-how-intro\"><span class=\"unico-home-eyebrow\">SIMPLE BY DESIGN</span><h2 id=\"unico-home-how-title\">One marketplace.<br><em>Clear connections.</em></h2><p>UNI-CO brings shoppers and sellers together while keeping product ownership and sharing permissions clear.</p><a href=\"#/connect\" class=\"unico-home-text-link\">How sellers get started <span aria-hidden=\"true\">↗</span></a></div>\n    <div class=\"unico-home-steps\">\n      <article><span>01</span><div><b>Discover</b><p>Browse products and explore participating stores.</p></div></article>\n      <article><span>02</span><div><b>Connect</b><p>Sellers create a store and publish their own listings.</p></div></article>\n      <article><span>03</span><div><b>Approve</b><p>Original sellers decide where their products may appear.</p></div></article>\n    </div>\n  </section>\n\n  <section class=\"unico-home-cta\">\n    <div><span class=\"unico-home-eyebrow\">YOUR STORE. YOUR NEXT CHAPTER.</span><h2>Bring your business<br>into <em>one connected place.</em></h2><p>Build your UNI-CO store presence and manage your listings from the seller workspace.</p></div>\n    <a class=\"unico-home-primary\" href=\"#/connect\">Connect your store <span aria-hidden=\"true\">↗</span></a>\n  </section>\n</div>";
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
    routeHost.innerHTML = '<section class="market-page-heading"><span class="eyebrow">YOUR UNI-CO IDENTITY</span><h1>Your account</h1><p>Use one UNI-CO account to shop and manage a store.</p></section><section class="market-ai-card"><div class="market-ai-symbol">◇</div><h2>Sign in or create your account</h2><p>Use the same account for shopping and selling. Existing members can sign in with their email and password, or request a one-time email link from the sign-in panel.</p><div class="market-hero-actions"><button class="primary-btn" id="accountCreateButton" type="button">Create account <span>→</span></button><button class="outline-btn" id="accountSignInButton" type="button">Sign in</button></div><p class="key-account-footnote">Your secure account sign-in is available here. Order history, saved addresses and live checkout will appear when those marketplace services are released.</p></section>';
    document.getElementById('accountCreateButton')?.addEventListener('click', () => window.openUniCoAccount?.('signup'));
    document.getElementById('accountSignInButton')?.addEventListener('click', () => window.openUniCoAccount?.('login'));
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