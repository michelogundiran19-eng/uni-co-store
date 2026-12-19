/* UNI-CO AI catalogue assistant.
 * Uses verified live catalogue records only; it never invents listings or prices.
 */
(() => {
  const launch = document.getElementById('unicoAiLaunch');
  const panel = document.getElementById('unicoAiPanel');
  const close = document.getElementById('unicoAiClose');
  const form = document.getElementById('unicoAiForm');
  const input = document.getElementById('unicoAiInput');
  const messages = document.getElementById('unicoAiMessages');
  if (!launch || !panel || !form || !input || !messages) return;

  let catalogue = [];
  const money = (p) => {
    const n = Number(p.price);
    if (!Number.isFinite(n)) return 'Price unavailable';
    try { return new Intl.NumberFormat(undefined,{style:'currency',currency:p.currency||'NGN',maximumFractionDigits:2}).format(n); }
    catch { return String(p.currency||'')+' '+n.toLocaleString(); }
  };
  const addMessage = (text, who='assistant', items=[]) => {
    const node=document.createElement('div');
    node.className='unico-ai-message '+who;
    node.textContent=text;
    if(items.length){
      items.slice(0,5).forEach(p=>{
        const card=document.createElement('div');card.className='unico-ai-result';
        const name=document.createElement('b');name.textContent=p.name||'Unnamed product';
        const price=document.createElement('span');price.textContent=money(p);
        const desc=document.createElement('span');desc.textContent=[p.category,p.description].filter(Boolean).join(' · ').slice(0,180);
        card.append(name,price);if(desc.textContent)card.append(desc);node.append(card);
      });
    }
    messages.append(node);messages.scrollTop=messages.scrollHeight;
  };
  const norm=s=>String(s||'').toLocaleLowerCase().replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();
  const tokens=s=>norm(s).split(' ').filter(w=>w.length>2&&!['the','and','for','with','from','show','find','products','product','please','available'].includes(w));
  const score=(p,words)=>{
    const hay=norm([p.name,p.description,p.category].join(' '));
    return words.reduce((n,w)=>n+(hay.includes(w)?(norm(p.name).includes(w)?3:1):0),0);
  };
  const parseBudget=q=>{
    const m=q.match(/(?:under|below|less than|max(?:imum)?|budget(?: of)?|within|₦|ngn\s*)(?:\s*₦?\s*)?([\d,]+(?:\.\d+)?)\s*(k|m)?/i);
    if(!m)return null;let v=Number(m[1].replace(/,/g,''));if(m[2]?.toLowerCase()==='k')v*=1000;if(m[2]?.toLowerCase()==='m')v*=1000000;return v;
  };
  const handle=q=>{
    const query=norm(q);const words=tokens(q);
    if(!catalogue.length){addMessage('I can open and understand your request, but the live catalogue is empty or could not be loaded. Once participating sellers or approved partner feeds publish products, I can search and compare those real listings.');return;}
    const budget=parseBudget(q);
    const matching=catalogue.map(p=>({p,s:score(p,words)})).filter(x=>x.s>0).sort((a,b)=>b.s-a.s).map(x=>x.p);
    const isCompare=/\b(compare|comparison|cheapest|lowest price|prices)\b/.test(query);
    const isRecommend=/\b(recommend|suggest|best|good|buy|choose|budget)\b/.test(query)||budget!==null;
    const isAll=/\b(all products|available products|what products|show products|find products)\b/.test(query);
    if(isCompare){
      const list=(matching.length?matching:catalogue).slice().sort((a,b)=>Number(a.price)-Number(b.price));
      addMessage(list.length?'Here are the matching listings, ordered from lowest price to highest. Check that the products have the same specifications before choosing.':'I could not find matching products.', 'assistant',list);return;
    }
    if(isRecommend){
      let list=matching.length?matching:catalogue.slice();
      if(budget!==null)list=list.filter(p=>Number(p.price)<=budget);
      list=list.slice().sort((a,b)=>Number(a.price)-Number(b.price)).slice(0,5);
      addMessage(list.length?'These are the closest matches in the current catalogue. I sorted them by price; compare the descriptions and specifications too.':'I could not find a matching item within that budget in the current catalogue. Try a different budget or search term.','assistant',list);return;
    }
    if(isAll){
      addMessage('Here are products currently available in the UNI-CO catalogue.','assistant',catalogue.slice(0,5));return;
    }
    if(matching.length){
      const p=matching[0];
      addMessage('I found a likely match. Here is what the catalogue currently tells me: '+[p.description,p.category?'Category: '+p.category:'',p.condition?'Condition: '+p.condition:'',Number(p.stock_quantity)>0?'Availability: listed in stock':'Availability: not confirmed'].filter(Boolean).join(' ')+'. I can only confirm details shown in the listing.','assistant',[p]);return;
    }
    addMessage('I can help with product searches, price comparisons and recommendations using live listings. Try a product name or category, or tell me your budget. I cannot confirm delivery dates, warranties or specifications that are not included in a product listing.');
  };
  const submit=q=>{
    const text=q.trim();if(!text)return;
    addMessage(text,'user');input.value='';handle(text);
  };
  launch.addEventListener('click',()=>{panel.hidden=false;input.focus();});
  close?.addEventListener('click',()=>{panel.hidden=true;});
  form.addEventListener('submit',e=>{e.preventDefault();submit(input.value);});
  document.querySelectorAll('[data-ai-prompt]').forEach(b=>b.addEventListener('click',()=>submit(b.dataset.aiPrompt||'')));
  Promise.allSettled([
    fetch('/api/products',{headers:{Accept:'application/json'},cache:'no-store'}),
    fetch('/api/partner-products',{headers:{Accept:'application/json'},cache:'no-store'})
  ]).then(async results=>{
    for(const r of results){if(r.status!=='fulfilled'||!r.value.ok)continue;const data=await r.value.json().catch(()=>({}));if(Array.isArray(data.products))catalogue.push(...data.products);}
    const seen=new Set();catalogue=catalogue.filter(p=>p&&p.id&&!seen.has(p.id+'|'+String(p.price)+'|'+String(p.currency))&&seen.add(p.id+'|'+String(p.price)+'|'+String(p.currency)));
  }).catch(()=>{});
})();
