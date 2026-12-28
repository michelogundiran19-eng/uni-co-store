/* UNI-CO STORE public catalogue.
 * This frontend never invents products or trusts browser-local listings.
 * Listings are returned by the same-origin serverless API from Supabase.
 */
const grid = document.getElementById('productGrid');
const empty = document.getElementById('emptyState');
const status = document.getElementById('catalogueStatus');
const search = document.getElementById('productSearch');
const sort = document.getElementById('sortSelect');
let products = [];
let cartItems = [];

async function fetchWithTimeout(url, options = {}, timeoutMs = 9000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}
function normalizeCartItems(value) {
  if (!Array.isArray(value)) return [];
  const normalized = new Map();
  for (const item of value.slice(0, 100)) {
    if (!item || typeof item !== 'object') continue;
    const id = String(item.id || '').trim();
    const name = String(item.name || '').trim().slice(0, 180);
    const currency = String(item.currency || '').trim().toUpperCase();
    const price = Number(item.price);
    const stock = Math.floor(Number(item.stock));
    const quantity = Math.floor(Number(item.quantity));
    if (!id || id.length > 120 || !name || !/^[A-Z]{3}$/.test(currency) || !Number.isFinite(price) || price < 0 || !Number.isInteger(stock) || stock < 1 || !Number.isInteger(quantity) || quantity < 1) continue;
    const previous = normalized.get(id);
    normalized.set(id, { id, name, currency, price, stock, quantity: Math.min(999, stock, quantity + (previous?.quantity || 0)), storeName: String(item.storeName || 'UNI-CO seller').slice(0, 120) });
  }
  return [...normalized.values()];
}
try { cartItems = normalizeCartItems(JSON.parse(localStorage.getItem('unico-cart') || '[]')); } catch { cartItems = []; }

function saveCart() {
  try { localStorage.setItem('unico-cart', JSON.stringify(cartItems)); } catch {}
  const button = document.getElementById('cartBtn');
  if (button) button.innerHTML = 'Cart <span>' + cartItems.reduce((n, item) => n + item.quantity, 0) + '</span>';
}

function addToCart(product) {
  if (!product || !product.id) return showToast('This product cannot be added right now.');
  if (product.is_external_partner === true) return showToast('Open partner listings on the partner website; UNI-CO checkout is not connected for them.');
  const price = Number(product.price);
  const stock = Math.floor(Number(product.stock_quantity));
  const currency = String(product.currency || '').trim().toUpperCase();
  if (!Number.isFinite(price) || price < 0 || !Number.isInteger(stock) || stock < 1 || !/^[A-Z]{3}$/.test(currency)) return showToast('This listing does not have valid price or stock details.');
  const existing = cartItems.find(item => item.id === product.id);
  if (existing) {
    if (existing.quantity >= Math.min(existing.stock, stock)) return showToast('You have reached the available quantity for this item.');
    existing.quantity += 1;
    existing.stock = Math.min(existing.stock, stock);
  } else cartItems.push({ id:String(product.id), name:String(product.name || 'Product').slice(0,180), price, currency, quantity:1, stock, storeName:product.original_seller_store?.name || product.store?.name || 'UNI-CO seller' });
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
    overlay.innerHTML = '<div class="detail-panel cart-panel"><button class="detail-close" type="button" aria-label="Close">×</button><div class="eyebrow">YOUR UNI-CO BAG</div><h2>Your cart</h2><div class="cart-items"></div><div class="cart-account-step"><h3>Continue with your UNI-CO account</h3><p>Create one account to shop and sell, or log in if you already have one.</p><div class="cart-account-actions"><button type="button" class="cart-create-account">Create account</button><button type="button" class="cart-login-account">Log in</button></div><p class="cart-checkout-note">Sign in to manage your account. Checkout is not connected, so this cart cannot place an order or collect payment yet.</p></div></div>';
    document.body.appendChild(overlay);
    const closeCart = () => { overlay.hidden = true; document.getElementById('cartBtn')?.focus(); };
    overlay.querySelector('.detail-close').addEventListener('click', closeCart);
    overlay.addEventListener('click', event => { if (event.target === overlay) closeCart(); });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !overlay.hidden) closeCart();
    });
    // Register these once when the cart dialog is created, not on every render.
    overlay.querySelector('.cart-create-account')?.addEventListener('click', () => {
      overlay.hidden = true;
      if (typeof window.openUniCoAccount === 'function') window.openUniCoAccount('signup');
      else showToast('Account access is loading. Please try again.');
    });
    overlay.querySelector('.cart-login-account')?.addEventListener('click', () => {
      overlay.hidden = true;
      if (typeof window.openUniCoAccount === 'function') window.openUniCoAccount('login');
      else showToast('Account access is loading. Please try again.');
    });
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
    const store = document.createElement('small');
    store.textContent = item.storeName || 'UNI-CO seller';
    const price = document.createElement('span');
    price.textContent = formatPrice(item.price, item.currency) + ' × ' + item.quantity;
    details.append(name, store);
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
  if (cartItems.length) {
    const totals = new Map();
    cartItems.forEach(item => totals.set(item.currency, (totals.get(item.currency) || 0) + item.price * item.quantity));
    const summary = document.createElement('div');
    summary.className = 'cart-summary';
    const heading = document.createElement('b');
    heading.textContent = 'Estimated item subtotal';
    summary.append(heading);
    totals.forEach((amount, currency) => {
      const line = document.createElement('p');
      line.textContent = formatPrice(amount, currency);
      summary.append(line);
    });
    const note = document.createElement('small');
    note.textContent = 'Estimates only. Seller prices and stock must be checked again before an order. Checkout and payment are not enabled.';
    summary.append(note);
    host.append(summary);
  }
  overlay.hidden = false;
  overlay.querySelector('.detail-close')?.focus();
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
  const imageUrl = Array.isArray(product.images) ? product.images[0] : '';
  let safeImageUrl = '';
  try {
    const parsedImageUrl = new URL(String(imageUrl || ''));
    if (parsedImageUrl.protocol === 'https:') safeImageUrl = parsedImageUrl.href;
  } catch {}
  if (safeImageUrl) {
    const photo = document.createElement('img');
    photo.className = 'product-image-photo';
    photo.src = safeImageUrl;
    photo.alt = String(product.name || 'Product image').slice(0, 180);
    photo.loading = 'lazy';
    photo.referrerPolicy = 'no-referrer';
    photo.addEventListener('error', () => photo.remove(), { once: true });
    image.appendChild(photo);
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
  const bottom = document.createElement('div');
  bottom.className = 'product-bottom';
  const price = document.createElement('b');
  price.textContent = formatPrice(product.price, product.currency);
  const category = document.createElement('span');
  category.textContent = product.category || 'Other';
  bottom.append(price, category);
  info.append(name);
  if (description.textContent) info.appendChild(description);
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
  if (product.is_external_partner === true) {
    let partnerUrl = '';
    try {
      const parsed = new URL(String(product.partner_product_url || ''));
      if (parsed.protocol === 'https:') partnerUrl = parsed.href;
    } catch {}
    addButton.textContent = partnerUrl ? 'View partner listing ↗' : 'Partner link unavailable';
    addButton.disabled = !partnerUrl;
    addButton.addEventListener('click', () => {
      if (partnerUrl) window.open(partnerUrl, '_blank', 'noopener,noreferrer');
    });
  } else {
    addButton.textContent = 'Add to UNI-CO cart +';
    addButton.disabled = !(Number(product.stock_quantity) > 0);
    addButton.addEventListener('click', () => addToCart(product));
  }
  info.appendChild(addButton);

  card.append(image, info);
  return card;
}

