/* UNI-CO STORE seller workspace. Access tokens remain in memory only. */
(() => {
  const overlay=document.getElementById('sellerOverlay');
  if(!overlay)return;
  let config=null, authClient=null, accessToken=null, refreshToken=null, authMode='login', publicStores=[], ownedStores=[], ownedProducts=[];
  const SESSION_KEY='unico-seller-session';
  const siteRedirect=()=>window.location.origin+window.location.pathname;
  let resendCooldownUntil=0;
  const $=id=>document.getElementById(id);
  const message=(id,text)=>{$(id).textContent=text;};
  const authHeaders=()=>({Authorization:'Bearer '+accessToken,Accept:'application/json'});
  async function getConfig(){
    if(config)return config;
    const r=await fetch('/api/public-config',{cache:'no-store'});
    const data=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error(data.error||'Supabase connection is not configured.');
    config=data;return config;
  }
  async function getAuthClient(){
    if(authClient)return authClient;
    const c=await getConfig();
    if(!window.supabase||typeof window.supabase.createClient!=='function')throw new Error('The secure sign-in library did not load. Refresh the page and try again.');
    authClient=window.supabase.createClient(c.url,c.anonKey,{auth:{flowType:'pkce',detectSessionInUrl:false,persistSession:true,autoRefreshToken:true}});
    return authClient;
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
    const r=await fetch(c.url.replace(/\/$/,'')+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:c.anonKey,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:refreshToken})});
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
  function open(){
    overlay.hidden=false;document.body.style.overflow='hidden';
    getConfig().catch(e=>message('sellerAuthMessage',e.message));
    if(accessToken){$('sellerAuth').hidden=true;$('sellerDashboard').hidden=false;refreshDashboard().catch(e=>showToast(e.message));}
  }
  function close(){overlay.hidden=true;document.body.style.overflow='';}
  const sellerStart=$('sellerStart');
  if(sellerStart) sellerStart.addEventListener('click',open);
  $('sellerClose').addEventListener('click',close);
  overlay.addEventListener('click',e=>{if(e.target===overlay)close();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!overlay.hidden)close();});

  function setAuthMode(mode){
    authMode=mode;
    const signup=mode==='signup';
    $('sellerAuthTitle').textContent=signup?'Create your account':'Sign in';
    $('sellerAuthSubtitle').textContent=signup?'Create an account to open your store and start selling.':'Enter your details to access your seller account.';
    $('sellerAuthSubmit').textContent=signup?'Create account':'Sign in';
    $('sellerPassword').autocomplete=signup?'new-password':'current-password';
    $('sellerForgotPassword').hidden=signup;
    $('sellerAuthSwitch').replaceChildren();
    const lead=document.createTextNode(signup?'Already have an account? ':'New to UNI-CO? ');
    const link=document.createElement('button');link.type='button';link.dataset.auth=signup?'login':'signup';link.textContent=signup?'Sign in':'Create an account';
    $('sellerAuthSwitch').append(lead,link);
    message('sellerAuthMessage',signup?'Use an email address you can access. Email confirmation may be required.':'Welcome back. Sign in to continue.');
  }
  $('sellerAuthSwitch').addEventListener('click',e=>{if(e.target.matches('[data-auth]'))setAuthMode(e.target.dataset.auth);});
  $('sellerPasswordToggle').addEventListener('click',()=>{
    const show=$('sellerPassword').type==='password';
    $('sellerPassword').type=show?'text':'password';
    $('sellerPasswordToggle').textContent=show?'Hide':'Show';
    $('sellerPasswordToggle').setAttribute('aria-label',show?'Hide password':'Show password');
  });
  $('sellerGoogleSignIn').addEventListener('click',async()=>{
    const button=$('sellerGoogleSignIn');button.disabled=true;
    try{
      const client=await getAuthClient();
      const {error}=await client.auth.signInWithOAuth({
        provider:'google',
        options:{redirectTo:siteRedirect(),queryParams:{prompt:'select_account'}}
      });
      if(error)throw error;
    }catch(err){
      const detail=String(err.message||'');
      message('sellerAuthMessage',/provider.*(not enabled|disabled)/i.test(detail)
        ? 'Google sign-in is not enabled in the Supabase Auth provider settings yet.'
        : detail||'Google sign-in could not start. Please try again.');
      button.disabled=false;
    }
  });
  $('sellerMagicLink').addEventListener('click',async()=>{
    const email=$('sellerEmail').value.trim();
    if(!email){message('sellerAuthMessage','Enter your email address first.');$('sellerEmail').focus();return;}
    const button=$('sellerMagicLink');button.disabled=true;
    try{
      const c=await getConfig();
      const r=await fetch(c.url.replace(/\/$/,'')+'/auth/v1/otp',{method:'POST',headers:{apikey:c.anonKey,'Content-Type':'application/json'},body:JSON.stringify({email,create_user:false,options:{emailRedirectTo:siteRedirect()}})});
      const data=await r.json().catch(()=>({}));
      if(!r.ok)throw new Error(data.msg||data.message||'Could not send a sign-in link. Try again shortly.');
      message('sellerAuthMessage','If an account exists for that email, a sign-in link has been sent. Check your inbox and spam folder.');
    }catch(err){message('sellerAuthMessage',err.message);}
    finally{button.disabled=false;}
  });
  $('sellerResendConfirmation').addEventListener('click',async()=>{
    const email=$('sellerEmail').value.trim();
    if(!email){message('sellerAuthMessage','Enter your email address first, then tap Resend confirmation.');$('sellerEmail').focus();return;}
    const remaining=Math.ceil((resendCooldownUntil-Date.now())/1000);
    if(remaining>0){message('sellerAuthMessage','Please wait '+remaining+' seconds before requesting another email.');return;}
    const button=$('sellerResendConfirmation');button.disabled=true;
    try{
      const c=await getConfig();
      const r=await fetch(c.url.replace(/\/$/,'')+'/auth/v1/resend',{method:'POST',headers:{apikey:c.anonKey,'Content-Type':'application/json'},body:JSON.stringify({type:'signup',email,options:{emailRedirectTo:siteRedirect()}})});
      const data=await r.json().catch(()=>({}));
      if(!r.ok){
        const detail=data.msg||data.message||data.error_description||'Could not resend the confirmation email.';
        if(r.status===429||/rate limit|too many/i.test(String(detail)))throw new Error('Email limit reached. Please wait before trying again, and check your inbox and spam folder.');
        throw new Error(detail);
      }
      resendCooldownUntil=Date.now()+60000;
      message('sellerAuthMessage','If this account still needs confirmation, a new email has been requested. Check your inbox and spam folder.');
    }catch(err){message('sellerAuthMessage',err.message);}
    finally{button.disabled=false;}
  });
  $('sellerForgotPassword').addEventListener('click',async()=>{
    const email=$('sellerEmail').value.trim();
    if(!email){message('sellerAuthMessage','Enter your email address first, then tap Forgot password again.');$('sellerEmail').focus();return;}
    $('sellerForgotPassword').disabled=true;
    try{
      const c=await getConfig();
      const r=await fetch(c.url.replace(/\/$/,'')+'/auth/v1/recover?redirect_to='+encodeURIComponent(siteRedirect()),{method:'POST',headers:{apikey:c.anonKey,'Content-Type':'application/json'},body:JSON.stringify({email})});
      const data=await r.json().catch(()=>({}));
      if(!r.ok)throw new Error(data.msg||data.message||'Password reset could not be requested.');
      message('sellerAuthMessage','If an account exists for that email, a password reset link will be sent. Check your inbox and spam folder.');
    }catch(err){message('sellerAuthMessage',err.message);}
    finally{$('sellerForgotPassword').disabled=false;}
  });
  $('sellerAuthForm').addEventListener('submit',async e=>{
    e.preventDefault();$('sellerAuthSubmit').disabled=true;
    try{
      const c=await getConfig();
      const path=authMode==='login'
        ? '/auth/v1/token?grant_type=password'
        : '/auth/v1/signup?redirect_to='+encodeURIComponent(siteRedirect());
      const r=await fetch(c.url.replace(/\/$/,'')+path,{method:'POST',headers:{apikey:c.anonKey,'Content-Type':'application/json'},body:JSON.stringify({email:$('sellerEmail').value.trim(),password:$('sellerPassword').value})});
      const data=await r.json().catch(()=>({}));
      if(!r.ok){
        const detail=data.msg||data.message||data.error_description||'Authentication failed. Check your details and try again.';
        if(r.status===429||/over_email_send_rate_limit|email rate limit|only request this after/i.test(String(detail))){
          message('sellerAuthMessage','Too many confirmation emails were requested. Please check your inbox and spam folder first. If no email arrived, wait at least 60 seconds before trying again.');
          return;
        }
        throw new Error(detail);
      }
      if(!data.access_token){message('sellerAuthMessage','Account created. Check your email for the confirmation link, then return here to sign in.');return;}
      saveSession(data);
      $('sellerAuth').hidden=true;$('sellerDashboard').hidden=false;
      $('sellerSignedIn').textContent='Signed in as '+$('sellerEmail').value.trim();
      await refreshDashboard();
    }catch(err){message('sellerAuthMessage',err.message);}
    finally{$('sellerAuthSubmit').disabled=false;}
  });
  $('sellerSignOut').addEventListener('click',async()=>{
    const token=accessToken;clearSession();ownedStores=[];ownedProducts=[];
    $('sellerDashboard').hidden=true;$('sellerAuth').hidden=false;
    try{const c=await getConfig();await fetch(c.url.replace(/\/$/,'')+'/auth/v1/logout',{method:'POST',headers:{apikey:c.anonKey,Authorization:'Bearer '+token}});}catch{}
    message('sellerAuthMessage','You have signed out.');
  });
  (async()=>{
    const params=new URLSearchParams(window.location.search);
    const code=params.get('code');
    const oauthError=params.get('error_description')||params.get('error');
    if(oauthError){
      history.replaceState(null,'',window.location.pathname);
      message('sellerAuthMessage','Google sign-in could not complete: '+oauthError.replace(/\\+/g,' ').slice(0,180));
    }
    if(code){
      try{
        const client=await getAuthClient();
        const {data,error}=await client.auth.exchangeCodeForSession(code);
        if(error)throw error;
        if(!data.session)throw new Error('Google did not return a valid sign-in session.');
        saveSession({access_token:data.session.access_token,refresh_token:data.session.refresh_token,expires_in:Math.max(60,Math.floor((data.session.expires_at*1000-Date.now())/1000))});
        history.replaceState(null,'',window.location.pathname);
        $('sellerAuth').hidden=true;$('sellerDashboard').hidden=false;
        $('sellerSignedIn').textContent='Signed in with Google';
        await refreshDashboard();
        return;
      }catch(err){
        history.replaceState(null,'',window.location.pathname);
        message('sellerAuthMessage',err.message||'Google sign-in could not be completed. Please try again.');
      }
    }
    await restoreSession();
  })();

  async function api(path,options={}){
    const r=await fetch(path,{...options,headers:{...authHeaders(),'Content-Type':'application/json',...(options.headers||{})}});
    const data=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error(data.error||'Request failed.');
    return data;
  }
  async function refreshDashboard(){
    const [seller,stores]=await Promise.all([api('/api/seller-data'),fetch('/api/stores',{cache:'no-store'}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||'Store directory unavailable.');return d;})]);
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
