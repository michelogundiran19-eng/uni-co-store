const products=[...document.querySelectorAll('.product-card')];
const search=document.getElementById('productSearch');
const sort=document.getElementById('sortSelect');
const grid=document.getElementById('productGrid');
const empty=document.getElementById('emptyState');
const categories=[...document.querySelectorAll('.category-card')];
const menuButton=document.getElementById('menuBtn');
const nav=document.querySelector('.desktop-nav');
let activeCategory='All';
let cart=[];
function renderProducts(){
  const term=search.value.trim().toLowerCase();
  const visible=products.filter(card=>(activeCategory==='All'||card.dataset.category===activeCategory)&&card.dataset.name.toLowerCase().includes(term));
  visible.sort((a,b)=>sort.value==='low'?Number(a.dataset.price)-Number(b.dataset.price):sort.value==='high'?Number(b.dataset.price)-Number(a.dataset.price):0);
  products.forEach(card=>card.hidden=!visible.includes(card));
  visible.forEach(card=>grid.appendChild(card));
  empty.hidden=visible.length!==0;
}
categories.forEach(button=>button.addEventListener('click',()=>{
  activeCategory=button.dataset.category;
  categories.forEach(item=>item.classList.toggle('selected',item===button));
  renderProducts();
}));
search.addEventListener('input',renderProducts);
sort.addEventListener('change',renderProducts);
function formatNaira(value){return '₦'+value.toLocaleString('en-NG');}
function updateCartCount(){
  const count=cart.reduce((sum,item)=>sum+item.quantity,0);
  document.getElementById('cartCount').textContent=count;
}
function addToCart(card){
  const name=card.dataset.name;
  const found=cart.find(item=>item.name===name);
  if(found) found.quantity++;
  else cart.push({name,price:Number(card.dataset.price),store:card.querySelector('.store-name').textContent,quantity:1});
  updateCartCount();
  showToast('Added to your demo bag');
}
document.querySelectorAll('.quick-add').forEach(button=>button.addEventListener('click',()=>addToCart(button.closest('.product-card'))));
const bag=document.createElement('div');
bag.className='bag-overlay';
bag.hidden=true;
bag.innerHTML='<section class="bag-panel" role="dialog" aria-modal="true" aria-labelledby="bagTitle"><div class="bag-head"><div><div class="eyebrow">YOUR UNI-CO SELECTION</div><h2 id="bagTitle">Shopping bag</h2></div><button class="bag-close" aria-label="Close bag">×</button></div><div class="bag-items"></div><div class="bag-empty">Your bag is waiting for something good.</div><div class="bag-footer"><div class="bag-total"><span>Demo subtotal</span><b>₦0</b></div><p>Prototype only — checkout and payments are not connected.</p><button class="bag-continue">Continue exploring</button></div></section>';
document.body.appendChild(bag);
function renderBag(){
  const items=bag.querySelector('.bag-items');
  const emptyMessage=bag.querySelector('.bag-empty');
  items.innerHTML='';
  cart.forEach((item,index)=>{
    const row=document.createElement('div');
    row.className='bag-item';
    const info=document.createElement('div');
    info.innerHTML='<b></b><small></small><strong></strong>';
    info.querySelector('b').textContent=item.name;
    info.querySelector('small').textContent=item.store+' · Qty '+item.quantity;
    info.querySelector('strong').textContent=formatNaira(item.price*item.quantity);
    const remove=document.createElement('button');
    remove.className='bag-remove';
    remove.textContent='Remove';
    remove.addEventListener('click',()=>{cart.splice(index,1);updateCartCount();renderBag();});
    row.append(info,remove);
    items.appendChild(row);
  });
  emptyMessage.hidden=cart.length>0;
  items.hidden=cart.length===0;
  const total=cart.reduce((sum,item)=>sum+item.price*item.quantity,0);
  bag.querySelector('.bag-total b').textContent=formatNaira(total);
}
function openBag(){renderBag();bag.hidden=false;document.body.classList.add('bag-open');bag.querySelector('.bag-close').focus();}
function closeBag(){bag.hidden=true;document.body.classList.remove('bag-open');document.getElementById('cartBtn').focus();}
document.getElementById('cartBtn').addEventListener('click',openBag);
bag.querySelector('.bag-close').addEventListener('click',closeBag);
bag.querySelector('.bag-continue').addEventListener('click',closeBag);
bag.addEventListener('click',event=>{if(event.target===bag)closeBag();});
document.getElementById('accountBtn').addEventListener('click',()=>showToast('Account creation will be added in a later build'));
document.querySelector('.search-toggle').addEventListener('click',()=>{search.focus();document.getElementById('products').scrollIntoView({behavior:'smooth'});});
menuButton.addEventListener('click',()=>{
  const open=menuButton.getAttribute('aria-expanded')==='true';
  menuButton.setAttribute('aria-expanded',String(!open));
  nav.classList.toggle('mobile-open',!open);
  menuButton.setAttribute('aria-label',open?'Open menu':'Close menu');
});
nav.querySelectorAll('a').forEach(link=>link.addEventListener('click',()=>{
  nav.classList.remove('mobile-open');
  menuButton.setAttribute('aria-expanded','false');
  menuButton.setAttribute('aria-label','Open menu');
}));
document.addEventListener('keydown',event=>{if(event.key==='Escape'){if(!bag.hidden)closeBag();nav.classList.remove('mobile-open');menuButton.setAttribute('aria-expanded','false');}});
let toastTimer;
function showToast(message){
  const toast=document.getElementById('toast');
  toast.textContent=message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>toast.classList.remove('show'),2300);
}

