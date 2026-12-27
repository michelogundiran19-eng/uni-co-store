// Pending distribution requests for stores managed by the signed-in user.
// Filter to destination memberships so outgoing requests never appear as approvals.
export default async function handler(req,res){
 if(req.method!=='GET')return res.status(405).json({error:'Method not allowed'});
 const base=(process.env.SUPABASE_URL||'').replace(/\/$/,'');const key=process.env.SUPABASE_ANON_KEY;
 const token=(req.headers.authorization||'').replace(/^Bearer\\s+/i,'').trim();
 if(!base||!key)return res.status(503).json({error:'Supabase is not connected.'});
 if(!token||token===key)return res.status(401).json({error:'Sign in first.'});
 try{
  const headers={apikey:key,Authorization:'Bearer '+token};
  const identity=await fetch(base+'/auth/v1/user',{headers});
  if(!identity.ok)return res.status(401).json({error:'Your sign-in session is invalid or expired.'});
  const user=await identity.json();

  const membershipUrl=new URL(base+'/rest/v1/store_members');
  membershipUrl.search=new URLSearchParams({
   select:'store_id',
   user_id:'eq.'+user.id,
   role:'in.(owner,manager,catalog_manager)',
   limit:'100'
  }).toString();
  const membershipsResponse=await fetch(membershipUrl,{headers});
  if(!membershipsResponse.ok)throw new Error('Could not load destination store memberships');
  const memberships=await membershipsResponse.json();
  const destinationIds=[...new Set((memberships||[]).map(row=>row.store_id).filter(Boolean))];
  if(!destinationIds.length)return res.status(200).json({requests:[]});

  const url=new URL(base+'/rest/v1/product_share_requests');
  url.search=new URLSearchParams({
   select:'id,product_id,destination_store_id,status,created_at,products(name)',
   destination_store_id:'in.('+destinationIds.join(',')+')',
   status:'eq.pending',
   order:'created_at.desc',
   limit:'100'
  }).toString();
  const response=await fetch(url,{headers});
  if(!response.ok)throw new Error('Request query failed');
  return res.status(200).json({requests:await response.json()});
 }catch(e){console.error('Share requests:',e);return res.status(502).json({error:'Could not load store requests.'});}
}
