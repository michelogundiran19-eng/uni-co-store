/* UNI-CO STORE public catalogue.
 * This frontend never invents products or trusts browser-local listings.
 * Listings are returned by the same-origin serverless API from Supabase.
 */
const grid = document.getElementById('productGrid');
const empty = document.getElementById('emptyState');
const status = document.getElementById('catalogueStatus');
const search = document.getElementById('productSearch');
const sort = document.getElementById('sortSelect');
const categories = [...document.querySelectorAll('.category-card')];
const storesGrid = document.getElementById('storesGrid');
const storesEmpty = document.getElementById('storesEmpty');
const storeCount = document.getElementById('storeCount');
const storeSearch = document.getElementById('storeSearch');
const menuButton = document.getElementById('menuBtn');
const nav = document.querySelector('.desktop-nav');
let products = [];
let allStores = [];
let activeCategory = 'All';
let cartItems = [];
try { cartItems = JSON.parse(localStorage.getItem('unico-cart') || '[]'); } catch { cartItems = []; }

function saveCart() {
  try { localStorage.setItem('unico-cart', JSON.stringify(cartItems)); } catch {}
  const button = document.getElementById('cartBtn');
  if (button) button.innerHTML = 'Cart <span>' + cartItems.reduce((n, item) => n + item.quantity, 0) + '</span>';
}

function addToCart(product) {
  if (!product || !product.id) return showToast('This product cannot be added right now.');
  const existing = cartItems.find(item => item.id === product.id);
  if (existing) existing.quantity = Math.min(existing.quantity + 1, Number(product.stock_quantity) || 1);
  else cartItems.push({
    id: product.id, name: product.name || 'Product',
    price: Number(product.price), currency: product.currency || 'NGN',
    quantity: 1, stock: Number(product.stock_quantity) || 1,
    storeName: product.original_seller_store?.name || product.store?.name || 'UNI-CO seller',
    isExternalPartner: product.is_external_partner === true
  });
  saveCart();
  showToast('Added to your UNI-CO cart.');
}

function openCart() {
  let overlay = document.getElementById('cartOverlay');
  if (!overlay) {
    overlay = document.createElement('section');
    overlay.id = 'cartOverlay';
    overlay.className = 'detail-overlay';
    overlay.hidden = true;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Your UNI-CO shopping cart');
    overlay.innerHTML = '<div class="detail-panel cart-panel"><button class="detail-close" type="button" aria-label="Close">×</button><div class="eyebrow">YOUR UNI-CO BAG</div><h2>Your cart</h2><div class="cart-items"></div><p class="cart-checkout-note">Your cart saves items from UNI-CO sellers and approved partner catalogues. Partner checkout and payments are not enabled until each partner authorizes order processing.</p></div>';
    document.body.appendChild(overlay);
    overlay.querySelector('.detail-close').addEventListener('click', () => { overlay.hidden = true; });
    overlay.addEventListener('click', event => { if (event.target === overlay) overlay.hidden = true; });
  }
  const host = overlay.querySelector('.cart-items');
  host.replaceChildren();
  if (!cartItems.length) {
    const emptyCart = document.createElement('p');
    emptyCart.className = 'detail-description';
    emptyCart.textContent = 'Your cart is empty. Explore products and add something you like.';
    host.append(emptyCart);
  }
  cartItems.forEach(item => {
    const row = document.createElement('div');
    row.className = 'cart-line';
    const details = document.createElement('div');
    const name = document.createElement('b');
    name.textContent = item.name;
    const seller = document.createElement('small');
    seller.textContent = 'Seller: ' + item.storeName;
    const price = document.createElement('span');
    price.textContent = formatPrice(item.price, item.currency) + ' × ' + item.quantity;
    details.append(name, seller);
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'seller-secondary';
    remove.textContent = 'Remove';
    remove.addEventListener('click', () => {
      cartItems = cartItems.filter(entry => entry.id !== item.id);
      saveCart();
      openCart();
    });
    row.append(details, price, remove);
    host.append(row);
  });
  overlay.hidden = false;
}


function showToast(message) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove('show'), 2600);
}

