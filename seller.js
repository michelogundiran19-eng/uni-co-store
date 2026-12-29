/* UNI-CO STORE seller workspace. Access tokens remain in memory only. */
(() => {
  const overlay=document.getElementById('sellerOverlay');
  if(!overlay)return;
  let config=null, accessToken=null, refreshToken=null, authMode='login', publicStores=[], ownedStores=[], ownedProducts=[];
  const SESSION_KEY='unico-seller-session';
  // Use the active deployment origin so OAuth and email callbacks return to the
  // same environment (production or preview). That origin must be allow-listed
  // in Supabase Auth's redirect URL settings before preview sign-in is tested.
  const SITE_URL=window.location.origin;
  let resendCooldownUntil=0;
  const $=id=>document.getElementById(id);
  const message=(id,text)=>{$(id).textContent=text;};
  const authHeaders=()=>({Authorization:'Bearer '+accessToken,Accept:'application/json'});
  async function fetchWithTimeout(url,options={},timeoutMs=12000){
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),timeoutMs);
    try{return await globalThis.fetch(url,{...options,signal:controller.signal});}
    finally{clearTimeout(timer);}
  }
  function authError(err){
    if(err?.name==='AbortError')return 'The connection took too long. Check your internet and try again.';
    const detail=String(err?.message||'');
    if(/provider.*disabled|unsupported provider|google.*not enabled/i.test(detail))return 'Google sign-in has not been enabled for UNI-CO yet. The Google OAuth setup must be completed first.';
    if(/networkerror|failed to fetch/i.test(detail))return 'Could not reach the sign-in service. Check your connection and try again.';
    return detail||'Google sign-in could not be completed. Please try again.';
  }
  async function getConfig(){
    if(config)return config;
    const r=await fetchWithTimeout('/api/stores?config=1',{cache:'no-store'});
    const data=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error(data.error||'Supabase connection is not configured.');
    config=data;return config;
  }
  function saveSession(data){
    accessToken=data.access_token||accessToken;
    refreshToken=data.refresh_token||refreshToken;
    if(accessToken&&refreshToken){
      const expiresAt=Date.now()+(Number(data.expires_in)||3600)*1000;
      try{localStorage.setItem(SESSION_KEY,JSON.stringify({access_token:accessToken,refresh_token:refreshToken,expires_at:expiresAt}));}catch{}
    }
  }
  function clearSession(){
    accessToken=null;refreshToken=null;
    try{localStorage.removeItem(SESSION_KEY);}catch{}
  }
  async function refreshSession(){
    if(!refreshToken)return false;
    const c=await getConfig();
    const r=await fetchWithTimeout(c.url.replace(/\/$/,'')+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:c.anonKey,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:refreshToken})},12000);
    const data=await r.json().catch(()=>({}));
    if(!r.ok||!data.access_token){clearSession();return false;}
    saveSession(data);return true;
  }
  async function restoreSession(){
    try{
      const raw=localStorage.getItem(SESSION_KEY);
      if(raw){
        const saved=JSON.parse(raw);
        accessToken=saved.access_token||null;refreshToken=saved.refresh_token||null;
        if(!accessToken||!refreshToken){clearSession();return;}
        if(Number(saved.expires_at)<Date.now()+60000&&!await refreshSession()){return;}
        if(accessToken){$('sellerAuth').hidden=true;$('sellerDashboard').hidden=false;$('sellerSignedIn').textContent='Signed in';}
      }
    }catch{clearSession();}
  }
  function open(mode='login'){
    if(!accessToken)setAuthMode(mode==='login'?'login':'signup');
    overlay.hidden=false;document.body.style.overflow='hidden';
    getConfig().catch(e=>message('sellerAuthMessage',e.message));
    if(accessToken){$('sellerAuth').hidden=true;$('sellerDashboard').hidden=false;refreshDashboard().catch(e=>showToast(e.message));}
  }
  window.openUniCoAccount = (mode='login') => open(mode);
  function close(){overlay.hidden=true;document.body.style.overflow='';}
  const sellerStart=$('sellerStart');
  if(sellerStart) sellerStart.addEventListener('click',()=>open('login'));
  $('sellerClose').addEventListener('click',close);
  overlay.addEventListener('click',e=>{if(e.target===overlay)close();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!overlay.hidden)close();});

  function setAuthMode(){
    $('sellerAuthTitle').textContent='Sign in with Google';
    $('sellerAuthSubtitle').textContent='Use your Google account to securely access your UNI-CO seller workspace.';
  }
  setAuthMode();
  async function loadSocialProviders(){
    const button=$('sellerGoogleButton');
    const status=$('sellerAuthMessage');
    if(!button)return;
    button.disabled=true;
    status.textContent='Checking Google sign-in availability…';
    try{
      const c=await getConfig();
      const r=await fetchWithTimeout(c.url.replace(/\/$/,'')+'/auth/v1/settings',{
        headers:{apikey:c.anonKey,Accept:'application/json'},cache:'no-store'
      },9000);
      const settings=await r.json().catch(()=>({}));
      if(!r.ok)throw new Error('Google sign-in availability could not be checked.');
      const enabled=settings.external?.google===true;
      button.disabled=!enabled;
      status.textContent=enabled
        ? 'Continue with your Google account. No email link or password is needed.'
        : 'Google sign-in is selected, but it is not enabled in the UNI-CO authentication project yet. Google OAuth credentials must be added before sign-in can work.';
    }catch(error){
      button.disabled=true;
      status.textContent='Google sign-in setup could not be checked. Please try again later.';
    }
  }
  async function startSocialSignIn(provider,button){
    button.disabled=true;
    try{
      const c=await getConfig();
      const redirect=encodeURIComponent(SITE_URL);
      const url=c.url.replace(/\/$/,'')+'/auth/v1/authorize?provider='+encodeURIComponent(provider)+'&redirect_to='+redirect;
      window.location.assign(url);
    }catch(error){
      message('sellerAuthMessage',authError(error));button.disabled=false;
    }
  }
  loadSocialProviders();
  $('sellerGoogleButton').addEventListener('click',()=>{
    if(!$('sellerGoogleButton').disabled)startSocialSignIn('google',$('sellerGoogleButton'));
  });
  $('sellerSignOut').addEventListener('click',async()=>{
    const token=accessToken;clearSession();ownedStores=[];ownedProducts=[];
    $('sellerDashboard').hidden=true;$('sellerAuth').hidden=false;
    try{const c=await getConfig();await fetchWithTimeout(c.url.replace(/\/$/,'')+'/auth/v1/logout',{method:'POST',headers:{apikey:c.anonKey,Authorization:'Bearer '+token}},8000);}catch{}
    message('sellerAuthMessage','You have signed out.');
  });
  (async()=>{
    const hash=new URLSearchParams(window.location.hash.replace(/^#/,''));
    const oauthAccess=hash.get('access_token');
    const oauthRefresh=hash.get('refresh_token');
    if(oauthAccess&&oauthRefresh){
      saveSession({access_token:oauthAccess,refresh_token:oauthRefresh,expires_in:Number(hash.get('expires_in'))||3600});
      history.replaceState(null,'',window.location.pathname+window.location.search);
      $('sellerAuth').hidden=true;$('sellerDashboard').hidden=false;
      try{await refreshDashboard();}catch(err){showToast(err.message);}
      return;
    }
    await restoreSession();
    if(accessToken){
      $('sellerAuth').hidden=true;
      $('sellerDashboard').hidden=false;
      try{await refreshDashboard();$('sellerSignedIn').textContent='Your seller workspace';}
      catch(err){showToast(err.message);message('sellerProductMessage','Your session is active, but the dashboard could not load: '+err.message);}
    }
  })();

  async function api(path,options={}){
    const r=await fetchWithTimeout(path,{...options,headers:{...authHeaders(),'Content-Type':'application/json',...(options.headers||{})}},12000);
    const data=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error(data.error||'Request failed.');
    return data;
  }
  async function refreshDashboard(){
    const [seller,stores]=await Promise.all([api('/api/seller-data'),fetchWithTimeout('/api/stores',{cache:'no-store'}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||'Store directory unavailable.');return d;})]);
    ownedStores=seller.stores||[];ownedProducts=seller.products||[];publicStores=stores.stores||[];
    renderOwnedStores();renderDestinationStores();renderProducts();await loadIncomingRequests();
  }
  function renderOwnedStores(){
    const host=$('sellerOwnedStores');host.replaceChildren();
    if(!ownedStores.length){const p=document.createElement('p');p.className='seller-form-warning';p.textContent='You do not own a store yet. Create your first store below.';host.append(p);}
    ownedStores.forEach(s=>{
      const row=document.createElement('div');row.className='seller-owned-row';
      const label=document.createElement('span');label.textContent=s.name+' · '+(s.is_published?'Published':'Private');
      row.append(label);
      if(!s.is_published){
        const publish=document.createElement('button');publish.type='button';publish.className='seller-secondary';publish.textContent='Publish store';
        publish.addEventListener('click',async()=>{publish.disabled=true;try{await api('/api/publish-store',{method:'POST',body:JSON.stringify({storeId:s.id})});await refreshDashboard();showToast('Your store is now published.');}catch(err){showToast(err.message);publish.disabled=false;}});
        row.append(publish);
      }
      host.append(row);
    });
    const select=$('sellerSourceStore');select.replaceChildren();
    ownedStores.forEach(s=>{const o=document.createElement('option');o.value=s.id;o.textContent=s.name;select.append(o);});
    $('sellerProductForm').querySelector('button[type=submit]').disabled=!ownedStores.length;
  }
  function renderDestinationStores(){
    const host=$('sellerDestinationList');host.replaceChildren();
    const own=new Set(ownedStores.map(s=>s.id));
    const term=$('sellerStoreSearch').value.trim().toLowerCase();
    const choices=publicStores.filter(s=>!own.has(s.id)&&s.name.toLowerCase().includes(term));
    if(!choices.length){const p=document.createElement('p');p.className='seller-form-warning';p.textContent=term?'No matching published stores.':'No other published stores are available yet.';host.append(p);return;}
    choices.forEach(s=>{
      const label=document.createElement('label');label.className='seller-destination-option';
      const cb=document.createElement('input');cb.type='checkbox';cb.value=s.id;cb.dataset.name=s.name;
      const text=document.createElement('span');text.textContent=s.name+' · '+(s.country_code||'Worldwide');
      label.append(cb,text);host.append(label);
    });
  }
  $('sellerStoreSearch').addEventListener('input',renderDestinationStores);
  function renderProducts(){
    const host=$('sellerProductsList');host.replaceChildren();
    if(!ownedProducts.length){const p=document.createElement('p');p.className='seller-form-warning';p.textContent='Your published products will appear here.';host.append(p);return;}
    ownedProducts.forEach(p=>{const row=document.createElement('div');row.className='seller-owned-row';const left=document.createElement('span');left.textContent=p.name+' · '+p.status+' · '+p.stock_quantity+' in stock';const right=document.createElement('b');right.textContent=Number(p.price).toLocaleString()+' '+p.currency;row.append(left,right);host.append(row);});
  }
  $('createStoreForm').addEventListener('submit',async e=>{
    e.preventDefault();const button=e.submitter;button.disabled=true;
    try{
      const data=await api('/api/create-store',{method:'POST',body:JSON.stringify({name:$('newStoreName').value,slug:$('newStoreSlug').value,description:$('newStoreDescription').value,countryCode:$('newStoreCountry').value.trim().toUpperCase(),currency:$('newStoreCurrency').value.trim().toUpperCase()})});
      $('createStoreForm').reset();await refreshDashboard();showToast('Store created. It is private until publishing is enabled.');
    }catch(err){showToast(err.message);}
    finally{button.disabled=false;}
  });
  $('sellerProductForm').addEventListener('submit',async e=>{
    e.preventDefault();const button=$('sellerPublishButton');button.disabled=true;message('sellerProductMessage','Creating your product…');
    try{
      const image=$('sellerProductImage').value.trim();
      const created=await api('/api/create-product',{method:'POST',body:JSON.stringify({
        storeId:$('sellerSourceStore').value,name:$('sellerProductName').value,description:$('sellerProductDescription').value,
        category:$('sellerProductCategory').value||'Other',condition:$('sellerProductCondition').value,
        price:Number($('sellerProductPrice').value),currency:$('sellerProductCurrency').value,
        stock:Number($('sellerProductStock').value),images:image?[image]:[]
      })});
      const selected=[...document.querySelectorAll('#sellerDestinationList input:checked')].map(cb=>cb.value);
      let result='Product published in your original store.';
      if(selected.length){
        try{
          const requests=await api('/api/share-product',{method:'POST',body:JSON.stringify({productId:created.product.id,storeIds:selected})});
          result+=' '+(requests.placements||[]).length+' store request(s) sent. Those stores must approve before your product appears there.';
        }catch(err){result+=' However, destination requests failed: '+err.message;}
      }
      message('sellerProductMessage',result);$('sellerProductForm').reset();await refreshDashboard();
    }catch(err){message('sellerProductMessage',err.message);}
    finally{button.disabled=false;}
  });
  async function loadIncomingRequests(){
    const host=$('sellerIncomingRequests');host.replaceChildren();
    try{
      const data=await api('/api/share-requests');
      const requests=data.requests||[];
      if(!requests.length){const p=document.createElement('p');p.className='seller-form-warning';p.textContent='No pending product placement requests for your stores.';host.append(p);return;}
      requests.forEach(request=>{
        const row=document.createElement('div');row.className='seller-request-row';
        const details=document.createElement('div');const title=document.createElement('b');title.textContent=request.products?.name||'Product placement request';
        const sub=document.createElement('small');const destination=ownedStores.find(s=>s.id===request.destination_store_id);sub.textContent='Request for '+(destination?.name||'your store');details.append(title,sub);
        const actions=document.createElement('div');actions.className='seller-request-actions';
        [['Approve',true],['Decline',false]].forEach(([label,approve])=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',async()=>{b.disabled=true;try{await api('/api/review-share',{method:'POST',body:JSON.stringify({requestId:request.id,approve})});await loadIncomingRequests();showToast(approve?'Product approved for your store.':'Request declined.');}catch(err){showToast(err.message);b.disabled=false;}});actions.append(b);});
        row.append(details,actions);host.append(row);
      });
    }catch(err){const p=document.createElement('p');p.className='seller-form-warning';p.textContent=err.message;host.append(p);}
  }
  function showToast(text){const toast=document.getElementById('toast');toast.textContent=text;toast.classList.add('show');window.clearTimeout(showToast.timer);showToast.timer=window.setTimeout(()=>toast.classList.remove('show'),3000);}
})();
