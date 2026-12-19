// Publishes a store owned or managed by the authenticated seller.
export default async function handler(req,res){
 if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({error:'Method not allowed'});}
 const base=(process.env.SUPABASE_URL||'').replace(/\/$/,'');const key=process.env.SUPABASE_ANON_KEY;
 const token=(req.headers.authorization||'').replace(/^Bearer\s+/i,'').trim();const id=req.body?.storeId;
 if(!base||!key)return res.status(503).json({error:'Supabase is not connected.'});
 if(!token||token===key)return res.status(401).json({error:'Sign in first.'});
 if(typeof id!=='string')return res.status(400).json({error:'Choose a store.'});
 try{
  const url=new URL(base+'/rest/v1/stores');url.search=new URLSearchParams({id:'eq.'+id}).toString();
  const r=await fetch(url,{method:'PATCH',headers:{apikey:key,Authorization:'Bearer '+token,'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify({is_published:true})});
  const data=await r.json().catch(()=>[]);
  if(!r.ok||!data.length)return res.status(403).json({error:data.message||'You cannot publish this store.'});
  return res.status(200).json({store:data[0]});
 }catch(e){console.error('Publish store:',e);return res.status(502).json({error:'Store could not be published.'});}
}
