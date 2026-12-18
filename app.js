const products=[...document.querySelectorAll('.product-card')];
const search=document.getElementById('productSearch');
const sort=document.getElementById('sortSelect');
const grid=document.getElementById('productGrid');
const empty=document.getElementById('emptyState');
const categories=[...document.querySelectorAll('.category-card')];
let activeCategory='All';
let cart=0;
function renderProducts(){
  const term=search.value.trim().toLowerCase();
  let visible=products.filter(card=>(activeCategory==='All'||card.dataset.category===activeCategory)&&card.dataset.name.toLowerCase().includes(term));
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
document.querySelectorAll('.quick-add').forEach(button=>button.addEventListener('click',()=>{
  cart++;
  document.getElementById('cartCount').textContent=cart;
  showToast('Added to your demo bag');
}));
document.getElementById('cartBtn').addEventListener('click',()=>showToast(cart?cart+' demo item(s) in your bag':'Your bag is empty'));
document.getElementById('accountBtn').addEventListener('click',()=>showToast('Account sign-in will be added in a later build'));
document.querySelector('.search-toggle').addEventListener('click',()=>{search.focus();document.getElementById('products').scrollIntoView({behavior:'smooth'});});
document.getElementById('menuBtn').addEventListener('click',()=>{
  const button=document.getElementById('menuBtn');
  const open=button.getAttribute('aria-expanded')==='true';
  button.setAttribute('aria-expanded',String(!open));
  showToast(open?'Menu closed':'Use the page sections to explore');
});
let toastTimer;
function showToast(message){
  const toast=document.getElementById('toast');
  toast.textContent=message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>toast.classList.remove('show'),2300);
}