/* Product details and saved-items prototype */
let savedProducts=[];
try { savedProducts=JSON.parse(localStorage.getItem('unico-saved-products')||'[]'); if(!Array.isArray(savedProducts)) savedProducts=[]; } catch { savedProducts=[]; }
const headerActions=document.querySelector('.header-actions');
const savedButton=document.createElement('button');
savedButton.className='saved-btn';
savedButton.type='button';
savedButton.setAttribute('aria-label','View saved products');
savedButton.innerHTML='♡ <span>0</span>';
headerActions.insertBefore(savedButton,document.getElementById('cartBtn'));
const detailOverlay=document.createElement('div');
detailOverlay.className='detail-overlay';
detailOverlay.hidden=true;
detailOverlay.innerHTML='<section class="detail-panel" role="dialog" aria-modal="true" aria-labelledby="detailTitle"><button class="detail-close" type="button" aria-label="Close">×</button><div class="eyebrow" id="detailEyebrow">PRODUCT DETAILS</div><h2 id="detailTitle"></h2><p class="detail-store"></p><p class="detail-description"></p><div class="detail-price"></div><div class="detail-actions"><button class="detail-save" type="button">♡ Save item</button><button class="detail-add" type="button">Add to bag</button></div><p class="detail-disclaimer">Demo listing — seller stock, delivery and checkout are not connected.</p></section>';
document.body.appendChild(detailOverlay);
let selectedProduct=null;
function persistSaved(){try{localStorage.setItem('unico-saved-products',JSON.stringify(savedProducts));}catch{}}
function updateSavedButton(){
  savedButton.querySelector('span').textContent=savedProducts.length;
  savedButton.setAttribute('aria-label','View '+savedProducts.length+' saved products');
  savedButton.classList.toggle('has-saved',savedProducts.length>0);
}
function isSaved(name){return savedProducts.some(item=>item.name===name);}
function toggleSaved(card){
  const name=card.dataset.name;
  if(isSaved(name)) savedProducts=savedProducts.filter(item=>item.name!==name);
  else savedProducts.push({name,price:Number(card.dataset.price),store:card.querySelector('.store-name').textContent,category:card.dataset.category});
  persistSaved();updateSavedButton();refreshSaveButtons();
  if(selectedProduct===card) updateDetailSave();
  showToast(isSaved(name)?'Saved to your list':'Removed from saved items');
}
function refreshSaveButtons(){
  products.forEach(card=>{
    const button=card.querySelector('.save-product');
    if(button){button.textContent=isSaved(card.dataset.name)?'♥':'♡';button.classList.toggle('is-saved',isSaved(card.dataset.name));button.setAttribute('aria-label',(isSaved(card.dataset.name)?'Remove ':'Save ')+card.dataset.name);}
  });
}
function updateDetailSave(){
  const button=detailOverlay.querySelector('.detail-save');
  if(selectedProduct){button.textContent=isSaved(selectedProduct.dataset.name)?'♥ Saved':'♡ Save item';}
}
function openDetails(card){
  selectedProduct=card;
  detailOverlay.querySelector('#detailTitle').textContent=card.dataset.name;
  detailOverlay.querySelector('.detail-store').textContent=card.querySelector('.store-name').textContent+' · '+card.dataset.category;
  detailOverlay.querySelector('.detail-description').textContent='Discover this item from an independent marketplace store. Contact, stock confirmation and delivery details will be available when seller services are connected.';
  detailOverlay.querySelector('.detail-price').textContent=formatNaira(Number(card.dataset.price));
  updateDetailSave();
  detailOverlay.hidden=false;
  detailOverlay.querySelector('.detail-close').focus();
}
function closeDetails(){detailOverlay.hidden=true;selectedProduct=null;}
products.forEach(card=>{
  const image=card.querySelector('.product-image');
  const details=document.createElement('button');
  details.className='details-trigger';
  details.type='button';
  details.textContent='View details';
  details.addEventListener('click',()=>openDetails(card));
  const save=document.createElement('button');
  save.className='save-product';
  save.type='button';
  save.addEventListener('click',()=>toggleSaved(card));
  image.append(details,save);
});
const savedOverlay=document.createElement('div');
savedOverlay.className='saved-overlay';
savedOverlay.hidden=true;
savedOverlay.innerHTML='<section class="saved-panel" role="dialog" aria-modal="true" aria-labelledby="savedTitle"><div class="saved-head"><div><div class="eyebrow">YOUR SHORTLIST</div><h2 id="savedTitle">Saved items</h2></div><button class="saved-close" type="button" aria-label="Close saved items">×</button></div><div class="saved-list"></div></section>';
document.body.appendChild(savedOverlay);
function renderSavedList(){
 const list=savedOverlay.querySelector('.saved-list');
 list.innerHTML='';
 if(!savedProducts.length){const empty=document.createElement('p');empty.className='saved-empty';empty.textContent='No saved items yet. Tap the heart on a product to keep it here.';list.appendChild(empty);return;}
 savedProducts.forEach(item=>{
  const row=document.createElement('div');row.className='saved-row';
  const info=document.createElement('div');
  const name=document.createElement('b');name.textContent=item.name;
  const meta=document.createElement('small');meta.textContent=item.store+' · '+formatNaira(item.price);
  info.append(name,meta);
  const actions=document.createElement('div');actions.className='saved-row-actions';
  const view=document.createElement('button');view.type='button';view.textContent='View';
  view.addEventListener('click',()=>{
   const card=products.find(product=>product.dataset.name===item.name);
   if(card){closeSavedList();openDetails(card);}
  });
  const remove=document.createElement('button');remove.type='button';remove.textContent='Remove';
  remove.addEventListener('click',()=>{
   savedProducts=savedProducts.filter(saved=>saved.name!==item.name);
   persistSaved();updateSavedButton();refreshSaveButtons();renderSavedList();
  });
  actions.append(view,remove);row.append(info,actions);list.appendChild(row);
 });
}
function openSavedList(){renderSavedList();savedOverlay.hidden=false;savedOverlay.querySelector('.saved-close').focus();}
function closeSavedList(){savedOverlay.hidden=true;savedButton.focus();}
savedButton.addEventListener('click',openSavedList);
savedOverlay.querySelector('.saved-close').addEventListener('click',closeSavedList);
savedOverlay.addEventListener('click',event=>{if(event.target===savedOverlay)closeSavedList();});
detailOverlay.querySelector('.detail-close').addEventListener('click',closeDetails);
detailOverlay.addEventListener('click',event=>{if(event.target===detailOverlay)closeDetails();});
detailOverlay.querySelector('.detail-save').addEventListener('click',()=>{if(selectedProduct)toggleSaved(selectedProduct);});
detailOverlay.querySelector('.detail-add').addEventListener('click',()=>{if(selectedProduct){addToCart(selectedProduct);closeDetails();}});
document.addEventListener('keydown',event=>{if(event.key==='Escape'){closeDetails();if(!savedOverlay.hidden)closeSavedList();}});
updateSavedButton();
refreshSaveButtons();

