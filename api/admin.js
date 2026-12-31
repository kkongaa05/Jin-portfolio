const {config,cookieToken,cookie,sb,owner,getDoc,saveDoc,BUCKET,crypto}=require('../lib/portfolio.cjs');
module.exports=async function(req,res){
 res.setHeader('Cache-Control','private, no-store');
 const fail=(status,error)=>res.status(status).json({error});
 if(req.method!=='POST'||req.headers.origin!=='https://'+req.headers.host||!req.headers['content-type']?.startsWith('application/json'))return fail(403,'요청을 확인해 주세요.');
 const {url,key,uid}=config(),{action,email,password}=req.body||{};
 let token=cookieToken(req);
 try{
  if(action==='logout'){cookie(res,'',0);if(token&&url&&key)await sb('/auth/v1/logout?scope=local',token,{method:'POST'}).catch(()=>{});return res.json({loggedIn:false});}
  if(!url||!key||!uid)return fail(503,'관리자 계정 연결을 준비하고 있어요.');
  const denied=()=>fail(401,'아이디와 비밀번호 또는 관리자 권한을 확인해 주세요.');
  if(action==='login'){
   if(typeof email!=='string'||typeof password!=='string'||!email||!password||email.length>320||password.length>4096)return denied();
   const response=await sb('/auth/v1/token?grant_type=password',null,{method:'POST',body:JSON.stringify({email,password})});
   if(response.status===429)return fail(429,'잠시 후 다시 시도해 주세요.');
   if(!response.ok)return denied();
   const data=await response.json();if(data.user?.id!==uid||!data.access_token)return denied();
   cookie(res,data.access_token,Math.min(3600,data.expires_in||3600));return res.json({loggedIn:true});
  }
  if(!await owner(token)){cookie(res,'',0);return action==='status'?res.json({loggedIn:false}):denied();}
  if(action==='status')return res.json({loggedIn:true});
  if(action==='load')return res.json(await getDoc('admin',token));
  if(action==='save')return res.json(await saveDoc(req.body.document,token));
  if(action==='upload'){
   const types={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif','image/avif':'avif'};
   const ext=types[req.body.type];if(!ext||!Number.isInteger(req.body.size)||req.body.size<1||req.body.size>20971520)return fail(400,'JPG, PNG, WEBP, GIF, AVIF (20MB 이하)만 가능합니다.');
   const path=crypto.randomUUID()+'.'+ext;
   const r=await sb('/storage/v1/object/upload/sign/'+BUCKET+'/'+path,token,{method:'POST',body:'{}'});
   if(!r.ok)throw Error('Upload permission failed');
   const data=await r.json();
   if(typeof data.url!=='string'||!data.url.startsWith('/object/upload/sign/'))throw Error('Unexpected upload response');
   return res.json({path:'storage:'+path,url:url+'/storage/v1'+data.url});
  }
  return fail(400,'잘못된 요청입니다.');
 }catch(e){console.error('Admin request failed:',e.message);return fail(502,'저장 또는 연결에 실패했어요. 다시 시도해 주세요.');}
};