function renderProducts() {
  const term = search.value.trim().toLocaleLowerCase();
  let visible = products.filter(product => {
    const searchText = [product.name, product.description, product.category]
      .filter(Boolean).join(' ').toLocaleLowerCase();
    return searchText.includes(term);
  });

  if (sort.value === 'low') visible.sort((a, b) => Number(a.price) - Number(b.price));
  if (sort.value === 'high') visible.sort((a, b) => Number(b.price) - Number(a.price));

  grid.replaceChildren(...visible.map(makeProductCard));
  empty.hidden = visible.length > 0;
  status.textContent = products.length ? products.length + (products.length === 1 ? ' product' : ' products') : '';
  if (visible.length === 0 && products.length > 0) {
    empty.textContent = 'No verified listings match that search. Try another term or category.';
  } else if (products.length === 0) {
    empty.textContent = 'No products are available yet. New listings will appear here automatically.';
  }
}

search.addEventListener('input', renderProducts);
sort.addEventListener('change', renderProducts);

document.querySelector('.search-toggle').addEventListener('click', () => {
  search.focus();
  document.getElementById('products').scrollIntoView({ behavior: 'smooth' });
});
document.getElementById('cartBtn').addEventListener('click', openCart);
saveCart();



async function loadCatalogue() {
  empty.hidden = false;
  empty.textContent = 'Loading products…';
  status.textContent = '';
  const [ownResult, partnerResult] = await Promise.allSettled([
    fetchWithTimeout('/api/products', { headers: { Accept: 'application/json' }, cache: 'no-store' }, 9000),
    fetchWithTimeout('/api/partner-products', { headers: { Accept: 'application/json' }, cache: 'no-store' }, 9000)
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
  if (!ownReady && !partnerInfo) {
    status.textContent = '';
    empty.textContent = 'Products could not be loaded right now. Please try again later.';
  } else if (products.length) {
    status.textContent = products.length + (products.length === 1 ? ' product available' : ' products available');
  } else if (connected === 0) {
    status.textContent = '';
    empty.textContent = 'No products are published yet. Products will appear here when listings become available.';
  } else {
    status.textContent = '';
    empty.textContent = 'No available products were returned.';
  }
}


loadCatalogue();