function formatPrice(amount, currency) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return 'Price unavailable';
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: String(currency || 'USD').trim(),
      maximumFractionDigits: 2
    }).format(value);
  } catch {
    return String(currency || '') + ' ' + value.toLocaleString();
  }
}

function makeProductCard(product) {
  const card = document.createElement('article');
  card.className = 'product-card';

  const image = document.createElement('div');
  image.className = 'product-image image-home';
  if (Array.isArray(product.images) && product.images[0]) {
    const url = String(product.images[0]);
    if (/^https:\/\//i.test(url)) {
      image.style.backgroundImage = 'linear-gradient(180deg,transparent,rgba(0,0,0,.2)),url("' + url.replace(/["\\]/g, '') + '")';
      image.style.backgroundSize = 'cover';
      image.style.backgroundPosition = 'center';
    }
  } else {
    const visual = document.createElement('div');
    visual.className = 'product-visual';
    visual.textContent = '✦';
    image.appendChild(visual);
  }

  const info = document.createElement('div');
  info.className = 'product-info';
  const name = document.createElement('h3');
  name.textContent = product.name || 'Untitled product';
  const description = document.createElement('p');
  description.className = 'product-description';
  description.textContent = String(product.description || '').trim();
  const store = document.createElement('div');
  store.className = 'store-name';
  store.textContent = 'Available in ' + (product.store?.name || 'this store');
  const seller = document.createElement('small');
  seller.className = 'seller-stock-note';
  const originalCompany = product.original_seller_store?.name || product.store?.name || 'Independent seller';
  seller.textContent = product.is_external_partner
    ? 'Partner catalogue · ' + originalCompany
    : product.is_shared_listing
      ? 'Original seller: ' + originalCompany
      : 'Sold by: ' + originalCompany;
  const bottom = document.createElement('div');
  bottom.className = 'product-bottom';
  const price = document.createElement('b');
  price.textContent = formatPrice(product.price, product.currency);
  const category = document.createElement('span');
  category.textContent = product.category || 'Other';
  bottom.append(price, category);
  info.append(name);
  if (description.textContent) info.appendChild(description);
  info.append(store, seller);
  if (product.is_external_partner) {
    const partnerNote = document.createElement('small');
    partnerNote.className = 'seller-stock-note';
    partnerNote.textContent = 'Partner listing · order integration pending';
    info.appendChild(partnerNote);
  }
  if (product.is_shared_listing) {
    const shared = document.createElement('small');
    shared.className = 'seller-stock-note';
    shared.textContent = 'Shared listing · Original seller keeps ownership';
    info.appendChild(shared);
  }
  info.appendChild(bottom);

  if (product.stock_quantity > 0) {
    const stock = document.createElement('small');
    stock.className = 'seller-stock-note';
    stock.textContent = 'In stock';
    info.appendChild(stock);
  }

  const addButton = document.createElement('button');
  addButton.type = 'button';
  addButton.className = 'product-add-btn';
  addButton.textContent = 'Add to UNI-CO cart +';
  addButton.disabled = !(Number(product.stock_quantity) > 0);
  addButton.addEventListener('click', () => addToCart(product));
  info.appendChild(addButton);

  card.append(image, info);
  return card;
}

function renderProducts() {
  const term = search.value.trim().toLocaleLowerCase();
  let visible = products.filter(product => {
    const categoryMatch = activeCategory === 'All' ||
      String(product.category || '').toLocaleLowerCase() === activeCategory.toLocaleLowerCase();
    const searchText = [product.name, product.description, product.category, product.store?.name]
      .filter(Boolean).join(' ').toLocaleLowerCase();
    return categoryMatch && searchText.includes(term);
  });

  if (sort.value === 'low') visible.sort((a, b) => Number(a.price) - Number(b.price));
  if (sort.value === 'high') visible.sort((a, b) => Number(b.price) - Number(a.price));

  grid.replaceChildren(...visible.map(makeProductCard));
  empty.hidden = visible.length > 0;
  if (visible.length === 0 && products.length > 0) {
    empty.textContent = 'No verified listings match that search. Try another term or category.';
  } else if (products.length === 0) {
    empty.textContent = 'There are no published seller products yet. Once real stores publish products, they will appear here.';
  }
}

categories.forEach(button => button.addEventListener('click', () => {
  activeCategory = button.dataset.category || 'All';
  categories.forEach(item => item.classList.toggle('selected', item === button));
  renderProducts();
}));
search.addEventListener('input', renderProducts);
sort.addEventListener('change', renderProducts);

document.querySelector('.search-toggle').addEventListener('click', () => {
  search.focus();
  document.getElementById('products').scrollIntoView({ behavior: 'smooth' });
});
document.getElementById('accountBtn').addEventListener('click', () => {
  document.getElementById('sellerStart')?.click();
});
document.getElementById('cartBtn').addEventListener('click', openCart);
saveCart();

menuButton.addEventListener('click', () => {
  const open = menuButton.getAttribute('aria-expanded') === 'true';
  menuButton.setAttribute('aria-expanded', String(!open));
  nav.classList.toggle('mobile-open', !open);
  menuButton.setAttribute('aria-label', open ? 'Open menu' : 'Close menu');
});
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  nav.classList.remove('mobile-open');
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-label', 'Open menu');
}));

