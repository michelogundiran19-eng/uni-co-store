// Authenticated stores and products belonging to the signed-in seller.
export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const base=(process.env.SUPABASE_URL||'').replace(/\/$/,'');
  const key=process.env.SUPABASE_ANON_KEY;
  const token=(req.headers.authorization||'').replace(/^Bearer\s+/i,'').trim();
  if(!base||!key) return res.status(503).json({error:'Supabase is not connected.'});
  if(!token||token===key) return res.status(401).json({error:'Sign in first.'});
  const headers={apikey:key,Authorization:'Bearer '+token};
  try{
    const identity=await fetch(base+'/auth/v1/user',{headers:{apikey:key,Authorization:'Bearer '+token}});
    if(!identity.ok)return res.status(401).json({error:'Your sign-in session is invalid or expired.'});
    const user=await identity.json();
    if (req.query?.wallet === '1') {
      const walletUrl = new URL(base + '/rest/v1/wallets');
      walletUrl.search = new URLSearchParams({ select: 'token_balance,updated_at', user_id: 'eq.' + user.id, limit: '1' }).toString();
      const walletResponse = await fetch(walletUrl, { headers });
      if (!walletResponse.ok) throw new Error('Could not load wallet');
      const wallets = await walletResponse.json();
      const ledgerUrl = new URL(base + '/rest/v1/wallet_ledger');
      ledgerUrl.search = new URLSearchParams({
        select: 'id,entry_type,amount,balance_after,status,description,created_at',
        user_id: 'eq.' + user.id, order: 'created_at.desc', limit: '10'
      }).toString();
      const ledgerResponse = await fetch(ledgerUrl, { headers });
      if (!ledgerResponse.ok) throw new Error('Could not load wallet history');
      return res.status(200).json({
        wallet: wallets[0] || { token_balance: '0' },
        history: await ledgerResponse.json(),
        token_value_usd: 10,
        purchases_enabled: false,
        spending_enabled: false
      });
    }
    const membershipUrl=new URL(base+'/rest/v1/store_members');
    membershipUrl.search=new URLSearchParams({select:'store_id,role,stores(id,name,slug,is_published,default_currency)',user_id:'eq.'+user.id}).toString();
    const mr=await fetch(membershipUrl,{headers});
    if(!mr.ok) throw new Error('Could not load your store memberships');
    const memberships=await mr.json();
    const stores=memberships.map(m=>({...m.stores,role:m.role})).filter(Boolean);
    const ids=stores.map(s=>s.id);
    let products=[];
    if(ids.length){
      const u=new URL(base+'/rest/v1/products');
      u.search=new URLSearchParams({select:'id,seller_store_id,name,description,category,condition,price,currency,stock_quantity,status,images,created_at',seller_store_id:'in.('+ids.join(',')+')',order:'created_at.desc',limit:'100'}).toString();
      const pr=await fetch(u,{headers});
      if(!pr.ok) throw new Error('Could not load your products');
      products=await pr.json();
    }
    return res.status(200).json({stores,products});
  }catch(error){console.error('Seller data API:',error);return res.status(502).json({error:'Seller dashboard could not load.'});}
}
