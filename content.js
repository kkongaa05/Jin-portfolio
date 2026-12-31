(async()=>{
 const root=document.getElementById('site');
 try{
  const response=await fetch('/api/content',{cache:'no-store'});
  if(!response.ok)throw Error('Content unavailable');
  const data=await response.json();
  if(!Array.isArray(data.profile?.projects))throw Error('Invalid content');
  window.YDC_DATA=data;
  if(!data.profile.projects.length){
   const p=data.profile;
   root.style.cssText='min-height:100vh;display:grid;place-content:center;padding:8vw;text-align:center;background:#244de2;color:#f6faf8';
   const h=document.createElement('h1');h.textContent=p.name;h.style.fontSize='clamp(48px,10vw,120px)';
   const info=document.createElement('p');info.textContent=p.intro;
   const about=document.createElement('p');about.textContent=p.about;
   const mail=document.createElement('a');mail.textContent=p.email||'';mail.href='mailto:'+p.email;
   root.append(h,info,about,mail);return;
  }
  const script=document.createElement('script');script.src='/portfolio.js';script.onerror=()=>{root.textContent='Unable to load portfolio. Please refresh.'};document.body.append(script);
 }catch{root.textContent='Unable to load portfolio. Please refresh.';}
})();
