// Creates a seller store; database trigger assigns creator as owner.
export default async function handler(req,res){
 if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({error:'Method not allowed'});}
 const base=(process.env.SUPABASE_URL||'').replace(/\/$/,'');const key=process.env.SUPABASE_ANON_KEY;
 const token=(req.headers.authorization||'').replace(/^Bearer\s+/i,'').trim();const b=req.body||{};
 if(!base||!key)return res.status(503).json({error:'Supabase is not connected.'});
 if(!token||token===key)return res.status(401).json({error:'Sign in first.'});
 const name=String(b.name||'').trim();const slug=String(b.slug||'').trim().toLowerCase().replace(/[^a-z0-9-]/g,'-').replace(/-+/g,'-').replace(/^-|-$/g,'');
 if(name.length<2||name.length>80||slug.length<3||slug.length>50)return res.status(400).json({error:'Enter a store name and a unique 3–50 character web address.'});
 try{
  const auth=await fetch(base+'/auth/v1/user',{headers:{apikey:key,Authorization:'Bearer '+token}});
  if(!auth.ok)return res.status(401).json({error:'Your session has expired. Sign in again.'});
  const user=await auth.json();
  const r=await fetch(base+'/rest/v1/stores',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+token,'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify({name,slug,description:String(b.description||'').slice(0,1000),country_code:String(b.countryCode||'NG').toUpperCase().slice(0,2),default_currency:String(b.currency||'NGN').toUpperCase(),created_by:user.id,is_published:false})});
  const data=await r.json().catch(()=>[]);
  if(!r.ok)return res.status(400).json({error:data.message||'Store could not be created. The store URL may already be taken.'});
  return res.status(201).json({store:data[0]});
 }catch(e){console.error('Create store:',e);return res.status(502).json({error:'Store could not be created.'});}
}
