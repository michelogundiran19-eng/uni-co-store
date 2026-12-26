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
try {
  const savedCart = JSON.parse(localStorage.getItem('unico-cart') || '[]');
  cartItems = Array.isArray(savedCart) ? savedCart.filter(item =>
    item && typeof item.id === 'string' && item.id.length <= 220 &&
    typeof item.name === 'string' && Number.isFinite(Number(item.price)) &&
    Number(item.price) >= 0 && /^[A-Z]{3}$/.test(String(item.currency || '')) &&
    Number.isInteger(Number(item.quantity)) && Number(item.quantity) > 0
  ).map(item => ({
    id: item.id, name: item.name.slice(0, 180), price: Number(item.price),
    currency: item.currency, quantity: Math.min(Number(item.quantity), Math.max(1, Number(item.stock) || 1)),
    stock: Math.max(1, Number(item.stock) || 1),
    storeName: String(item.storeName || 'UNI-CO seller').slice(0, 120),
    isExternalPartner: item.isExternalPartner === true
  })) : [];
} catch { cartItems = []; }

function saveCart() {
  cartItems = cartItems.filter(item => item && item.quantity > 0);
  try { localStorage.setItem('unico-cart', JSON.stringify(cartItems)); } catch {}
  const button = document.getElementById('cartBtn');
  if (button) button.textContent = 'Cart (' + cartItems.reduce((n, item) => n + item.quantity, 0) + ')';
}

function addToCart(product) {
  if (!product || !product.id) return showToast('This product cannot be added right now.');
  const stock = Math.max(0, Math.floor(Number(product.stock_quantity) || 0));
  const price = Number(product.price);
  if (!stock || !Number.isFinite(price) || price < 0) return showToast('This listing is not available right now.');
  const existing = cartItems.find(item => item.id === product.id);
  if (existing) {
    existing.stock = stock;
    existing.quantity = Math.min(existing.quantity + 1, stock);
    if (existing.quantity === stock) showToast('You have reached the available stock for this item.');
  } else cartItems.push({
    id: String(product.id), name: String(product.name || 'Product').slice(0, 180),
    price, currency: /^[A-Z]{3}$/.test(String(product.currency || '')) ? product.currency : 'USD',
    quantity: 1, stock,
    storeName: String(product.original_seller_store?.name || product.store?.name || 'UNI-CO seller').slice(0, 120),
    isExternalPartner: product.is_external_partner === true
  });
  saveCart();
  showToast('Added to your UNI-CO cart.');
}


