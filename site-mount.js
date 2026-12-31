/* One renderer, used by the public site and the unpublished admin preview. */
window.mountJinPortfolio=(data)=>{
 const root=document.getElementById('site');
 if(!Array.isArray(data.profile?.projects))throw Error('Invalid content');
 const t=JinAppearance.apply(data.theme);data.theme=t;data.layout=JinAppearance.normalizeLayout(data.layout);
 window.YDC_DATA=data;
 if(!data.profile.projects.length){
  const p=data.profile;
  root.style.cssText='min-height:100vh;display:grid;place-content:center;padding:8vw;text-align:center;background:var(--paper);color:var(--ink);gap:24px';
  const h=document.createElement('h1');h.textContent=p.name;h.style.fontSize='clamp(48px,10vw,120px)';
  const info=document.createElement('p');info.textContent=p.intro;
  const about=document.createElement('p');about.textContent=p.about;
  const mail=document.createElement('a');mail.textContent=p.email||'';if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email))mail.href='mailto:'+p.email;
  root.append(h,info,about,mail);return;
 }
 const script=document.createElement('script');script.src='/portfolio.js';script.onerror=()=>{root.textContent='Unable to load portfolio. Please refresh.'};document.body.append(script);
};
