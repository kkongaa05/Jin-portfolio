'use strict';
const $=s=>document.querySelector(s);
const editor=$('#editor'),status=$('#status'),save=$('#save'),login=$('#login'),loginStatus=$('#loginStatus');
let doc=null, dirty=false, busy=false, selected=null, tab='projects';
function node(tag,attrs={},...children){
 const e=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(k==='class')e.className=v;else if(k==='text')e.textContent=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(k in e)e[k]=v;else e.setAttribute(k,v)}
 for(const c of children)if(c!==null&&c!==undefined)e.append(c);return e;
}
const btn=(text,fn,cls='',disabled=false)=>node('button',{text,onclick:fn,class:cls,disabled,type:'button'});
function message(text,error=false){status.textContent=text;status.className=error?'error':''}
function mark(){dirty=true;save.disabled=busy;message('저장하지 않은 변경사항이 있어요.')}
function lock(v){busy=v;save.disabled=v||!dirty;editor.inert=v;$('#logout').disabled=v;document.querySelectorAll('aside button').forEach(b=>b.disabled=v)}
async function api(action,data={}){
 const r=await fetch('/api/admin',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...data})});
 const out=await r.json();if(!r.ok){if(r.status===401&&action!=='login'){if(doc){message('세션이 만료되었어요. 변경사항을 잃지 않도록 이 탭을 유지하고 새 탭에서 다시 로그인하세요.',true);}throw Error('다시 로그인해 주세요.');}throw Error(out.error||'요청 실패');}return out;
}
function url(key){const v=doc.images[key];return v?.startsWith('storage:')?'/api/media?path='+encodeURIComponent(v.slice(8)):v?'/'+v:''}
function thumbnail(key,cls='thumb'){return url(key)?node('img',{src:url(key),alt:'',class:cls}):node('div',{class:cls+' placeholder',text:'—'})}
function field(obj,key,label,wide=false,long=false,type='text'){
 const input=node(long?'textarea':'input',{value:obj[key]||'',...(long?{}:{type}),oninput:e=>{obj[key]=e.target.value;mark()}});
 return node('div',{class:'field'+(wide?' wide':'')},node('label',{},label,input));
}
const longKeys=new Set(['summary','problem','decision','result','reflection','intro','about','skills','education','experience']);
function fields(obj,labels){return node('div',{class:'fields'},...Object.entries(labels).map(([k,label])=>field(obj,k,label,longKeys.has(k),longKeys.has(k),k==='email'?'email':'text')))}
const workLabels={title:'작품 제목',discipline:'카테고리',role:'역할',year:'연도',credit:'작업 범위',summary:'요약',problem:'프로젝트 배경',decision:'디자인 과정',result:'결과',reflection:'회고',alt:'대표 이미지 대체 텍스트',caption:'상세 이미지 캡션',link:'프로젝트 링크 (https://)'};
const aboutLabels={name:'이름',role:'직무',city:'거주지',intro:'한 줄 소개',about:'자기소개',skills:'전문 분야',education:'학력',experience:'경력'};
function translations(obj,labels){obj.ko??={};const shared=['year','link'];const ko=Object.fromEntries(Object.entries(labels).filter(([k])=>!shared.includes(k)));return node('details',{},node('summary',{text:'한국어 번역'}),fields(obj.ko,ko))}
async function upload(file,done){
 if(!file||busy)return;lock(true);message('이미지를 업로드하고 있어요…');
 try{
  const signed=await api('upload',{type:file.type,size:file.size});
  const data=new FormData();data.append('cacheControl','3600');data.append('',file);
  const r=await fetch(signed.url,{method:'PUT',headers:{'x-upsert':'false'},body:data});
  if(!r.ok)throw Error('이미지 업로드 실패 ('+r.status+')');
  const key='media-'+crypto.randomUUID();doc.images[key]=signed.path;done(key);mark();render();message('업로드 완료. 저장하면 사이트에 반영됩니다.');
 }catch(e){message(e.message,true)}finally{lock(false)}
}
function media(owner,key,label){
 const input=node('input',{type:'file',accept:'image/jpeg,image/png,image/webp,image/gif,image/avif',onchange:e=>upload(e.target.files[0],id=>owner[key]=id)});
 return node('div',{class:'media-card'},node('h3',{text:label}),thumbnail(owner[key],'media-preview'),input,btn('이미지 제거',()=>{owner[key]='';mark();render()},'danger',!owner[key]));
}
function move(arr,i,delta){const j=i+delta;if(j<0||j>=arr.length)return;[arr[i],arr[j]]=[arr[j],arr[i]];mark();render()}
function projects(){
 const list=doc.profile.projects;
 const listing=node('div',{class:'panel'},node('div',{class:'head'},node('h2',{text:'작품 목록 · '+list.length}),btn('+ 새 작품',()=>{
  const w={id:'work-'+crypto.randomUUID(),title:'New project',discipline:'',role:'',year:'',credit:'',summary:'',problem:'',decision:'',result:'',reflection:'',alt:'',caption:'',link:'',cover:'',detail:'',gallery:[],ko:{},published:false};
  list.push(w);selected=w.id;mark();render();
 },'primary')),node('p',{class:'muted',text:'위아래 버튼으로 순서를 바꾸고 작품을 선택해 수정하세요.'}));
 const rows=node('div',{class:'project-list'});
 list.forEach((w,i)=>rows.append(node('div',{class:'project-row'+(selected===w.id?' selected':'')},thumbnail(w.cover),node('div',{},node('strong',{text:w.title||'Untitled'}),node('span',{class:'tag'+(w.published===false?' draft':''),text:w.published===false?'비공개':'공개'})),node('div',{class:'actions'},btn('↑',()=>move(list,i,-1),'',i===0),btn('↓',()=>move(list,i,1),'',i===list.length-1),btn('편집',()=>{selected=w.id;render()},selected===w.id?'active':'')))));
 listing.append(rows);editor.append(listing);
 if(!list.length){listing.append(node('p',{class:'empty',text:'작품을 추가해 주세요.'}));return}
 let w=list.find(x=>x.id===selected)||list[0];selected=w.id;w.gallery??=[];
 const publish=node('input',{type:'checkbox',checked:w.published!==false,onchange:e=>{w.published=e.target.checked;mark();render()}});
 const panel=node('div',{class:'panel'},node('div',{class:'head'},node('h2',{text:'작품 편집 · '+w.title}),btn('작품 삭제',()=>{if(confirm('이 작품을 삭제할까요? 저장할 때 반영됩니다.')){list.splice(list.indexOf(w),1);selected=null;mark();render()}},'danger')),node('label',{class:'check'},publish,'공개 사이트에 표시'),fields(w,workLabels),translations(w,workLabels),node('div',{class:'media-grid'},media(w,'cover','대표 이미지'),media(w,'detail','상세 이미지')));
 const gallery=node('div',{class:'gallery-list'});
 w.gallery.forEach((g,i)=>{g.ko??={};const card=media(g,'key','이미지 '+(i+1));card.append(node('div',{class:'actions'},btn('↑',()=>move(w.gallery,i,-1),'',!i),btn('↓',()=>move(w.gallery,i,1),'',i===w.gallery.length-1),btn('삭제',()=>{w.gallery.splice(i,1);mark();render()},'danger')),field(g,'caption','캡션'),field(g.ko,'caption','한국어 캡션'));gallery.append(card)});
 panel.append(node('div',{class:'head'},node('h2',{text:'추가 이미지'}),btn('+ 이미지 추가',()=>{w.gallery.push({key:'',caption:'',ko:{}});mark();render()})),gallery);editor.append(panel);
}
function render(){
 editor.replaceChildren();$('#pageTitle').textContent={projects:'Projects',about:'About',contact:'Contact'}[tab];document.querySelectorAll('aside button').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
 if(tab==='projects')projects();
 if(tab==='about')editor.append(node('div',{class:'panel'},node('h2',{text:'프로필 정보'}),fields(doc.profile,aboutLabels),translations(doc.profile,aboutLabels),node('div',{class:'media-grid'},media(doc.profile,'avatar','프로필 사진'))));
 if(tab==='contact')editor.append(node('div',{class:'panel'},node('h2',{text:'연락처'}),fields(doc.profile,{email:'이메일',social:'SNS / 포트폴리오 링크 (https://)',resume:'이력서 링크 (https://)'})));
}
async function show(){const data=await api('load');doc=data.document;dirty=false;$('#loginView').hidden=true;$('#dashboard').hidden=false;$('#logout').hidden=false;save.disabled=true;render();message('사이트 콘텐츠를 불러왔어요.')}
login.onsubmit=async e=>{e.preventDefault();login.querySelector('button').disabled=true;loginStatus.textContent='로그인 중…';try{await api('login',{email:$('#email').value.trim(),password:$('#password').value});await show();loginStatus.textContent=''}catch(e){loginStatus.textContent=e.message}finally{$('#password').value='';login.querySelector('button').disabled=false}};
document.querySelectorAll('aside button').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render()});
save.onclick=async()=>{if(!dirty||busy)return;lock(true);message('저장 중…');try{const out=await api('save',{document:doc});doc=out.document;dirty=false;render();message('저장 완료. 공개 사이트에 반영되었습니다.')}catch(e){message(e.message,true)}finally{lock(false)}};
$('#logout').onclick=async()=>{if(dirty&&!confirm('저장하지 않은 변경사항을 버리고 로그아웃할까요?'))return;try{await api('logout');dirty=false;location.reload()}catch(e){message(e.message,true)}};
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
(async()=>{try{const s=await api('status');if(s.loggedIn)await show()}catch(e){loginStatus.textContent=e.message}finally{login.querySelector('button').disabled=false}})();
