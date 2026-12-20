/* UNI-CO AI: model-backed shopping and marketplace assistant.
 * The browser never receives the model API key. If the AI service is not configured,
 * the catalogue-only helper remains available as a fallback.
 */
(() => {
  const launch=document.getElementById('unicoAiLaunch');
  const panel=document.getElementById('unicoAiPanel');
  const close=document.getElementById('unicoAiClose');
  const form=document.getElementById('unicoAiForm');
  const input=document.getElementById('unicoAiInput');
  const messages=document.getElementById('unicoAiMessages');
  if(!launch||!panel||!form||!input||!messages)return;

  let catalogue=[];
  let history=[];
  let sending=false;
  const money=p=>{
    const n=Number(p.price);
    if(!Number.isFinite(n))return 'Price unavailable';
    try{return new Intl.NumberFormat(undefined,{style:'currency',currency:p.currency||'NGN',maximumFractionDigits:2}).format(n);}
    catch{return String(p.currency||'')+' '+n.toLocaleString();}
  };
  const addMessage=(text,who='assistant',items=[])=>{
    const node=document.createElement('div');
    node.className='unico-ai-message '+who;
    node.textContent=text;
    if(items.length)items.slice(0,5).forEach(p=>{
      const card=document.createElement('div');card.className='unico-ai-result';
      const name=document.createElement('b');name.textContent=p.name||'Unnamed product';
      const price=document.createElement('span');price.textContent=money(p);
      const desc=document.createElement('span');desc.textContent=[p.category,p.description].filter(Boolean).join(' · ').slice(0,180);
      card.append(name,price);if(desc.textContent)card.append(desc);node.append(card);
    });
    messages.append(node);messages.scrollTop=messages.scrollHeight;
    return node;
  };
  const norm=s=>String(s||'').toLocaleLowerCase().replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();
  const tokens=s=>norm(s).split(' ').filter(w=>w.length>2&&!['the','and','for','with','from','show','find','products','product','please','available'].includes(w));
  const score=(p,words)=>{
    const name=norm(p.name),hay=norm([p.name,p.description,p.category].join(' '));
    return words.reduce((n,w)=>n+(hay.includes(w)?(name.includes(w)?3:1):0),0);
  };
  const parseBudget=q=>{
    const m=String(q).match(/(?:under|below|less than|max(?:imum)?|budget(?: of)?|within|₦|ngn\s*)(?:\s*₦?\s*)?([\d,]+(?:\.\d+)?)\s*(k|m)?/i);
    if(!m)return null;let v=Number(m[1].replace(/,/g,''));if(m[2]?.toLowerCase()==='k')v*=1000;if(m[2]?.toLowerCase()==='m')v*=1000000;return v;
  };
  const localFallback=q=>{
    const query=norm(q),words=tokens(q),budget=parseBudget(q);
    const matching=catalogue.map(p=>({p,s:score(p,words)})).filter(x=>x.s>0).sort((a,b)=>b.s-a.s).map(x=>x.p);
    const compare=/\b(compare|comparison|cheapest|lowest price|prices)\b/.test(query);
    const recommend=/\b(recommend|suggest|best|good|buy|choose|budget)\b/.test(query)||budget!==null;
    const all=/\b(all products|available products|what products|show products|find products)\b/.test(query);
    if(compare){
      const list=(matching.length?matching:catalogue).slice().sort((a,b)=>Number(a.price)-Number(b.price));
      addMessage(list.length?'The AI service is not connected yet, so here is a catalogue-only price comparison. Check product specifications before choosing.':'I could not find matching products.','assistant',list);return;
    }
    if(recommend){
      let list=matching.length?matching:catalogue.slice();
      if(budget!==null)list=list.filter(p=>Number(p.price)<=budget);
      list=list.slice().sort((a,b)=>Number(a.price)-Number(b.price)).slice(0,5);
      addMessage(list.length?'The AI service is not connected yet. These are catalogue-only matches, sorted by price.':'I could not find a matching item within that budget in the current catalogue.','assistant',list);return;
    }
    if(all){addMessage('The AI service is not connected yet. These are the products currently in the catalogue.','assistant',catalogue.slice(0,5));return;}
    if(matching.length){addMessage('The AI service is not connected yet. I found this possible catalogue match:','assistant',[matching[0]]);return;}
    addMessage('UNI-CO AI is not connected to its AI model yet. I can still show basic product matches. The site owner needs to configure the server-side AI key to enable full conversations.');
  };
  const setBusy=value=>{
    sending=value;input.disabled=value;
    const button=form.querySelector('button[type="submit"]');if(button)button.disabled=value;
  };
  async function send(q){
    const text=q.trim();if(!text||sending)return;
    addMessage(text,'user');input.value='';
    history.push({role:'user',content:text});
    setBusy(true);
    const typing=addMessage('UNI-CO AI is thinking…','assistant');
    try{
      const response=await fetch('/api/unico-ai',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({
        messages:history.slice(-8),
        products:catalogue.slice(0,40).map(p=>({id:p.id,name:p.name,description:p.description,category:p.category,price:p.price,currency:p.currency,stock_quantity:p.stock_quantity,store:p.store?.name||p.partner_name||''}))
      })});
      const data=await response.json().catch(()=>({}));
      typing.remove();
      if(!response.ok){
        if(response.status===503||response.status===404){history.pop();localFallback(text);return;}
        throw new Error(data.error||'The AI service is temporarily unavailable.');
      }
      const answer=String(data.answer||'I could not generate a response.').slice(0,6000);
      history.push({role:'assistant',content:answer});
      addMessage(answer);
    }catch(error){
      typing.remove();history.pop();
      addMessage('I could not reach UNI-CO AI just now. '+(error.message||'Please try again in a moment.'));
    }finally{setBusy(false);input.focus();}
  }
  launch.addEventListener('click',()=>{panel.hidden=false;input.focus();});
  close?.addEventListener('click',()=>{panel.hidden=true;});
  form.addEventListener('submit',e=>{e.preventDefault();send(input.value);});
  document.querySelectorAll('[data-ai-prompt]').forEach(b=>b.addEventListener('click',()=>send(b.dataset.aiPrompt||'')));
  Promise.allSettled([
    fetch('/api/products',{headers:{Accept:'application/json'},cache:'no-store'}),
    fetch('/api/partner-products',{headers:{Accept:'application/json'},cache:'no-store'})
  ]).then(async results=>{
    for(const r of results){if(r.status!=='fulfilled'||!r.value.ok)continue;const data=await r.value.json().catch(()=>({}));if(Array.isArray(data.products))catalogue.push(...data.products);}
    const seen=new Set();catalogue=catalogue.filter(p=>p&&p.id&&!seen.has(p.id+'|'+String(p.price)+'|'+String(p.currency))&&seen.add(p.id+'|'+String(p.price)+'|'+String(p.currency)));
  }).catch(()=>{});
})();