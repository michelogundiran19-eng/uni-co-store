// Pending distribution requests visible to stores managed by the signed-in user.
export default async function handler(req,res){
 if(req.method!=='GET')return res.status(405).json({error:'Method not allowed'});
 const base=(process.env.SUPABASE_URL||'').replace(/\/$/,'');const key=process.env.SUPABASE_ANON_KEY;
 const token=(req.headers.authorization||'').replace(/^Bearer\s+/i,'').trim();
 if(!base||!key)return res.status(503).json({error:'Supabase is not connected.'});
 if(!token||token===key)return res.status(401).json({error:'Sign in first.'});
 try{
  const url=new URL(base+'/rest/v1/product_share_requests');
  url.search=new URLSearchParams({select:'id,product_id,destination_store_id,status,created_at,products(name,description,price,currency,images,stores:seller_store_id(name))',status:'eq.pending',order:'created_at.desc',limit:'100'}).toString();
  const r=await fetch(url,{headers:{apikey:key,Authorization:'Bearer '+token}});
  if(!r.ok)throw new Error('Request query failed');
  return res.status(200).json({requests:await r.json()});
 }catch(e){console.error('Share requests:',e);return res.status(502).json({error:'Could not load store requests.'});}
}
