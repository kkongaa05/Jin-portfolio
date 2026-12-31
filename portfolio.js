// Shared by the document adapter, proofreader, canvas and static reader.
// YDP-1 uses base fields for en and a nested ko object. Shared fields
// (contact, links, year, media, geometry) never enter the translation layer.
const copyFields={
 profile:['name','role','city','intro','about','skills','education','experience'],
 project:['title','discipline','role','credit','summary','problem','decision','result','reflection','alt','caption'],
 block:['title','body','second','label','alt','caption'],
 photo:['caption']
};
const publicationChoices=['en','ko','en-ko','ko-en'];
function publicationOf(doc){
 if(publicationChoices.includes(doc.publication))return doc.publication;
 // Older files use only bilingual, and default to English first.
 const first=doc.language==='ko'?'ko':'en';
 return doc.bilingual===false?first:first==='en'?'en-ko':'ko-en'
}
function setPublication(doc,choice){
 if(!publicationChoices.includes(choice))throw Error('Invalid publication');
 doc.publication=choice;
 doc.language=choice.split('-')[0];
 doc.bilingual=choice.includes('-');
 return doc
}
function copyValue(obj,key,locale){
 return (locale==='en'?obj:obj?.[locale])?.[key]??''
}
function contentIn(profile,locale){
 function one(obj,type){
  const result={...obj};
  for(const field of copyFields[type])result[field]=copyValue(obj,field,locale);
  delete result.ko;
  return result
 }
 const sections=arr=>(arr||[]).map(v=>one(v,'block'));
 return {...one(profile,'profile'),navigation:profile.navigation?.map(r=>({...r,name:(locale==='ko'&&r.koName)||r.name||r.koName,koName:'',sections:sections(r.sections)})),sections:sections(profile.sections),aboutSections:sections(profile.aboutSections),
  projects:profile.projects.map(w=>({...one(w,'project'),sections:sections(w.sections),gallery:(w.gallery||[]).map(g=>one(g,'photo'))}))}
}

// The editor, preview, and exported reader use the same named page order.
// Slot indices always refer to the original renderer, even after a move.
function nativeLayout(profile,page,project,create=false){
 const owner=page==='case'?project:profile;
 const prop=page==='home'?'homeRegions':page==='about'?'aboutRegions':'regions';
 if(create&&!owner[prop])owner[prop]={order:[],hidden:[],removed:[]};
 return owner?.[prop]
}
function resolveRegions(areas,state){
 const rows=areas.map((area,index)=>({index,key:area.key,hidden:!!state?.hidden.includes(area.key),removed:!!state?.removed.includes(area.key),blocks:[]}));
 if(!state?.order.length)return rows;
 const ordered=state.order.map(key=>rows.find(r=>r.key===key)).filter(Boolean);
 // New fields and gallery pictures are inserted at the default position.
 rows.forEach((row,i)=>{if(!ordered.includes(row))ordered.splice(i,0,row)});
 return ordered
}
function regionPlan(areas,state,list,footer){
 const rows=resolveRegions(areas,state),start={blocks:[]};
 const fallback=(footer&&rows.at(-1)?.key==='footer'?rows.at(-2):rows.at(-1))||start;
 for(const b of list){
  const after=b.afterKey?rows.find(r=>r.key===b.afterKey):b.afterArea?rows.find(r=>r.index===b.afterArea-1):null;
  (b.before?start:after||fallback).blocks.push(b)
 }
 return [start,...rows]
}