async function loadCartWallet(overlay) {
  const balance = overlay.querySelector('.cart-wallet-balance');
  const history = overlay.querySelector('.cart-wallet-history');
  if (!balance || !history) return;
  let session;
  try { session = JSON.parse(localStorage.getItem('unico-seller-session') || 'null'); } catch {}
  if (!session?.access_token) {
    balance.textContent = 'Sign in to view your token balance.';
    history.textContent = 'No wallet history to show.';
    return;
  }
  balance.textContent = 'Loading wallet…';
  history.textContent = 'Loading recent activity…';
  try {
    const response = await fetch('/api/seller-data?wallet=1', {
      headers: { Authorization: 'Bearer ' + session.access_token, Accept: 'application/json' },
      cache: 'no-store'
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'Wallet unavailable.');
    balance.textContent = Number(data.wallet?.token_balance || 0).toLocaleString() + ' tokens';
    history.replaceChildren();
    const entries = Array.isArray(data.history) ? data.history : [];
    if (!entries.length) {
      history.textContent = 'No wallet activity yet.';
    } else {
      entries.slice(0, 5).forEach(entry => {
        const line = document.createElement('span');
        const amount = Number(entry.amount || 0);
        line.textContent = (amount > 0 ? '+' : '') + amount.toLocaleString() + ' tokens · ' +
          String(entry.entry_type || 'activity').replaceAll('_', ' ') + ' · ' +
          new Date(entry.created_at).toLocaleDateString();
        history.append(line);
      });
    }
  } catch (error) {
    balance.textContent = error.message || 'Wallet could not be loaded.';
    history.textContent = 'Please try refreshing.';
  }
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
    overlay.innerHTML = '<div class="detail-panel cart-panel"><button class="detail-close" type="button" aria-label="Close">×</button><div class="eyebrow">YOUR UNI-CO BAG</div><h2>Your cart</h2><div class="cart-items"></div><div class="cart-account-step"><h3>UNI-CO Token Wallet</h3><p class="cart-wallet-balance">Sign in to view your wallet.</p><p class="cart-wallet-rate">1 token = US$10</p><p class="cart-wallet-history" aria-live="polite">Wallet history will appear here.</p><button type="button" class="cart-wallet-refresh">Refresh wallet</button><button type="button" class="cart-wallet-topup" disabled>Buy tokens — not active yet</button><p class="cart-checkout-note">Your wallet is protected. Tokens are not credited or spent until verified payment and order systems are enabled. Sellers will use the same wallet for verified earnings when seller checkout is ready.</p><h3>Continue with your UNI-CO account</h3><p>Create one account to shop and sell, or log in if you already have one.</p><div class="cart-account-actions"><button type="button" class="cart-create-account">Create account</button><button type="button" class="cart-login-account">Log in</button></div></div></div>';
    document.body.appendChild(overlay);
    overlay.querySelector('.detail-close').addEventListener('click', () => { overlay.hidden = true; });
    overlay.addEventListener('click', event => { if (event.target === overlay) overlay.hidden = true; });
    // Register these once when the cart dialog is created, not on every render.
    overlay.querySelector('.cart-create-account')?.addEventListener('click', () => {
      overlay.hidden = true;
      if (typeof window.openUniCoAccount === 'function') window.openUniCoAccount('signup');
      else showToast('Account access is loading. Please try again.');
    });
    overlay.querySelector('.cart-wallet-refresh')?.addEventListener('click', () => loadCartWallet(overlay));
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
    const price = document.createElement('span');
    price.textContent = formatPrice(item.price, item.currency) + ' each · ' +
      formatPrice(item.price * item.quantity, item.currency) + ' total';
    details.append(name, price);
    const controls = document.createElement('div');
    controls.className = 'cart-quantity-controls';
    const decrement = document.createElement('button');
    decrement.type = 'button';
    decrement.className = 'seller-secondary';
    decrement.textContent = '−';
    decrement.setAttribute('aria-label', 'Remove one ' + item.name);
    decrement.disabled = item.quantity <= 1;
    decrement.addEventListener('click', () => {
      item.quantity = Math.max(1, item.quantity - 1);
      saveCart();
      openCart();
    });
    const quantity = document.createElement('span');
    quantity.textContent = String(item.quantity);
    quantity.setAttribute('aria-label', 'Quantity');
    const increment = document.createElement('button');
    increment.type = 'button';
    increment.className = 'seller-secondary';
    increment.textContent = '+';
    increment.setAttribute('aria-label', 'Add one ' + item.name);
    increment.disabled = item.quantity >= item.stock;
    increment.addEventListener('click', () => {
      item.quantity = Math.min(item.stock, item.quantity + 1);
      saveCart();
      openCart();
    });
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'seller-secondary';
    remove.textContent = 'Remove';
    remove.addEventListener('click', () => {
      cartItems = cartItems.filter(entry => entry.id !== item.id);
      saveCart();
      openCart();
    });
    controls.append(decrement, quantity, increment, remove);
    row.append(details, controls);
    host.append(row);
  });
  // Cart account actions are bound once when the dialog is created above.
  overlay.hidden = false;
  loadCartWallet(overlay);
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
  const imageUrl = Array.isArray(product.images) ? String(product.images[0] || '').trim() : '';
  if (/^https:\/\//i.test(imageUrl)) {
    const img = document.createElement('img');
    img.src = imageUrl;
    img.alt = String(product.name || 'Product image').slice(0, 180);
    img.loading = 'lazy';
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    img.style.width = '100%';
    img.style.height = '100%';
    img.style.objectFit = 'cover';
    img.style.display = 'block';
    img.addEventListener('error', () => {
      img.remove();
      const fallback = document.createElement('div');
      fallback.className = 'product-visual';
      fallback.textContent = '✦';
      image.appendChild(fallback);
    }, { once: true });
    image.appendChild(img);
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

const searchToggle = document.querySelector('.search-toggle');
if (searchToggle) searchToggle.addEventListener('click', () => {
  search.focus();
  document.getElementById('products').scrollIntoView({ behavior: 'smooth' });
});
const cartButton = document.getElementById('cartBtn');
if (cartButton) cartButton.addEventListener('click', openCart);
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
  for (let i = products.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [products[i], products[j]] = [products[j], products[i]];
  }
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