function makeStoreCard(store) {
  const card = document.createElement('article');
  card.className = 'store-card';
  const mark = document.createElement('div');
  mark.className = 'store-card-mark';
  mark.textContent = (store.name || 'S').trim().charAt(0).toUpperCase();
  const details = document.createElement('div');
  details.className = 'store-card-details';
  const name = document.createElement('h3');
  name.textContent = store.name || 'Independent store';
  const description = document.createElement('p');
  description.textContent = store.description || 'Independent seller on UNI-CO STORE.';
  const meta = document.createElement('small');
  meta.textContent = (store.country_code ? store.country_code.trim().toUpperCase() : 'Worldwide') + ' · ' + (store.default_currency || 'NGN').trim();
  details.append(name, description, meta);
  const open = document.createElement('button');
  open.type = 'button';
  open.className = 'store-open-btn';
  open.textContent = 'Visit store →';
  open.addEventListener('click', () => openStorefront(store));
  details.appendChild(open);
  card.append(mark, details);
  return card;
}

function openStorefront(store) {
  let overlay = document.getElementById('storefrontOverlay');
  if (!overlay) {
    overlay = document.createElement('section');
    overlay.id = 'storefrontOverlay';
    overlay.className = 'detail-overlay storefront-overlay';
    overlay.hidden = true;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Storefront');
    overlay.innerHTML = '<div class="detail-panel storefront-panel"><button class="detail-close" type="button" aria-label="Close">×</button><div class="eyebrow">UNI-CO STORE</div><div class="storefront-content"></div></div>';
    document.body.appendChild(overlay);
    overlay.querySelector('.detail-close').addEventListener('click', () => { overlay.hidden = true; });
    overlay.addEventListener('click', event => { if (event.target === overlay) overlay.hidden = true; });
  }
  const host = overlay.querySelector('.storefront-content');
  host.replaceChildren();
  const heading = document.createElement('h2');
  heading.textContent = store.name || 'Independent store';
  const description = document.createElement('p');
  description.className = 'detail-description';
  description.textContent = store.description || 'Discover products from this independent UNI-CO seller.';
  const meta = document.createElement('p');
  meta.className = 'detail-store';
  meta.textContent = (store.country_code || 'Worldwide') + ' · ' + (store.default_currency || 'NGN');
  const productsHeading = document.createElement('h3');
  productsHeading.textContent = 'Products in this store';
  productsHeading.style.marginTop = '24px';
  const storeProducts = products.filter(product => product.store && product.store.id === store.id);
  const list = document.createElement('div');
  list.className = 'storefront-products';
  if (!storeProducts.length) {
    const note = document.createElement('p');
    note.className = 'detail-description';
    note.textContent = 'This store has not published any available products yet.';
    list.appendChild(note);
  } else {
    storeProducts.forEach(product => {
      const row = document.createElement('div');
      row.className = 'storefront-product-row';
      const name = document.createElement('b');
      name.textContent = product.name || 'Untitled product';
      const price = document.createElement('span');
      price.textContent = formatPrice(product.price, product.currency);
      row.append(name, price);
      list.appendChild(row);
    });
  }
  host.append(heading, description, meta, productsHeading, list);
  overlay.hidden = false;
}