/* YEJI'S DESIGN CLASS • Portfolio Editions. Static, local, dependency free. */
(()=>{
'use strict';
const data=window.YDC_DATA||JSON.parse(document.getElementById('portfolio-data').textContent);
let krOn=data.language==='ko';
function resolved(){return data.bilingual===false?data.profile:contentIn(data.profile,krOn?'ko':'en')}
const {id,theme:t,images}=data;let p={...resolved()},W=p.projects,root=document.getElementById('site');
const safe={'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'},h=s=>String(s??'').replace(/[&<>"']/g,c=>safe[c]),el=s=>document.querySelector(s);
const lines=x=>h(x).replace(/\n/g,'<br>'), num=n=>String(n).padStart(2,'0');
let name,role,city,intro;
function setCopy(){
 name=copyAt(p,'name',krOn?'이름':'Your Name');role=copyAt(p,'role',krOn?'디자이너':'Designer');city=copyAt(p,'city');intro=copyAt(p,'intro')
}
setCopy();
let email=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email)?h(p.email):'';
const addr=s=>/^https:\/\/[^\s"<>]+$/i.test(s);
const ext=(s,title)=>addr(s)?`<a class="ext" href="${h(s)}" rel="noreferrer noopener" target="_blank">${title}</a>`:'';
const pic=(key,alt,cls='',lazy=false,owner=null,field='')=>images[key]?`<img${owner?slotAttr(owner,field):''} class="${cls}" ${lazy?'loading="lazy"':''} src="${h(images[key])}" alt="${h(alt)}" draggable="false">`:`<span class="photoEmpty"${owner?slotAttr(owner,field):''}>${h(alt||'Project image')}</span>`;
const title=w=>copyAt(w,'title',krOn?'제목 없음':'Untitled'),cat=w=>copyAt(w,'discipline'),year=w=>copyAt(w,'year'),art=(w,cls='',lazy=false)=>pic(w.cover,w.alt||w.title,cls,lazy,w,'cover');
const badge=()=>`<svg viewBox="0 0 60 60" class="sun" fill="currentColor" aria-hidden="true">${Array.from({length:8},(_,i)=>`<rect transform="rotate(${i*22.5} 30 30)" x="26.7" width="6.6" height="60"/>`).join('')}</svg>`;
const tool=(txt,act,c='')=>`<button type="button" class="${c}" data-go="${act}">${txt}</button>`;
const mail=()=>email?`<a href="mailto:${email}" >${copyAt(p,'email')}</a>`:'';
const meta=(w)=>`<dl class="specs">${[['Discipline',w.discipline],['Role',w.role],['Year',w.year],['Scope',w.credit]].filter(a=>a[1]).map(([k,v])=>`<div><dt>${k}</dt><dd>${copyAt(w,({Discipline:'discipline',Role:'role',Year:'year',Scope:'credit'})[k])}</dd></div>`).join('')}</dl>`;
const mediaLink=w=>addr(w.link)&&/\.(mp4|webm)(?:\?|#|$)/i.test(w.link)?tool('Play video','video:'+W.indexOf(w),'ext'):ext(w.link,'Open project');
const more=(w)=>[w.detail?{key:w.detail,caption:w.caption,slot:'detail',work:w}:null,...(w.gallery||[]).map((g,i)=>({...g,work:w,slot:'extra'+i}))].filter(g=>g&&images[g.key]);
const fig=g=>`<figure class="detailPhoto">${pic(g.key,g.caption||g.work.title,'',true,g.work,g.slot)}${g.caption?`<figcaption>${labelFor(g)}</figcaption>`:''}</figure>`;
const thought=(label,w,key)=>w[key]?`<section class="thought"><h3>${label}</h3><p>${copyAt(w,key)}</p></section>`:'';
function process(w){
 const arr=more(w);
 return `<div class="process">${meta(w)}${thought(id==='E'?'The problem':'The brief',w,'problem')}${thought('Design decisions',w,'decision')}
 ${arr[0]?fig(arr[0]):''}${thought('Outcome',w,'result')}
 ${arr.slice(1).map(fig).join('')}${thought('Reflection',w,'reflection')}</div>`
}
let pendingReturn=null,slide=0,flip=0,mode='home',focused=-1,filter='All',lastY=0,retId='',timer=0;
function goY(y=0){scrollTo({top:y,behavior:'instant'})}
const move=id=>document.getElementById(id)?.scrollIntoView({behavior:t.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'smooth':'instant'});

let N=W.length, first=W[0], at=(i)=>'case:'+i, moreInfo=(s='About')=>tool(s,'about'),skip=(s,a)=>tool(s,'jump:'+a),paper=(s,c='')=>`<span class="small ${c}">${s}</span>`;
const next=(i)=>N>1?tool('Next &nbsp; / &nbsp; '+title(W[(i+1)%N])+' ↗',at((i+1)%N),'more'):tool('Back to top ↑','up','more');
const row=(a,b,c='',cls='')=>`<div class="row ${cls}">${a}${b}${c}</div>`;
const linkmail=()=>mail()||moreInfo(),portrait=()=>p.avatar?pic(p.avatar,p.name,'',false,p,'avatar'):badge(),links=()=>[ext(p.social,'Social ↗'),ext(p.resume,'Résumé ↗')].join('');
const mini=(w,i)=>tool(art(w)+row(`<b>${title(w)}</b>`,paper(year(w))),'case:'+i,'mini');
const end=()=>`<footer id="contact">${row(`<span>© ${name}</span>`,mail()+links(),tool('Top ↑','up'))}</footer>`;
const counter=i=>paper(num(i+1)+' / '+num(N));
let listing=false,playing=false,scale=1,coords={},sort=false,term='',backside=false;
const rail=()=>`<aside class="rail">${tool(badge()+name,'home','mark')}<div><b>${role}</b><br>${city}</div><p>${intro}</p><nav>${moreInfo('Information ↗')}${mail()}</nav></aside>`;
const gridA=()=>`<div class="swiss">${rail()}<section id="work">${row(paper('Selected projects &nbsp; ('+num(N)+')'),`<nav>${tool('Grid','tiles',listing?'':'selected')}${tool('List','list',listing?'selected':'')}</nav>`,'','strip')}
<div class="agrid ${listing?'linear':''}">${W.map((w,i)=>tool(art(w)+`<span><sup>${num(i+1)}</sup> <b>${title(w)}</b></span><small>${cat(w)}</small><small>${year(w)}</small>`,at(i))).join('')}</div></section></div>`;
const journal=()=>`<div class="journal">
${row(paper(role),paper(city),`<nav>${skip('Contents','work')}${moreInfo('Profile')}</nav>`,'colophon')}
<div class="cover"><h1 class="fit">${name}</h1>${tool(art(first),at(0),'front')}<div class="issue">${paper('Portfolio &nbsp; / &nbsp; '+year(first))}<p>${intro}</p></div>
<div class="headline">${paper('Cover story &nbsp; / &nbsp; 01')}${tool(`<i>${title(first)}</i> ↗`,at(0))}</div>
${more(first)[0]?tool(pic(more(first)[0].key,more(first)[0].caption,"",false,first,more(first)[0].slot),at(0),'insert'):''}</div>
<div class="contents" id="work"><h2>Contents</h2>${W.map((w,i)=>tool(`<sup>${num(i+1)}</sup><i>${title(w)}</i>${art(w)}${paper(cat(w))}`,at(i))).join('')}</div>
${end()}</div>`;
const gallery=()=>`<div class="exhibition">${row(tool(name,'home','sign'),`<nav>${tool('Wall','tiles',listing?'':'selected')}${tool('Prints','list',listing?'selected':'')}</nav>`,moreInfo('Biography'))}
<div class="wall ${listing?'sheet':''}" id="work">${W.map((w,i)=>tool(art(w)+`<span>${paper('Fig. '+num(i+1))} <i>${title(w)}</i></span>`,at(i),'print')).join('')}</div>
${row(`<i>${intro}</i>`,listing?'':`<nav>${tool('←','prev')}${counter(slide)}${tool('→','next')}</nav>`,mail(),'wallfoot')}</div>`;
const poster=()=>`<div class="poster">${row(paper('© '+name),paper(city),moreInfo('Info +'))}
<h1 class="fit">${copyAt(p,'name','Your Name',true)}</h1><div class="pile">${[...W.slice(0,3)].map((w,i)=>tool(art(w),at(i),'proof')).join('')}</div>
<div class="band">${Array.from({length:6},()=>`<span>${role} &nbsp; ✳ &nbsp; ${city} &nbsp; ✳ &nbsp; </span>`).join('')}</div>
${row(`<b>${intro}</b>`,skip('Projects ↓','work'),'','call')}
<section id="work">${W.map((w,i)=>tool(`<b>(${num(i+1)})</b>${art(w)}<strong>${title(w)}</strong><span>↗</span>`,at(i))).join('')}</section>
<div class="dend">${linkmail()}</div></div>`;
const accentMark=()=>`<span class="stamp">${h(p.name.trim().split(/\s+/).map(x=>x[0]).join('').slice(0,2))}</span>`;
const ebar=()=>row(tool(accentMark()+name,'home','emblem'),`<nav>${moreInfo()}${linkmail()}</nav>`,'','ebar');
const product=()=>{let w=W[slide];return `<div class="product">${ebar()}<div class="eintro">${paper('● &nbsp; '+[role,city].filter(Boolean).join(' &nbsp; / &nbsp; '))}<h1>${intro||name}</h1></div>
<nav id="work" class="tabs">${W.map((a,i)=>tool(num(i+1)+'　'+title(a),'pick:'+i,slide===i?'selected':'')).join('')}</nav>
<section class="producttile"><div>${paper([cat(w),year(w)].filter(Boolean).join('　/　'))}<h2>${title(w)}</h2><p>${copyAt(w,'summary')}</p>${tool('Read case study &nbsp; ↗',at(slide),'solid')}</div>${tool(art(w),at(slide),'mock')}</section>
${end()}</div>`};
const cinema=()=>{let w=W[slide];return `<section class="screen" id="work">${art(w,'film')}
${row(`<strong>${name}</strong>`,paper(role),`<nav>${moreInfo('Director')}${mail()}</nav>`,'credits')}
<div class="movie">${paper('●　'+num(slide+1)+'　 /　 '+[cat(w),year(w)].filter(Boolean).join('　 ·　 '))}
<h1>${title(w)}</h1>${tool('View project &nbsp; ↗',at(slide))} ${mediaLink(w)}</div>
<div class="reel">${N>1?tool(playing?'Ⅱ　Pause':'▷　Slideshow','auto'):''}<div class="frames">${W.map((v,i)=>tool(art(v)+`<span>${num(i+1)}</span>`,'pick:'+i,i===slide?'selected':'')).join('')}</div>
${N>1?`<nav>${tool('←','prev')}${counter(slide)}${tool('→','next')}</nav>`:''}</div></section>`};
function records(){let rows=W.map((w,i)=>({w,i})).filter(({w})=>[w.discipline,w.title,w.year].join(' ').toLowerCase().includes(term.trim().toLowerCase()));
 if(sort)rows.sort((a,b)=>String(b.w.year).localeCompare(String(a.w.year)));
 return rows.map(({w,i})=>`<article>${tool(`<span>${num(i+1)}</span><b>${title(w)}</b><span>${cat(w)}</span><span>${year(w)}</span><span>${flip===i?'−':'+'}</span>`,'expand:'+i,'record')}${flip===i?`<div class="file">${tool(art(w),at(i))}${more(w)[0]?tool(pic(more(w)[0].key,more(w)[0].caption,"",false,w,more(w)[0].slot),at(i),'extra'):''}<div><p>${copyAt(w,'summary')}</p>${tool('Open file ↗',at(i))}</div></div>`:''}</article>`).join('')||'<p class="empty">No matching entries.</p>'}
const register=()=>`<div class="register">${row(`<h1>${name}</h1>`,`<div>${role}<br>${city}</div>`,`<div>${moreInfo('Curriculum vitae ↗')}<br>${mail()}</div>`)}
<div class="search">${paper('Work register　/　'+num(N)+' entries')}<input aria-label="Search archive" type="search" placeholder="Search works…" value="${h(term)}"></div>
<div class="record labels"><span>Nº</span><span>Title</span><span>Category</span>${tool('Year '+(sort?'↓':'↕'),'sort')}<span></span></div><section id="work">${records()}</section>${end()}</div>`;


const board=()=>`<section class="board ${listing?'flat':''}">${row(`<strong>${badge()} ${name}</strong>`,`<nav>${tool('Canvas','tiles',listing?'':'selected')}${tool('Grid','list',listing?'selected':'')}</nav>`,moreInfo('Info ↗'))}
<div class="viewport" id="work"><div class="canvas" style="--scale:${scale};--rows:${Math.ceil(N/6)}">${W.map((w,i)=>{const [x,y]=coords[i]||[[21,44],[67,7],[77,52],[3,8],[44,57],[42,4]][i%6];return `<button class="object ${coords[i]?"moved":""}" data-go="case:${i}" data-i="${i}" style="--x:${x}%;--y:${(y+100*Math.floor(i/6))/Math.ceil(N/6)}%;--rot:${[-7,7,-6,-9,4,7][i%6]}deg">${art(w)}<span>${num(i+1)} / ${title(w)}</span></button>`}).join('')}</div></div>
${row(`<b>${role}</b>`,listing?mail():`<nav>${tool('−','out')}${tool(Math.round(scale*100)+'%　Reset','reset')}${tool('+','in')}</nav>`,paper(listing?city:'Drag to arrange · Tap to open'),'dock')}</section>`;
const personal=()=>`<section class="tiles">
<div class="hello">${row(paper(role),paper(city))}<h1>${name}</h1><p>${intro}</p></div>
${tool(portrait()+`<span>About me ↗</span>`,'about','face')}
<div class="letter">${badge()}<div>${paper('Inquiries ↗')}${linkmail()}</div></div>
<div class="cv"><h2>Profile</h2><p>${copyAt(p,'about')}</p><details><summary>Experience &amp; skills</summary>${['education','experience','skills'].filter(k=>p[k]).map(k=>`<p>${copyAt(p,k)}</p>`).join('')}${links()}</details></div>
${W.map((w,i)=>tool(art(w)+row(`<b>${title(w)} ↗</b>`,paper(year(w))),at(i),'im')).join('')}</section>`;
const mark=()=>'<span>O<i>n</i>da</span>';
const specimen=()=>'';const book=(w,i)=>{let special=p.sample&&w.id==='onda'&&w.title==='Onda'&&w.cover==='u13';
return `<section class="monograph">${row(tool(name,i===0?'home':'back'),`<nav>${skip('Brief','brief')}${skip('Design','design')}${skip('Outcome','outcome')}</nav>`,moreInfo('Designer ↗'),'jbar')}
<div class="spread" id="work"><div class="jcopy">${paper([cat(w),year(w)].filter(Boolean).join('　　 /　　 '))}<h1 class="fit">${special?'<yd-t'+slotAttr(w,'title')+'>'+mark()+'</yd-t>':title(w)}</h1><p>${copyAt(w,'summary')}</p><nav>${skip('Explore ↓','brief')}${tool('Project plates ↗',at(i))}</nav></div>${art(w)}</div>
<div class="leaf" id="brief">${paper('01　 /　 Brief')}<p>${copyAt(w,w.problem?'problem':'summary')}</p>${meta(w)}</div>
<div id="design">${special?specimen():''}<div class="material">${more(w)[0]?fig(more(w)[0]):art(w)}<div>${paper('02　 /　 Design')}<p>${copyAt(w,w.decision?'decision':'role')}</p>${special?`<div class="inks"><span>Ivory</span><span>Ochre</span><span>Umber</span></div>`:''}</div></div></div>
${more(w).slice(1).map(fig).join('')}<div class="leaf" id="outcome">${paper('03　 /　 Outcome')}<p>${copyAt(w,w.result?'result':w.caption?'caption':'title')}</p><div>${copyAt(w,'reflection')}<br>${mediaLink(w)}</div></div>
${N>1?next(i):''}${end()}</section>`};
const pages={A:gridA,B:journal,C:gallery,D:poster,E:product,F:cinema,G:register,H:board,I:personal,J:()=>showcase(first,0)};
const sectionNames={A:'Projects',B:'Contents',C:'Exhibition',D:'Posters',E:'Case studies',F:'Reel',G:'Register',H:'Canvas',I:'Studio',J:'Cover'};

// Every edition has a feature, work index, case format and navigation.
const L=data.layout||{}, tx=(en,kr)=>krOn?kr:en;
function portfolioHome(){
 const s=slide, w=W[s], other=(i=1)=>W[(s+i)%N], prev=(i=1)=> (s+i)%N;
 const work=tx('Work','작업'), info=tx('About','소개'), contact=tx('Contact','연락처');
 const a=tool(name,'home','byline'), d=paper(role), b=moreInfo(info), m=email?'<a href="mailto:'+email+'">'+contact+' ↗</a>':moreInfo(info+' ↗');
 const sub=()=>paper([cat(w),year(w)].filter(Boolean).join('　 /　 ')), cap=()=>row(sub(),counter(s),'','folioCap');
 const go=()=>tool(tx('View project','작품 보기')+'　↗',at(s),'seeIt');
 const index=()=>skip(work+' ↓','index'), nav=[row(a,d,'<nav>'+index()+b+m+'</nav>','mast'),row('<nav>'+index()+b+'</nav>',a,m,'mast middle'),row(a,'<nav>'+d+paper(city)+'</nav>','<nav>'+b+m+'</nav>','mast thin'),row('<nav>'+a+paper(city)+'</nav>',d,'<nav>'+index()+b+'</nav>','mast lean')][L.nav];
 const step=()=>N>1?'<div class="turns">'+tool('←','prev')+counter(s)+tool('→','next')+'</div>':paper('01');
 const photo=(i=s,c='')=>tool((L.detail==='E'&&p.sample&&i===s&&![2,16,22].includes(L.hero))?transit(i):art(W[i]),at(i),'visual '+c);
 const short=(i,c='')=>tool(art(W[i])+'<span>'+num(i+1)+'　'+title(W[i])+'</span>',at(i),'visual inset4 '+c);
 const tabs=(c='')=>'<div class="pick4 '+c+'">'+W.map((v,i)=>tool('<span>'+num(i+1)+'</span>'+title(v),'pick:'+i,i===s?'active':'')).join('')+'</div>';
 const strip=()=>'<div class="strip4">'+W.map((v,i)=>tool(art(v),'pick:'+i,i===s?'active':'')).join('')+'</div>';
 const bigName='<h1 class="fit">'+name+'</h1>',bigTitle='<h1>'+title(w)+'</h1>', called='<div class="statement">'+intro+'</div>', introTitle='<h1>'+intro+'</h1>', lede='<p>'+copyAt(w,'summary')+'</p>';
 const story=()=>'<div class="story4">'+sub()+bigTitle+lede+go()+'</div>';
 const twin=(c='')=>N>1?photo(prev(),c):'', full=()=>'<div class="fill4">'+art(w)+'</div>';
 const deck=()=>'<div class="deck4">'+W.slice(0,4).map((v,i)=>short(i)).join('')+'</div>';
 const bottom=()=>row(go(),step(),'','cap4'), tags=()=>paper(tx('Selected projects','주요 프로젝트')+'　 /　 '+year(w));
 const heading=(p.name||tx('Your Name','이름')).split(' '),portrait=()=>p.avatar?tool(pic(p.avatar,p.name,'',false,p,'avatar'),'about','visual'):photo();
// Each opening has its own reading order. Never assume the sample project count at runtime.
function collectionCover(){
 const pane=(key,html,kind='')=>'<div class="folioPane '+kind+'" style="grid-area:'+key+'">'+html+'</div>';
 const line=(lead,trail='')=>'<div class="editionLine">'+lead+trail+'</div>';
 const caption=(idx)=>line(paper(num(idx+1)+'　/　'+year(W[idx])),tool(title(W[idx])+' ↗',at(idx)));
 const plate=(i=0,key='a',note=false)=>pane(key,tool(L.detail==='E'&&p.sample&&!i?transit(s):art(other(i)),at(prev(i)),'visual')+(note?caption(prev(i)):''),'folioPlate');
 const A=plate(),B=N>1?plate(1,'b'):'',C=N>2?plate(2,'c'):'';
 const panel=(content,kind='')=>pane('t',content,'folioWords '+kind);
 const rail=(content,kind='')=>pane('r',content,'folioWords '+kind);
 const details=line(sub(),step()),open=line(go(),step()),artist=line(d,infoButton());
 const nameplate='<h1>'+name+'</h1>',page='<span class="edIndex">'+num(s+1)+'</span>';
 const tape=(count=4)=>pane('b',W.slice(0,count).map((_,i)=>tool(L.detail==='E'&&p.sample&&!i?transit(s):art(other(i)),at(prev(i)),'visual')).join(''),'edTape');
 const inkwell='solidInk',stamp='solidAccent';
 const selectors=()=>tabs('edTabs');
 const indexRow=()=>line(tags(),index());
 const menu=()=>rail(indexRow()+selectors()+step());
 const invoice=()=>panel(details+bigTitle+lede+go());
 const pair=()=>pane('b',plate(1)+plate(2),'edStack');
 const fullCaption=()=>line(bigTitle,step());
 const mains=[
  // 30–34  broadside, spread, light table, contents, monograph
  ()=>panel(sub()+bigTitle+lede+open)+A+B,
  ()=>panel(line(tags(),step())+nameplate)+A+rail(called+go()),
  ()=>A+B+C+panel(artist+called+step(),stamp),
  ()=>panel(indexRow()+selectors()+step())+plate(0,'a',true)+rail(called,inkwell),
  ()=>panel(tags()+bigTitle+lede)+A+rail(artist+called+go()),
  // 35–39  stationery, studio wall, cinema, slips, facing pages
  ()=>panel(d+nameplate+called+links(),inkwell)+plate(0,'a',true)+B,
  ()=>panel(line(called,step()))+plate(0,'a',true)+B+C,
  ()=>A+panel(sub()+bigTitle+open,'edFloating'),
  ()=>panel(line(nameplate,step()))+plate(0,'a',true)+plate(1,'b',true)+plate(2,'c',true)+rail(called+infoButton(),stamp),
  ()=>plate(0,'a',true)+panel(called+step())+B+rail(artist,stamp),
  // 40–44  portrait grid, pull quote, letterhead, film strip, split label
  ()=>A+B+C+panel(line(tags(),step())+bigTitle+go(),inkwell)+rail(called+infoButton()),
  ()=>panel(introTitle+artist)+A+rail(fullCaption()+go()),
  ()=>panel(line(d,step())+nameplate)+A+rail(called+links(),stamp),
  ()=>A+panel(details+bigTitle+go())+tape(),
  ()=>panel(sub()+bigTitle+open,stamp)+plate(0,'a',true)+B,
  // 45–49  directory, panorama, contact print, diptych, placard
  ()=>A+menu()+panel(called+infoButton()),
  ()=>A+panel(line(bigTitle,go()))+rail(details+lede,inkwell),
  ()=>panel(artist+called+step())+A+pair()+rail(line(tags(),go()),stamp),
  ()=>A+B+panel(line(tags(),step())+bigTitle)+C+rail(called+go()),
  ()=>panel(nameplate)+A+rail(line(d,step())+called+go(),inkwell),
  // 50–54  swatch, address, tabs, proof, vitrine
  ()=>A+panel(page+bigTitle+open,stamp)+B+rail(sub()+lede),
  ()=>panel(nameplate+called+links())+A+B+rail(line(go(),step())),
  ()=>menu()+A+panel(artist+introTitle,stamp),
  ()=>A+panel(sub()+bigTitle+go())+rail(d+lede+infoButton(),inkwell),
  ()=>panel(indexRow()+called+step())+A+B+C+rail(line(bigTitle,go())),
  // 55–59  atlas, silhouette, banner, folio, asymmetrical contact sheet
  ()=>A+tape(3)+panel(called+open)+rail(d+nameplate),
  ()=>A+panel(details+bigTitle+go())+rail(artist+called),
  ()=>panel(line(tags(),step())+bigTitle)+A+rail(called+go(),stamp),
  ()=>A+panel(d+introTitle+links())+rail(details+go())+B,
  ()=>panel(line(d,step())+nameplate)+A+B+C+rail(sub()+called+go(),inkwell)
 ];
 const h=L.hero-30;
 if(N===1&&![4,7,11,12,15,16,19,22,23,26,27].includes(h))return A+invoice();
 if(N===2&&[2,6,8,10,17,18,24,29].includes(h))return A+B+panel(called+open);
 return mains[h]()
}

 const hero=[
  ()=>`<div class="heroText">${bigName}${row(called,step())}</div><div class="poster4">${photo()}${tool(title(w)+' ↗',at(s),'sticker')}</div>`,
  ()=>`${photo()}<div class="page4">${cap()}${story()}${row(index(),step())}</div>`,
  ()=>`${full()}<div class="reel4">${paper(name+'　/　'+role)}${bigTitle}${row(go(),step())}</div>`,
  ()=>`<div class="chapter4">${introTitle}${moreInfo(info+' ↗')}</div>${deck()}`,
  ()=>`<div class="frame4">${photo()}<div>${counter(s)} ${go()}</div></div><div class="info4">${bigName}${row(called,step())}</div>`,
  ()=>`<div class="layer4">${bigName}${photo()}${N>1?short(prev()):''}</div>${row(called,go(),step(),'cap4')}`,
  ()=>`<aside>${tags()}${tabs()}${called}</aside><section>${photo()}${row(sub(),go())}</section>`,
  ()=>`<div class="slice4">${photo()}${twin()}${N>2?photo(prev(2)):''}</div>${row(step(),bigTitle,go(),'cap4')}`,
  ()=>`<div class="half4">${called}${bigTitle}${bottom()}</div>${photo()}${strip()}`,
  ()=>`${bigName}<div class="scrap4">${W.slice(0,4).map((v,i)=>short(i)).join('')}</div>${row(d,called,index(),'cap4')}`,
  ()=>`${row(tags(),step())}<div class="crop4">${photo()}${bigTitle}${twin()}</div>${row(sub(),go())}`,
  ()=>`<article>${introTitle}<div class="bio4">${paper(city)}<p>${copyAt(p,'about')}</p>${moreInfo(info+' ↗')}</div></article><div>${short(s)}${row(sub(),step())}</div>`,
  ()=>`${bigName}<div class="trip4"><div>${called}${go()}</div>${photo()}<div>${step()}${N>1?short(prev()):''}</div></div>`,
  ()=>`<div class="tile4">${photo()}${row(bigTitle,go())}</div><aside>${called}${strip()}${step()}</aside>`,
  ()=>`${row(paper(tx('Portfolio','포트폴리오')+' / '+city),step())}<div class="fold4">${photo()}<div>${bigTitle}${sub()}${go()}</div>${twin()}</div>`,
  ()=>`<div class="sleeve4">${photo()}<div>${cap()}${bigTitle}${go()}</div></div><div class="track4">${tabs()}${called}</div>`,
  ()=>`${full()}<div class="glass4">${tags()}${bigTitle}${lede}${bottom()}</div>${strip()}`,
  ()=>`<div class="spec4"><h1 data-field="name" data-owner="-1" data-split>${h(heading[0])}<br><i>${h(heading.slice(1).join(' '))}</i></h1>${called}${links()}</div><div class="portrait4">${portrait()}${row(sub(),step())}</div>`,
  ()=>`${deck()}${bigName}${row(called,infoButton(),index(),'cap4')}`,
  ()=>`<div class="cross4"><div>${tags()}${bigTitle}${go()}</div>${photo()}${twin()}</div>${row(called,step(),'','cap4')}`,
  ()=>`<div class="note4">${paper(role)}${introTitle}${row(infoButton(),index())}</div>${photo()}<aside>${step()}<div>${sub()}<h2>${title(w)}</h2>${go()}</div></aside>`,
  ()=>`${photo()}<div>${cap()}${tabs('tall4')}${row(called,go())}</div>`,
  ()=>`${full()}<div class="overlay4">${bigName}${row(called,go(),step())}</div>`,
  ()=>`<section>${sub()}${bigTitle}${lede}${bottom()}</section><div class="album4">${twin()}${photo()}</div>`,
  ()=>`${row(called,step())}${photo()}${row(bigTitle,go())}`,
  ()=>`<div class="manifest4">${introTitle}${row(d,infoButton())}</div><div class="series4">${W.slice(0,3).map((v,i)=>short(i)).join('')}</div>`,
  ()=>`<div class="contact4">${a}${called}${mail()}</div><section>${row(tags(),step())}${photo()}${row(bigTitle,go())}</section>`,
  ()=>`<div class="lead4">${bigTitle}${cap()}</div>${photo()}<aside>${step()}${called}${go()}</aside>`,
  ()=>`${bigName}<div class="shape4">${photo()}<div>${tags()}${story()}${step()}</div></div>`,
  ()=>`<section>${paper([role,city].filter(Boolean).join(' / '))}${introTitle}${row(index(),step())}</section><section>${photo()}<div class="under4">${bigTitle}${go()}</div></section>`
 ];
 function infoButton(){return moreInfo(info+' ↗')}
 const label=tx('Selected work','주요 작업'), projects=W.map((v,i)=>{
  const num4=paper(num(i+1)), tag=paper([cat(v),year(v)].filter(Boolean).join('　 /　 ')), cap='<h3>'+title(v)+'</h3>', artwork=art(v,'',true);
  return tool([
   artwork+row(cap,tag),
   num4+cap+artwork+tag+'<b>↗</b>',
   artwork+'<div>'+num4+cap+'<p>'+copyAt(v,'summary')+'</p>'+tag+'</div>',
   artwork+'<div>'+num4+cap+'</div>',
   '<div>'+num4+tag+'</div>'+artwork+row(cap,'<b>↗</b>'),
   '<div>'+num4+cap+tag+'</div>'+artwork,
   artwork+row(num4,cap),
   '<div>'+tag+cap+'</div>'+artwork+'<p>'+copyAt(v,'summary')+'</p>',
   num4+artwork+cap+tag,
   row(cap,'<b>↗</b>')+artwork+row(num4,tag)

  ][L.work],at(i),'folioItem')
 }).join('');
 const summary=`<div class="resume4">${d}<p>${copyAt(p,p.about?'about':'intro')}</p>${infoButton()}</div>`;
 const grid=`<section id="index" class="archive4 grid${L.work}">${row(paper(label+'　 ('+num(N)+')'),tool('↑ '+tx('Top','처음'),'up'),'','toc4')}<div class="collection4">${projects}</div></section>`;
 const body=[grid+summary,summary+grid,grid,grid+summary,summary+grid,grid,grid+summary,grid,summary+grid,grid+summary][L.work];
 return `<div class="edition4 h${L.hero} n${L.nav} t${L.flavor}">${nav}<header class="focus4${L.hero>=30?' opening total'+Math.min(3,N):''}">${L.hero>=30?collectionCover():hero[L.hero]()}</header>${body}${end()}</div>`
}


const phrases=Object.fromEntries(`Discipline|분야
Role|담당 역할
Year|연도
Scope|작업 범위
Play video|영상 재생
Open project|프로젝트 열기
Top|맨 위로
Focus|전문 분야
Education|학력
Experience|경력
Social|소셜
Résumé|이력서
Information|소개
Selected projects|주요 작업
Grid|그리드
List|목록
Portfolio|포트폴리오
Cover story|표지 이야기
Contents|목차
Profile|프로필
Wall|전시
Prints|도판
Biography|소개
Info|정보
Projects|프로젝트
About|소개
Read case study|과정 보기
Director|감독 소개
View project|프로젝트 보기
Slideshow|슬라이드 쇼
Open file|작업 열기
Curriculum vitae|이력서
Work register|작품 대장
entries|건
Title|제목
Category|분야
Canvas|캔버스
Reset|초기화
Drag to arrange · Tap to open|끌어서 옮기고 눌러서 열기
About me|자기 소개
Inquiries|연락처
Experience & skills|경력과 기술
Brief|개요
Design|디자인
Outcome|결과
Designer|디자이너
Explore|살펴보기
Project plates|작업 상세
Next|다음
Back to top|맨 위로
Exhibition|전시
Posters|포스터
Case studies|작업 과정
Reel|필름
Register|작품 대장
Studio|스튜디오
Cover|표지
Curator|기획자
Gallery|전시실
Project|프로젝트
At the studio|스튜디오 소개
Project directory|프로젝트 목록
Liner notes|작업 노트
Spin|재생
Stop|정지
BIO|소개
Atelier|아틀리에
Field notes|작업 노트
Index|목록
Trails|경로
Menu|메뉴
Directory|목록
Records|앨범
Campaigns|캠페인
Collection|컬렉션
Shelf|진열대
Programme|공연
Atlas|도감
Portfolio study|포트폴리오 연습
Sample imagery|예시 이미지
Images via Unsplash.|사진 출처 Unsplash.
Interactive flow|화면 전환
screens|개 화면
Find your platform.|승강장 찾기
Follow a landmark.|주변을 보며 걷기
Switch between the departure card and the next three stops.|출발 안내와 다음 세 정거장을 번갈아 확인하세요.
Route details|경로 보기
Next turn|다음 방향
Next stops|다음 정거장
Directions|길 안내
Gallery brief|전시 개요
The gesture|몸짓
The problem|문제
The space|공간
Setting|연출
The brief|과제
Direction|연출
Typography|타이포그래피
The edit|편집
Classification|분류
Form|조형
Lighting|조명
The label|라벨
Sleeve design|커버 디자인
Colour study|색상 연구
Design decisions|디자인 결정
Design decision|디자인 결정
Reflection|회고
Problem|문제
Prototype|프로토타입
Decision|결정
Next project|다음 작업
Back to projects|목록으로
Close|닫기
Open video file|영상 열기
Act|막
Work|작업
Contact|연락처
Art direction|아트 디렉션
All|전체
Compact|작게 보기
Pause|일시 정지
Switch screen|화면 전환
Switch between the saved address and the next turn.|저장한 주소와 다음에 꺾을 방향을 번갈아 확인하세요.
MY JOURNEY|나의 여정
NEAR HERE|이 근처
Platform|승강장
Follow the shopfronts|상점을 따라 걷기
Cross the street|길 건너기
Pass the awning|차양을 지나기
Turn left|왼쪽으로 꺾기
Coffee stop|카페
Fig.|도판
Back|뒤로
Email|이메일
Selected stories|주요 이야기
Previous image|이전 사진
Next image|다음 사진
Search archive|작품 검색
Previous|이전
Play|재생
Expand|확대
View all|전체 보기
Reset layout|배치 초기화
Images via Unsplash. Sample layout and art direction for classroom use.|수업용 예시 레이아웃과 아트 디렉션입니다. 사진 제공 Unsplash.
Selected work|주요 작업`.split('\n').map(x=>x.split('|')));
function localize(node){
 if(!krOn)return;
 const walk=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
 const known=new Set([p.name,p.role,p.intro,p.about,p.skills,...W.flatMap(q=>[q.title,q.discipline,q.problem,q.summary,q.decision,q.result])]);
 let e;while(e=walk.nextNode()){
  if(e.parentElement?.closest('[data-field]')||known.has(e.nodeValue.trim()))continue;
  if(Object.hasOwn(phrases,e.nodeValue.trim())){e.nodeValue=e.nodeValue.replace(e.nodeValue.trim(),phrases[e.nodeValue.trim()]);continue}
  e.nodeValue=e.nodeValue.replace(/[a-z]+(?:[ .&·][ a-z.&·]*[a-z.])?/ig,x=>Object.hasOwn(phrases,x)?phrases[x]:x);
 }
 for(const el of node.querySelectorAll('[aria-label]')){
  const title=el.getAttribute('aria-label');
  if(Object.hasOwn(phrases,title))el.setAttribute('aria-label',phrases[title])
 }
 const query=node.querySelector('input[type="search"]');if(query)query.placeholder='작품 검색…';
}
function syncMetadata(){
 const w=mode==='case'?W[focused]:null;
 const head=[dpPage()?.name|| (mode==='about'?(krOn?'소개':'About'):w?.title),p.name,p.role].filter(Boolean).join(' · ');
 const summary=w?w.summary:mode==='about'?(p.about||p.intro):p.intro;
 document.title=head;
 const set=(selector,value)=>{const node=document.querySelector(selector);if(node)node.content=value||''};
 set('meta[name="description"]',summary);set('meta[property="og:title"]',head);
 set('meta[property="og:description"]',summary);
 const lead=w||W[0];
 set('meta[property="og:image"]',images[lead.cover]);set('meta[property="og:image:alt"]',lead.alt||lead.title)
}
function switchLang(){
 if(data.bilingual===false)return;
 krOn=!krOn;
 const changed=resolved();Object.assign(p,{...changed,projects:W});
 W.forEach((w,i)=>Object.assign(w,changed.projects[i]));filter='All';
 setCopy();
 paint()
}


const backbar=()=>row(tool('←　'+(sectionNames[id]||'Projects'),'back'),paper(name),mode==='case'?counter(focused):mail(),'backbar');
const about=()=>`${backbar()}<div class="bio">${p.avatar?pic(p.avatar,p.name,'bioImage',false,p,'avatar'):`<div class="bioWord">${role}</div>`}<article><h1>${name}</h1>${paper([role,city].filter(Boolean).join(' · '))}<h2>${intro}</h2><p>${copyAt(p,'about')}</p>${[['Focus',p.skills],['Education',p.education],['Experience',p.experience]].filter(v=>v[1]).map(([k,v])=>`<div class="fact"><b>${k}</b>${copyAt(p,({Focus:'skills',Education:'education',Experience:'experience'})[k])}</div>`).join('')}${links()}</article></div>${end()}`;

const menu=(a=name,b=role,c=moreInfo('About ↗'))=>row(`<b>${a}</b>`,paper(b),c,'menu');
const jump=(i)=>tool('View project　↗',at(i),'viewlink');
const choices=(cls='')=>`<nav class="choices ${cls}">${W.map((w,i)=>tool(`<small>${num(i+1)}</small> ${title(w)}`,'pick:'+i,slide===i?'selected':'')).join('')}</nav>`;
const folio=(label)=>`<div class="colophon3">${row(`<b>${label}</b>`,mail(),tool('↑　Top','up'))}</div>`;
const arrows=()=>N>1?`<nav class="arrows">${tool('←','prev')}${counter(slide)}${tool('→','next')}</nav>`:'';
const openimg=(w,i,c='')=>tool(art(w),at(i),'openimg '+c);
const display=(w,i)=>tool(`<span>${num(i+1)}</span>${title(w)}`,at(i),'biglink');
const salon=()=>`<div class="salon">${menu(name,role,moreInfo('Curator'))}
<section><div class="wallLabel">${paper('Exhibition　 /　 '+year(first))}<h1>${title(first)}</h1><i>${copyAt(first,'summary')}</i>${jump(0)}</div>
${tool(`<span>${art(first)}</span>`,at(0),'framed')}</section>
<div class="roomlist">${W.map((w,i)=>tool(`<i>Gallery ${num(i+1)}</i>${art(w)}<b>${title(w)}</b><span>↗</span>`,at(i))).join('')}</div>${folio(name)}</div>`;
const ridge=()=>{let w=W[slide];return `<div class="ridge">${art(w,'panorama')}${menu(name,city)}<div class="trailhead">${paper('▲　Project '+num(slide+1)+'　/　'+year(w))}${tool(`<h1>${title(w)}</h1>`,at(slide))}<p>${copyAt(w,'summary')}</p>${jump(slide)}</div>
<div class="trailmenu">${W.map((v,i)=>tool(art(v)+`<span>${num(i+1)}　${title(v)}</span>`,'pick:'+i,i===slide?'selected':'')).join('')}</div></div>`};
const table=()=>`<div class="table3">${menu(role,city,moreInfo('At the studio'))}<h1 class="fit">${name}</h1><section><div>${paper('Selected stories')}${W.map((w,i)=>tool(`<i>${num(i+1)}</i>${title(w)}`,'pick:'+i,i===slide?'selected':'')).join('')}</div>
${openimg(W[slide],slide)}<aside><i>${cat(W[slide])}</i><p>${copyAt(W[slide],'summary')}</p>${jump(slide)}</aside></section>${folio(name)}</div>`;
const plan=()=>`<div class="plan"><aside>${moreInfo(name)}<p>${intro}</p>${choices()}<div>${paper(role)}<br>${mail()}</div></aside>
<section>${row(paper('Project directory　/　'+city),moreInfo('Studio +'))}${openimg(W[slide],slide)}${row(`<h1>${title(W[slide])}</h1>`,jump(slide))}</section></div>`;
const vinyl=(w,i)=>`<div class="recordset"><div class="vinyl"><b>${num(i+1)}</b></div>${tool(art(w)+`<b>${title(w)}</b>`,at(i),'sleeve')}</div>`;
const lp=()=>`<div class="player">${menu(name,role,moreInfo('Liner notes ↗'))}<section><aside>${counter(slide)}<h1>${title(W[slide])}</h1><p>${copyAt(W[slide],'summary')}</p>${jump(slide)}</aside>${vinyl(W[slide],slide)}</section>${row(choices(),tool('↻　Spin','spin','spin'))}${folio(name)}</div>`;
const race=()=>`<div class="race">${menu(name,role,moreInfo('BIO +'))}
<section>${openimg(first,0)}${tool(`<h1>${title(first)}</h1>`,at(0),'titleP')}<span>${paper('01　 /　 '+cat(first))}</span></section>
<div class="lanes">${W.map((w,i)=>tool(`<small>${num(i+1)}</small><b>${title(w)}</b>${paper(year(w))}${art(w)}↗`,at(i))).join('')}</div>${folio(name)}</div>`;
const jewels=()=>`<div class="jewels">${menu(name,role,moreInfo('Atelier'))}
<div class="arrange">${W.map((w,i)=>tool(art(w)+`<span><small>№ ${num(i+1)}</small>${title(w)}</span>`,at(i))).join('')}<aside><i>${intro}</i>${mail()}</aside></div>${folio(name)}</div>`;
const pack=(w,i)=>`<div class="pack">${art(w)}<div>${paper('No. '+num(i+1)+'　 /　 '+year(w))}<b>${title(w)}</b>${paper(cat(w))}</div></div>`;
const roast=()=>`<div class="roast">${menu(role,city,moreInfo('Information'))}<h1 class="fit">${name}</h1><div class="shelf">${W.map((w,i)=>tool(pack(w,i)+row(`<strong>${title(w)}</strong>`,'↗'),at(i))).join('')}</div>${folio(intro)}</div>`;
const dance=()=>`<div class="dance">${menu(name,role,moreInfo('Biography'))}
<div class="stageS">${openimg(W[slide],slide)}<div class="playbill">${paper('Act '+num(slide+1)+'　 /　 '+year(W[slide]))}<h1>${title(W[slide])}</h1><p>${copyAt(W[slide],'summary')}</p>${jump(slide)}</div></div>
${row(choices(),arrows(),'','stagefoot')}</div>`;
const sea=()=>`<div class="ocean">${menu(name,role,moreInfo('Field notes +'))}<div class="sealine">${paper(city)}<h1>${intro||name}</h1>${tool(listing?'Mosaic ↗':'Index ↘',listing?'tiles':'list')}</div>
<div class="tide ${listing?'compact':''}">${W.map((w,i)=>tool(art(w)+`<span>${num(i+1)}　 /　 ${title(w)}　↗</span>`,at(i))).join('')}</div>${folio(name)}</div>`;
Object.assign(pages,{K:salon,L:ridge,M:table,N:plan,O:lp,P:race,Q:jewels,R:roast,S:dance,T:sea});
Object.assign(sectionNames,{K:'Exhibition',L:'Trails',M:'Menu',N:'Directory',O:'Records',P:'Campaigns',Q:'Collection',R:'Shelf',S:'Programme',T:'Atlas'});
function sourceList(keys){const sources=keys.map(k=>p.sources?.[k]).filter(v=>v&&addr(v.url));if(!p.sample||!sources.length)return '';
return `<div class="credit3">${paper('Portfolio study　 /　 Sample imagery')}<div>${sources.map((s,i)=>ext(s.url,num(i+1)+'　'+h(s.author)+' ↗')).join('')}</div><small>Images via Unsplash. Sample layout and art direction for classroom use.</small></div>`}
const inspect=(k,v,i,c='',owner,slot)=>tool(pic(k,v,'',false,owner,slot)+`<span class="enlarge">＋</span>`,'enlarge:'+i,'inspect '+c);
const ribbon=(w,i)=>row(`<span>${num(i+1)}　 /　 ${cat(w)}</span>`,paper(year(w)),tool('Index ↗','back'),'slip');
function demoUX(w,i){
 if(!p.sample||!['E0','E1'].includes(w.id)&&L.detail!=='E')return '';
 let train=w.id==='E0'||(L.detail==='E'&&i===0);
 return `<section class="uxLab"><div>${paper('Interactive flow　 /　 02 screens')}<h2>${train?'Find your platform.':'Follow a landmark.'}</h2><p>${train?'Switch between the departure card and the next three stops.':'Switch between the saved address and the next turn.'}</p>${tool('Switch screen　↗','ux','solid')}</div><div class="mobileUX">
 <header>9:41 <span>● ● ●</span></header><small>${train?'MY JOURNEY　 /　 JR':'NEAR HERE　 /　 02'}</small>
 <div class="screen1"><h3>${train?'Shinjuku':'Coffee stop'}</h3><b>${train?'14':'240 m'}</b><p>${train?'Platform　 ·　 09:48':'Follow the shopfronts'}</p></div>
 <div class="screen2"><h3>${train?'Next stops':'Directions'}</h3>${(train?['09:50　Yoyogi','09:53　Harajuku','09:56　Shibuya']:['01　Cross the street','02　Pass the awning','03　Turn left']).map(x=>`<p>${x}</p>`).join('')}</div>
 ${tool(train?'Route details　⇄':'Next turn　⇄','ux','solid')}</div></section>`
}
function showcase(w,i){
 const id=L.detail||data.id;
 const a=more(w),keys=[w.cover,...a.map(x=>x.key)],credits=sourceList(keys);
 if(id==='J'&&mode==='home')return book(w,i).replace('<footer',credits+'<footer');
 const headline=`<div class="dtitle">${paper([cat(w),year(w)].filter(Boolean).join('　 /　 '))}<h1>${title(w)}</h1>${w.summary?`<p>${copyAt(w,'summary')}</p>`:''}${mediaLink(w)}</div>`;
 let hero=inspect(w.cover,w.alt||w.title,0,'hero3',w,'cover'),front=`<div class="opening">${headline}${hero}</div>`,body='';
 const panels=a.map((g,j)=>`<figure>${inspect(g.key,g.caption,j+1,'plate',w,g.slot)}<figcaption>${num(j+2)}　　 ${labelFor(g)}</figcaption></figure>`);
 const point=(s,v,n)=>v?`<div class="note3" id="pt${n}">${paper('0'+n+'　/　'+s)}<p>${copyAt(w,['','problem','decision','result','reflection'][n])}</p></div>`:'';
 const brief=point(({F:'Direction',K:'Gallery brief',S:'The gesture',E:'The problem',N:'The space',M:'Setting'})[id]||'The brief',w.problem,1);
 const design=point(({A:'Typography',B:'The edit',G:'Classification',H:'Form',Q:'Lighting',R:'The label',O:'Sleeve design',T:'Colour study'})[id]||'Design decision',w.decision,2);
 const result=point('Outcome',w.result,3)+point('Reflection',w.reflection,4);
 const facts=meta(w),caption=panels.shift()||'',rest=panels.join('');
 const spread=(left,right,c='')=>left&&right?`<div class="pair3 ${c}"><div>${left}</div><div>${right}</div></div>`:left+right;
 const dip=['B','C','K','Q','S','T'].includes(id);
 if(id==='J'){
 front=spread(headline,hero,'jopen');
 body=spread(facts,brief)+(p.sample&&w.id==='onda'&&w.cover==='u13'&&w.title==='Onda'?specimen():'')+spread(caption,design,'photoLeft')+rest+result;
 }else if(dip){
 front=`<div class="exhibit">${headline}<div class="dip">${hero}${caption}</div></div>`;
 body=spread(facts,brief+design)+rest+result
 }else if(id==='E'){
 front=`<div class="UXtitle">${headline}${facts}</div>`;
 body=`<div class="UXlayout"><aside>${['Problem','Prototype','Decision','Outcome'].map((x,k)=>[w.problem,p.sample&&(['E0','E1'].includes(w.id)||L.detail==='E'),w.decision,w.result][k]?skip(x,['pt1','uxlab','pt2','pt3'][k]):'').join('')}</aside><article>${hero}${brief}<div id="uxlab">${demoUX(w,i)}</div>${design}${caption}${rest}${result}</article></div>`
 }else if(['F','L','P','N'].includes(id)){
 front=`<div class="sweep">${hero}${headline}</div>`;
 body=spread(facts,brief)+spread(caption,design,'photoLeft')+rest+result
 }else if(id==='O'||id==='R'){
 front=spread(headline,tool((id==='O'?art(w):pack(w,i))+'<span class="enlarge">＋</span>','enlarge:0','inspect graphicHero'),'graphic3');
 body=spread(facts,brief)+spread(caption,design,'photoLeft')+rest+result
 }else if(['D','G','H'].includes(id)){
 front=headline+`<div class="proofset">${hero}${caption}</div>`;body=spread(facts+brief,design+result)+rest
 }else{
 body=spread(facts,brief)+spread(caption,design,'photoLeft')+rest+result
 }
 const sequel=N>1?tool(`<div>${paper('Next project　 /　 '+num((i+1)%N+1))}<h2>${title(W[(i+1)%N])}　↗</h2></div>${art(W[(i+1)%N])}`,at((i+1)%N),'sequel'):tool('Back to projects ↑','back','more');
 return backbar()+`<article class="caseBody feature3">${front}<div class="content3">${body}${credits}</div>${sequel}</article>`+end()
}
function zoom(j,copied){
 const w=W[focused]||first,items=copied||[{key:w.cover,caption:w.alt||w.title},...more(w)];
 if(!items[j])return;
 if(images[items[j].key]?.endsWith("-blank.svg"))return;
 const modal=document.createElement('dialog');modal.className='loupe';
 function render(){modal.innerHTML=`<div>${pic(items[j].key,items[j].caption)}</div><nav><button aria-label="Previous image">←</button><span>${num(j+1)}　/　${num(items.length)}</span><button aria-label="Next image">→</button><button>Close ×</button></nav>`;
 localize(modal);const [prev,nxt,close]=modal.querySelectorAll('button');prev.onclick=()=>{j=(j+items.length-1)%items.length;render()};nxt.onclick=()=>{j=(j+1)%items.length;render()};close.onclick=()=>modal.close();if(items.length<2)prev.hidden=nxt.hidden=true;close.focus()}
 document.body.append(modal);modal.onclose=()=>modal.remove();render();modal.showModal();
 modal.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.stopPropagation();modal.querySelectorAll('button')[e.key==='ArrowLeft'?0:1].click()}})
}

// One source of element identities for the editor, reader and exported files.
// The slot is on a project, section or profile. Photos sharing bytes keep separate settings.
function slotAttr(obj,key){
 return ' data-field="'+key+'" data-owner="'+(obj===p?-1:W.indexOf(obj))+'"'
}
function copyAt(obj,key,fallback='',caps=false){
 const value=obj[key]||fallback;
 if(!value)return '';
 return '<yd-t'+slotAttr(obj,key)+'>'+lines(caps?String(value).toUpperCase():value)+'</yd-t>'
}
function labelFor(g){
 if(!g.caption)return '';
 return '<yd-t'+slotAttr(g.work,g.slot==='detail'?'caption':'note'+g.slot.slice(5))+'>'+lines(g.caption)+'</yd-t>'
}
function placeTags(base){
 for(const tag of base.querySelectorAll('yd-t')){
  const n=tag.parentElement;
  if(n.childNodes.length!==1||n.matches('button,a,nav,main,footer'))continue;
  n.dataset.field=tag.dataset.field;n.dataset.owner=tag.dataset.owner;
  tag.replaceWith(...tag.childNodes)
 }
}
const fontsFine={sans:'var(--sans)',serif:'var(--serif)',mono:'var(--mono)',geo:'var(--geo)',tall:'var(--tall)',system:'system-ui, sans-serif'};
function appearance(node,v){
 const out=[];
 const set=(key,val)=>out.push(key+':'+val+'!important');
 const isBox=node.matches('.ydblock'), img=node.matches('img');
 if(isBox){
  if(v.top!=null)set('padding-top',v.top+'px');
  if(v.bottom!=null)set('padding-bottom',v.bottom+'px');
  for(const k of ['gap','radius','offset'])if(v[k]!=null)set('--fine-'+k,v[k]+'px');
  if(v.width!=null)set('--fine-width',v.width+'%');
  if(v.columns!=null)set('--fine-cols',v.columns);
  if(v.order)set('--fine-order',v.order==='reverse'?2:0);
  if(v.shade!=null)set('--fine-shade',v.shade/100);
  if(v.vertical)set('--fine-vertical',v.vertical);
  if(v.align)set('text-align',v.align);
 }else if(img){
  if(v.fit)set('object-fit',v.fit);
  if(v.x!=null||v.y!=null)set('object-position',(v.x??50)+'% '+(v.y??50)+'%');
  if(v.radius!=null)set('border-radius',v.radius+'px');
  if(v.light!=null||v.saturation!=null||v.contrast!=null)set('filter','brightness('+(v.light??100)+'%) saturate('+(v.saturation??100)+'%) contrast('+(v.contrast??100)+'%)');
 }else{
  if(v.family)set('font-family',fontsFine[v.family]||'var(--'+v.family+')');
  if(v.size!=null){set('font-size',v.size+'px');set('white-space','pre-wrap');set('overflow-wrap','anywhere')}
  if(v.weight)set('font-weight',v.weight);
  if(v.slant)set('font-style',v.slant);
  if(v.letter!=null)set('letter-spacing',v.letter/100+'em');
  if(v.line!=null)set('line-height',v.line/100);
  if(v.color)set('color',v.color);
  if(v.transform)set('text-transform',v.transform);
  if(v.decoration)set('text-decoration',v.decoration);
  if(v.align){
   set('text-align',v.align);
   if(node.matches('yd-t,b,i,a,span,small,strong,em,dd')){set('display','inline-block');set('width','100%')}
   if(node.closest('.ydblock')){set('margin-left',v.align==='left'?'0':'auto');set('margin-right',v.align==='right'?'0':'auto')}
  }
  if(v.offset!=null)set('margin-top',v.offset+'px');
  if(v.after!=null)set('margin-bottom',v.after+'px');
  if(v.background)set('background-color',v.background);
  if(v.radius!=null)set('border-radius',v.radius+'px');
  if(v.padX!=null)set('padding-inline',v.padX+'px');
  if(v.padY!=null)set('padding-block',v.padY+'px');
 }
 return out.join(';')
}
function stylePage(){
 const sheet=document.getElementById('yd-appearance')||document.createElement('style');
 if(!sheet.id){sheet.id='yd-appearance';document.head.append(sheet)}
 const wide=[],small=[];let n=0;
 for(const el of root.querySelectorAll('[data-yd-style]'))el.removeAttribute('data-yd-style');
 const assign=(node,props)=>{
  if(!props||!node||(!props.all&&!props.phone))return;
  const {all={},phone={}}=props;
  const key=++n;node.dataset.ydStyle=key;
  const sel='[data-yd-style="'+key+'"]';
  const css=(v,q)=>{
   q.push(sel+'{'+appearance(node,v)+'}');
   if(node.matches('img')&&v.radius!=null&&node.parentNode.classList.contains('ydframe'))q.push('.ydframe:has(>'+sel+'){border-radius:'+v.radius+'px!important}');
  };
  css(all,wide);
  if(Object.keys(phone).length||all.columns!=null)css({...all,...(all.columns!=null?{columns:1}:{}),...phone},small)
 };
 for(const node of root.querySelectorAll('[data-field]')){
  const item=+node.dataset.owner===-1?p:W[+node.dataset.owner];
  assign(node,item?.fine?.[mode+'_'+node.dataset.field]);
 }
 const list=(dpPage()?.sections||(mode==='case'?W[focused]?.sections:mode==='about'?p.aboutSections:p.sections));
 for(const node of root.querySelectorAll('[data-section]')){
  const s=list?.find(b=>b.uid===node.dataset.section);
  if(!s?.fine)continue;
  if(node.matches('.dp-slot')){assign(node,s.fine[node.dataset.copy||'image0']);continue}
  assign(node,s.fine.box);
  for(const field of node.querySelectorAll('[data-copy]'))assign(field.closest('.ydlink')||field,s.fine[field.dataset.copy]);
  for(const frame of node.querySelectorAll('[data-media]'))assign(frame.querySelector('img'),s.fine['image'+frame.dataset.media]);
 }
 sheet.textContent=wide.join('')+(small.length?'@media(max-width:740px){'+small.join('')+'}':'')
}
function bindPage(){
 placeTags(root);
 localize(root);
 addBlocks();
 placeTags(root);
 for(const node of root.querySelectorAll('[data-field],[data-copy],yd-t')){
  if(/[ぁ-ヿ「」。、]/u.test(node.textContent))node.classList.add('mixedScript')
 }
 for(const card of root.querySelectorAll('.agrid:not(.linear) button')){
  if((card.querySelector('[data-field=title]')?.textContent.length||0)>28)card.classList.add('longCaption')
 }
 root.querySelector('.ebar')?.classList.toggle('longName',p.name.length>16);
 stylePage();
}

// Designer-defined boundaries. Keep overlapping artwork, paired columns and
// captions together. Do not wrap nodes in the untouched, responsive page.
let mountedAreas=[];
function regionFields(nodes){
 return nodes.flatMap(n=>[...(n.matches('[data-field]')?[n]:[]),...n.querySelectorAll('[data-field]')])
}
function designRegions(main,page){
 const groups=[];
 const add=(key,ko,en,...items)=>{
  const nodes=items.flat().filter(Boolean);
  if(!nodes.length)return;
  if(!regionFields(nodes).length&&(!nodes.some(n=>n.textContent.trim()||n.querySelector('img,svg'))||nodes[0].matches('.credit3,#uxlab')))return;
  groups.push({key,ko,en,nodes})
 };
 const nav=n=>add('nav','상단 메뉴','Navigation',n);
 const intro=n=>add('intro','소개','Introduction',n);
 const title=n=>add('title','타이틀','Title',n);
 const cover=(...n)=>add('cover','대표 작품','Featured work',n);
 const works=(...n)=>add('works','작품 목록','Work index',n);
 const footer=n=>add('footer','하단 정보','Footer',n);
 const selectors=n=>add('tabs','작품 선택','Project selector',n);
 const pic=n=>{
  const field=n.querySelector('[data-field="detail"],[data-field^="extra"]')?.dataset.field;
  const idx=field==='detail'?1:Number(field?.slice(5))+2;
  add('photo'+idx,'상세 사진 '+idx,'Project photo '+idx,n)
 };
 if(page==='case'){
  nav(main.querySelector('.backbar'));
  const article=main.querySelector('article.feature3');
  const process=n=>{
   if(n.matches('.credit3,#uxlab'))return;
   if(n.matches('figure'))return pic(n);
   if(n.matches('.hero3'))return add('image','대표 이미지','Cover image',n);
   if(n.matches('.note3')){
    const [key,ko,en]=({pt1:['brief','과제','Brief'],pt2:['design','디자인 과정','Design decisions'],pt3:['outcome','결과','Outcome'],pt4:['reflection','회고','Reflection']})[n.id]||['story','작품 설명','Project notes'];
    return add(key,ko,en,n)
   }
   if(n.matches('.UXlayout')){
    for(const child of n.querySelector('article').children)process(child);
    return
   }
   if(n.querySelector('.specs')||n.matches('.specs'))return add('facts','작품 정보 · 기획','Project information',n);
   add('design','이미지 · 디자인 과정','Image and design notes',n)
  };
  for(const n of article.children){
   if(n.matches('.content3')){for(const child of n.children)process(child)}
   else if(n.matches('.more'))continue;
   else if(n.matches('.sequel'))add('next','다음 작품','Next project',n);
   else if(n.matches('.proofset'))add('plates','작품 이미지','Project images',n);
   else add('lead','작품 소개','Project introduction',n)
  }
  footer(main.querySelector('footer'));
 }else if(page==='about'){
  nav(main.querySelector('.backbar'));
  const bio=main.querySelector('.bio'),a=bio.querySelector('article');
  add('identity','프로필 · 첫인사','Portrait and introduction',bio.firstElementChild,[...a.querySelectorAll(':scope > h1,:scope > .small,:scope > h2')]);
  add('bio','자기소개','Biography',a.querySelector(':scope > p'));
  for(const [key,ko,en] of [['skills','전문 분야','Focus'],['education','학력','Education'],['experience','경력','Experience']]){
   add(key,ko,en,a.querySelector('[data-field="'+key+'"]')?.closest('.fact'))
  }
  footer(main.querySelector('footer'));
 }else{
  const box=main.firstElementChild,list=[...box.children], [a,b,c,d,e,f,g]=list;
  switch(id){
   case 'A':add('rail','프로필 · 연락처','Profile and contact',a);works(b);break;
   case 'B':nav(a);add('cover','표지','Cover',b);works(c);footer(d);break;
   case 'C':nav(a);add('wall','전시 갤러리','Exhibition wall',b);footer(c);break;
   case 'D':nav(a);add('poster','타이틀 · 포스터','Title and posters',b,c);add('band','흐르는 문구','Marquee',d);intro(e);works(f);add('contact','연락처','Contact',g);break;
   case 'E':nav(a);intro(b);selectors(c);cover(d);footer(e);break;
   case 'F':add('film','영상 표지 · 크레딧','Film and credits',a,b,c);add('reel','영상 목록','Film reel',d);break;
   case 'G':add('profile','프로필','Profile',a);add('register','검색 · 작품 목록','Search and work index',b,c,d);footer(e);break;
   case 'H':nav(a);add('canvas','작품 보드','Work board',b);footer(c);break;
   case 'I':add('hello','첫인사 · 프로필 사진','Welcome and portrait',a,b);add('contact','연락처','Contact',c);add('cv','이력 · 전문 분야','Experience and skills',d);works(...list.slice(4));break;
   case 'J':
    for(const n of list){
     if(n.matches('.jbar'))nav(n);
     if(n.matches('.spread'))cover(n);
     if(n.id==='brief')add('brief','기획 배경','Brief',n);
     if(n.id==='design')add('design','디자인 과정','Design process',n);
     if(n.matches('figure'))pic(n);
     if(n.id==='outcome')add('outcome','결과 · 회고','Outcome and reflection',n);
     if(n.matches('.more'))add('next','다음 작품','Next project',n);
     if(n.matches('footer'))footer(n)
    }
    break;
   case 'K':case 'P':nav(a);cover(b);works(c);footer(d);break;
   case 'L':add('panorama','파노라마 · 작품 소개','Panorama and introduction',a,b,c);selectors(d);break;
   case 'M':nav(a);title(b);add('stories','작품 목록 · 상세','Stories and details',c);footer(d);break;
   case 'N':add('directory','소개 · 작품 목록','Studio and directory',a);cover(b);break;
   case 'O':nav(a);cover(b);selectors(c);footer(d);break;
   case 'Q':nav(a);add('display','작품 갤러리','Collection',b);footer(c);break;
   case 'R':nav(a);title(b);works(c);footer(d);break;
   case 'S':nav(a);cover(b);selectors(c);break;
   case 'T':nav(a);intro(b);works(c);footer(d);break;
   default:
    for(const n of list){
     if(n.matches('.mast'))nav(n);
     if(n.matches('.focus4'))add('cover','첫 화면','Cover',n);
     if(n.matches('.archive4'))works(n);
     if(n.matches('.resume4'))intro(n);
     if(n.matches('footer'))footer(n)
    }
  }
 }
 return groups
}
// Recreate only the selected paths through trusted template markup, including
// parent grids. No user-supplied markup or event handlers enter the document.
function fragmentOf(main,nodes){
 const keep=new Set(nodes);
 const parents=new Set();
 for(const n of keep)for(let p=n.parentElement;p&&p!==main;p=p.parentElement)parents.add(p);
 function take(parent){
  for(const n of [...parent.children]){
   if(keep.has(n))continue;
   if(parents.has(n))take(n);else n.remove()
  }
 }
 take(main);
 for(const el of main.querySelectorAll('[id]'))el.removeAttribute('id');
 return main.innerHTML
}
// A gap may be inside a nested article or a two-column grid. Split the
// ancestor chain at the requested edge, never nest a frame in a title or grid.
function placeBetween(main,edge,content){
 while(edge.parentElement!==main&&!edge.nextElementSibling)edge=edge.parentElement;
 const range=document.createRange();
 range.setStartAfter(edge);range.setEnd(main,main.childNodes.length);
 const rest=range.extractContents();
 for(const n of [main.firstElementChild,rest.firstElementChild]){
  if(n)n.classList.add('dp-slice')
 }
 for(const parent of rest.querySelectorAll('[id]')){
  if([...main.querySelectorAll('[id]')].some(n=>n.id===parent.id))parent.removeAttribute('id')
 }
 main.insertAdjacentHTML('beforeend',content);
 main.append(rest)
}
// Only field identities cross the sandbox boundary. A pasted template reuses the
// site's own renderer. No supplied HTML, computed CSS, or DOM is ever persisted.
function templateAreas(main,page){
 if(page==='home'){
  const split=main.querySelector(':scope > .edition4,:scope > .journal');
  if(split)return [...split.children].filter(n=>!n.matches('.dp-section,.ydblock,.yd-siblings'));
 }
 const area=main.querySelector(page==='about'?':scope > .bio':page==='case'?':scope > article,:scope > .monograph':':scope > :not(.dp-section,.ydblock,.yd-siblings)');
 return [area||main.querySelector(':scope > :not(.dp-section,.ydblock,.yd-siblings,.backbar,footer)')||main.firstElementChild].filter(Boolean)
}
function nativeField(n){
 return n.dataset.owner+'.'+n.dataset.field
}
// Rebuild the slots from the copy, including optional fields which the user
// later clears on the source page. Restore the live model before returning.
function useCopiedValues(batch,spec){
 W=Array.from({length:spec.count||W.length},(_,i)=>{
  const original=W[i];
  return {...original,gallery:(original?.gallery||[]).map(g=>({...g}))}
 });
 p={...p,projects:W};N=W.length;first=W[0];
 for(const b of batch){
  if(!b.binding)continue;
  const [owner,key]=b.binding.split('.');
  const o=owner==='-1'?p:W[+owner];if(!o)continue;
  const value=b.type==='image'?b.photos[0]||'':b[b.type==='title'?'title':'body']||'\u200b';
  const extra=key.match(/^(extra|note)([0-9]|[1-3][0-9])$/);
  if(extra&&o!==p){
   const i=Number(extra[2]);
   while(o.gallery.length<=i)o.gallery.push({});
   o.gallery[i][extra[1]==='extra'?'key':'caption']=value
  }else if(o===p?[...copyFields.profile,'email','avatar'].includes(key):[...copyFields.project,'cover','detail','year'].includes(key))o[key]=value
 }
 email=/^[^\s@]+@[^\s@]+$/.test(p.email)?h(p.email):'';
 setCopy();term='';sort=false
}
function nativeDesign(batch){
 const spec=batch[0].frame.native;
 if(!spec)return '';
 const previous=[mode,focused,slide,listing,flip,p,W,N,first,email,term,sort];
 try{
  if(spec.key)useCopiedValues(batch,spec);
  mode=spec.page;focused=Math.min(N-1,spec.project);slide=Math.min(N-1,spec.slide);listing=spec.listing;flip=Math.min(N-1,spec.flip);
  const main=document.createElement('main');
  main.innerHTML=mode==='home'?(pages[id]||portfolioHome)():mode==='about'?about():showcase(W[focused],focused);
  placeTags(main);localize(main);
  // Unversioned recipes are saved whole-page copies from the previous editor.
  const nodes=spec.key?designRegions(main,mode).find(g=>g.key===spec.key)?.nodes:[templateAreas(main,mode)[spec.part]];
  if(!nodes?.[0])return '';
  const parts=new Map(batch.filter(b=>b.binding).map(b=>[b.binding,b]));
  const used=new Set();
  for(const n of regionFields(nodes)){
   const b=parts.get(nativeField(n));
   n.removeAttribute('data-field');n.removeAttribute('data-owner');
   if(!b){n.remove();continue}
   used.add(b.uid);
   n.dataset.section=b.uid;
   n.classList.add('dp-slot');
   if(b.type==='image'){
    n.dataset.media='0';
    if(n.matches('img')){
     const src=images[b.photos[0]];
     if(src)n.setAttribute('src',src);else n.removeAttribute('src');
     n.alt=b.alt||''
    }
   }else{
    const k=b.type==='title'?'title':'body';
    n.dataset.copy=k;
    if(n.hasAttribute('data-split')){
     const [head,...tail]=(b[k]||'').split(' ');
     n.innerHTML=h(head)+'<br><i>'+h(tail.join(' '))+'</i>'
    }else n.innerHTML=lines(n.matches('.poster h1.fit')?String(b[k]||'').toUpperCase():b[k]);
    if(b.binding==='-1.email'){
     const link=n.closest('a');
     if(link)link.setAttribute('href','mailto:'+encodeURIComponent(b[k]))
    }
   }
   positionLayer(n,b)
  }
  if(!used.size)return '';
  const result=fragmentOf(main,nodes.filter(n=>main.contains(n)));
  const extra=batch.filter(b=>!used.has(b.uid)).map(blockMarkup).join('');
  return '<div class="dp-original '+spec.page+'">'+result+'</div>'+extra
 }finally{[mode,focused,slide,listing,flip,p,W,N,first,email,term,sort]=previous;setCopy()}
}
function positionLayer(el,b){
 if(!b.place)return;
 el.classList.add('dp-placed');
 for(const [prop,value] of Object.entries(b.place))el.style.setProperty('--dp-'+prop,String(value)+(prop==='w'?'%':prop==='z'?'':'px'))
}
function layerMarkup(b){
 if(!b.place)return blockMarkup(b);
 const tpl=document.createElement('template');tpl.innerHTML=blockMarkup(b);
 const el=tpl.content.firstElementChild;
 positionLayer(el,b);return el.outerHTML
}
function insideFrame(batch){
 const out=[];
 for(let i=0;i<batch.length;i++){
  const b=batch[i],sub=b.parents?.[0];
  if(!sub){out.push(layerMarkup(b));continue}
  const group=[b];
  while(batch[i+1]?.parents?.[0]?.id===sub.id)group.push(batch[++i]);
  out.push(frameMarkup(group.map(n=>({...n,frame:n.parents[0],parents:n.parents.slice(1)})),true))
 }
 return out
}

// Image enlargement and archive controls must address this instance even if
// the source page is not mounted, for example after pasting into About.
function copiedAction(target){
 const copy=target.closest('.dp-original'),button=target.closest('[data-go]');
 if(!copy||!button)return false;
 const key=button.dataset.go;
 if(key.startsWith('enlarge:')){
  const slots=[...copy.querySelectorAll('[data-go^="enlarge:"] img.dp-slot')];
  const index=slots.findIndex(n=>button.contains(n));
  const blocks=(dpPage()?.sections||(mode==='case'?W[focused].sections:mode==='about'?p.aboutSections:p.sections));
  const photos=slots.map(n=>({key:blocks.find(b=>b.uid===n.dataset.section)?.photos[0],caption:n.alt}));
  if(index>=0)zoom(index,photos);
  return true
 }
 if(key.startsWith('expand:')){
  const file=button.closest('article')?.querySelector('.file');
  if(file){file.hidden=!file.hidden;button.lastElementChild.textContent=file.hidden?'+':'−'}
  else action('case:'+key.slice(7));
  return true
 }
 if(key==='sort'){
  const list=copy.querySelector('.register>section');
  if(list){
   const direction=button.dataset.asc==='1'?-1:1;
   const year=n=>n.querySelector('.record>:nth-child(4)')?.textContent||'';
   list.append(...[...list.children].sort((a,b)=>direction*year(a).localeCompare(year(b))));
   button.dataset.asc=direction===1?'1':'0';
   button.textContent=button.textContent.replace(/[↕↑↓]/,direction===1?'↑':'↓')
  }
  return true
 }
 if(key==='spin'){
  const player=copy.querySelector('.player');
  const active=player.classList.toggle('playing');
  button.textContent=active?tx('Ⅱ Stop','Ⅱ 정지'):tx('↻ Spin','↻ 회전');
  return true
 }
 return false
}
function copiedSearch(input){
 const archive=input.closest('.dp-original .register');
 if(!archive)return false;
 const search=input.value.trim().toLowerCase();
 for(const row of archive.querySelectorAll('article'))row.hidden=!row.textContent.toLowerCase().includes(search);
 return true
}

// Preserve the real field nodes and their ancestor styles. Only start another
// wrapper when the requested order breaks a grid or inserts a custom section.
function renderArrangement(main,zones,plan){
 const output=document.createDocumentFragment(),seen=new Set();
 const extras=new Map();
 const addExtra=(group,node,before=false)=>{
  if(!group||!node)return;
  const items=extras.get(group)||[...group.nodes];
  if(!items.includes(node))items[before?'unshift':'push'](node);
  extras.set(group,items)
 };
 const find=key=>zones.find(z=>z.key===key);
 addExtra(find('footer'),main.querySelector('.feature3>button.more'),true);
 const ux=main.querySelector('.UXlayout');
 if(ux){
  addExtra(find('image'),ux.querySelector('aside'),true);
  addExtra(find('brief')||find('image'),ux.querySelector('#uxlab'))
 }
 for(const link of main.querySelectorAll('.bio article>.ext'))addExtra(find('identity'),link);
 const credits=[...main.querySelectorAll('.credit3')];
 let path=[],previous=-1;
 function appendNode(n){
  const parents=[];
  for(let el=n.parentElement;el&&el!==main;el=el.parentElement)parents.unshift(el);
  let parent=output,j=0;
  for(const original of parents){
   if(path[j]?.original!==original){
    path.length=j;
    const shell=original.cloneNode(false);
    if(seen.has(original))shell.removeAttribute('id');
    seen.add(original);
    if(!j)shell.classList.add('dp-slice');
    parent.append(shell);
    path.push({original,shell})
   }
   parent=path[j++].shell
  }
  path.length=j;
  parent.append(n)
 }
 for(const row of plan){
  const z=zones[row.index];
  if(z&&!row.removed&&!row.hidden){
   if(row.index<previous)path=[];
   for(const node of extras.get(z)||z.nodes)appendNode(node);
   previous=row.index
  }
  const content=blockBatch(row.blocks);
  if(content){
   const template=document.createElement('template');
   template.innerHTML=content;output.append(template.content);path=[]
  }
 }
 if(output.children.length)output.append(...credits);
 main.replaceChildren(output);
 for(const link of main.querySelectorAll('[data-go^="jump:"]')){
  if(!document.getElementById(link.dataset.go.slice(5)))link.remove()
 }
 if(!main.querySelector('.vinyl'))main.querySelectorAll('.spin').forEach(el=>el.remove())
}

// Public portfolio sections. Text is always plain text. Media keys resolve locally.

// Suppression is local to one page and region, never to the underlying project.
// Mixed photo/text areas keep their descriptions and navigation controls.
function npView(zones,layout){
 if(!layout?.apart)return;
 for(const zone of zones){
  const slots=layout.apart[zone.key];
  if(!slots?.length)continue;
  const fields=regionFields(zone.nodes),scope=n=>zone.nodes.some(el=>n===el||el.contains(n));
  let affected=false;const seen=new Map();
  for(const n of fields){
   const {field:k,owner:i}=n.dataset;
   if(!/^(avatar|cover|detail|extra\d+)$/.test(k))continue;
   const w=+i<0?p:W[+i];
   if(!w)continue;
   const base=(k==='avatar'?'self':w.id)+'.'+k,repeat=seen.get(base)||0;
   seen.set(base,repeat+1);
   if(!slots.includes(base+(repeat?'~'+repeat:'')))continue;
   affected=true;
   const cap=k==='detail'?'caption':k.startsWith('extra')?'note'+k.slice(5):null;
   if(cap)for(const part of fields)if(part.dataset.owner===i&&part.dataset.field===cap)part.classList.add('np-out');
   let target=n;
   const card=n.closest('figure,button.inspect,.app4,.station4');
   if(card&&scope(card)&&card.querySelectorAll('img,[data-field="cover"],.photoEmpty').length<=1)target=card;
   const link=n.closest('button');
   if(link&&scope(link)&&!link.querySelector('[data-field="summary"],[data-field="intro"],[data-field="problem"]')&&link.querySelectorAll('img,.photoEmpty').length<=1){
    if(!link.textContent.trim()||['works','wall','canvas','display','reel'].includes(zone.key)||link.matches('.visual,.proof,.front,.insert,.mock,.inspect'))target=link
   }
   target.classList.add('np-out');n.classList.add('np-out');
   while(target.parentElement&&scope(target.parentElement)&&!zone.nodes.includes(target)){
    const holder=target.parentElement;
    if([...holder.children].some(el=>!el.classList.contains('np-out'))||[...holder.childNodes].some(el=>el.nodeType===3&&el.textContent.trim()))break;
    holder.classList.add('np-out');target=holder
   }
  }
  if(!affected)continue;
  const visible=fields.filter(el=>!el.closest('.np-out'));
  // Preserve live text from an image-and-copy grid, but reclaim empty columns.
  if(!visible.some(el=>/^(cover|detail|extra\d+|avatar)$/.test(el.dataset.field))){
   if(!visible.length||['works','wall','canvas','display','reel'].includes(zone.key)&&visible.every(n=>+n.dataset.owner>=0&&['title','year','discipline'].includes(n.dataset.field))){
    for(const el of zone.nodes)el.classList.add('np-out');
    zone.npGone=true
   }else for(const el of zone.nodes){
    if(!el.classList.contains('np-out')&&el.querySelector('.np-out'))el.classList.add('np-reflow')
   }
  }
 }
}

function addBlocks(){
 const list=((dpPage()?.sections||(mode==='case'?W[focused].sections:mode==='about'?p.aboutSections:p.sections)))||[];
 const main=root.querySelector('main');
 const foot=main.querySelector(':scope > footer:last-child,:scope > .colophon3:last-child');
 const custom=dpPage();
 if(custom&&!custom.base){mountedAreas=[];main.insertAdjacentHTML('beforeend',blockBatch(list));return}
 const zones=mountedAreas=designRegions(main,custom?.base||mode);
 const layout=custom?custom.regions:nativeLayout(p,mode,W[focused]);
 npView(zones,layout);
 for(const zone of zones){
  const item=layout?.decor?.[zone.key];if(!item)continue;
  for(const node of zone.nodes){
   if(item.bg)node.style.setProperty('background-color',item.bg,'important');
   if(item.fg)node.style.setProperty('color',item.fg,'important');
   if(item.width!=null){node.style.setProperty('max-width',item.width+'%','important');node.style.setProperty('margin-inline','auto','important')}
   if(item.pad!=null){node.classList.add('su-inset');node.style.setProperty('--su-pad',item.pad+'px');node.style.setProperty('--su-mobile',(item.mobile??item.pad)+'px')}
  }
 }
 if(layout&&(layout.order.length||layout.hidden.length||layout.removed.length)){
  return renderArrangement(main,zones,regionPlan(zones,layout,list,!!foot))
 }
 const plan=regionPlan(zones,null,list,!!foot);
 // Later cuts first so every earlier anchor retains its original ancestors.
 for(let top=plan.length-1;top>=0;top--){
  const content=blockBatch(plan[top].blocks);
  if(!content)continue;
  if(!top)main.insertAdjacentHTML('afterbegin',content);
  else if(top>=zones.length)main.insertAdjacentHTML('beforeend',content);
  else placeBetween(main,zones[top-1].nodes.at(-1),content)
 }
}
function blockBatch(blocks){
  const shown=blocks.filter(b=>!b.hidden);
  let content='';
  for(let i=0;i<shown.length;i++){
   const b=shown[i];
   if(b.frame){
    const batch=[b];
    while(shown[i+1]?.frame?.id===b.frame.id)batch.push(shown[++i]);
    content+=frameMarkup(batch)
   }else if(b.rowId&&shown[i+1]?.rowId===b.rowId){
    content+='<div class="yd-siblings">'+blockMarkup(b)+blockMarkup(shown[++i])+'</div>'
   }else content+=blockMarkup(b)
  }
  return content
}
function blockMarkup(src){
 const b={...src};

 const {type,align,theme,ratio,fit,width,flip,space,uid,title,body,second,label,url,alt,caption,scale,columns,fx,fy}=b;
 const text=(k,val,tag)=>val?'<' +tag+' data-copy="'+k+'">'+h(val)+'</'+tag+'>':'';
 const pictures=b.photos.filter(k=>images[k]);
 const image=(key,i=0)=>'<div class="ydframe" data-media="'+i+'">'+
   (key?pic(key,alt||(title||'')+(pictures.length>1?' '+num(i+1):''),'',false):'<span class="ydempty">'+tx('Add a photo','사진 추가')+'</span>')+'</div>';
 const heading=text('title',title,'h2'),copy=text('body',body,'p'),cap=text('caption',caption,'figcaption');
 let contents=heading+copy;
 switch(type){
 case 'hero':if(!pictures.length&&b.noPhoto){contents=heading+copy;break}contents='<div class="ydbanner">'+image(pictures[0])+'<div class="ydwords">'+heading+copy+'</div></div>';break;
 case 'worklist':contents=heading+'<div class="ydgrid">'+W.map((w,i)=>tool('<div class="ydframe">'+art(w)+'</div><span>'+num(i+1)+'　'+copyAt(w,'title',tx('Untitled','제목 없음'))+' ↗</span>',at(i),'ydwork')).join('')+'</div>';break;
 case 'image':{
  const to=b.photoWork?W.findIndex(w=>w.id===b.photoWork&&!w.hidden):-1;
  const picture=image(pictures[0])+cap;
  contents=to<0?picture:tool(picture,at(to),'np-project');break
 }
 case 'pair':if(!pictures.length&&b.noPhoto){contents=heading+copy+cap;break}contents='<div class="ydpair"><figure>'+image(pictures[0])+cap+'</figure><div>'+heading+copy+'</div></div>';break;
 case 'gallery':contents=heading+'<div class="ydgrid">'+(pictures.length?pictures.map(image).join(''):image())+'</div>'+cap;break;
 case 'columns':contents=heading+'<div class="ydpair"><div>'+copy+'</div><div>'+text('second',second,'p')+'</div></div>';break;
 case 'quote':contents=text('body',body,'blockquote')+cap;break;
 case 'link':{
  const link=url?.startsWith('@')?dpLink(url):addr(url)?url:(!url&&email?'mailto:'+p.email:'');
  const title=label||(url?.startsWith('@')?(p.navigation?.find(r=>r.id===url.slice(1).split('/')[0])?.name||tx('View page','페이지 보기')):url)||p.email||tx('Contact','연락하기');
  contents+=link?'<a class="ydlink" href="'+h(link)+'"'+(link.startsWith("#")?"":' target="_blank"')+' rel="noreferrer noopener"><span data-copy="label">'+h(title)+'</span> ↗</a>':'<span class="ydlink"><span data-copy="label">'+h(title)+'</span> ↗</span>';break
 }
 case 'video':contents=heading+(addr(url)&&/\.(?:mp4|webm)(?:[?#]|$)/i.test(url)?'<video controls preload="none" playsinline src="'+h(url)+'"'+(pictures[0]?' poster="'+h(images[pictures[0]])+'"':'')+'></video>':image(pictures[0]))+cap;break;
 case 'divider':if(b.blankSlot){contents='<div class="su-slot"></div>';break}contents='<div class="ydline"></div>';break;
 }
 let css='--ydspace:'+space+'px;--ydsize:'+scale+';--ydwidth:'+width+'%;--ydcols:'+Math.max(1,Math.min(columns,type==='worklist'?N:pictures.length))+';--ydfit:'+fit+';--ydfocus:'+fx+'% '+fy+'%';
 if(theme==='custom')css+=';--ydbg:'+b.bg+';--ydink:'+b.fg;
 return '<section data-section="'+h(uid)+'" class="ydblock yd-'+h(type)+' yd-'+h(align)+' yd-'+h(theme)+' yd-r'+h(ratio)+(flip?' yd-flip':'')+'" style="'+h(css)+'"><div class="ydwrap">'+contents+'</div></section>';
}

// Frame membership survives editing, serialization, language switches and static export.
function frameMarkup(batch,nested=false){
 const f=batch[0].frame;
 const shade='rgba(0,0,0,'+(f.shade??35)/100+')';
 const photo=f.bgKey&&images[f.bgKey];
 const photoRule=photo?';background-image:linear-gradient('+shade+','+shade+'),url("'+photo+'");background-size:cover;background-position:center':'';
 const style='--f-split:'+(f.divisor||50)+'fr;--f-rest:'+(100-(f.divisor||50))+'fr;--f-pad:'+f.pad+'px;--f-gap:'+f.gap+'px;--f-width:'+f.width+'%;--f-align:'+f.align+';--f-mobile:'+f.mobile+'px;--f-columns:'+Math.min(f.cols||3,batch.length)+photoRule;
 const palette=f.theme==='custom'?';--f-bg:'+f.bg+';--f-fg:'+f.fg:'';
 const native=f.layout==='template'?nativeDesign(batch):'';
 const body=native?[native]:insideFrame(batch);
 const split=f.layout==='split'&&body.length>1;
 const content=split?body[0]+'<div class="dp-flow">'+body.slice(1).join('')+'</div>':body.join('');
 return '<div class="dp-section dp-'+h(f.theme)+(nested?' dp-nested':'')+'" '+(nested?'data-nested':'data-unit')+'="'+h(batch[0].uid)+'" style="'+h(style+palette)+'"><div class="dp-flow '+(split?(f.side==='right'?'dp-split su-right':'dp-split'):f.layout==='grid'?'dp-grid':'')+'">'+content+'</div></div>'
}

function refineTitles(){
 const ctx=document.createElement('canvas').getContext('2d');
 for(const node of root.querySelectorAll('.focus4 h1:not(.fit),.focus4 h2,.tU .dtitle h1,.tU .pick4 button,.tU .folioItem h3,.tU .byline,.tU .glass4 h1,.tU .sleeve4 h1,.race .titleP h1')){
  node.style.removeProperty('font-size');const st=getComputedStyle(node),px=parseFloat(st.fontSize),width=node.clientWidth-parseFloat(st.paddingLeft)-parseFloat(st.paddingRight);if(!width||px<21)continue;
  ctx.font=st.fontStyle+' '+st.fontWeight+' '+px+'px '+st.fontFamily;
  let text=node.innerText.trim();if(st.textTransform==='uppercase')text=text.toUpperCase();
  let max=Math.max(1,...text.split(/\s+/).map(q=>ctx.measureText(q).width+(parseFloat(st.letterSpacing)||0)*(q.length-1)));
  const factor=width*(node.classList.contains('active')?.77:.98)/max;
  if(factor<.99)node.style.fontSize=Math.max(17,px*factor)+'px';
 }
}
function transit(i){
 const w=W[i];
 return `<div class="station4"><div class="app4"><div>9:41 <small>● ● ●</small></div><h3>${title(w)}</h3>${art(w)}<section><small>${tx('NEXT STOP','다음 정거장')}</small><b>${['Shinjuku','Yoyogi','Harajuku'][i%3]}</b><span>${tx('Platform','승강장')}　${14-i}　　 ${tx('Local','일반')} ↗</span></section></div></div>`;
}

// Measure the typeset result, including late font loads. Never clip text to mask overflow.
function fitLongCopy(){
 for(const cover of root.querySelectorAll('.journal .cover')){
  const issue=cover.querySelector('.issue'),head=cover.querySelector('.headline');
  cover.classList.remove('roomy','stacked');
  const overlaps=()=>issue.offsetHeight&&issue.offsetTop+issue.offsetHeight+14>head.offsetTop;
  if(overlaps()||head.offsetHeight>cover.offsetHeight*.27)cover.classList.add('roomy');
  if(overlaps()||head.offsetTop<cover.offsetHeight*.35)cover.classList.add('stacked')
 }
 for(const box of root.querySelectorAll('.sweep')){
  box.classList.remove('overflowing');
  const title=box.querySelector('.dtitle'),h1=title?.querySelector('h1');
  if(!h1)continue;
  h1.classList.toggle('longTilt',h1.offsetHeight>h1.clientWidth*.6);
  if(title.offsetHeight>box.clientHeight){
   box.classList.add('overflowing');
  }
 }
 for(const el of root.querySelectorAll('.mixedScript:is(h1,b):not(.fit)')){
  if(el.hasAttribute('data-reflow')){el.style.removeProperty('font-size');el.removeAttribute('data-reflow')}
  const st=getComputedStyle(el);
  if(!el.clientWidth||el.scrollWidth<=el.clientWidth+2||el.hasAttribute('data-yd-style'))continue;
  const px=parseFloat(st.fontSize);
  el.style.fontSize=Math.max(15,px*el.clientWidth/el.scrollWidth*.98)+'px';el.setAttribute('data-reflow','')
 }
}

function fit(){refineTitles();fitLongCopy();
 for(const a of root.querySelectorAll('.fit')){
 a.style.fontSize='';a.style.whiteSpace='nowrap';a.style.width='100%';
 let target=a.clientWidth,limit=parseFloat(getComputedStyle(a).fontSize);
 a.style.width='max-content';a.style.fontSize=Math.max(Math.min(limit,34),Math.min(limit,limit*target/(a.offsetWidth||1)*.99))+'px';
 a.style.width='';a.style.whiteSpace='';}
}

function dpPage(key=mode){return p.navigation?.find(r=>r.id===key&&(r.type==='page'||r.type==='collection'))}
function dpPath(key,anchor){
 const row=dpPage(key);
 if(!row&&key!=='home'&&key!=='about'||row?.offline&&typeof canvasConfig==='undefined')return '';
 return '#'+(row?'p/'+row.slug:key==='home'&&!anchor?'':key)+(anchor?'/s/'+anchor:'')
}
function dpLink(url){return dpPath(...url.slice(1).split('/'))}
function dpContent(row){
 if(row.base==='home'){
  const prev=mode;try{mode='home';return (pages[id]||portfolioHome)()}finally{mode=prev}
 }
 if(row.base==='about')return about()+sourceList([p.avatar]);
 if(row.type==='collection'){
  const cards=W.map((w,i)=>w.hidden||((row.works?.length||row.filtered)&&!row.works.includes(w.id))?'':tool('<div>'+art(w,'',true)+'</div><b>'+title(w)+'</b><small>'+cat(w)+'</small>',at(i),'dp-card')).join('');
  return '<div class="dp-collection"><h1>'+h(row.name)+'</h1><div>'+cards+'</div></div>'
 }
 if(!row.sections?.some(b=>!b.hidden)&&typeof canvasConfig!=='undefined'&&design)return '<div class="dp-empty"><strong>'+h(row.name)+'</strong><button type="button" id="dp-add">'+(tools.uiKo?'＋ 첫 섹션 추가':'＋ Add your first section')+'</button></div>';
 return ''
}
function dpHref(r){
 if(r.type==='link')return addr(r.href)?r.href:'';
 if(r.type==='work'){const i=W.findIndex(w=>!w.hidden&&w.id===r.target);return i<0?'':'#work-'+(i+1)}
 if(r.type==='anchor')return dpPath(r.target,r.anchor);
 return dpPath(r.id)
}
function dpHeader(){
 if(!p.navigation)return;
 const rows=p.navigation.filter(r=>!r.offline);
 function item(r,top){
  if(r.hidden)return '';
  const href=dpHref(r),newWindow=r.type==='link'&&r.newWindow!==false;
  const child=top?rows.filter(c=>r.id===c.parent).map(c=>item(c,false)).join(''):'';
  if(!child&&!href)return '';
  const cur=r.id===mode||mode==='case'&&r.type==='work'&&r.target===W[focused]?.id;
  const name=h(r.name);
  const link=href?'<a href="'+h(href)+'"'+(newWindow?' target="_blank" rel="noopener noreferrer"':'')+(cur?' aria-current="page"':'')+'>'+name+(newWindow?' ↗':'')+'</a>':'';
  const more=child?'<button type="button" data-dp-open aria-expanded="false" aria-label="'+name+' '+tx('submenu','하위 메뉴')+'">'+(link?'':name)+' <span aria-hidden="true">⌄</span></button><div class="dp-sub">'+child+'</div>':'';
  return '<div class="dp-item">'+link+more+'</div>'
 }
 const links=rows.filter(r=>!r.parent||!rows.find(parent=>parent.id===r.parent)).map(r=>item(r,true)).join('');
 for(const b of root.querySelectorAll('main [data-go="about"]'))b.hidden=true;
 if(!links)return;
 root.insertAdjacentHTML('afterbegin','<div id="dp-nav" role="navigation" aria-label="'+tx('Main menu','주 메뉴')+'"><button type="button" id="dp-nav-toggle" aria-expanded="false" aria-controls="dp-dests">☰　'+tx('Menu','메뉴')+'</button><div id="dp-dests">'+links+'</div></div>');
 const bar=root.querySelector('#dp-nav'),appearance=rows.find(r=>r.id==='home');
 if(appearance?.pin)bar.classList.add('dp-pin');
 bar.dataset.side=appearance?.align||'center';
}
function dpClose(){
 for(const n of root.querySelectorAll('#dp-nav [aria-expanded=true]'))n.setAttribute('aria-expanded','false')
}
document.addEventListener('click',e=>{
 if(!e.target.closest('#dp-nav'))dpClose();
 if(e.target.closest('#dp-add')&&typeof emit==='function'){emit('dpFirst');return}
 const bt=e.target.closest('#dp-nav-toggle,[data-dp-open]');
 if(bt){
  const open=bt.getAttribute('aria-expanded')==='true';
  for(const btn of root.querySelectorAll('[data-dp-open]'))btn.setAttribute('aria-expanded','false');
  bt.setAttribute('aria-expanded',String(!open));return
 }
 const target=e.target.closest('#dp-nav a,.ydlink[href^="#"]');
 if(!target||!target.getAttribute('href').startsWith('#')||e.ctrlKey||e.metaKey||e.shiftKey)return;
 if(target.matches('.ydlink')&&typeof canvasConfig!=='undefined'&&design)return;
 e.preventDefault();e.stopImmediatePropagation();dpClose();lastY=0;route(target.getAttribute('href').slice(1))
},true);
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&root.querySelector('#dp-nav [aria-expanded=true]')){e.stopImmediatePropagation();dpClose()}
},true);
function dpLocate(key){
 if(!key)return;
 requestAnimationFrame(()=>{
  let node;
  if(key.startsWith('region_'))node=mountedAreas.find(z=>z.key===key.slice(7))?.nodes.find(n=>n.isConnected);
  else{
   const row=dpPage(),blocks=row?.sections||(mode==='about'?p.aboutSections:p.sections)||[];
   const ref=key.startsWith('frame_')?blocks.find(b=>!b.hidden&&b.frame?.id===key.slice(6))?.uid:key;
   node=[...root.querySelectorAll('[data-unit],[data-section]')].find(b=>b.dataset.unit===ref||b.dataset.section===ref)
  }
  if(node){
   const pinned=root.querySelector('#dp-nav.dp-pin');
   node.style.scrollMarginTop=(pinned?.offsetHeight||0)+'px';node.scrollIntoView({block:'start'})
  }
 })
}

function paint(){
 let y=scrollY,act=document.activeElement?.dataset?.go;clearInterval(timer);
 root.innerHTML='<main>'+(dpPage()?dpContent(dpPage()):mode==='home'?(pages[id]||portfolioHome)():mode==='about'?about()+sourceList([p.avatar]):showcase(W[focused],focused))+'</main>';
 document.documentElement.lang=krOn?'ko':'en';syncMetadata();bindPage();dpHeader();/* YD_MARK */
 if(data.bilingual!==false)root.insertAdjacentHTML('beforeend','<button style="z-index:500" class="lang4" data-go="lang" lang="'+(krOn?'en':'ko')+'">'+(krOn?'EN':'한국어')+'</button>');
 fit();document.fonts.ready.then(fit);goY(y);
 if(act)[...root.querySelectorAll('[data-go]')].find(b=>b.dataset.go===act)?.focus({preventScroll:true});
 if((mode==='home'||dpPage()?.base==='home')&&id==='L'){const v=el('.trailmenu .selected');if(v)v.parentElement.scrollLeft=v.offsetLeft-v.parentElement.offsetLeft}
 if((mode==='home'||dpPage()?.base==='home')&&id==='C'&&!listing&&el('.wall')?.children[slide]){let a=el('.wall');a.scrollLeft=a.children[slide].offsetLeft-a.children[0].offsetLeft;
  a.addEventListener('scroll',()=>{if(innerWidth<=740)return;let distance=Infinity;
   [...a.children].forEach((v,i)=>{let gap=Math.abs(v.offsetLeft-a.children[0].offsetLeft-a.scrollLeft);if(gap<distance){slide=i;distance=gap}});
   const counterText=el('.wallfoot nav .small');if(counterText)counterText.textContent=num(slide+1)+' / '+num(N)
  },{passive:true})}
 if(playing&&(mode==='home'||dpPage()?.base==='home')&&id==='F')timer=setInterval(()=>slideBy(slide+1),4500)
}
function view(){
 const hash=location.hash.slice(1),m=hash.match(/^work-(\d+)$/);
 if(mode==='home'&&hash){lastY=scrollY;retId=document.activeElement?.dataset?.go||''}
 focused=m&&W[+m[1]-1]?+m[1]-1:-1;const [path,spot]=hash.split('/s/'),page=p.navigation?.find(r=>(r.type==='page'||r.type==='collection')&&'p/'+r.slug===path);
 mode=focused>=0?'case':page?page.id:path==='about'?'about':'home';playing=false;
 document.body.className='t'+(L.hero!=null?'U':id)+' '+(dpPage()?.base||mode)+(t.motion?'':' stop');

 paint();goY(mode==='home'?lastY:0);dpLocate(spot);
 if(mode==='home'&&retId){[...root.querySelectorAll('[data-go]')].find(b=>b.dataset.go===retId)?.focus({preventScroll:true});retId=''}
}
function route(hash){if(location.hash.slice(1)===hash)return view();if(self!==top){try{history.replaceState(null,'',location.href.split('#')[0]+'#'+hash);return view()}catch{}}location.hash=hash}
function slideBy(n){slide=(n+N)%N;paint();if(id==='F'){let x=el('.frames .selected');if(!x)return;x.parentNode.scrollLeft=x.offsetLeft-x.parentNode.offsetLeft}}
let blockClick=false,hold,z=1;
function action(key){
 if(!key)return;if(key==='lang')return switchLang();
 if(key==='spin'){const player=el('.vinyl')?.closest('.player');if(!player)return;let yes=player.classList.toggle('playing');el('.spin').textContent=yes?'Ⅱ　Stop':'↻　Spin';return}
 if(key==='ux'){el('.uxLab')?.classList.toggle('alternate');return}
 if(key.startsWith('enlarge:'))return zoom(+key.split(':')[1]);
 if(key==='home'||key==='back'){if(key==='home')lastY=0;route('');return}
 if(key.startsWith('jump:'))return move(key.slice(5));

 if(key.startsWith('video:')){
  const w=W[+key.split(':')[1]]; if(!w||!addr(w.link))return;
  const layer=document.createElement('dialog');layer.className='screening';
  layer.innerHTML='<div><b>'+title(w)+'</b><button class="endvideo">Close</button></div><video controls autoplay playsinline></video>'+ext(w.link,'Open video file');
  document.body.append(layer);layer.querySelector('video').src=w.link;
  layer.querySelector('.endvideo').onclick=()=>layer.close();
  layer.onclose=()=>{layer.querySelector('video').pause();layer.remove()};layer.showModal();
 }
 if(key==='about')route('about');
 if(key==='up')goY();
 if(key.startsWith('case:'))route('work-'+(+key.split(':')[1]+1));

 if(key==='list'||key==='tiles'){listing=key==='list';slide=0;paint()}
 if(key==='prev'||key==='next'||key.startsWith('pick:'))slideBy(key==='prev'?slide-1:key==='next'?slide+1:+key.slice(5))
 if(key==='auto'){playing=!playing;paint()}
 if(key==='sort'){sort=!sort;paint()}
 if(key.startsWith('expand:')){let i=+key.slice(7);flip=flip===i?-1:i;let a=el('#work');a.innerHTML=records();placeTags(a);localize(a);stylePage();/* YD_MARK */let r=el('[data-go="'+key+'"]');r?.focus({preventScroll:true});if(r?.getBoundingClientRect().top<0)r.scrollIntoView()}
 if(key==='reverse'){backside=!backside;el('.specimen').outerHTML=specimen();el('[data-go="reverse"]').focus({preventScroll:true})}
 if(['in','out','reset'].includes(key)){if(key==='reset'){scale=1;coords={}}else scale=Math.max(.65,Math.min(1.65,scale+(key==='in'?.15:-.15)));paint()}
}
root.addEventListener('click',e=>{if(blockClick){e.preventDefault();blockClick=false;return}if(!copiedAction(e.target))action(e.target.closest('[data-go]')?.dataset.go)});
root.addEventListener('input',e=>{if(e.target.type==='search'){if(copiedSearch(e.target))return;term=e.target.value;el('#work').innerHTML=records();placeTags(root);localize(el('#work'));stylePage();/* YD_MARK */}});
root.addEventListener('pointerdown',e=>{
 blockClick=false;let b=e.target.closest('.object');if(!b||listing||e.target.closest('[contenteditable]'))return;
 let c=b.parentElement;hold={b,x:e.clientX,y:e.clientY,l:b.offsetLeft,t:b.offsetTop,c};b.setPointerCapture(e.pointerId);b.style.zIndex=++z
});
root.addEventListener('pointermove',e=>{
 if(!hold)return;let {b,x,y,l,t,c}=hold,dx=e.clientX-x,dy=e.clientY-y;
 if(!blockClick&&Math.hypot(dx,dy)<5)return;blockClick=true;
 let u=100*Math.min(c.clientWidth-b.offsetWidth,Math.max(0,l+dx))/c.clientWidth,v=100*Math.min(c.clientHeight-b.offsetHeight,Math.max(0,t+dy))/c.clientHeight;
 b.classList.add("moved");b.style.setProperty('--x',u+'%');b.style.setProperty('--y',v+'%');coords[b.dataset.i]=[u,v*Math.ceil(N/6)-100*Math.floor(+b.dataset.i/6)]
});
for(let k of ['pointerup','pointercancel'])document.addEventListener(k,()=>{hold=null;setTimeout(()=>blockClick=false,250)});
let sx,sy;
root.addEventListener('touchstart',e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
root.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;if(id==='F'&&(mode==='home'||dpPage()?.base==='home')&&!e.target.closest('.frames')&&Math.abs(dx)>Math.abs(dy)+40)slideBy(slide+(dx<0?1:-1))},{passive:true});
addEventListener('keydown',e=>{if(el('.loupe')||el('.screening')||e.target.tagName==='INPUT'||e.target.isContentEditable||e.isComposing)return;if(e.key==='Escape'&&mode!=='home')action('back');if(mode==='home'&&(L.hero!=null||['C','F','E','L','M','N','O','S'].includes(id))&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();slideBy(slide+(e.key==='ArrowLeft'?-1:1))}});
addEventListener('resize',fit);
/* YD_LIVE */addEventListener('hashchange',view);view();
})();
