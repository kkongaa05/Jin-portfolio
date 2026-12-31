const crypto = require('node:crypto');
const appearance = require('../appearance.js');
const COOKIE='__Host-jin', BUCKET='portfolio-media';
const config=()=>({url:process.env.SUPABASE_URL?.replace(/\/$/,''),key:process.env.SUPABASE_PUBLISHABLE_KEY,uid:process.env.ADMIN_UID});
const cookieToken=req=>req.headers.cookie?.split(/;\s*/).find(x=>x.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);
const cookie=(res,token,age)=>res.setHeader('Set-Cookie',COOKIE+'='+token+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+age);
async function sb(path,token,options={}){
 const {url,key}=config(); if(!url||!key)throw Error('Supabase not configured');
 return fetch(url+path,{...options,signal:AbortSignal.timeout(12000),headers:{apikey:key,...(token?{Authorization:'Bearer '+token}:{}),'Content-Type':'application/json',...options.headers}});
}
async function owner(token){if(!token||!config().uid)return false;const r=await sb('/auth/v1/user',token);return r.ok&&(await r.json()).id===config().uid;}
const pathOK=s=>typeof s==='string'&&/^[a-f0-9-]{36}\.(jpg|png|webp|gif|avif)$/.test(s);
function cleanImages(doc){
 const used=new Set();
 function scan(v){if(typeof v==='string')used.add(v);else if(v&&typeof v==='object')Object.values(v).forEach(scan)}
 scan(doc.profile);
 doc.images=Object.fromEntries(Object.entries(doc.images).filter(([k])=>used.has(k)));
 return doc;
}
function publicDocument(doc){
 const copy=structuredClone(doc);
 copy.profile.projects=copy.profile.projects.filter(p=>p.published!==false).map(({published,...p})=>p);
 return cleanImages(copy);
}
function validate(doc){
 if(!doc||typeof doc!=='object'||!doc.profile||!Array.isArray(doc.profile.projects)||!doc.images||typeof doc.images!=='object'||Array.isArray(doc.images)||JSON.stringify(doc).length>1000000)throw Error('Invalid content');
 const ids=new Set();
 for(const p of doc.profile.projects){
  if(!p||typeof p.id!=='string'||!p.id||ids.has(p.id)||typeof p.title!=='string'||!p.title.trim()||!Array.isArray(p.gallery||[])||('published' in p&&typeof p.published!=='boolean'))throw Error('Invalid project');
  ids.add(p.id);
 }
 for(const v of Object.values(doc.images))if(typeof v!=='string'||(v.startsWith('storage:')?!pathOK(v.slice(8)):!/^images\/[a-zA-Z0-9._/-]+$/.test(v)||v.includes('..')))throw Error('Invalid image');
 const clean=structuredClone(doc);
 if(clean.theme)clean.theme=appearance.normalize(clean.theme);
 if(clean.layout)clean.layout=appearance.normalizeLayout(clean.layout);
 return cleanImages(clean);
}
async function getDoc(kind,token){
 const r=await sb('/rest/v1/portfolio_content?kind=eq.'+kind+'&select=document,updated_at',token);
 if(!r.ok)throw Error('Database read failed');
 const rows=await r.json();if(!rows[0])throw Error('Missing content');return rows[0];
}
async function saveDoc(doc,token){
 const clean=validate(doc),time=new Date().toISOString();
 const r=await sb('/rest/v1/portfolio_content',token,{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify([{kind:'admin',document:clean,updated_at:time},{kind:'published',document:publicDocument(clean),updated_at:time}])});
 if(!r.ok)throw Error('Database save failed');
 return {document:clean,updated_at:time};
}
const imageUrl=v=>v?.startsWith('storage:')?'/api/media?path='+encodeURIComponent(v.slice(8)):v;
module.exports={config,cookieToken,cookie,sb,owner,pathOK,getDoc,saveDoc,publicDocument,validate,imageUrl,BUCKET,crypto};