function renderStores() {
  const term = (storeSearch?.value || '').trim().toLocaleLowerCase();
  const visible = allStores.filter(store => [store.name, store.description, store.country_code, store.default_currency]
    .filter(Boolean).join(' ').toLocaleLowerCase().includes(term));
  storesGrid.replaceChildren(...visible.map(makeStoreCard));
  storeCount.textContent = allStores.length + (allStores.length === 1 ? ' published store worldwide' : ' published stores worldwide');
  storesEmpty.hidden = visible.length > 0;
  if (visible.length) { storesEmpty.textContent = ''; return; }
  if (allStores.length) {
    storesEmpty.textContent = 'No published stores match that search. Try another store name or country.';
    return;
  }
  storesEmpty.textContent = 'No stores have been published yet. Create the first store to make it appear here.';
  const create = document.createElement('button');
  create.type = 'button';
  create.className = 'primary-btn empty-create-store';
  create.textContent = 'Create the first store →';
  create.addEventListener('click', () => document.getElementById('sellerStart')?.click());
  storesEmpty.appendChild(create);
}

storeSearch?.addEventListener('input', renderStores);

async function loadStores() {
  storesEmpty.hidden = false;
  storesEmpty.textContent = 'Loading published stores worldwide…';
  try {
    const response = await fetch('/api/stores', { headers: { Accept: 'application/json' }, cache: 'no-store' });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || 'Store directory unavailable.');
    allStores = Array.isArray(payload.stores) ? payload.stores : [];
    renderStores();
  } catch (error) {
    allStores = [];
    storesGrid.replaceChildren();
    storesEmpty.hidden = false;
    storesEmpty.textContent = 'The live store directory could not be loaded. ' + (error.message || '');
    storeCount.textContent = 'Stores unavailable';
  }
}

async function loadCatalogue() {
  empty.hidden = false;
  empty.textContent = 'Loading products from UNI-CO sellers and connected partner stores…';
  status.textContent = 'Connecting to authorized product catalogues.';
  const [ownResult, partnerResult] = await Promise.allSettled([
    fetch('/api/products', { headers: { Accept: 'application/json' }, cache: 'no-store' }),
    fetch('/api/partner-products', { headers: { Accept: 'application/json' }, cache: 'no-store' })
  ]);
  let ownProducts = [];
  let partnerProducts = [];
  let ownReady = false;
  let partnerInfo = null;
  if (ownResult.status === 'fulfilled' && ownResult.value.ok) {
    const payload = await ownResult.value.json().catch(() => ({}));
    ownProducts = Array.isArray(payload.products) ? payload.products : [];
    ownReady = true;
  }
  if (partnerResult.status === 'fulfilled' && partnerResult.value.ok) {
    partnerInfo = await partnerResult.value.json().catch(() => ({}));
    partnerProducts = Array.isArray(partnerInfo.products) ? partnerInfo.products : [];
  }
  products = [...ownProducts, ...partnerProducts];
  renderProducts();
  const connected = Number(partnerInfo?.configured_partners || 0);
  const partnerCount = partnerProducts.length;
  if (!ownReady && !partnerInfo) {
    status.textContent = 'Catalogue connection unavailable. No sample or invented products are displayed.';
    empty.textContent = 'The live product catalogue could not be reached. Please try again later.';
  } else if (products.length) {
    status.textContent = ownProducts.length + ' UNI-CO seller products · ' +
      partnerCount + ' partner products from ' + connected + ' configured partner feeds.';
  } else if (connected === 0) {
    status.textContent = 'UNI-CO seller catalogue is connected. External partner feeds still need authorization and configuration.';
    empty.textContent = 'No sellers have published products yet, and no external partner feeds are connected. Products will appear here as soon as authorized sellers or partners publish their catalogues.';
  } else {
    status.textContent = 'Partner feeds are configured, but no available products were returned.';
    empty.textContent = 'No in-stock products were found in the connected catalogues.';
  }
}

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    nav.classList.remove('mobile-open');
    menuButton.setAttribute('aria-expanded', 'false');
  }
});

loadStores();
loadCatalogue();
