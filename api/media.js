const {config,sb,owner,cookieToken,pathOK,BUCKET}=require('../lib/portfolio.cjs');
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','private, no-store');
 res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method!=='GET')return res.status(405).end();
 const path=req.query?.path;if(!pathOK(path))return res.status(404).end();
 try{
  const token=cookieToken(req),admin=await owner(token);
  const r=await sb('/storage/v1/object/sign/'+BUCKET+'/'+path,admin?token:null,{method:'POST',body:JSON.stringify({expiresIn:60})});
  if(!r.ok)return res.status(404).end();
  const data=await r.json();
  if(typeof data.signedURL!=='string'||!data.signedURL.startsWith('/object/sign/'))throw Error('Invalid signed URL');
  return res.redirect(302,config().url+'/storage/v1'+data.signedURL);
 }catch(e){console.error(e.message);return res.status(502).end();}
};