renderProducts();

// Seller listing preview. Data is deliberately device-local until Supabase is configured.
const sellerOverlay=document.createElement('div');
sellerOverlay.className='seller-overlay';
sellerOverlay.hidden=true;
sellerOverlay.innerHTML='<section class="seller-form-panel" role="dialog" aria-modal="true"><button class="seller-form-close" type="button" aria-label="Close">×</button><div class="eyebrow">START SELLING</div><h2>List a product</h2><p class="seller-form-intro">Create a product listing for this device preview.</p><form id="sellerProductForm"><label>Product name<input name="name" required minlength="2" maxlength="100"></label><label>Store name<input name="store" required minlength="2" maxlength="70"></label><label>Category<select name="category"><option>Fashion</option><option>Technology</option><option>Home</option><option>Accessories</option><option>Other</option></select></label><label>Price in naira<input name="price" type="number" min="1" step="1" required></label><label>Available quantity<input name="stock" type="number" min="1" step="1" required></label><label>Image URL (optional)<input name="image" type="url" placeholder="https://..."></label><label>Description<textarea name="description" rows="3" maxlength="700"></textarea></label><p class="seller-form-warning">This listing is saved only in this browser. It is not visible to other customers yet.</p><button class="primary-btn seller-submit" type="submit">Add product</button></form></section>';
document.body.appendChild(sellerOverlay);
const sellerForm=sellerOverlay.querySelector('#sellerProductForm');
function openSellerForm(){sellerOverlay.hidden=false;sellerForm.elements.name.focus();}
function closeSellerForm(){sellerOverlay.hidden=true;}
document.getElementById('sellerStart')?.addEventListener('click',e=>{e.preventDefault();openSellerForm();});
sellerOverlay.querySelector('.seller-form-close').addEventListener('click',closeSellerForm);
sellerOverlay.addEventListener('click',e=>{if(e.target===sellerOverlay)closeSellerForm();});
function readLocalListings(){try{const v=JSON.parse(localStorage.getItem('unico-local-listings')||'[]');return Array.isArray(v)?v:[];}catch{return [];}}
function buildSellerCard(p){
 const card=document.createElement('article');card.className='product-card';card.dataset.name=p.name;card.dataset.category=p.category;card.dataset.price=String(p.price);
 const image=document.createElement('div');image.className='product-image image-home';
 const tag=document.createElement('span');tag.className='product-tag';tag.textContent='COMMUNITY LISTING';image.append(tag);
 if(p.image&&/^https:\/\//i.test(p.image)){image.style.backgroundImage='linear-gradient(180deg,transparent,rgba(0,0,0,.25)),url("'+p.image.replace(/["\\]/g,'')+'")';image.style.backgroundSize='cover';image.style.backgroundPosition='center';}
 else{const visual=document.createElement('div');visual.className='product-visual';visual.textContent='✦';image.append(visual);}
 const add=document.createElement('button');add.className='quick-add';add.type='button';add.textContent='+';add.setAttribute('aria-label','Add '+p.name+' to bag');add.addEventListener('click',()=>addToCart(card));
 const details=document.createElement('button');details.className='details-trigger';details.type='button';details.textContent='View details';details.addEventListener('click',()=>openDetails(card));
 const save=document.createElement('button');save.className='save-product';save.type='button';save.textContent=isSaved(p.name)?'♥':'♡';save.addEventListener('click',()=>toggleSaved(card));
 image.append(add,details,save);
 const info=document.createElement('div');info.className='product-info';
 const store=document.createElement('div');store.className='store-name';store.textContent=p.store;
 const name=document.createElement('h3');name.textContent=p.name;
 const bottom=document.createElement('div');bottom.className='product-bottom';
 const price=document.createElement('b');price.textContent=formatNaira(p.price);
 const category=document.createElement('span');category.textContent=p.category;
 const stock=document.createElement('small');stock.className='seller-stock-note';stock.textContent=p.stock+' available';
 bottom.append(price,category);info.append(store,name,bottom,stock);card.append(image,info);return card;
}
function loadLocalListings(){readLocalListings().forEach(p=>{const card=buildSellerCard(p);products.push(card);grid.append(card);});renderProducts();refreshSaveButtons();}
sellerForm.addEventListener('submit',e=>{
 e.preventDefault();const f=new FormData(sellerForm);
 const p={name:String(f.get('name')).trim(),store:String(f.get('store')).trim(),category:String(f.get('category')),price:Number(f.get('price')),stock:Number(f.get('stock')),image:String(f.get('image')||'').trim(),description:String(f.get('description')||'').trim()};
 if(!p.name||!p.store||!Number.isFinite(p.price)||p.price<=0||!Number.isInteger(p.stock)||p.stock<1){showToast('Check the product details and try again.');return;}
 const all=readLocalListings();all.push(p);
 try{localStorage.setItem('unico-local-listings',JSON.stringify(all));}catch{showToast('This device could not save the listing.');return;}
 const card=buildSellerCard(p);products.push(card);renderProducts();closeSellerForm();sellerForm.reset();document.getElementById('products').scrollIntoView({behavior:'smooth'});showToast('Product added to your local preview.');
});
loadLocalListings();
