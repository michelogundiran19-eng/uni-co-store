/* UNI-CO STORE public catalogue.
 * This frontend never invents products or trusts browser-local listings.
 * Listings are returned by the same-origin serverless API from Supabase.
 */
const grid = document.getElementById('productGrid');
const empty = document.getElementById('emptyState');
const status = document.getElementById('catalogueStatus');
const search = document.getElementById('productSearch');
const sort = document.getElementById('sortSelect');
const menuButton = document.getElementById('menuBtn');
const nav = document.querySelector('.desktop-nav');
let products = [];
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
    const price = document.createElement('span');
    price.textContent = formatPrice(item.price, item.currency) + ' × ' + item.quantity;
    details.append(name);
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
    empty.textContent = 'There are no published seller products yet. Once real stores publish products, they will appear here.';
  }
}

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
  menuButton.setAttribute('aria-label', open ? 'Open menu' : 'Close menu');
});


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

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    menuButton.setAttribute('aria-expanded', 'false');
  }
});

loadCatalogue();
