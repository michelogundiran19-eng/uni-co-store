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
renderProducts();