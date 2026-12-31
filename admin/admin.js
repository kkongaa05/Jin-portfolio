'use strict';
const $=s=>document.querySelector(s);
const editor=$('#editor'),status=$('#status'),save=$('#save'),login=$('#login'),loginStatus=$('#loginStatus');
const appearance=window.JinAppearance;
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
function design(){
 const t=doc.theme=appearance.normalize(doc.theme),l=doc.layout=appearance.normalizeLayout(doc.layout);
 const sample=node('div',{class:'design-sample'},node('div',{class:'sample-top'},'PORTFOLIO',node('span',{text:'WORK / ABOUT'})),node('div',{class:'sample-art'},...doc.profile.projects.filter(w=>w.published!==false).slice(0,3).map(w=>thumbnail(w.cover,'sample-image'))),node('div',{class:'sample-name',text:doc.profile.name||'Your Name'}),node('div',{class:'sample-bottom'},node('p',{text:doc.profile.intro||'Your creative portfolio'}),node('span',{class:'sample-accent',text:'View project ↗'})));
 const feedback=node('p',{class:'muted contrast-note'});
 function update(){appearance.apply(t,sample);const c=appearance.contrast(t.paper,t.ink);feedback.textContent='텍스트 대비 '+c.toFixed(1)+':1'+(c<4.5?' · 읽기 쉽도록 배경과 글자색의 대비를 높여 주세요.':' · 읽기 좋은 대비입니다.');feedback.classList.toggle('low-contrast',c<4.5);mark()}
 function colorField(key,label){
  const picker=node('input',{type:'color',value:t[key],ariaLabel:label+' 색상 선택'});
  const hex=node('input',{type:'text',value:t[key],maxLength:7,ariaLabel:label+' HEX 코드',oninput:e=>{if(/^#[0-9a-f]{6}$/i.test(e.target.value)){t[key]=e.target.value;picker.value=t[key];e.target.setCustomValidity('');update()}else e.target.setCustomValidity('HEX 색상 코드를 입력하세요 (예: #244de2).')},onblur:()=>{hex.value=t[key];hex.setCustomValidity('')}});
  picker.oninput=()=>{t[key]=picker.value;hex.value=t[key];hex.setCustomValidity('');update()};
  return node('div',{class:'color-field'},node('label',{text:label}),node('div',{class:'color-inputs'},picker,hex));
 }
 function choice(owner,key,label,options){
  const select=node('select',{ariaLabel:label,onchange:e=>{owner[key]=typeof owner[key]==='number'?Number(e.target.value):e.target.value;update()}});
  if(!options.some(([v])=>String(v)===String(owner[key])))options=[[owner[key],'현재 설정'],...options];
  options.forEach(([v,label])=>select.append(node('option',{value:String(v),text:label})));select.value=String(owner[key]);
  return node('label',{class:'design-select'},label,select);
 }
 const fonts=Object.entries(appearance.FONTS).map(([k,v])=>[k,v.label]);
 const presets=node('div',{class:'presets'},...appearance.PRESETS.map(p=>node('button',{class:'preset',type:'button',onclick:()=>{const {name,...values}=p;Object.assign(t,values);mark();render()}},node('span',{class:'palette'},...['paper','ink','accent'].map(k=>{const dot=node('span');dot.style.backgroundColor=p[k];return dot})),node('span',{text:p.name}))));
 const radius=node('input',{type:'range',min:0,max:48,step:1,value:t.radius,ariaLabel:'이미지 모서리',oninput:e=>{t.radius=Number(e.target.value);radiusValue.textContent=t.radius+'px';update()}});
 const radiusValue=node('span',{text:t.radius+'px',class:'range-value'});
 const colorPanel=node('div',{class:'panel'},node('div',{class:'head'},node('h2',{text:'테마 & 색상'}),btn('기본 디자인으로 복원',()=>{if(confirm('색상, 글꼴, 레이아웃을 Original Cyan으로 되돌릴까요? 저장 전에는 공개 사이트가 변경되지 않습니다.')){doc.theme={...appearance.DEFAULT};doc.layout={...appearance.LAYOUT};mark();render()}})),node('p',{class:'muted',text:'원하는 팔레트를 선택하거나 HEX 코드를 직접 입력하세요.'}),presets,node('div',{class:'color-grid'},colorField('paper','배경색'),colorField('ink','텍스트 색상'),colorField('accent','포인트 색상')),feedback);
 const fontPanel=node('div',{class:'panel'},node('h2',{text:'글꼴'}),node('div',{class:'design-fields'},choice(t,'font','제목 / 큰 이름',fonts),choice(t,'bodyFont','본문 / 메뉴',fonts),choice(t,'labelFont','캡션 / 작은 라벨',fonts)));
 const layoutPanel=node('div',{class:'panel'},node('h2',{text:'레이아웃 & 이미지'}),node('div',{class:'design-fields'},choice(l,'hero','홈 첫 화면',appearance.HERO),choice(l,'work','작품 목록 스타일',appearance.WORK),choice(l,'nav','상단 메뉴 배치',appearance.NAV),choice(l,'detail','작품 상세 레이아웃',appearance.DETAILS),choice(t,'fit','이미지 맞춤',[['cover','채우기 · 일부 잘릴 수 있음'],['contain','전체 표시 · 원본 비율 유지']]),node('label',{class:'design-select'},node('span',{},'이미지 모서리 ',radiusValue),radius)),node('label',{class:'check'},node('input',{type:'checkbox',checked:t.motion,onchange:e=>{t.motion=e.target.checked;update()}}),'페이지 전환 / 애니메이션 사용'));
 appearance.apply(t,sample);let c=appearance.contrast(t.paper,t.ink);feedback.textContent='텍스트 대비 '+c.toFixed(1)+':1'+(c<4.5?' · 대비를 높여 주세요.':' · 읽기 좋은 대비입니다.');feedback.classList.toggle('low-contrast',c<4.5);
 editor.append(node('div',{class:'design-layout'},node('div',{class:'design-controls'},colorPanel,fontPanel,layoutPanel),node('div',{class:'design-preview'},node('div',{class:'panel'},node('div',{class:'head'},node('h2',{text:'스타일 미리보기'})),node('p',{class:'muted',text:'색상과 폰트는 여기서 바로 확인하고 전체 레이아웃은 아래 미리보기로 확인하세요.'}),sample,btn('실제 페이지 미리보기 ↗',openPreview,'primary')))));
}
const previewDialog=$('#previewDialog'),previewFrame=$('#previewFrame');
function openPreview(){
 if(!doc)return;
 const d=structuredClone(doc);
 d.profile.projects=d.profile.projects.filter(w=>w.published!==false);
 d.images=Object.fromEntries(Object.entries(d.images).map(([k,v])=>[k,v.startsWith('storage:')?'/api/media?path='+encodeURIComponent(v.slice(8)):'/'+v]));
 previewFrame.onload=()=>previewFrame.contentWindow.postMessage({type:'jin-preview',document:d},location.origin);
 previewFrame.src='/admin/preview.html?v='+Date.now();
 if(!previewDialog.open)previewDialog.showModal();
}
$('#previewButton').onclick=openPreview;
$('#closePreview').onclick=()=>previewDialog.close();
$('#desktopPreview').onclick=()=>{previewFrame.classList.remove('mobile-preview');$('#desktopPreview').classList.add('active');$('#mobilePreview').classList.remove('active')};
$('#mobilePreview').onclick=()=>{previewFrame.classList.add('mobile-preview');$('#mobilePreview').classList.add('active');$('#desktopPreview').classList.remove('active')};
previewDialog.addEventListener('close',()=>{previewFrame.onload=null;previewFrame.removeAttribute('src')});
function render(){
 editor.replaceChildren();$('#pageTitle').textContent={projects:'Projects',about:'About',contact:'Contact',design:'Design'}[tab];document.querySelectorAll('aside button').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
 if(tab==='projects')projects();
 if(tab==='design')design();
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
