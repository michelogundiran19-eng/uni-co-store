// Destination-store owner approves or rejects a product placement request.
export default async function handler(req,res){
 if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({error:'Method not allowed'});}
 const base=(process.env.SUPABASE_URL||'').replace(/\/$/,'');const key=process.env.SUPABASE_ANON_KEY;
 const token=(req.headers.authorization||'').replace(/^Bearer\s+/i,'').trim();const b=req.body||{};
 if(!base||!key)return res.status(503).json({error:'Supabase is not connected.'});
 if(!token||token===key)return res.status(401).json({error:'Sign in first.'});
 if(typeof b.requestId!=='string'||typeof b.approve!=='boolean')return res.status(400).json({error:'Invalid review request.'});
 try{
  const r=await fetch(base+'/rest/v1/rpc/review_product_share_request',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({target_request_id:b.requestId,approve:b.approve})});
  const data=await r.json().catch(()=>null);
  if(!r.ok)return res.status(403).json({error:data?.message||'You cannot review this request.'});
  return res.status(200).json({success:true});
 }catch(e){console.error('Review share:',e);return res.status(502).json({error:'Request could not be reviewed.'});}
}
