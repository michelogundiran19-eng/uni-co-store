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
const menuButton = document.getElementById('menuBtn');
const nav = document.querySelector('.desktop-nav');
let products = [];
let activeCategory = 'All';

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
  seller.textContent = product.is_shared_listing
    ? 'Original seller: ' + originalCompany
    : 'Sold by: ' + originalCompany;
  const bottom = document.createElement('div');
  bottom.className = 'product-bottom';
  const price = document.createElement('b');
  price.textContent = formatPrice(product.price, product.currency);
  const category = document.createElement('span');
  category.textContent = product.category || 'Other';
  bottom.append(price, category);
  info.append(name);\n  if (description.textContent) info.appendChild(description);\n  info.append(store, seller);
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
  showToast('Secure account registration is not connected yet.');
});
document.getElementById('cartBtn').addEventListener('click', () => {
  showToast('Cart and secure checkout are not available until payment services are connected.');
});
document.getElementById('sellerStart')?.addEventListener('click', event => {
  event.preventDefault();
  showToast('Seller registration will open after secure accounts and store ownership are configured.');
});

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
  card.append(mark, details);
  return card;
}

async function loadStores() {
  storesEmpty.hidden = false;
  storesEmpty.textContent = 'Loading published stores…';
  try {
    const response = await fetch('/api/stores', { headers: { Accept: 'application/json' }, cache: 'no-store' });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || 'Store directory unavailable.');
    const stores = Array.isArray(payload.stores) ? payload.stores : [];
    storesGrid.replaceChildren(...stores.map(makeStoreCard));
    storeCount.textContent = stores.length + (stores.length === 1 ? ' published store' : ' published stores');
    storesEmpty.hidden = stores.length > 0;
    storesEmpty.textContent = 'No stores have published on UNI-CO yet. This directory only shows real seller stores after their owners create and publish them.';
  } catch (error) {
    storesGrid.replaceChildren();
    storesEmpty.hidden = false;
    storesEmpty.textContent = 'The live store directory could not be loaded. ' + (error.message || '');
    storeCount.textContent = 'Stores unavailable';
  }
}

async function loadCatalogue() {
  empty.hidden = false;
  empty.textContent = 'Loading verified seller listings…';
  status.textContent = 'Connecting to the live seller catalogue.';
  try {
    const response = await fetch('/api/products', {
      headers: { Accept: 'application/json' },
      cache: 'no-store'
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(payload.error || 'The live catalogue is not configured yet.');
    }
    products = Array.isArray(payload.products) ? payload.products : [];
    status.textContent = payload.source === 'supabase'
      ? 'Live catalogue · Published products from connected independent stores.'
      : 'Catalogue source unavailable.';
    renderProducts();
  } catch (error) {
    products = [];
    grid.replaceChildren();
    empty.hidden = false;
    empty.textContent = 'The live product catalogue is not connected yet. No sample or invented products are being shown.';
    status.textContent = error.message || 'Catalogue temporarily unavailable.';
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
