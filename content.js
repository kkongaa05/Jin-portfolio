(async()=>{
 const root=document.getElementById('site');
 try{
  const response=await fetch('/api/content',{cache:'no-store'});
  if(!response.ok)throw Error('Content unavailable');
  window.mountJinPortfolio(await response.json());
 }catch{root.textContent='Unable to load portfolio. Please refresh.';}
})();
