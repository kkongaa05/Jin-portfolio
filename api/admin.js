const cookie='__Host-jin'
module.exports=async function(req,res){
 res.setHeader('Cache-Control','private, no-store')
 const fail=(status,error)=>res.status(status).json({error})
 if(req.method!=='POST'||req.headers.origin!=='https://'+req.headers.host||!req.headers['content-type']?.startsWith('application/json'))return fail(403,'요청을 확인해 주세요.')
 const {SUPABASE_URL:url,SUPABASE_PUBLISHABLE_KEY:key,ADMIN_UID:uid}=process.env
 const {action,email,password}=req.body||{}
 const set=(token,age)=>res.setHeader('Set-Cookie',cookie+'='+token+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+age)
 let token=req.headers.cookie?.split('; ').find(x=>x.startsWith(cookie+'='))?.slice(cookie.length+1)
 const call=(path,opts={})=>fetch(url.replace(/\/$/,'')+'/auth/v1/'+path,{...opts,signal:AbortSignal.timeout(9000),headers:{apikey:key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})}})
 try{
 if(action==='logout'){
 set('',0)
 if(token&&url&&key)await call('logout?scope=local',{method:'POST'}).catch(()=>{})
 return res.json({ok:true})
 }
 if(!url||!key||!uid)return fail(503,'관리자 계정 연결을 준비하고 있어요.')
 if(action==='status'&&!token)return res.json({loggedIn:false})
 const denied=()=>fail(401,'아이디와 비밀번호 또는 관리자 권한을 확인해 주세요.')
 if(action==='login'){
 if(typeof email!=='string'||typeof password!=='string'||!email||!password||email.length>320||password.length>4096)return denied()
 token=null
 const response=await call('token?grant_type=password',{method:'POST',body:JSON.stringify({email,password})})
 if(response.status===429)return fail(429,'잠시 후 다시 시도해 주세요.')
 if(!response.ok)return denied()
 const data=await response.json()
 if(data.user?.id!==uid||!data.access_token)return denied()
 set(data.access_token,Math.min(3600,data.expires_in||3600))
 return res.json({loggedIn:true})
 }
 if(action!=='status')return fail(400,'잘못된 요청입니다.')
 const result=await call('user')
 if(!result.ok||(await result.json()).id!==uid){set('',0);return res.json({loggedIn:false})}
 return res.json({loggedIn:true})
 }catch{return fail(502,'인증 연결을 확인해 주세요.')}
}
