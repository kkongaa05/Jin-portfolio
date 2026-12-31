'use strict';
let mounted=false;
window.addEventListener('message',e=>{
 if(mounted||e.origin!==location.origin||e.source!==parent||e.data?.type!=='jin-preview')return;
 mounted=true;try{window.mountJinPortfolio(e.data.document)}catch{document.getElementById('site').textContent='Preview unavailable.'}
});
