/* Shared, allow-listed design settings for the portfolio and admin preview. */
(function(root){
 const FONTS={
  tall:{label:'Barlow · Condensed',css:'Barlow, InterY, Arial, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'},
  sans:{label:'Inter · Modern sans',css:'InterY, Arial, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'},
  serif:{label:'Bodoni · Editorial serif',css:'Bodoni, Georgia, serif'},
  mono:{label:'DM Mono · Monospace',css:'DMmono, monospace'},
  system:{label:'System · Clean',css:'system-ui, "Apple SD Gothic Neo", sans-serif'},
  georgia:{label:'Georgia · Classic serif',css:'Georgia, "Times New Roman", serif'},
  arial:{label:'Arial · Neutral sans',css:'Arial, "Apple SD Gothic Neo", sans-serif'}
 };
 const DEFAULT={paper:'#244de2',ink:'#f6faf8',accent:'#f9f061',font:'tall',bodyFont:'sans',labelFont:'mono',fit:'cover',radius:0,motion:true};
 const LAYOUT={hero:18,work:5,nav:1,detail:'Q',flavor:4};
 const PRESETS=[
  {name:'Original Cyan',paper:'#244de2',ink:'#f6faf8',accent:'#f9f061',font:'tall',bodyFont:'sans',labelFont:'mono'},
  {name:'Paper studio',paper:'#f6f3e9',ink:'#292820',accent:'#b74527',font:'serif',bodyFont:'sans',labelFont:'mono'},
  {name:'Black gallery',paper:'#171717',ink:'#f7f5ef',accent:'#d6f55d',font:'sans',bodyFont:'sans',labelFont:'mono'},
  {name:'Soft rose',paper:'#f9e6e6',ink:'#48253a',accent:'#a82c57',font:'serif',bodyFont:'sans',labelFont:'mono'},
  {name:'Forest',paper:'#263d32',ink:'#f0efe3',accent:'#dbca7d',font:'serif',bodyFont:'sans',labelFont:'mono'},
  {name:'Minimal white',paper:'#ffffff',ink:'#171717',accent:'#244de2',font:'sans',bodyFont:'sans',labelFont:'mono'}
 ];
 const HERO=[[18,'Original · 작품 4열과 큰 이름'],[0,'Poster · 큰 이름과 대표 작품'],[1,'Editorial · 이미지와 작품 소개'],[3,'Gallery · 소개와 작품 배열'],[7,'Diptych · 두 이미지 나란히'],[11,'Profile · 소개 중심'],[17,'Portrait · 이름과 프로필 사진'],[25,'Statement · 문구와 작품 3열']];
 const WORK=[[0,'이미지 + 제목'],[1,'번호 + 제목 + 이미지'],[2,'이미지 + 설명'],[3,'심플 카드'],[4,'카테고리 + 이미지'],[5,'Original · 제목 + 이미지'],[6,'이미지 + 번호'],[7,'설명 포함'],[8,'번호 + 이미지'],[9,'제목 상단']];
 const NAV=[[0,'이름 왼쪽'],[1,'Original · 이름 중앙'],[2,'정보 중앙'],[3,'이름 및 도시 왼쪽']];
 const DETAILS=[['Q','Original · 대표/상세 이미지 나란히'],['A','Editorial · 한 장씩 표시'],['F','Full-width · 이미지 중심'],['D','Proof set · 이미지 배열'],['J','Process · 설명과 이미지 배치']];
 const color=(v,f)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:f;
 const font=(v,f)=>Object.hasOwn(FONTS,v)?v:f;
 function normalize(t={}){
  if(!t||typeof t!=='object')t={};
  return {paper:color(t.paper,DEFAULT.paper),ink:color(t.ink,DEFAULT.ink),accent:color(t.accent,DEFAULT.accent),font:font(t.font,DEFAULT.font),bodyFont:font(t.bodyFont,DEFAULT.bodyFont),labelFont:font(t.labelFont,DEFAULT.labelFont),fit:['cover','contain'].includes(t.fit)?t.fit:DEFAULT.fit,radius:Number.isFinite(t.radius)?Math.max(0,Math.min(48,Math.round(t.radius))):DEFAULT.radius,motion:typeof t.motion==='boolean'?t.motion:DEFAULT.motion};
 }
 function normalizeLayout(l={}){
  if(!l||typeof l!=='object')l={};
  const n=(v,max,d)=>Number.isInteger(v)&&v>=0&&v<=max?v:d;
  return {hero:n(l.hero,59,LAYOUT.hero),work:n(l.work,9,LAYOUT.work),nav:n(l.nav,3,LAYOUT.nav),detail:typeof l.detail==='string'&&/^[A-Z]$/.test(l.detail)?l.detail:LAYOUT.detail,flavor:n(l.flavor,9,LAYOUT.flavor)};
 }
 function luminance(hex){return hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0)}
 function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
 function apply(t,el=document.documentElement){
  t=normalize(t);for(const [k,v] of Object.entries({'--paper':t.paper,'--ink':t.ink,'--accent':t.accent,'--onAccent':contrast(t.accent,'#111111')>=contrast(t.accent,'#ffffff')?'#111111':'#ffffff','--head':FONTS[t.font].css,'--sans':FONTS[t.bodyFont].css,'--mono':FONTS[t.labelFont].css,'--fit':t.fit,'--r':t.radius+'px'}))el.style.setProperty(k,v);
  const meta=typeof document!=='undefined'&&document.querySelector('meta[name="theme-color"]');if(meta)meta.content=t.paper;return t;
 }
 const exports={FONTS,DEFAULT,LAYOUT,PRESETS,HERO,WORK,NAV,DETAILS,normalize,normalizeLayout,contrast,apply};
 if(typeof module!=='undefined'&&module.exports)module.exports=exports;else root.JinAppearance=exports;
})(typeof window!=='undefined'?window:globalThis);
