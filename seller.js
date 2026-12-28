/* UNI-CO STORE seller workspace. Access tokens remain in memory only. */
(() => {
  const overlay=document.getElementById('sellerOverlay');
  if(!overlay)return;
  let config=null, authClient=null, accessToken=null, refreshToken=null, authMode='login', publicStores=[], ownedStores=[], ownedProducts=[];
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
    if(/invalid login credentials/i.test(detail))return 'Email or password is incorrect. Check the email spelling and password, then try Sign in again. If you cannot remember the password, use Forgot password.';
    if(/email not confirmed/i.test(detail))return 'Please open the confirmation link sent to your email before signing in.';
    if(/over_email_send_rate_limit|email rate limit|too many requests/i.test(detail))return 'Email requests are temporarily limited. Check your inbox and spam folder, then wait before requesting another email.';
    if(/signup_disabled/i.test(detail))return 'New account creation is currently disabled by the authentication provider. Existing users can still try signing in.';
    if(/weak_password/i.test(detail))return 'Choose a stronger password that meets the account security requirements.';
    if(/user_already_exists/i.test(detail))return 'An account already exists for this email. Switch to Sign in or use Forgot password.';
    if(/networkerror|failed to fetch/i.test(detail))return 'Could not reach the sign-in service. Check your connection and try again.';
    return detail||'Sign-in could not be completed. Please try again.';
  }
  async function getConfig(){
    if(config)return config;
    const r=await fetchWithTimeout('/api/stores?config=1',{cache:'no-store'});
    const data=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error(data.error||'Supabase connection is not configured.');
    config=data;return config;
  }
  async function getAuthClient(){
    if(authClient)return authClient;
    const c=await getConfig();
    if(!window.supabase||typeof window.supabase.createClient!=='function'){
      throw new Error('The secure sign-in library did not load. Refresh the page and try again.');
    }
    authClient=window.supabase.createClient(c.url,c.anonKey,{
      auth:{flowType:'pkce',detectSessionInUrl:false,persistSession:false,autoRefreshToken:false}
    });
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

  function setAuthMode(mode){
    authMode=mode;
    const signup=mode==='signup';
    $('sellerAuthTitle').textContent=signup?'Create your account':'Sign in';
    $('sellerAuthSubtitle').textContent=signup?'Create an account to open your store and start selling.':'Use the email and password from your existing UNI-CO account. Four-word account keys are not active yet.';
    $('sellerAuthSubmit').textContent=signup?'Create account':'Sign in';
    $('sellerPassword').autocomplete=signup?'new-password':'current-password';
    // Password length rules apply to new registrations, never to existing-account login.
    $('sellerPassword').minLength=signup?8:0;
    $('sellerForgotPassword').hidden=signup;
    $('sellerAuthSwitch').replaceChildren();
    const lead=document.createTextNode(signup?'Already have an account? ':'New to UNI-CO? ');
    const link=document.createElement('button');link.type='button';link.dataset.auth=signup?'login':'signup';link.textContent=signup?'Sign in':'Create an account';
    $('sellerAuthSwitch').append(lead,link);
    message('sellerAuthMessage',signup?'Use an email address you can access. Email confirmation may be required.':'Sign in with your existing email and password. If you cannot remember the password, use Forgot password.');
  }
  $('sellerAuthSwitch').addEventListener('click',e=>{if(e.target.matches('[data-auth]'))setAuthMode(e.target.dataset.auth);});
  setAuthMode('login');
  $('sellerPasswordToggle').addEventListener('click',()=>{
    const show=$('sellerPassword').type==='password';
    $('sellerPassword').type=show?'text':'password';
    $('sellerPasswordToggle').textContent=show?'Hide':'Show';
    $('sellerPasswordToggle').setAttribute('aria-label',show?'Hide password':'Show password');
  });
  // Discover every built-in Supabase OAuth provider enabled for this project.
  // Credentials are configured by the project owner in Supabase; never fabricate them.
  const SOCIAL_PROVIDER_NAMES = {
    apple:'Apple', azure:'Microsoft', bitbucket:'Bitbucket', discord:'Discord',
    facebook:'Facebook', figma:'Figma', github:'GitHub', gitlab:'GitLab',
    google:'Google', kakao:'Kakao', keycloak:'Keycloak', linkedin_oidc:'LinkedIn',
    notion:'Notion', slack_oidc:'Slack', spotify:'Spotify', twitch:'Twitch',
    twitter:'X / Twitter', workos:'WorkOS', zoom:'Zoom'
  };
  const SOCIAL_PROVIDER_MARKS = {
    apple:'A', azure:'M', bitbucket:'B', discord:'D', facebook:'f',
    figma:'F', github:'GH', gitlab:'GL', google:'G', kakao:'K',
    keycloak:'K', linkedin_oidc:'in', notion:'N', slack_oidc:'S',
    spotify:'S', twitch:'T', twitter:'X', workos:'W', zoom:'Z'
  };
  function getEnabledSocialProviders(external){
    if(!external || typeof external!=='object')return [];
    return Object.entries(external)
      .filter(([id,enabled])=>enabled===true && (SOCIAL_PROVIDER_NAMES[id] || id.startsWith('custom:')))
      .map(([id])=>({
        id,
        name:SOCIAL_PROVIDER_NAMES[id] || id.slice(7).replace(/[-_]+/g,' ').replace(/\\b\\w/g,c=>c.toUpperCase()),
        mark:SOCIAL_PROVIDER_MARKS[id] || '↗'
      }))
      .sort((a,b)=>a.name.localeCompare(b.name));
  }
  async function loadSocialProviders(){
    const host=$('sellerSocialProviders');
    if(!host)return;
    try{
      const c=await getConfig();
      const r=await fetchWithTimeout(c.url.replace(/\/$/,'')+'/auth/v1/settings',{
        headers:{apikey:c.anonKey,Accept:'application/json'},cache:'no-store'
      },9000);
      const settings=await r.json().catch(()=>({}));
      if(!r.ok)throw new Error('Social sign-in settings could not be checked.');
      const available=getEnabledSocialProviders(settings.external||{});
      host.replaceChildren();
      if(!available.length){
        const note=document.createElement('p');
        note.className='seller-social-empty';
        note.textContent='Social sign-in is not configured yet. Email sign-in is available; social buttons appear here after each provider is enabled in Supabase.';
        host.append(note);
        return;
      }
      available.forEach(({id:provider,name,mark})=>{
        const button=document.createElement('button');
        button.type='button';button.className='seller-auth-provider';button.dataset.provider=provider;
        button.setAttribute('aria-label','Continue with '+name);
        const icon=document.createElement('span');icon.setAttribute('aria-hidden','true');icon.textContent=mark;
        button.append(icon,document.createTextNode('Continue with '+name));
        button.addEventListener('click',()=>startSocialSignIn(provider,button));
        host.append(button);
      });
    }catch(error){
      host.replaceChildren();
      const note=document.createElement('p');note.className='seller-social-empty';
      note.textContent='Could not check social sign-in right now. You can still use email and password.';
      host.append(note);
    }
  }
  async function startSocialSignIn(provider,button){
    button.disabled=true;
    try{
      const client=await getAuthClient();
      const options={redirectTo:SITE_URL};
      if(provider==='google')options.queryParams={prompt:'select_account'};
      const {error}=await client.auth.signInWithOAuth({provider,options});
      if(error)throw error;
    }catch(error){
      message('sellerAuthMessage',authError(error));button.disabled=false;
    }
  }
  loadSocialProviders();
  $('sellerMagicLink').addEventListener('click',async()=>{
    const email=$('sellerEmail').value.trim();
    if(!email){message('sellerAuthMessage','Enter your email address first.');$('sellerEmail').focus();return;}
    const button=$('sellerMagicLink');button.disabled=true;
    try{
      const c=await getConfig();
      const r=await fetchWithTimeout(c.url.replace(/\/$/,'')+'/auth/v1/otp',{method:'POST',headers:{apikey:c.anonKey,'Content-Type':'application/json'},body:JSON.stringify({email,create_user:false,options:{emailRedirectTo:SITE_URL}})},12000);
      const data=await r.json().catch(()=>({}));
      if(!r.ok)throw new Error(data.msg||data.message||'Could not send a sign-in link. Try again shortly.');
      message('sellerAuthMessage','If an account exists for that email, a sign-in link has been sent. Check your inbox and spam folder.');
    }catch(err){message('sellerAuthMessage',authError(err));}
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
      const r=await fetchWithTimeout(c.url.replace(/\/$/,'')+'/auth/v1/resend',{method:'POST',headers:{apikey:c.anonKey,'Content-Type':'application/json'},body:JSON.stringify({type:'signup',email,options:{emailRedirectTo:SITE_URL}})},12000);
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
      const r=await fetchWithTimeout(c.url.replace(/\/$/,'')+'/auth/v1/recover?redirect_to='+encodeURIComponent(SITE_URL),{method:'POST',headers:{apikey:c.anonKey,'Content-Type':'application/json'},body:JSON.stringify({email})},12000);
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
        : '/auth/v1/signup?redirect_to='+encodeURIComponent(SITE_URL);
      const r=await fetchWithTimeout(c.url.replace(/\/$/,'')+path,{method:'POST',headers:{apikey:c.anonKey,'Content-Type':'application/json'},body:JSON.stringify({email:$('sellerEmail').value.trim(),password:$('sellerPassword').value})},15000);
      const data=await r.json().catch(()=>({}));
      if(!r.ok){
        const detail=data.msg||data.message||data.error_description||'Authentication failed. Check your details and try again.';
        if(r.status===429||/over_email_send_rate_limit|email rate limit|only request this after/i.test(String(detail))){
          message('sellerAuthMessage','Supabase has temporarily rate-limited confirmation emails. Check your inbox and spam folder for the existing link, and avoid repeated signup attempts. If no email arrives, the site owner needs to configure a reliable custom SMTP provider in Supabase Auth before retrying. If you already created an account, switch to Sign in.');
          return;
        }
        throw new Error(detail);
      }
      if(!data.access_token){
        const identities=data.user?.identities;
        if(Array.isArray(identities)&&identities.length===0){
          setAuthMode('login');
          $('sellerEmail').value=$('sellerEmail').value.trim();
          $('sellerPassword').focus();
          message('sellerAuthMessage','An account already exists for this email. Sign in with your existing password, or use Forgot password if you need to reset it.');
          return;
        }
        message('sellerAuthMessage','Account request received. Check your inbox and spam folder for the confirmation email. Do not create another account while waiting.');
        return;
      }
      saveSession(data);
      $('sellerAuth').hidden=true;$('sellerDashboard').hidden=false;
      $('sellerSignedIn').textContent='Signed in as '+$('sellerEmail').value.trim();
      await refreshDashboard();
    }catch(err){message('sellerAuthMessage',authError(err));}
    finally{$('sellerAuthSubmit').disabled=false;}
  });
  $('sellerSignOut').addEventListener('click',async()=>{
    const token=accessToken;clearSession();ownedStores=[];ownedProducts=[];
    $('sellerDashboard').hidden=true;$('sellerAuth').hidden=false;
    try{const c=await getConfig();await fetchWithTimeout(c.url.replace(/\/$/,'')+'/auth/v1/logout',{method:'POST',headers:{apikey:c.anonKey,Authorization:'Bearer '+token}},8000);}catch{}
    message('sellerAuthMessage','You have signed out.');
  });
  (async()=>{
    const params=new URLSearchParams(window.location.search);
    const codeParam=params.get('code');
    const oauthError=params.get('error_description')||params.get('error');
    if(oauthError){
      history.replaceState(null,'',window.location.pathname);
      message('sellerAuthMessage','Social sign-in could not complete: '+oauthError.replace(/\+/g,' ').slice(0,180));
    }
    if(codeParam){
      try{
        const client=await getAuthClient();
        const {data,error}=await client.auth.exchangeCodeForSession(codeParam);
        if(error)throw error;
        if(!data.session)throw new Error('The provider did not return a valid sign-in session.');
        saveSession({access_token:data.session.access_token,refresh_token:data.session.refresh_token,expires_in:Math.max(60,Math.floor((data.session.expires_at*1000-Date.now())/1000))});
        history.replaceState(null,'',window.location.pathname);
        $('sellerAuth').hidden=true;$('sellerDashboard').hidden=false;
        $('sellerSignedIn').textContent='Signed in with '+(data.user?.app_metadata?.provider||'social account');
        await refreshDashboard();
        return;
      }catch(error){
        history.replaceState(null,'',window.location.pathname);
        message('sellerAuthMessage',authError(error));
      }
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
      const data=await api('/api/stores',{method:'POST',body:JSON.stringify({name:$('newStoreName').value,slug:$('newStoreSlug').value,description:$('newStoreDescription').value,countryCode:$('newStoreCountry').value.trim().toUpperCase(),currency:$('newStoreCurrency').value.trim().toUpperCase()})});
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
