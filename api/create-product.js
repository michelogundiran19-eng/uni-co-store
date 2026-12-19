// Creates a product in a store the authenticated seller manages.
export default async function handler(req,res){
  if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({error:'Method not allowed'});}
  const base=(process.env.SUPABASE_URL||'').replace(/\/$/,'');const key=process.env.SUPABASE_ANON_KEY;
  const token=(req.headers.authorization||'').replace(/^Bearer\s+/i,'').trim();
  if(!base||!key)return res.status(503).json({error:'Supabase is not connected.'});
  if(!token||token===key)return res.status(401).json({error:'Sign in first.'});
  const b=req.body||{};
  if(typeof b.storeId!=='string'||typeof b.name!=='string'||b.name.trim().length<2||b.name.length>180||
    typeof b.description!=='string'||b.description.length>5000||typeof b.price!=='number'||!Number.isFinite(b.price)||b.price<0||
    !Number.isInteger(b.stock)||b.stock<0||typeof b.currency!=='string'||!/^[A-Z]{3}$/.test(b.currency)||
    !['new','used','refurbished'].includes(b.condition)||!Array.isArray(b.images)||b.images.length>8||
    b.images.some(x=>typeof x!=='string'||!/^https:\/\//i.test(x)||x.length>2048)){
    return res.status(400).json({error:'Check the product details, price, stock, currency and secure image URLs.'});
  }
  const headers={apikey:key,Authorization:'Bearer '+token,'Content-Type':'application/json',Prefer:'return=representation'};
  try{
    const identity=await fetch(base+'/auth/v1/user',{headers:{apikey:key,Authorization:'Bearer '+token}});
    if(!identity.ok)return res.status(401).json({error:'Your sign-in session is invalid or expired.'});
    const user=await identity.json();
    const response=await fetch(base+'/rest/v1/products',{method:'POST',headers,body:JSON.stringify({
      seller_store_id:b.storeId,created_by:user.id,
      name:b.name.trim(),description:b.description.trim(),category:String(b.category||'Other').slice(0,80),
      condition:b.condition,price:b.price,currency:b.currency,stock_quantity:b.stock,status:'active',images:b.images
    })});
    const data=await response.json().catch(()=>[]);
    if(!response.ok)return res.status(403).json({error:data.message||'You do not have permission to publish in that store.'});
    return res.status(201).json({product:data[0]});
  }catch(error){console.error('Create product API:',error);return res.status(502).json({error:'Product could not be created.'});}
}
