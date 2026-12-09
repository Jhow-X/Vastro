'use strict';
/* ================= Constants & helpers ================= */
const MINZ = 0.08, MAXZ = 10;
const FONT = '"Segoe UI", system-ui, sans-serif';
const HAND_FONT = '"Ink Free","Segoe Print","Segoe UI",cursive'; // text items with font:'hand'
const fontOf = it => it.font==='hand'?HAND_FONT:FONT;
const $ = s => document.querySelector(s);
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-5);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const r2 = v => Math.round(v * 100) / 100;
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const now = () => performance.now();
const dist = (a,b) => Math.hypot(b[0]-a[0], b[1]-a[1]);
const REC_ON = location.protocol.startsWith('http');

const ICONS = {
  back:'<path d="M15 18l-6-6 6-6"/>',
  pen:'<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  pencil:'<path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/>',
  highlighter:'<path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>',
  inktext:'<path d="M2.5 20 7 8l4.5 12M4.2 16h5.6"/><path d="M14 20h8"/><path d="M19.2 3.3a1.6 1.6 0 0 1 2.3 2.3L15.5 11.6 13 12.3l.7-2.5Z"/>',
  eraser:'<path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/>',
  lasso:'<path d="M7 22a5 5 0 0 1-2-4"/><path d="M3.3 14A6.8 6.8 0 0 1 2 10c0-4.4 4.5-8 10-8s10 3.6 10 8-4.5 8-10 8a12 12 0 0 1-5-1"/><circle cx="5" cy="16" r="2"/>',
  text:'<path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/>',
  image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  laser:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
  undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  redo:'<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
  bg:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 8h.01M12 8h.01M16 8h.01M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>',
  more:'<circle cx="12" cy="5" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="12" cy="19" r="1.2"/>',
  plus:'<path d="M12 5v14M5 12h14"/>', close:'<path d="M18 6 6 18M6 6l12 12"/>', up:'<path d="m18 15-6-6-6 6"/>', down:'<path d="m6 9 6 6 6-6"/>', minus:'<path d="M5 12h14"/>',
  trash:'<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  copy:'<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  hand:'<path d="M18 11V6a2 2 0 0 0-4 0v5"/><path d="M14 10V4a2 2 0 0 0-4 0v6"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-6-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
  shapes:'<circle cx="7.5" cy="7.5" r="4.5"/><path d="M13 21l4-7 4 7z"/><path d="M14 3h7v7h-7z"/><path d="M3 21l6-6M9 15v4M9 15H5"/>',
  download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  upload:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
  fit:'<path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>',
  keyboard:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 13h.01M18 13h.01M8 16h8"/>',
  edit:'<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  clear:'<path d="M3 6h18"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/>',
  open:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 15l6-6M10 9h5v5"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  star:'<path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5-4.8-4.6 6.6-.9z"/>',
  folder:'<path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2.5h8.5A1.5 1.5 0 0 1 21 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z"/>',
  tag:'<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.3"/>',
  lock:'<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  insert:'<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/>',
  sticky:'<path d="M4 4h16v10l-6 6H4z"/><path d="M14 20v-6h6"/>',
  table:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16M15 4v16"/>',
  frame:'<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/><path d="M9 12h6"/>',
  pdf:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 15h1.5a1.5 1.5 0 0 0 0-3H8v5M13 12v5h1a2 2 0 0 0 2-2v-1a2 2 0 0 0-2-2z"/>',
  ruler:'<path d="m3 17 14-14 4 4L7 21z"/><path d="m7 13 2 2M10 10l2 2M13 7l2 2"/>',
  protractor:'<path d="M2 18a10 10 0 0 1 20 0z"/><path d="M12 18 7 10M12 18l5-8M12 18V9"/>',
  bucket:'<path d="m19 11-8-8-8.6 8.6a2 2 0 0 0 0 2.8l5.2 5.2a2 2 0 0 0 2.8 0z"/><path d="m5 2 5 5M2 13h15"/><path d="M22 20a2 2 0 1 1-4 0c0-1.6 1.7-2.4 2-4 .3 1.6 2 2.4 2 4z"/>',
  dropper:'<path d="m2 22 1-1h3l9-9"/><path d="M3 21v-3l9-9"/><path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3z"/>',
  mic:'<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v4M8 21h8"/>',
  play:'<path d="M7 4v16l13-8z"/>',
  pause:'<path d="M7 4h3v16H7zM14 4h3v16h-3z"/>',
  stop:'<rect x="5" y="5" width="14" height="14" rx="2"/>',
  map:'<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>',
  present:'<rect x="2" y="3" width="20" height="13" rx="2"/><path d="m10 7 5 2.5-5 2.5zM12 16v5M8 21h8"/>',
  pens:'<path d="m14 3 7 7-11 11H3v-7z"/><path d="m11 6 7 7"/>',
  calc:'<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 19h8"/>',
};
const ic = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[n]}</svg>`;

const INK = ['#1f2937','#ffffff','#dc2626','#ea580c','#ca8a04','#16a34a','#0891b2','#2563eb','#7c3aed','#db2777','#78716c','#000000'];
const HL = ['#fde047','#bef264','#86efac','#67e8f9','#93c5fd','#c4b5fd','#f9a8d4','#fdba74'];
// Pen types shown as sub-options of the main pen tool
const PEN_TYPES = [
  {id:'fountain', name:'Tinteiro',      stroke:'pen',    pressure:true,  def:3,   max:24},
  {id:'ball',     name:'Esferográfica', stroke:'ball',   pressure:false, def:2.5, max:16},
  {id:'pencil',   name:'Lápis',         stroke:'pencil', pressure:true,  def:4,   max:24},
  {id:'brush',    name:'Pincel',        stroke:'brush',  pressure:true,  def:8,   max:40},
  {id:'callig',   name:'Caligrafia',    stroke:'callig', pressure:false, def:7,   max:30},
];
const penType = () => PEN_TYPES.find(p=>p.id===settings.penType) || PEN_TYPES[0];
const BGS = [['dots','Pontos'],['grid','Grade'],['lines','Linhas'],['blank','Liso']];
const PAPERS = {
  white:{name:'Branco', bg:'#ffffff', line:'#e3e8ee', dot:'#c3cad3'},
  cream:{name:'Creme',  bg:'#fbf6e9', line:'#ece3cc', dot:'#cdc2a6'},
  gray: {name:'Cinza',  bg:'#f1f2f4', line:'#dfe2e7', dot:'#b4bbc4'},
  dark: {name:'Escuro', bg:'#1d1f23', line:'#2c2f35', dot:'#474b53', dark:true},
  slate:{name:'Lousa',  bg:'#1f3a33', line:'#2b4a42', dot:'#4b6b62', dark:true},
};
const paper = () => PAPERS[board && board.paper] || PAPERS.white;

function hexRgb(h){ h=h.replace('#',''); if(h.length===3) h=h.split('').map(c=>c+c).join(''); const n=parseInt(h,16); return [n>>16&255,n>>8&255,n&255]; }
function toast(msg,ms=1900){ const t=$('#toast'); t.textContent=msg; t.classList.add('show'); clearTimeout(toast.t); toast.t=setTimeout(()=>t.classList.remove('show'),ms); }
function download(name, blob){ const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),4000); }
const safeName = s => (s||'quadro').replace(/[\\/:*?"<>|]+/g,'_').slice(0,80);

/* ================= Module hooks ================= */
// Feature modules (js/*.js) plug in here instead of patching the core.
//   on('open'|'close'|'change'|'render'|'overlay'|'selbar'|'key', fn)  emit(...) calls every handler
//   claim('pointerdown', e) asks handlers in order; the first that returns true takes the press
const hooks={};
const on=(ev,fn)=>{ (hooks[ev]||(hooks[ev]=[])).push(fn); };
const emit=(ev,...a)=>{ for(const fn of hooks[ev]||[]) try{ fn(...a); }catch(e){ console.error(ev,e); } };
const claim=(ev,...a)=>{ for(const fn of hooks[ev]||[]) try{ if(fn(...a)) return true; }catch(e){ console.error(ev,e); } return false; };
const itemRenderers={};   // item.type -> (ctx,item) draws it
const itemRects={};       // item.type -> item => {x,y,w,h}
const moreMenuItems=[];   // () => [menu items] appended to the ⋯ menu
const insertMenuItems=[{label:'Imagem…',icon:'image',hint:'I',action:()=>$('#fileImage').click()}]; // the "Inserir" menu
const svgRenderers={};    // item.type -> item => SVG markup (export)
const itemEditors={};     // item.type -> item => starts editing its text
const itemHitTests={};    // item.type -> (item,x,y) => tapped? (default: inside its rectangle)
const itemTransforms={};  // item.type -> (newItem, oldItem, m) adjusts type-specific sizes when resized
let strokeAlpha=null;      // optional stroke => opacity (audio replay)
let renderMode='screen';  // 'export' while rendering a file: guides such as frame borders are skipped

/* ================= Storage ================= */
// O app se chamava "Tinta": o banco mantém o nome antigo para os quadros já salvos continuarem aparecendo.
const DB_NAME = 'tinta-canvas';
const DB = {
  db:null,
  open(){ return new Promise((res,rej)=>{ const r=indexedDB.open(DB_NAME,2);
    r.onupgradeneeded=()=>{ const d=r.result; for(const st of ['boards','content','folders','audio']) if(!d.objectStoreNames.contains(st)) d.createObjectStore(st,{keyPath:'id'}); };
    r.onsuccess=()=>{ this.db=r.result; res(); }; r.onerror=()=>rej(r.error); }); },
  st(s,m='readonly'){ return this.db.transaction(s,m).objectStore(s); },
  rq(r){ return new Promise((res,rej)=>{ r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); }); },
  all(s){ return this.rq(this.st(s).getAll()); },
  get(s,id){ return this.rq(this.st(s).get(id)); },
  put(s,o){ return this.rq(this.st(s,'readwrite').put(o)); },
  del(s,id){ return this.rq(this.st(s,'readwrite').delete(id)); },
};

// preferências do tempo em que o app se chamava Tinta: 'tinta.*' -> 'vastro.*'
try{ for(const k of Object.keys(localStorage)) if(k.startsWith('tinta.')){ const n='vastro.'+k.slice(6); if(localStorage.getItem(n)===null) localStorage.setItem(n,localStorage.getItem(k)); localStorage.removeItem(k); } }catch(e){}

const DEFAULT_SETTINGS = {
  tool:'pen', penType:'fountain', fingerDraw:false, shapeMode:false, holdSnap:true, smoothing:0.5, inkDelay:1000,
  penSizes:{}, // per pen type
  tools:{
    pen:{color:'#1f2937', pressure:true},
    highlighter:{color:'#fde047', size:22},
    inktext:{size:3},
    eraser:{size:28, mode:'stroke'},
    text:{color:'#1f2937', size:28},
  },
  recent:{ pen:['#1f2937','#dc2626','#2563eb'], highlighter:['#fde047','#86efac','#f9a8d4'], text:['#1f2937','#dc2626','#2563eb'] },
};
let settings = (()=>{ try{ const s=JSON.parse(localStorage.getItem('vastro.settings')); if(s){ const m={...DEFAULT_SETTINGS,...s,tools:{},recent:{...DEFAULT_SETTINGS.recent,...(s.recent||{})}}; for(const k in DEFAULT_SETTINGS.tools) m.tools[k]={...DEFAULT_SETTINGS.tools[k],...(s.tools||{})[k]}; if(m.tool==='pencil'){ m.tool='pen'; m.penType='pencil'; } return m; } }catch(e){} return structuredClone(DEFAULT_SETTINGS); })();
const saveSettings = () => { try{ localStorage.setItem('vastro.settings', JSON.stringify(settings)); }catch(e){} };
const tc = (t=settings.tool) => settings.tools[t];
const isInk = t => t==='pen'||t==='highlighter'||t==='inktext';
// pressure curve from the pen settings: gamma < 1 = soft (thick easily), > 1 = firm; plus a minimum
const pressureOf = p => { const g=settings.pressureGamma||1, mn=settings.pressureMin||0; return clamp(mn+(1-mn)*Math.pow(clamp(p,0,1),g),0,1); };
const penSize = (id=settings.penType) => settings.penSizes[id] ?? (PEN_TYPES.find(p=>p.id===id)||PEN_TYPES[0]).def;
const colorFamily = (t=settings.tool) => t==='highlighter'?'highlighter':t==='text'?'text':'pen';
const familyColor = f => (f==='highlighter'?tc('highlighter'):f==='text'?tc('text'):tc('pen')).color;

/* ================= Geometry ================= */
function widthAt(tool,size,p){
  switch(tool){
    case 'highlighter': case 'ball': return size;
    case 'pencil': return size*(0.55+0.9*p);
    case 'brush': return size*(0.08+2.4*Math.pow(p,1.4));
    case 'callig': return size*1.4; // upper bound; real width depends on direction (see buildPath)
    default: return size*(0.25+1.5*p);
  }
}
// calligraphy nib held at 45°: thin when moving along the nib, wide across it
function calligRadii(P,size){
  const n=P.length/3, r=new Float32Array(n), nib=-Math.PI/4;
  for(let i=0;i<n;i++){
    const a=Math.max(0,i-2), b=Math.min(n-1,i+2);
    const ang=Math.atan2(P[b*3+1]-P[a*3+1],P[b*3]-P[a*3]);
    r[i]=size/2*(0.18+1.22*Math.abs(Math.sin(ang-nib)));
  }
  return r;
}
function strokeBB(s){
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity,w=0; const P=s.pts;
  for(let i=0;i<P.length;i+=3){ const x=P[i],y=P[i+1]; if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; const ww=widthAt(s.tool,s.size,P[i+2]); if(ww>w)w=ww; }
  const m=w/2+1; return [x0-m,y0-m,x1+m,y1+m];
}
function makeStroke(o){
  const s={id:o.id||uid(), tool:o.tool==='inktext'?'pen':o.tool, color:o.color, size:o.size, pts:o.pts, z:o.z!=null?o.z:newZ()};
  for(const k of STROKE_META) if(o[k]!=null) s[k]=o[k];
  s.bb=strokeBB(s); return s;
}
// optional stroke fields: shape type, fill color + outline, connector ends, audio timestamp
const STROKE_META=['shape','fill','conn','rec'];
const CLOSED_SHAPES=new Set(['rect','ellipse','poly','free']); // 'free' = hand-drawn loop filled with the bucket
const isClosedShape=s=>CLOSED_SHAPES.has(s.shape);
function polyOf(s){ const o=[]; for(let i=0;i<s.pts.length;i+=3) o.push(s.pts[i],s.pts[i+1]); return o; }
// stacking order: every stroke and item has a z; higher z is drawn on top
let zTop=0;
const newZ = () => ++zTop;
let ordCache={s:null,i:null,list:[]};
function ordered(d){
  if(ordCache.s===d.strokes&&ordCache.i===d.items) return ordCache.list;
  const list=d.strokes.concat(d.items).sort((a,b)=>(a.z||0)-(b.z||0));
  ordCache={s:d.strokes,i:d.items,list}; return list;
}
const objBB = o => { if(!o.type) return o.bb; const r=itemRect(o); return [r.x,r.y,r.x+r.w,r.y+r.h]; };
const bbHit = (a,b) => a[0]<=b[2] && a[2]>=b[0] && a[1]<=b[3] && a[3]>=b[1];
function distToSeg(px,py,ax,ay,bx,by){ const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy; let t=l?((px-ax)*dx+(py-ay)*dy)/l:0; t=t<0?0:t>1?1:t; return Math.hypot(px-ax-t*dx,py-ay-t*dy); }
function resample(P,step){
  if(P.length<6) return P.slice();
  const out=[P[0],P[1],P[2]];
  for(let i=3;i<P.length;i+=3){
    const ax=P[i-3],ay=P[i-2],ap=P[i-1],bx=P[i],by=P[i+1],bp=P[i+2];
    const n=Math.floor(Math.hypot(bx-ax,by-ay)/step);
    for(let k=1;k<n;k++){ const t=k/n; out.push(ax+(bx-ax)*t, ay+(by-ay)*t, ap+(bp-ap)*t); }
    out.push(bx,by,bp);
  }
  return out;
}
const rsCache=new WeakMap();
function rs(s){ let r=rsCache.get(s); if(!r){ r=resample(s.pts,2); rsCache.set(s,r); } return r; }
function pointInPoly(x,y,poly){
  let inside=false;
  for(let i=0,j=poly.length-2;i<poly.length;j=i,i+=2){
    const xi=poly[i],yi=poly[i+1],xj=poly[j],yj=poly[j+1];
    if(((yi>y)!==(yj>y)) && (x < (xj-xi)*(y-yi)/(yj-yi)+xi)) inside=!inside;
  }
  return inside;
}
// Variable-width stroke = union of circles at each sample + quads joining them (nonzero fill, consistent winding).
function buildPath(s){
  const P=s.pts, n=P.length/3, path=new Path2D();
  if(!n) return path;
  const CR=s.tool==='callig'?calligRadii(P,s.size):null, rad=(i)=>CR?CR[i]:widthAt(s.tool,s.size,P[i*3+2])/2;
  let px=P[0],py=P[1],pr=rad(0);
  path.moveTo(px+pr,py); path.arc(px,py,pr,0,Math.PI*2);
  for(let i=1;i<n;i++){
    const x=P[i*3],y=P[i*3+1],r=rad(i);
    const dx=x-px,dy=y-py,d=Math.hypot(dx,dy);
    if(d<0.05) continue;
    const nx=-dy/d, ny=dx/d;
    path.moveTo(px+nx*pr,py+ny*pr); path.lineTo(px-nx*pr,py-ny*pr); path.lineTo(x-nx*r,y-ny*r); path.lineTo(x+nx*r,y+ny*r); path.closePath();
    path.moveTo(x+r,y); path.arc(x,y,r,0,Math.PI*2);
    px=x;py=y;pr=r;
  }
  return path;
}
const pathCache=new WeakMap();

/* ================= Shape recognition ================= */
function rdp(pts,eps){
  if(pts.length<3) return pts.slice();
  const keep=new Uint8Array(pts.length); keep[0]=keep[pts.length-1]=1;
  const stack=[[0,pts.length-1]];
  while(stack.length){
    const [a,b]=stack.pop(); let md=0,mi=-1;
    for(let i=a+1;i<b;i++){ const d=distToSeg(pts[i][0],pts[i][1],pts[a][0],pts[a][1],pts[b][0],pts[b][1]); if(d>md){md=d;mi=i;} }
    if(md>eps){ keep[mi]=1; stack.push([a,mi],[mi,b]); }
  }
  return pts.filter((_,i)=>keep[i]);
}
function densify(poly,pr){
  const out=[];
  for(let i=0;i<poly.length-1;i++){
    const [ax,ay]=poly[i],[bx,by]=poly[i+1], n=Math.max(1,Math.ceil(Math.hypot(bx-ax,by-ay)/2));
    for(let k=(i?1:0);k<=n;k++){ const t=k/n; out.push(r2(ax+(bx-ax)*t), r2(ay+(by-ay)*t), pr); }
  }
  return out;
}
function toPts(f){ const P=[]; for(let i=0;i<f.length;i+=3) P.push([f[i],f[i+1]]); return P; }
function polyLen(P){ let L=0; for(let i=1;i<P.length;i++) L+=dist(P[i-1],P[i]); return L; }
function bboxOf(P){ let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity; for(const [x,y] of P){ if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; } return [x0,y0,x1,y1]; }
function avgP(f){ let s=0; for(let i=2;i<f.length;i+=3) s+=f[i]; return r2(s/(f.length/3)); }
function snapAngle(a,b){
  const len=dist(a,b), ang=Math.atan2(b[1]-a[1],b[0]-a[0]), sn=Math.round(ang/(Math.PI/4))*(Math.PI/4);
  return Math.abs(ang-sn)<0.09 ? [a[0]+Math.cos(sn)*len, a[1]+Math.sin(sn)*len] : b;
}
function straightLine(P){
  if(P.length<2) return null;
  const a=P[0], b=P[P.length-1], ab=dist(a,b), L=polyLen(P); if(ab<12) return null;
  let md=0; for(const p of P) md=Math.max(md,distToSeg(p[0],p[1],a[0],a[1],b[0],b[1]));
  return ab>0.85*L && md<Math.max(5,ab*0.08) ? {a,b} : null;
}

/* ---- arrows: straight or curved shaft, head drawn in the same stroke or as a separate "V" ---- */
const arrowMeta=new WeakMap(); // stroke -> {S: clean shaft polyline, heads:{start,end}, hs: head size}
function tangentAt(S,atEnd){ // outward direction at one end of a polyline
  const L=polyLen(S), back=Math.max(4,Math.min(L*0.2,30)); let acc=0;
  if(atEnd){ const E=S[S.length-1]; for(let i=S.length-1;i>0;i--){ acc+=dist(S[i],S[i-1]); if(acc>=back) return Math.atan2(E[1]-S[i-1][1],E[0]-S[i-1][0]); } return Math.atan2(E[1]-S[0][1],E[0]-S[0][0]); }
  const E=S[0]; for(let i=0;i<S.length-1;i++){ acc+=dist(S[i],S[i+1]); if(acc>=back) return Math.atan2(E[1]-S[i+1][1],E[0]-S[i+1][0]); } return Math.atan2(E[1]-S[S.length-1][1],E[0]-S[S.length-1][0]);
}
function smoothPoly(S,k){ return S.map((p,i)=>{ if(i===0||i===S.length-1) return p; let x=0,y=0,n=0; for(let j=Math.max(0,i-k);j<=Math.min(S.length-1,i+k);j++){ x+=S[j][0]; y+=S[j][1]; n++; } return [x/n,y/n]; }); }
function arrowShaft(P){ const ln=straightLine(P); return ln?[ln.a,snapAngle(ln.a,ln.b)]:smoothPoly(uniform(P,clamp(Math.round(polyLen(P)/5),12,120)),2); }
function buildArrow(S,pr,size,heads,hs){
  const L=polyLen(S), hl=clamp(hs||L*0.2,8+size*1.5,Math.max(10,L*0.45)), sp=0.48;
  const barbs=(tip,dir)=>[[tip[0]-Math.cos(dir-sp)*hl,tip[1]-Math.sin(dir-sp)*hl],[tip[0]-Math.cos(dir+sp)*hl,tip[1]-Math.sin(dir+sp)*hl]];
  let poly=[];
  if(heads.start){ const [a,b]=barbs(S[0],tangentAt(S,false)); poly.push(a,S[0],b); }
  poly=poly.concat(S);
  if(heads.end){ const E=S[S.length-1], [a,b]=barbs(E,tangentAt(S,true)); poly.push(a,E,b); }
  return densify(poly,pr);
}
function cornerScan(U,w){
  const t=new Float32Array(U.length);
  for(let i=w;i<U.length-w;i++){ const a1=Math.atan2(U[i][1]-U[i-w][1],U[i][0]-U[i-w][0]), a2=Math.atan2(U[i+w][1]-U[i][1],U[i+w][0]-U[i][0]); let d=Math.abs(a2-a1); if(d>Math.PI) d=2*Math.PI-d; t[i]=d; }
  return t;
}
// one-stroke arrow: smooth shaft, sharp turn at the tip, then a short head that goes back along the shaft
function detectArrow1(P){
  const L=polyLen(P); if(L<30) return null;
  const U0=uniform(P,clamp(Math.round(L/2.5),40,260));
  for(const U of [U0,U0.slice().reverse()]){ // reversed = head drawn first
    const step=L/(U.length-1), w=Math.max(2,Math.round(Math.min(8,L*0.02)/step)), T=cornerScan(U,w);
    let k=-1; for(let i=Math.floor(U.length*0.38);i<U.length-w;i++) if(T[i]>1.75&&T[i]>=T[i-1]&&T[i]>=T[i+1]){ k=i; break; }
    if(k<0) continue;
    const tip=U[k], shaft=U.slice(0,k+1), rest=U.slice(k+1), sl=k*step, rl=L-sl;
    if(rl<sl*0.08||rl>sl*1.6) continue;
    let far=0; for(const p of rest) far=Math.max(far,dist(p,tip));
    if(far<Math.max(9,sl*0.035)||far>sl*0.6) continue;
    let mt=0; for(let i=w+2;i<k-w-1;i++) mt=Math.max(mt,T[i]); if(mt>1.3) continue; // shaft has no sharp corners
    const dir=tangentAt(shaft,true), bx=-Math.cos(dir), by=-Math.sin(dir);
    let ok=true, best=-1;
    for(const p of rest){ const d=dist(p,tip); if(d<far*0.45) continue; const c=((p[0]-tip[0])*bx+(p[1]-tip[1])*by)/d; if(c<-0.15){ ok=false; break; } best=Math.max(best,c); }
    if(!ok||best<0.55) continue;
    // a head on one side only must be clearly drawn (otherwise it's just the pen flicking at the end of a line)
    let pos=0,neg=0; for(const p of rest){ const side=(p[0]-tip[0])*-by+(p[1]-tip[1])*bx; if(side>far*0.25) pos++; else if(side<-far*0.25) neg++; }
    if((!pos||!neg)&&far<Math.max(16,sl*0.08)) continue;
    return {shaft,hs:far};
  }
  return null;
}
function caret(P){ // a "V" / ">" stroke: two roughly straight arms meeting at an apex
  if(P.length<4) return null;
  const A=P[0], B=P[P.length-1]; let k=-1, md=0;
  for(let i=1;i<P.length-1;i++){ const d=distToSeg(P[i][0],P[i][1],A[0],A[1],B[0],B[1]); if(d>md){ md=d; k=i; } }
  if(k<0) return null; const X=P[k], l1=dist(X,A), l2=dist(X,B);
  if(Math.min(l1,l2)<5||Math.max(l1,l2)>3*Math.min(l1,l2)) return null;
  for(const [arm,a,b] of [[P.slice(0,k+1),A,X],[P.slice(k),X,B]]){ let m=0; for(const p of arm) m=Math.max(m,distToSeg(p[0],p[1],a[0],a[1],b[0],b[1])); if(m>0.22*dist(a,b)+1.5) return null; }
  const u1=[(A[0]-X[0])/l1,(A[1]-X[1])/l1], u2=[(B[0]-X[0])/l2,(B[1]-X[1])/l2];
  const ang=Math.acos(clamp(u1[0]*u2[0]+u1[1]*u2[1],-1,1)); if(ang<0.25||ang>2.3) return null;
  const bx=u1[0]+u2[0], by=u1[1]+u2[1], bl=Math.hypot(bx,by)||1;
  return {apex:X,bis:[bx/bl,by/bl],size:Math.max(l1,l2)};
}
// does stroke vP look like an arrow head for the shaft polyline S? (a "V" at an end, or a single barb)
function matchArrowHead(S,vP,allowSingle){
  const L=polyLen(S); if(L<18||dist(S[0],S[S.length-1])<L*0.25) return null;
  const v=caret(vP), bl=v||!allowSingle?null:straightLine(vP);
  if(!v&&!bl) return null;
  const size=v?v.size:dist(bl.a,bl.b); if(size>L*(v?0.75:0.4)) return null;
  for(const atEnd of [true,false]){
    const E=atEnd?S[S.length-1]:S[0], dir=tangentAt(S,atEnd), back=[-Math.cos(dir),-Math.sin(dir)];
    const tol=Math.max(22,size*0.9,L*0.1);
    if(v){
      if(dist(v.apex,E)>tol||v.bis[0]*back[0]+v.bis[1]*back[1]<0.45) continue; // must open backwards along the shaft
      return {atEnd,size,apex:v.apex};
    }
    const [near,far]=dist(bl.a,E)<dist(bl.b,E)?[bl.a,bl.b]:[bl.b,bl.a];
    if(dist(near,E)>tol) continue;
    const c=((far[0]-near[0])*back[0]+(far[1]-near[1])*back[1])/size;
    if(c>0.6&&c<0.99) return {atEnd,size,apex:near,single:true};
  }
  return null;
}
function fitEllipse(P){
  // PCA-based (handles rotated ellipses); P resampled uniformly by arc length
  let cx=0,cy=0; for(const [x,y] of P){ cx+=x; cy+=y; } cx/=P.length; cy/=P.length;
  let sxx=0,syy=0,sxy=0; for(const [x,y] of P){ const dx=x-cx,dy=y-cy; sxx+=dx*dx; syy+=dy*dy; sxy+=dx*dy; }
  let th=0.5*Math.atan2(2*sxy,sxx-syy);
  const snapT=Math.round(th/(Math.PI/2))*(Math.PI/2); if(Math.abs(th-snapT)<0.2) th=snapT;
  const c=Math.cos(th), s=Math.sin(th);
  let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
  for(const [x,y] of P){ const u=(x-cx)*c+(y-cy)*s, v=-(x-cx)*s+(y-cy)*c; u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v); }
  let rx=(u1-u0)/2, ry=(v1-v0)/2; const mu=(u0+u1)/2, mv=(v0+v1)/2;
  const ex=cx+mu*c-mv*s, ey=cy+mu*s+mv*c;
  if(rx<2||ry<2) return null;
  let err=0; for(const [x,y] of P){ const u=(x-ex)*c+(y-ey)*s, v=-(x-ex)*s+(y-ey)*c; err+=Math.abs(Math.hypot(u/rx,v/ry)-1); }
  err=err/P.length*(rx+ry)/2;
  if(Math.abs(rx-ry)/Math.max(rx,ry)<0.2) rx=ry=(rx+ry)/2;
  return {cx:ex,cy:ey,rx,ry,th,err};
}
function ellipsePts(e,pr){
  const out=[], steps=Math.max(48,Math.round((e.rx+e.ry)*1.2)), c=Math.cos(e.th), s=Math.sin(e.th);
  for(let k=0;k<=steps;k++){ const t=-Math.PI/2+2*Math.PI*k/steps, u=e.rx*Math.cos(t), v=e.ry*Math.sin(t); out.push(r2(e.cx+u*c-v*s), r2(e.cy+u*s+v*c), pr); }
  return out;
}
function uniform(P,n=72){
  const L=polyLen(P); if(!L) return P; const step=L/n, out=[P[0]]; let acc=0;
  for(let i=1;i<P.length;i++){
    let a=P[i-1]; const b=P[i]; let d=dist(a,b);
    while(acc+d>=step){ const t=(step-acc)/d; a=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]; out.push(a); d=dist(a,b); acc=0; }
    acc+=d;
  }
  return out;
}
function recognizeShape(f,size,linesOnly){
  const P=toPts(f), n=P.length; if(n<5) return null;
  const pr=avgP(f), L=polyLen(P), [x0,y0,x1,y1]=bboxOf(P), w=x1-x0, h=y1-y0, diag=Math.hypot(w,h);
  if(diag<14) return null;
  if(!linesOnly){
    const ar=detectArrow1(P);
    if(ar){ const S=arrowShaft(ar.shaft), heads={end:true}; return {type:'arrow', pts:buildArrow(S,pr,size,heads,ar.hs), meta:{S,heads,hs:ar.hs}}; }
  }
  const line=straightLine(P);
  if(line){ const S=[line.a,snapAngle(line.a,line.b)]; return {type:'line', pts:densify(S,pr), meta:{S,heads:{},hs:0}}; }
  if(linesOnly) return null;
  const a=P[0], ab=dist(a,P[n-1]);
  // closed shapes
  const U=uniform(P);
  let turn=0; for(let i=2;i<U.length;i++){ const a1=Math.atan2(U[i-1][1]-U[i-2][1],U[i-1][0]-U[i-2][0]), a2=Math.atan2(U[i][1]-U[i-1][1],U[i][0]-U[i-1][0]); let d=a2-a1; while(d>Math.PI)d-=2*Math.PI; while(d<-Math.PI)d+=2*Math.PI; turn+=d; }
  const closed = ab<Math.max(30,diag*0.3) || Math.abs(turn)>5.0;
  if(!closed) return null;
  let V=rdp(P,diag*0.06); if(dist(V[0],V[V.length-1])<diag*0.2) V=V.slice(0,-1);
  let changed=true;
  while(changed && V.length>2){
    changed=false;
    for(let i=0;i<V.length;i++){
      const p=V[(i-1+V.length)%V.length],c=V[i],q=V[(i+1)%V.length];
      const a1=Math.atan2(c[1]-p[1],c[0]-p[0]), a2=Math.atan2(q[1]-c[1],q[0]-c[0]);
      let t=Math.abs(a2-a1); if(t>Math.PI) t=2*Math.PI-t;
      if(t<0.5 || dist(c,p)<diag*0.12){ V.splice(i,1); changed=true; break; }
    }
  }
  const E=fitEllipse(U);
  const ee=E?E.err:Infinity;
  let pe=Infinity;
  if(V.length>=3&&V.length<=6){ pe=0; for(const [x,y] of U){ let m=Infinity; for(let i=0;i<V.length;i++){ const u=V[i],v=V[(i+1)%V.length]; m=Math.min(m,distToSeg(x,y,u[0],u[1],v[0],v[1])); } pe+=m; } pe/=U.length; }
  const polyOK = V.length<=4 ? pe<diag*0.07 : pe<diag*0.04;
  if(polyOK && pe<ee*(V.length<=4?1:0.7)){
    if(V.length===4){
      let axis=true;
      for(let i=0;i<4;i++){ const u=V[i],v=V[(i+1)%4]; const ang=Math.abs(Math.atan2(v[1]-u[1],v[0]-u[0]))%(Math.PI/2); if(Math.min(ang,Math.PI/2-ang)>0.22) axis=false; }
      if(axis){ let X1=x1,Y1=y1; if(Math.abs(w-h)/Math.max(w,h)<0.1){ const s=(w+h)/2; X1=x0+s; Y1=y0+s; }
        return {type:'rect', pts:densify([[x0,y0],[X1,y0],[X1,Y1],[x0,Y1],[x0,y0]],pr)}; }
    }
    return {type:'poly', pts:densify([...V,V[0]],pr)};
  }
  if(E&&ee<diag*0.11) return {type:'ellipse', pts:ellipsePts(E,pr)};
  return null;
}
// zig-zag scribble over something = delete it
function isScratch(f){
  const P=toPts(f); if(P.length<10) return false;
  const [x0,y0,x1,y1]=bboxOf(P), w=x1-x0, h=y1-y0; const L=polyLen(P);
  if(L<3*Math.max(w,h)) return false;
  const V=rdp(P,Math.max(w,h)*0.08); if(V.length<6) return false;
  let sharp=0; for(let i=1;i<V.length-1;i++){ const a1=Math.atan2(V[i][1]-V[i-1][1],V[i][0]-V[i-1][0]), a2=Math.atan2(V[i+1][1]-V[i][1],V[i+1][0]-V[i][0]); let t=Math.abs(a2-a1); if(t>Math.PI) t=2*Math.PI-t; if(t>2.3) sharp++; }
  return sharp>=4;
}

/* ================= Drawing ================= */
const patCache=new WeakMap();
function pencilPat(c,color,scale){
  let m=patCache.get(c); if(!m){ m=new Map(); patCache.set(c,m); }
  let pat=m.get(color);
  if(!pat){
    const cv=document.createElement('canvas'); cv.width=cv.height=64; const g=cv.getContext('2d');
    const img=g.createImageData(64,64), [r,gg,b]=hexRgb(color);
    for(let i=0;i<img.data.length;i+=4){ img.data[i]=r; img.data[i+1]=gg; img.data[i+2]=b; img.data[i+3]=Math.random()<0.2?40+Math.random()*80:150+Math.random()*105; }
    g.putImageData(img,0,0); pat=c.createPattern(cv,'repeat'); m.set(color,pat);
  }
  pat.setTransform(new DOMMatrix([1/scale,0,0,1/scale,0,0]));
  return pat;
}
function drawStroke(c,s,P,scale,live){
  let path = live ? buildPath(s) : pathCache.get(s);
  if(!path){ path=buildPath(s); pathCache.set(s,path); }
  if(s.fill&&isClosedShape(s)){ // filled shape: the inside first, the outline on top
    const P2=s.pts; c.beginPath(); c.moveTo(P2[0],P2[1]); for(let i=3;i<P2.length;i+=3) c.lineTo(P2[i],P2[i+1]); c.closePath();
    c.save(); c.globalAlpha=0.9; c.fillStyle=s.fill; c.fill(); c.restore();
  }
  if(s.tool==='highlighter'){
    c.save(); c.globalAlpha=P.dark?0.5:0.42; if(!P.dark) c.globalCompositeOperation='multiply'; c.fillStyle=s.color; c.fill(path); c.restore();
  } else if(s.tool==='pencil'){
    c.save(); c.globalAlpha=0.92; c.fillStyle=pencilPat(c,s.color,scale||1); c.fill(path); c.restore();
  } else { c.fillStyle=s.color; c.fill(path); }
}
const imgCache=new Map();
function getImg(src){
  let im=imgCache.get(src);
  if(!im){ im=new Image(); im.onload=()=>invalidate(); im.src=src; imgCache.set(src,im); }
  return im;
}
function loadImagesOf(d){ return Promise.all(d.items.filter(i=>i.type==='image').map(i=>{ const im=getImg(i.src); return im.complete?null:new Promise(r=>{ im.addEventListener('load',r,{once:true}); im.addEventListener('error',r,{once:true}); }); })); }
const measureCtx=document.createElement('canvas').getContext('2d');
function layoutText(it){
  measureCtx.font=`${it.size}px ${fontOf(it)}`; const lines=[];
  for(const para of it.text.split('\n')){
    let line='';
    for(const word of para.split(/(\s+)/)){
      const t=line+word;
      if(measureCtx.measureText(t).width>it.w && line.trim()){ lines.push(line.trimEnd()); line=word.trimStart(); } else line=t;
    }
    lines.push(line);
  }
  return lines;
}
const textH = it => it.rich ? richLayout(it).h : Math.max(1,layoutText(it).length)*it.size*1.3;

/* Rich text: a text item with rich:true reads a light markup, one paragraph per line:
   "# título", "- item", "1. item", "[ ] tarefa" / "[x] feita", **negrito**, *itálico* */
function inlineRuns(text){
  const runs=[], re=/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/g; let last=0, m;
  while((m=re.exec(text))){ if(m.index>last) runs.push({t:text.slice(last,m.index)}); const b=m[0].startsWith('**'); runs.push({t:m[0].slice(b?2:1,b?-2:-1),b,i:!b}); last=m.index+m[0].length; }
  if(last<text.length) runs.push({t:text.slice(last)});
  return runs;
}
function richLayout(it){
  const fam=fontOf(it), font=(sz,b,i)=>`${i?'italic ':''}${b?'700 ':''}${sz}px ${fam}`, lines=[]; let y=0;
  it.text.split('\n').forEach((raw,para)=>{
    let kind='p', body=raw, mark=null, sz=it.size, bold=!!it.bold, m;
    if((m=/^#\s+(.*)$/.exec(raw))){ kind='h'; body=m[1]; sz=it.size*1.35; bold=true; }
    else if((m=/^\[([ xX])\]\s?(.*)$/.exec(raw))){ kind='check'; mark=m[1]!==' '; body=m[2]; }
    else if((m=/^[-•]\s+(.*)$/.exec(raw))){ kind='bullet'; body=m[1]; }
    else if((m=/^(\d+)[.)]\s+(.*)$/.exec(raw))){ kind='num'; mark=m[1]; body=m[2]; }
    const indent=kind==='p'||kind==='h'?0:sz*1.4, maxW=Math.max(20,it.w-indent);
    const words=[]; for(const r of inlineRuns(body)) for(const w of r.t.split(/(\s+)/)) if(w) words.push({t:w,b:r.b||bold,i:r.i});
    let cur=[], curW=0, first=true;
    const flush=()=>{ lines.push({y,sz,indent,kind,first,mark,para,runs:cur}); y+=sz*1.3; cur=[]; curW=0; first=false; };
    for(const w of words){
      measureCtx.font=font(sz,w.b,w.i); const ww=measureCtx.measureText(w.t).width;
      if(curW+ww>maxW&&cur.some(x=>x.t.trim())&&w.t.trim()) flush();
      if(!cur.length&&!w.t.trim()) continue;
      cur.push({...w,w:ww}); curW+=ww;
    }
    flush();
  });
  return {lines,h:Math.max(y,it.size*1.3),font};
}
function drawRich(c,it){
  const L=richLayout(it); c.textBaseline='top';
  for(const ln of L.lines){
    const y=it.y+ln.y+ln.sz*0.12, done=ln.kind==='check'&&ln.mark;
    c.fillStyle=it.color; c.strokeStyle=it.color; c.globalAlpha=done?0.55:1;
    if(ln.first&&ln.kind==='bullet'){ c.beginPath(); c.arc(it.x+ln.sz*0.55,y+ln.sz*0.5,ln.sz*0.14,0,Math.PI*2); c.fill(); }
    else if(ln.first&&ln.kind==='num'){ c.font=L.font(ln.sz,false,false); c.fillText(ln.mark+'.',it.x,y); }
    else if(ln.first&&ln.kind==='check'){
      const s=ln.sz*0.78, bx=it.x+ln.sz*0.05, by=y+ln.sz*0.1; c.globalAlpha=1; c.lineWidth=Math.max(1,ln.sz*0.08);
      c.beginPath(); c.roundRect(bx,by,s,s,s*0.2); c.stroke();
      if(ln.mark){ c.beginPath(); c.moveTo(bx+s*0.2,by+s*0.52); c.lineTo(bx+s*0.42,by+s*0.76); c.lineTo(bx+s*0.82,by+s*0.24); c.stroke(); }
      c.globalAlpha=done?0.55:1;
    }
    let x=it.x+ln.indent;
    for(const r of ln.runs){ c.font=L.font(ln.sz,r.b,r.i); c.fillText(r.t,x,y); x+=r.w; }
    if(done&&ln.runs.length){ c.lineWidth=Math.max(1,ln.sz*0.06); c.beginPath(); c.moveTo(it.x+ln.indent,y+ln.sz*0.55); c.lineTo(x,y+ln.sz*0.55); c.stroke(); }
    c.globalAlpha=1;
  }
}
// which checklist paragraph (if any) is under a point of a rich text item
function richCheckAt(it,x,y){
  if(!it.rich) return -1;
  for(const ln of richLayout(it).lines) if(ln.first&&ln.kind==='check'){
    const top=it.y+ln.y; if(y>=top&&y<=top+ln.sz*1.3&&x>=it.x-4&&x<=it.x+ln.sz*1.2) return ln.para;
  }
  return -1;
}
const itemRect = it => itemRects[it.type] ? itemRects[it.type](it) : ({x:it.x, y:it.y, w:it.w, h: it.type==='text' ? (it.h||it.size*1.3) : it.h});
function fitTextWidth(it){ measureCtx.font=`${it.size}px ${fontOf(it)}`; it.w=Math.max(...it.text.split('\n').map(l=>measureCtx.measureText(l).width))+it.size*0.4; it.h=textH(it); return it; }
function drawItem(c,it){
  if(it.type==='image'){
    const im=getImg(it.src);
    if(im.complete && im.naturalWidth) c.drawImage(im,it.x,it.y,it.w,it.h);
    else { c.fillStyle='rgba(128,128,128,.15)'; c.fillRect(it.x,it.y,it.w,it.h); }
  } else if(it.type==='text'){
    if(it.rich){ drawRich(c,it); return; }
    c.fillStyle=it.color; c.font=`${it.size}px ${fontOf(it)}`; c.textBaseline='top';
    const center=it.align==='center'; c.textAlign=center?'center':'left';
    layoutText(it).forEach((l,k)=>c.fillText(l,center?it.x+it.w/2:it.x,it.y+k*it.size*1.3+it.size*0.12));
    c.textAlign='left';
  } else if(itemRenderers[it.type]) itemRenderers[it.type](c,it);
}
function drawContent(c,d,o={}){
  const P=o.paper||paper(), sel=o.sel, M=sel&&sel.m, cull=o.cull;
  const tf=(fn)=>{ c.save(); c.translate(M.ax+M.dx,M.ay+M.dy); c.scale(M.sx,M.sy); c.translate(-M.ax,-M.ay); fn(); c.restore(); };
  for(const ob of ordered(d)){ // items have a .type, strokes don't
    const isItem=!!ob.type; if(isItem&&ob.id===o.hide) continue;
    if(M&&(isItem?sel.itemIds:sel.ids).has(ob.id)){ tf(()=>isItem?drawItem(c,ob):drawStroke(c,ob,P,o.scale*Math.sqrt(M.sx*M.sy))); continue; }
    if(cull&&!bbHit(objBB(ob),cull)) continue;
    const al=!isItem&&strokeAlpha?strokeAlpha(ob):null; // audio replay fades ink not written yet
    if(al!=null){ c.save(); c.globalAlpha*=al; }
    if(isItem) drawItem(c,ob); else drawStroke(c,ob,P,o.scale);
    if(al!=null) c.restore();
  }
}
function contentBB(d){
  let b=[Infinity,Infinity,-Infinity,-Infinity];
  for(const s of d.strokes) b=[Math.min(b[0],s.bb[0]),Math.min(b[1],s.bb[1]),Math.max(b[2],s.bb[2]),Math.max(b[3],s.bb[3])];
  for(const it of d.items){ const r=itemRect(it); b=[Math.min(b[0],r.x),Math.min(b[1],r.y),Math.max(b[2],r.x+r.w),Math.max(b[3],r.y+r.h)]; }
  return b[0]===Infinity?null:b;
}
function renderToCanvas(d,P,bb,scale){
  const cv=document.createElement('canvas'); cv.width=Math.max(1,Math.round((bb[2]-bb[0])*scale)); cv.height=Math.max(1,Math.round((bb[3]-bb[1])*scale));
  const c=cv.getContext('2d'); c.fillStyle=P.bg; c.fillRect(0,0,cv.width,cv.height);
  c.setTransform(scale,0,0,scale,-bb[0]*scale,-bb[1]*scale); drawContent(c,d,{scale,paper:P}); return cv;
}
async function makeThumb(d,P){
  await loadImagesOf(d);
  const W=480,H=300, cv=document.createElement('canvas'); cv.width=W; cv.height=H; const c=cv.getContext('2d');
  c.fillStyle=P.bg; c.fillRect(0,0,W,H);
  const bb=contentBB(d);
  if(bb){ const m=30, bw=bb[2]-bb[0]+2*m, bh=bb[3]-bb[1]+2*m, s=Math.min(W/bw,H/bh,1.2);
    c.setTransform(s,0,0,s,(W-bw*s)/2-(bb[0]-m)*s,(H-bh*s)/2-(bb[1]-m)*s); drawContent(c,d,{scale:s,paper:P}); }
  return cv.toDataURL('image/jpeg',0.82);
}

/* ================= Editor state ================= */
let boards=[], board=null, doc=null;
const view={x:0,y:0,zoom:1};
let cw=0,ch=0,dpr=1, stageRect={left:0,top:0};
let sel=null;          // {ids:Set, itemIds:Set, bb:[...], m:{s,dx,dy,ax,ay}}
let action=null;
let editing=null;      // {item, isNew}
let hover=null;
let laser=[];
let clip=null;
let lastPen=-1e9, spaceHeld=false;
const born=new WeakMap();   // stroke -> creation time (for two-stroke arrows)
let lastSnapped=null;
const pending={ids:new Set(),t:0,busy:false,bb:null}; // ink waiting to become text
const history={undo:[],redo:[]};
const stage=$('#stage'), mainCv=$('#main'), ovCv=$('#overlay'), ta=$('#textEditor');
const mctx=mainCv.getContext('2d');
const octx=ovCv.getContext('2d',{desynchronized:true});

/* ================= View / render ================= */
let needMain=false, needOv=false, rafId=0;
function invalidate(){ needMain=needOv=true; schedule(); }
function invalidateOverlay(){ needOv=true; schedule(); }
function schedule(){ if(!rafId) rafId=requestAnimationFrame(frame); }
function frame(){ rafId=0; if(!board) return; if(needMain){ needMain=false; render(); } if(needOv){ needOv=false; renderOverlay(); } }

function resize(){
  const r=stage.getBoundingClientRect(); stageRect=r; dpr=window.devicePixelRatio||1;
  cw=r.width; ch=r.height;
  for(const cv of [mainCv,ovCv]){ cv.width=Math.round(cw*dpr); cv.height=Math.round(ch*dpr); cv.style.width=cw+'px'; cv.style.height=ch+'px'; }
  if(board) invalidate();
}
new ResizeObserver(resize).observe(stage);

function zoomAt(sx,sy,nz){
  nz=clamp(nz,MINZ,MAXZ);
  const wx=sx/view.zoom+view.x, wy=sy/view.zoom+view.y;
  view.zoom=nz; view.x=wx-sx/nz; view.y=wy-sy/nz; invalidate(); updateZoomLbl();
}
function fitContent(){
  const bb=contentBB(doc);
  if(!bb){ view.zoom=1; view.x=-cw/2; view.y=-ch/2; invalidate(); updateZoomLbl(); return; }
  const m=60, top=70, bw=bb[2]-bb[0]+2*m, bh=bb[3]-bb[1]+2*m, z=clamp(Math.min(cw/bw,(ch-top)/bh),MINZ,2);
  view.zoom=z; view.x=bb[0]-m-(cw/z-bw)/2; view.y=bb[1]-m-((ch-top)/z-bh)/2-top/z; invalidate(); updateZoomLbl();
}
function updateZoomLbl(){ $('#zoomLbl').textContent=Math.round(view.zoom*100)+'%'; }

function drawBackground(c){
  const P=paper(); c.setTransform(1,0,0,1,0,0); c.fillStyle=P.bg; c.fillRect(0,0,mainCv.width,mainCv.height);
  const bg=board.bg||'dots'; if(bg==='blank') return;
  let sp=32; while(sp*view.zoom<16) sp*=4; while(sp*view.zoom>160) sp/=4;
  const s=sp*view.zoom*dpr;
  const ox=((-view.x*view.zoom*dpr)%s+s)%s, oy=((-view.y*view.zoom*dpr)%s+s)%s;
  const W=mainCv.width, H=mainCv.height;
  if(bg==='dots'){
    c.fillStyle=P.dot; const r=Math.max(1,1.3*dpr);
    for(let y=oy;y<H;y+=s) for(let x=ox;x<W;x+=s) c.fillRect(x-r,y-r,2*r,2*r);
  } else {
    c.strokeStyle=P.line; c.lineWidth=Math.max(1,dpr); c.beginPath();
    for(let y=oy;y<H;y+=s){ c.moveTo(0,Math.round(y)+.5); c.lineTo(W,Math.round(y)+.5); }
    if(bg==='grid') for(let x=ox;x<W;x+=s){ c.moveTo(Math.round(x)+.5,0); c.lineTo(Math.round(x)+.5,H); }
    c.stroke();
  }
}
function render(){
  const c=mctx; drawBackground(c);
  const z=view.zoom*dpr;
  c.setTransform(z,0,0,z,-view.x*z,-view.y*z);
  const cull=[view.x, view.y, view.x+cw/view.zoom, view.y+ch/view.zoom];
  drawContent(c,doc,{scale:z,cull,sel,hide:editing?editing.item.id:null});
  emit('render',c,z);
  if(editing) positionEditor();
}
function selScreenBB(){
  const m=sel.m, b=sel.bb;
  const tx=x=>m.ax+(x-m.ax)*m.sx+m.dx, ty=y=>m.ay+(y-m.ay)*m.sy+m.dy;
  return [(tx(b[0])-view.x)*view.zoom,(ty(b[1])-view.y)*view.zoom,(tx(b[2])-view.x)*view.zoom,(ty(b[3])-view.y)*view.zoom];
}
function renderOverlay(){
  const c=octx; c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,ovCv.width,ovCv.height);
  const z=view.zoom*dpr, accent=getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()||'#2563eb';
  const worldT=()=>c.setTransform(z,0,0,z,-view.x*z,-view.y*z);
  if(pending.ids.size){ // ink waiting to be converted to text
    const bb=pendingBB();
    if(bb){ c.setTransform(dpr,0,0,dpr,0,0); const x0=(bb[0]-view.x)*view.zoom-8, y0=(bb[1]-view.y)*view.zoom-8, x1=(bb[2]-view.x)*view.zoom+8, y1=(bb[3]-view.y)*view.zoom+8;
      c.fillStyle='rgba(37,99,235,.08)'; c.beginPath(); c.roundRect(x0,y0,x1-x0,y1-y0,10); c.fill(); }
  }
  if(action&&action.type==='draw'&&action.live.pts.length){ worldT(); drawStroke(c,action.live,paper(),z,true); }
  if(action&&action.type==='lasso'&&action.pts.length>2){
    worldT(); c.beginPath(); const p=action.pts; c.moveTo(p[0],p[1]); for(let i=2;i<p.length;i+=2) c.lineTo(p[i],p[i+1]);
    c.fillStyle='rgba(37,99,235,.06)'; c.fill(); c.setLineDash([6/view.zoom,5/view.zoom]); c.lineWidth=1.6/view.zoom; c.strokeStyle=accent; c.stroke(); c.setLineDash([]);
  }
  const bar=$('#selBar');
  if(sel){
    const [x0,y0,x1,y1]=selScreenBB();
    c.setTransform(dpr,0,0,dpr,0,0); c.setLineDash([5,4]); c.lineWidth=1.4; c.strokeStyle=accent; c.strokeRect(x0-6,y0-6,x1-x0+12,y1-y0+12); c.setLineDash([]);
    if(!sel.locked){
      c.fillStyle='#fff'; c.lineWidth=2;
      c.beginPath(); c.arc(x1+6,y1+6,8,0,Math.PI*2); c.fill(); c.stroke();
      c.beginPath(); c.roundRect(x1+2,(y0+y1)/2-9,8,18,4); c.fill(); c.stroke();
      c.beginPath(); c.roundRect((x0+x1)/2-9,y1+2,18,8,4); c.fill(); c.stroke();
    }
    if(!action||(action.type!=='msel'&&action.type!=='ssel')){
      bar.hidden=false;
      const single=selSingleText();
      bar.querySelector('[data-act=edit]').hidden=!single;
      bar.querySelector('[data-act=alts]').hidden=!(single&&single.alts&&single.alts.length>1);
      bar.querySelector('[data-act=totext]').hidden=!sel.ids.size;
      bar.querySelector('[data-act=color]').hidden=!selHasColorables();
      emit('selbar',bar);
      const bw=bar.offsetWidth, bh=bar.offsetHeight;
      let bx=clamp((x0+x1)/2-bw/2,8,cw-bw-8), by=y0-bh-16; if(by<70) by=Math.min(ch-bh-8,y1+22);
      bar.style.left=bx+'px'; bar.style.top=by+'px';
    } else bar.hidden=true;
  } else bar.hidden=true;
  if(laser.length){
    const t=now(); laser=laser.filter(p=>t-p.t<1100||(action&&action.type==='laser'&&p.live));
    worldT(); c.lineCap='round'; c.lineJoin='round';
    for(let pass=0;pass<2;pass++){
      for(let i=1;i<laser.length;i++){
        const a=laser[i-1],b=laser[i]; if(b.brk) continue;
        const age=t-b.t, al=age<600?1:Math.max(0,1-(age-600)/500);
        c.globalAlpha=al*(pass?1:0.35); c.strokeStyle=pass?'#fff5f5':'#ff2d2d'; c.lineWidth=(pass?2.2:9)/view.zoom;
        c.beginPath(); c.moveTo(a.x,a.y); c.lineTo(b.x,b.y); c.stroke();
      }
    }
    c.globalAlpha=1; if(laser.length) invalidateOverlay();
  }
  if(hover&&(effectiveTool()==='eraser'||(action&&action.type==='erase'))){
    c.setTransform(dpr,0,0,dpr,0,0); c.beginPath(); c.arc(hover.sx,hover.sy,tc('eraser').size/2,0,Math.PI*2);
    c.lineWidth=1.5; c.strokeStyle='rgba(0,0,0,.55)'; c.stroke(); c.lineWidth=1; c.strokeStyle='rgba(255,255,255,.9)'; c.stroke();
  }
  if(hover&&hover.pen&&!action&&!radial&&isInk(settings.tool)){ // preview of the stroke size/color under the hovering pen
    const t=settings.tool, w=t==='pen'?widthAt(penType().stroke,penSize(),0.5):t==='highlighter'?tc('highlighter').size:tc('inktext').size;
    c.setTransform(dpr,0,0,dpr,0,0); c.beginPath(); c.arc(hover.sx,hover.sy,Math.max(1.5,w/2*view.zoom),0,Math.PI*2);
    c.globalAlpha=t==='highlighter'?0.45:0.6; c.fillStyle=familyColor(colorFamily()); c.fill(); c.globalAlpha=1;
    c.lineWidth=1; c.strokeStyle='rgba(128,128,128,.8)'; c.stroke();
  }
  if(hover&&settings.tool==='laser'&&!(action&&action.type==='laser')){
    c.setTransform(dpr,0,0,dpr,0,0); c.beginPath(); c.arc(hover.sx,hover.sy,4,0,Math.PI*2); c.fillStyle='#ff2d2d'; c.fill();
  }
  const busy=$('#busy');
  if(pending.busy&&pending.bb){ busy.hidden=false; busy.style.left=clamp((pending.bb[0]-view.x)*view.zoom,8,cw-120)+'px'; busy.style.top=clamp((pending.bb[1]-view.y)*view.zoom-34,60,ch-30)+'px'; }
  else busy.hidden=true;
  emit('overlay',c,z);
}
function effectiveTool(){ return action&&action.type==='erase'?'eraser':settings.tool; }

/* ================= History & saving ================= */
function commit(bS,bI){
  if(bS===doc.strokes && bI===doc.items) return;
  emit('precommit'); // modules may adjust doc (e.g. connectors follow the shapes they are attached to)
  history.undo.push({bS,bI,aS:doc.strokes,aI:doc.items});
  if(history.undo.length>300) history.undo.shift();
  history.redo.length=0; changed(); updateUndoBtns();
}
function undo(){ flushPending(true); const op=history.undo.pop(); if(!op) return; doc.strokes=op.bS; doc.items=op.bI; history.redo.push(op); clearSel(); changed(); updateUndoBtns(); toast('Desfeito'); }
function redo(){ const op=history.redo.pop(); if(!op) return; doc.strokes=op.aS; doc.items=op.aI; history.undo.push(op); clearSel(); changed(); updateUndoBtns(); toast('Refeito'); }
function updateUndoBtns(){ $('#btnUndo').disabled=!history.undo.length; $('#btnRedo').disabled=!history.redo.length; }

let saveT=0, saving=false, isDirty=false;
// How content records are read/written; js/lock.js wraps these to encrypt boards with a password.
async function deleteBoardAudio(id){ for(const a of await DB.all('audio')) if(a.board===id) await DB.del('audio',a.id); }
const contentCodec={ async load(b,rec){ return rec||{id:b.id,strokes:[],items:[]}; }, async save(b,c){ return c; } };
function changed(){ isDirty=true; scheduleSave(); invalidate(); emit('change'); }
function scheduleSave(){ clearTimeout(saveT); saveT=setTimeout(flush,800); $('#saveState').textContent='Salvando…'; }
async function flush(){
  clearTimeout(saveT); if(!board||saving||!isDirty) return; saving=true; isDirty=false;
  try{
    await DB.put('content',await contentCodec.save(board,{id:board.id,strokes:doc.strokes,items:doc.items,meta:doc.meta}));
    board.updated=Date.now(); board.thumb=board.lock?null:await makeThumb(doc,paper());
    emit('saved',board,doc);
    await DB.put('boards',board);
    $('#saveState').textContent='Salvo';
  }catch(e){ console.error(e); isDirty=true; $('#saveState').textContent='Erro ao salvar'; toast('Erro ao salvar: '+e.message); }
  saving=false; if(isDirty) scheduleSave();
}
document.addEventListener('visibilitychange',()=>{ if(document.hidden) flush(); });
window.addEventListener('beforeunload',()=>{ commitText(); flush(); });

/* ================= Selection ================= */
function clearSel(){ if(sel){ sel=null; invalidate(); if(settings.tool==='lasso') updateToolbar(); } }
function computeBB(ids,itemIds){
  let b=[Infinity,Infinity,-Infinity,-Infinity];
  const u=(x0,y0,x1,y1)=>{ b=[Math.min(b[0],x0),Math.min(b[1],y0),Math.max(b[2],x1),Math.max(b[3],y1)]; };
  for(const s of doc.strokes) if(ids.has(s.id)) u(...s.bb);
  for(const it of doc.items) if(itemIds.has(it.id)){ const r=itemRect(it); u(r.x,r.y,r.x+r.w,r.y+r.h); }
  return b;
}
function setSel(ids,itemIds){
  ids=new Set(ids); itemIds=new Set(itemIds);
  if(!ids.size&&!itemIds.size){ clearSel(); return; }
  const bb=computeBB(ids,itemIds);
  sel={ids,itemIds,bb,m:{sx:1,sy:1,dx:0,dy:0,ax:bb[0],ay:bb[1]},locked:doc.items.some(i=>itemIds.has(i.id)&&i.locked)}; invalidate(); if(settings.tool==='lasso') updateToolbar();
}
function selSingleText(){ if(!sel||sel.ids.size||sel.itemIds.size!==1) return null; const it=doc.items.find(i=>sel.itemIds.has(i.id)); return it&&(it.type==='text'||it.type==='sticky')?it:null; }
function selHasColorables(){ if(!sel) return false; if(sel.ids.size) return true; return doc.items.some(i=>sel.itemIds.has(i.id)&&i.type==='text'); }
function mapSel(fnStroke,fnItem){
  const bS=doc.strokes, bI=doc.items, ni=new Set(), nt=new Set();
  doc.strokes=bS.map(s=>{ if(!sel.ids.has(s.id)) return s; const n=fnStroke(s); ni.add(n.id); return n; });
  doc.items=bI.map(i=>{ if(!sel.itemIds.has(i.id)) return i; const n=fnItem(i); nt.add(n.id); return n; });
  commit(bS,bI); setSel(ni,nt);
}
function applySelTransform(){
  const m=sel.m; if(m.sx===1&&m.sy===1&&m.dx===0&&m.dy===0) return;
  const tx=x=>r2(m.ax+(x-m.ax)*m.sx+m.dx), ty=y=>r2(m.ay+(y-m.ay)*m.sy+m.dy), k=Math.sqrt(m.sx*m.sy);
  // ids are kept: connectors, the search index and math results refer to them
  mapSel(s=>{ const P=s.pts.slice(); for(let i=0;i<P.length;i+=3){ P[i]=tx(P[i]); P[i+1]=ty(P[i+1]); } return transformStroke({...s,pts:P,size:r2(s.size*(s.shape?1:k))},tx,ty,m); },
    i=>{ const n={...i,x:tx(i.x),y:ty(i.y),w:i.w*m.sx};
      if(i.type==='text'){ if(m.sy!==1) n.size=r2(i.size*m.sy); n.h=textH(n); }
      else if(i.h!=null) n.h=i.h*m.sy;
      if(i.size!=null&&i.type!=='text'&&m.sy!==1) n.size=r2(i.size*m.sy);
      if(itemTransforms[i.type]) itemTransforms[i.type](n,i,m);
      return n; });
  emit('transformed',sel);
}
// shape strokes keep their meta (shape outline, connector ends) in step with the moved points
function transformStroke(s,tx,ty,m){
  const o={...s};
  if(s.conn) o.conn={...s.conn,pa:s.conn.pa&&[tx(s.conn.pa[0]),ty(s.conn.pa[1])],pb:s.conn.pb&&[tx(s.conn.pb[0]),ty(s.conn.pb[1])]};
  return makeStroke(o);
}
function deleteSel(){ if(!sel) return; const bS=doc.strokes,bI=doc.items; doc.strokes=bS.filter(s=>!sel.ids.has(s.id)); doc.items=bI.filter(i=>!sel.itemIds.has(i.id)); commit(bS,bI); clearSel(); }
function copySel(){ if(!sel) return; clip={strokes:doc.strokes.filter(s=>sel.ids.has(s.id)),items:doc.items.filter(i=>sel.itemIds.has(i.id)),n:0}; toast('Copiado'); }
function pasteClip(){
  if(!clip) return; clip.n++; const off=24*clip.n;
  const zmap=new Map(clip.strokes.concat(clip.items).sort((a,b)=>a.z-b.z).map(o=>[o,newZ()])); // pasted copies go on top, keeping their order
  const ns=clip.strokes.map(s=>{ const P=s.pts.slice(); for(let i=0;i<P.length;i+=3){ P[i]+=off; P[i+1]+=off; } return makeStroke({...s,id:uid(),pts:P,z:zmap.get(s)}); });
  const nI=clip.items.map(i=>({...i,id:uid(),x:i.x+off,y:i.y+off,z:zmap.get(i)}));
  const bS=doc.strokes,bI=doc.items; doc.strokes=bS.concat(ns); doc.items=bI.concat(nI); commit(bS,bI);
  setTool('lasso'); setSel(ns.map(s=>s.id),nI.map(i=>i.id));
}
function dupSel(){ if(!sel) return; copySel(); clip.n=0; pasteClip(); toast('Duplicado'); }
function recolorSel(color){ if(!sel) return; mapSel(s=>s.tool==='highlighter'?s:makeStroke({...s,color}), i=>i.type==='text'||i.type==='table'?{...i,color}:i.type==='sticky'?{...i,textColor:color}:i); }
function selectAll(){ setTool('lasso'); setSel(doc.strokes.map(s=>s.id),doc.items.map(i=>i.id)); }
// layer order of the selection: 'front' | 'forward' | 'backward' | 'back'
function orderSel(mode){
  if(!sel) return;
  const list=ordered(doc), isSel=o=>(o.type?sel.itemIds:sel.ids).has(o.id);
  const picked=list.filter(isSel), others=list.filter(o=>!isSel(o)); if(!picked.length) return;
  const n=picked.length, overlaps=o=>bbHit(objBB(o),sel.bb);
  let zs;
  if(mode==='front') zs=picked.map(()=>newZ());
  else if(mode==='back'){ const lo=list[0].z; zs=picked.map((_,i)=>lo-n+i); }
  else if(mode==='forward'){
    const top=picked[n-1].z, nxt=others.find(o=>o.z>top&&overlaps(o));
    if(!nxt) zs=picked.map(()=>newZ());
    else { const after=others.find(o=>o.z>nxt.z), hi=after?after.z:nxt.z+1; zs=picked.map((_,i)=>nxt.z+(hi-nxt.z)*(i+1)/(n+1)); }
  } else {
    const bot=picked[0].z, prv=[...others].reverse().find(o=>o.z<bot&&overlaps(o));
    if(!prv){ const lo=list[0].z; zs=picked.map((_,i)=>lo-n+i); }
    else { const before=[...others].reverse().find(o=>o.z<prv.z), lo=before?before.z:prv.z-1; zs=picked.map((_,i)=>lo+(prv.z-lo)*(i+1)/(n+1)); }
  }
  const zmap=new Map(picked.map((o,i)=>[o.id,zs[i]]));
  mapSel(s=>({...s,z:zmap.get(s.id)}), i=>({...i,z:zmap.get(i.id)}));
  toast({front:'Trazido para a frente',forward:'Avançado uma camada',backward:'Recuado uma camada',back:'Enviado para trás'}[mode]);
}

/* ================= Handwriting → text ================= */
const unionBB=strokes=>strokes.reduce((b,s)=>[Math.min(b[0],s.bb[0]),Math.min(b[1],s.bb[1]),Math.max(b[2],s.bb[2]),Math.max(b[3],s.bb[3])],[Infinity,Infinity,-Infinity,-Infinity]);
function pendingBB(){ const st=doc.strokes.filter(s=>pending.ids.has(s.id)); return st.length?unionBB(st):null; }
function schedulePending(){ clearTimeout(pending.t); pending.t=setTimeout(()=>flushPending(),settings.inkDelay); invalidateOverlay(); }
function flushPending(drop){
  clearTimeout(pending.t);
  if(drop){ pending.ids.clear(); invalidateOverlay(); return; }
  if(action&&action.type==='draw'){ schedulePending(); return; }
  if(!pending.ids.size||pending.busy) return;
  const ids=new Set(pending.ids); pending.ids.clear();
  convertToText(ids,false);
}
async function recognize(strokes){
  const bb=unionBB(strokes);
  const body={strokes:strokes.map(s=>{ const o=[]; for(let i=0;i<s.pts.length;i+=3) o.push(Math.round((s.pts[i]-bb[0])*10)/10,Math.round((s.pts[i+1]-bb[1])*10)/10); return o; })};
  const r=await fetch('/recognize',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const d=await r.json().catch(()=>({}));
  if(!r.ok) throw new Error(d.error==='no-recognizer'?'O reconhecedor de escrita do Windows não está disponível':(d.error||'Falha no reconhecimento'));
  const arr=v=>Array.isArray(v)?v:(v==null?[]:[v]);
  return arr(d.words).map(w=>({alts:arr(w.alts).filter(Boolean),x:w.x+bb[0],y:w.y+bb[1],w:w.w,h:w.h})).filter(w=>w.alts.length);
}
// The Windows recognizer can't read drawn arrows, so they are found geometrically and turned into symbols.
const ARROW_CH=['→','↘','↓','↙','←','↖','↑','↗'];
function arrowChar(S,heads){
  const ang=Math.atan2(S[S.length-1][1]-S[0][1],S[S.length-1][0]-S[0][0]);
  let k=((Math.round(ang/(Math.PI/4))%8)+8)%8;
  if(heads.end&&heads.start) return ['↔','⤡','↕','⤢'][k%4];
  if(!heads.end) k=(k+4)%8;
  return ARROW_CH[k];
}
function extractArrows(strokes){
  const used=new Set(), syms=[];
  const box=parts=>{ const b=unionBB(parts); return {x:b[0],y:b[1],w:b[2]-b[0],h:b[3]-b[1],sym:true}; };
  strokes.forEach((s,i)=>{
    if(used.has(i)) return;
    const P=toPts(s.pts), a1=detectArrow1(P);
    if(a1){ used.add(i); syms.push({alts:[arrowChar(a1.shaft,{end:true})],...box([s])}); return; }
    const heads={}, parts=[s];
    for(let j=i+1;j<Math.min(strokes.length,i+4);j++){
      if(used.has(j)) continue;
      const m=matchArrowHead(P,toPts(strokes[j].pts),false), key=m&&(m.atEnd?'end':'start');
      if(m&&!heads[key]){ heads[key]=true; used.add(j); parts.push(strokes[j]); }
    }
    if(heads.end||heads.start){ used.add(i); syms.push({alts:[arrowChar(P,heads)],...box(parts)}); }
  });
  return {rest:strokes.filter((_,i)=>!used.has(i)), syms};
}
const fixSymbols=t=>t.replace(/<-+>/g,'↔').replace(/-+>/g,'→').replace(/<-+/g,'←').replace(/=>/g,'⇒');
function wordsToText(words){
  // group words into lines by vertical overlap, then left→right
  const lines=[];
  for(const w of [...words].sort((a,b)=>(a.y+a.h/2)-(b.y+b.h/2))){
    const cy=w.y+w.h/2;
    const ln=lines.find(l=>{
      if(w.sym||l.symOnly) return (cy>=l.top-4&&cy<=l.bot+4)||(l.cy>=w.y-4&&l.cy<=w.y+w.h+4);
      return Math.min(l.bot,w.y+w.h)-Math.max(l.top,w.y) > 0.35*Math.min(l.bot-l.top,w.h);
    });
    if(ln){ ln.words.push(w); if(!w.sym){ ln.top=ln.symOnly?w.y:Math.min(ln.top,w.y); ln.bot=ln.symOnly?w.y+w.h:Math.max(ln.bot,w.y+w.h); ln.symOnly=false; ln.cy=(ln.top+ln.bot)/2; } }
    else lines.push({top:w.y,bot:w.y+w.h,cy,words:[w],symOnly:!!w.sym});
  }
  lines.sort((a,b)=>a.cy-b.cy); lines.forEach(l=>l.words.sort((a,b)=>a.x-b.x));
  const join=k=>fixSymbols(lines.map(l=>l.words.map(w=>w.alts[Math.min(k,w.alts.length-1)]).join(' ')).join('\n'));
  let hs=words.filter(w=>!w.sym).map(w=>w.h);
  if(!hs.length) hs=words.map(w=>Math.max(w.w,w.h)*0.55);
  hs.sort((a,b)=>a-b);
  return {text:join(0), alts:[0,1,2,3,4].map(join).filter((v,i,a)=>a.indexOf(v)===i), medH:hs[hs.length>>1], nLines:lines.length};
}
async function convertToText(ids,fromSel){
  const strokes=doc.strokes.filter(s=>ids.has(s.id)); if(!strokes.length) return;
  const bb=unionBB(strokes);
  const {rest,syms}=extractArrows(strokes);
  let words=[];
  if(rest.length){
    if(!REC_ON){ recUnavailable(); return; }
    pending.busy=true; pending.bb=bb; invalidateOverlay();
    try{ words=await recognize(rest); }
    catch(e){ toast(e.message,3500); pending.busy=false; invalidateOverlay(); return; }
    pending.busy=false; invalidateOverlay();
  }
  words=words.concat(syms);
  if(!words.length){ toast('Não consegui reconhecer a escrita'); return; }
  const live=new Set(doc.strokes.filter(s=>ids.has(s.id)).map(s=>s.id)); if(!live.size) return; // undone meanwhile
  const {text,alts,medH,nLines}=wordsToText(words);
  const size=r2(clamp(medH*0.78,12,240));
  const it=fitTextWidth({id:uid(),type:'text',x:r2(bb[0]),y:0,text,size,color:strokes[0].color,alts,z:newZ()});
  it.y=r2((bb[1]+bb[3])/2-it.h/2); // vertically centered on the ink
  const bS=doc.strokes,bI=doc.items; doc.strokes=bS.filter(s=>!live.has(s.id)); doc.items=bI.concat(it); commit(bS,bI);
  if(fromSel){ setTool('lasso'); setSel([],[it.id]); }
}
function recUnavailable(){
  dialog('Reconhecimento de escrita','<p>Para converter escrita em texto, abra o app pelo <b>Vastro.exe</b>. Ele liga o reconhecedor de escrita do próprio Windows (funciona offline).</p><p>As formas automáticas funcionam de qualquer jeito.</p>','Entendi',false,null,true);
}
function scratchOut(f){
  const P=toPts(f), bb=bboxOf(P), pad=4;
  const box=[bb[0]-pad,bb[1]-pad,bb[2]+pad,bb[3]+pad], area=b=>Math.max(0,b[2]-b[0])*Math.max(0,b[3]-b[1]);
  const inter=a=>area([Math.max(a[0],box[0]),Math.max(a[1],box[1]),Math.min(a[2],box[2]),Math.min(a[3],box[3])]);
  const hitS=doc.strokes.filter(s=>inter(s.bb)>area(s.bb)*0.5).map(s=>s.id);
  const hitI=doc.items.filter(i=>{ const r=itemRect(i), b=[r.x,r.y,r.x+r.w,r.y+r.h]; return inter(b)>area(b)*0.3; }).map(i=>i.id);
  if(!hitS.length&&!hitI.length) return false;
  const bS=doc.strokes,bI=doc.items, hs=new Set(hitS), hi=new Set(hitI);
  doc.strokes=bS.filter(s=>!hs.has(s.id)); doc.items=bI.filter(i=>!hi.has(i.id)); hitS.forEach(id=>pending.ids.delete(id));
  commit(bS,bI); toast('Apagado'); return true;
}

/* ================= Text editing ================= */
// editing = {item, isNew, onCommit?(text), onTab?(back), box?:{x,y,w}} — onCommit/box let modules edit post-its and table cells
function startEdit(item,isNew,opts){
  clearSel(); editing={item,isNew,...opts};
  ta.value=item.text; ta.hidden=false; positionEditor(); invalidate();
  setTimeout(()=>{ ta.focus(); ta.setSelectionRange(ta.value.length,ta.value.length); },0);
  emit('editstart',editing);
}
function positionEditor(){
  if(!editing) return; const it={...editing.item,...(editing.box||{})};
  ta.style.left=(it.x-view.x)*view.zoom+'px'; ta.style.top=(it.y-view.y)*view.zoom+'px';
  ta.style.width=Math.max(it.w,it.size*6)*view.zoom+'px'; ta.style.fontSize=it.size*view.zoom+'px'; ta.style.color=it.color;
  ta.style.textAlign=it.align==='center'?'center':'left'; ta.style.fontFamily=fontOf(it);
  ta.style.height='0px'; ta.style.height=Math.max(ta.scrollHeight,it.size*1.3*view.zoom)+'px';
  emit('editpos',editing);
}
ta.addEventListener('input',positionEditor);
ta.addEventListener('keydown',e=>{
  if(e.key==='Tab'&&editing&&editing.onTab){ e.preventDefault(); editing.onTab(e.shiftKey); return; }
  if(e.key==='Escape'||(e.key==='Enter'&&e.ctrlKey)){ e.preventDefault(); commitText(); } e.stopPropagation(); });
function commitText(){
  if(!editing) return; const ed=editing, {item,isNew}=ed; editing=null; ta.hidden=true; ta.blur(); emit('editend',ed);
  if(ed.onCommit){ ed.onCommit(ta.value.replace(/\s+$/,''),ed.item); invalidate(); return; }
  const text=ta.value.replace(/\s+$/,''), bI=doc.items;
  if(!text){ if(!isNew) doc.items=bI.filter(i=>i.id!==item.id); }
  else if(text!==item.text||isNew||item.rich!==(doc.items.find(i=>i.id===item.id)||{}).rich){ const ni={...item,text}; delete ni.alts; if(!isNew&&item.alts&&!ni.rich) fitTextWidth(ni); ni.h=textH(ni); doc.items=isNew?bI.concat(ni):bI.map(i=>i.id===item.id?ni:i); }
  commit(doc.strokes,bI); invalidate();
}

/* ================= Images ================= */
function fileToDataURL(file,max=2000){
  return new Promise((res,rej)=>{
    const url=URL.createObjectURL(file), im=new Image();
    im.onload=()=>{
      let w=im.naturalWidth,h=im.naturalHeight; const k=Math.min(1,max/Math.max(w,h)); w=Math.round(w*k); h=Math.round(h*k);
      const cv=document.createElement('canvas'); cv.width=w; cv.height=h; cv.getContext('2d').drawImage(im,0,0,w,h); URL.revokeObjectURL(url);
      res(/png|gif|webp/.test(file.type)?cv.toDataURL('image/png'):cv.toDataURL('image/jpeg',0.9));
    };
    im.onerror=()=>{ URL.revokeObjectURL(url); rej(new Error('Imagem inválida')); }; im.src=url;
  });
}
async function insertImage(file){
  try{
    const src=await fileToDataURL(file), im=getImg(src); if(!im.complete) await new Promise(r=>im.addEventListener('load',r,{once:true}));
    const w=Math.min(600/view.zoom,im.naturalWidth), h=w*im.naturalHeight/im.naturalWidth;
    const cx=view.x+cw/view.zoom/2, cy=view.y+ch/view.zoom/2;
    const it={id:uid(),type:'image',x:r2(cx-w/2),y:r2(cy-h/2),w,h,src,z:newZ()};
    const bI=doc.items; doc.items=bI.concat(it); commit(doc.strokes,bI);
    setTool('lasso'); setSel([],[it.id]);
  }catch(e){ toast(e.message); }
}
$('#fileImage').addEventListener('change',async e=>{ for(const f of e.target.files) await insertImage(f); e.target.value=''; });

/* ================= Pointer input ================= */
const touches=new Map(); let gest=null, inertiaId=0;
function localPt(ev){ const sx=ev.clientX-stageRect.left, sy=ev.clientY-stageRect.top; return {x:sx/view.zoom+view.x, y:sy/view.zoom+view.y, sx, sy}; }
const coalesced = e => { const l=e.getCoalescedEvents?e.getCoalescedEvents():[]; return l.length?l:[e]; };

mainCv.addEventListener('contextmenu',e=>e.preventDefault());
mainCv.addEventListener('pointerdown',onDown);
mainCv.addEventListener('pointermove',onMove);
mainCv.addEventListener('pointerup',onUp);
mainCv.addEventListener('pointercancel',onUp);
mainCv.addEventListener('pointerleave',e=>{ if(e.pointerType!=='touch'&&!action){ hover=null; invalidateOverlay(); } });
const capture = id => { try{ mainCv.setPointerCapture(id); }catch(_){} };

function onDown(e){
  e.preventDefault(); if(!doc) return; stageRect=stage.getBoundingClientRect(); closePop();
  const t=e.pointerType;
  if(t==='touch'){
    if(now()-lastPen<500 || (action&&action.pt!=='touch')) return; // palm rejection
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY}); capture(e.pointerId);
    if(settings.fingerDraw&&touches.size===1&&!action&&!gest){ startAction(e); return; }
    if(action&&action.pt==='touch'){ if(now()-action.t0<250||action.type!=='draw') cancelAction(); else endAction(); }
    gestureStart(); return;
  }
  if(t==='pen'){ lastPen=now(); if(touches.size||gest){ touches.clear(); gest=null; } }
  if(radial){ radialMove(e); if(radial.hl) radialCommit(); else closeRadial(); return; } // tap while the menu is open
  if(action) return;
  capture(e.pointerId);
  if(e.button===2){ openRadial(e); return; } // pen side button (or right click) → radial menu at the tip
  if(claim('pointerdown',e)) return; // a module tool (ruler, bucket, frames...) took it
  if(t==='mouse'&&(e.button===1||spaceHeld)){ action={type:'pan',pid:e.pointerId,pt:t,lx:e.clientX,ly:e.clientY}; mainCv.classList.add('panning'); return; }
  startAction(e);
}
function startAction(e){
  stopInertia();
  let tool=settings.tool;
  if(e.pointerType==='pen'&&((e.buttons&32)||e.button===5||(e.buttons&4))) tool='eraser'; // eraser end / upper side button
  if(editing){ commitText(); if(tool==='text') return; }
  const p=localPt(e);
  const base={pid:e.pointerId,pt:e.pointerType,t0:now()};
  if(tool==='image') return;
  if(isInk(tool)){
    clearSel(); clearTimeout(pending.t);
    let live, pressure;
    if(tool==='pen'){ const pt=penType(); live={tool:pt.stroke,color:tc('pen').color,size:penSize(),pts:[]}; pressure=pt.pressure&&tc('pen').pressure!==false; }
    else if(tool==='inktext'){ live={tool:'inktext',color:tc('pen').color,size:tc('inktext').size,pts:[]}; pressure=true; }
    else { live={tool,color:tc(tool).color,size:tc(tool).size,pts:[]}; pressure=false; }
    action={...base,type:'draw',tool,live,pressure};
    emit('drawstart',action,e); // e.g. the ruler sets action.guide to snap the stroke
    addPoint(e); invalidateOverlay();
  } else if(tool==='eraser'){
    clearSel(); action={...base,type:'erase',bS:doc.strokes,bI:doc.items,lx:p.x,ly:p.y};
    hover={sx:p.sx,sy:p.sy}; eraseSeg(p.x,p.y,p.x,p.y);
  } else if(tool==='lasso'){
    if(sel){
      const [x0,y0,x1,y1]=selScreenBB();
      const b=sel.bb, fresh=()=>{ sel.m={sx:1,sy:1,dx:0,dy:0,ax:b[0],ay:b[1]}; };
      if(!sel.locked){
        const hit=(hx,hy)=>Math.hypot(p.sx-hx,p.sy-hy)<16;
        if(hit(x1+6,y1+6)){ fresh(); action={...base,type:'ssel',mode:'xy',w:Math.max(1,b[2]-b[0]),h:Math.max(1,b[3]-b[1])}; invalidate(); return; }
        if(hit(x1+6,(y0+y1)/2)){ fresh(); action={...base,type:'ssel',mode:'x',w:Math.max(1,b[2]-b[0]),h:Math.max(1,b[3]-b[1])}; invalidate(); return; }
        if(hit((x0+x1)/2,y1+6)){ fresh(); action={...base,type:'ssel',mode:'y',w:Math.max(1,b[2]-b[0]),h:Math.max(1,b[3]-b[1])}; invalidate(); return; }
        if(p.sx>=x0-10&&p.sx<=x1+10&&p.sy>=y0-10&&p.sy<=y1+10){ fresh(); action={...base,type:'msel',sx:p.x,sy:p.y}; invalidate(); return; }
      } else if(p.sx>=x0-10&&p.sx<=x1+10&&p.sy>=y0-10&&p.sy<=y1+10){ toast('Item travado: use "Destravar" para mover'); return; }
      clearSel();
    }
    action={...base,type:'lasso',pts:[p.x,p.y]};
  } else if(tool==='text'){
    const hit=[...doc.items].reverse().find(it=>{ if(it.type!=='text') return false; const r=itemRect(it); return p.x>=r.x-6&&p.x<=r.x+r.w+6&&p.y>=r.y-6&&p.y<=r.y+r.h+6; });
    const other=[...ordered(doc)].reverse().find(it=>it.type&&itemEditors[it.type]&&!it.locked&&(r=>p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h)(itemRect(it)));
    if(other&&(!hit||other.z>hit.z)){ itemEditors[other.type](other,p); return; }
    if(hit) startEdit(hit,false);
    else { const cfg=tc('text'); startEdit({id:uid(),type:'text',x:r2(p.x),y:r2(p.y-cfg.size*0.65),w:r2(Math.max(cfg.size*12,500)),text:'',size:cfg.size,color:cfg.color,z:newZ()},true); }
  } else if(tool==='laser'){
    action={...base,type:'laser'}; laser.push({x:p.x,y:p.y,t:now(),brk:true,live:true}); invalidateOverlay();
  }
}
function addPoint(ev){
  const a=action, L=a.live; if(L.snapped) return;
  let {x,y}=localPt(ev);
  if(a.guide) [x,y]=a.guide(x,y); // ruler / protractor
  if(settings.stabilizer>0){ // "lazy" string: the ink follows the pen only once it is pulled past a radius
    const R=settings.stabilizer/view.zoom;
    if(!a.lazy) a.lazy=[x,y];
    else { const d=Math.hypot(x-a.lazy[0],y-a.lazy[1]); if(d<=R&&L.pts.length) return; const k=(d-R)/d; a.lazy=[a.lazy[0]+(x-a.lazy[0])*k,a.lazy[1]+(y-a.lazy[1])*k]; }
    [x,y]=a.lazy;
  }
  let p=0.5;
  if(a.pressure&&ev.pointerType==='pen') p=pressureOf(ev.pressure>0?ev.pressure:(a.lp??0.4));
  a.lp=p;
  const P=L.pts;
  if(P.length&&Math.hypot(x-a.rx,y-a.ry)<0.5/view.zoom) return;
  const k=settings.smoothing*0.7;
  const nx=P.length?a.sx+(x-a.sx)*(1-k):x, ny=P.length?a.sy+(y-a.sy)*(1-k):y, np=P.length?a.sp*0.55+p*0.45:p;
  a.sx=nx; a.sy=ny; a.sp=np; a.rx=x; a.ry=y; a.rp=np;
  P.push(r2(nx),r2(ny),Math.round(np*1000)/1000);
}
function onMove(e){
  const t=e.pointerType;
  if(t==='pen') lastPen=now();
  if(t!=='touch'){ hover={sx:e.clientX-stageRect.left,sy:e.clientY-stageRect.top,pen:t==='pen'}; if(!action&&(settings.tool==='eraser'||settings.tool==='laser'||(t==='pen'&&isInk(settings.tool)))) invalidateOverlay(); }
  if(radial){ radialMove(e); if(radial.held&&!(e.buttons&2)) radialRelease(); return; }
  if(t==='touch'&&touches.has(e.pointerId)){
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(gest){ gestureMove(); return; }
  }
  if(!action||action.pid!==e.pointerId) return;
  const a=action;
  switch(a.type){
    case 'draw':{
      for(const ce of coalesced(e)) addPoint(ce);
      if(settings.holdSnap&&!a.live.snapped&&a.tool!=='inktext'){
        if(!a.hold||Math.hypot(e.clientX-a.hold.x,e.clientY-a.hold.y)>5){ clearTimeout(a.holdT); a.hold={x:e.clientX,y:e.clientY}; a.holdT=setTimeout(()=>trySnap(a),550); }
      }
      invalidateOverlay(); break;
    }
    case 'erase':{
      for(const ce of coalesced(e)){ const p=localPt(ce); eraseSeg(a.lx,a.ly,p.x,p.y); a.lx=p.x; a.ly=p.y; }
      invalidateOverlay(); break;
    }
    case 'lasso':{
      for(const ce of coalesced(e)){ const p=localPt(ce), P=a.pts; if(Math.hypot(p.x-P[P.length-2],p.y-P[P.length-1])>2/view.zoom) P.push(p.x,p.y); }
      invalidateOverlay(); break;
    }
    case 'msel':{ const p=localPt(e); sel.m.dx=p.x-a.sx; sel.m.dy=p.y-a.sy; invalidate(); break; }
    case 'ssel':{ const p=localPt(e), m=sel.m;
      const fx=clamp((p.x-m.ax)/a.w,0.05,40), fy=clamp((p.y-m.ay)/a.h,0.05,40);
      if(a.mode==='xy'){ const f=clamp(Math.hypot(p.x-m.ax,p.y-m.ay)/Math.hypot(a.w,a.h),0.05,40); m.sx=m.sy=f; } else if(a.mode==='x') m.sx=fx; else m.sy=fy;
      invalidate(); break; }
    case 'pan':{ view.x-=(e.clientX-a.lx)/view.zoom; view.y-=(e.clientY-a.ly)/view.zoom; a.lx=e.clientX; a.ly=e.clientY; invalidate(); break; }
    case 'laser':{ for(const ce of coalesced(e)){ const d=localPt(ce); laser.push({x:d.x,y:d.y,t:now(),live:true}); } invalidateOverlay(); break; }
    case 'ext': if(a.move) a.move(e); break; // module-owned press
  }
}
function onUp(e){
  if(e.pointerType==='touch'&&touches.has(e.pointerId)){
    touches.delete(e.pointerId);
    if(action&&action.pid===e.pointerId) endAction();
    else if(gest) gestureEnd();
    return;
  }
  if(radial){ if(radial.held&&e.button===2) radialRelease(); return; }
  if(action&&action.pid===e.pointerId) endAction();
}

/* ================= Radial menu (pen side button) =================
   Opens at the pen tip. Inner ring: tools/actions, outer ring: colors. Pick by moving toward an option
   and releasing the button, or flick in a direction without waiting. A quick click keeps it open. */
const RAD_R0=34, RAD_R1=94, RAD_R2=140;
const RAD_TOOLS=[ // clockwise from the top
  {icon:'pen',label:'Caneta',tool:'pen'},
  {icon:'highlighter',label:'Marca-texto',tool:'highlighter'},
  {icon:'eraser',label:'Borracha',tool:'eraser'},
  {icon:'lasso',label:'Laço',tool:'lasso'},
  {icon:'undo',label:'Desfazer',run:()=>undo()},
  {icon:'redo',label:'Refazer',run:()=>redo()},
  {icon:'text',label:'Texto',tool:'text'},
  {icon:'inktext',label:'Escrita → texto',tool:'inktext'},
];
let radial=null; // {cx,cy (menu center), sx,sy (pointer start), held, sticky, t0, maxD, hl:{ring,idx}}
function radialColors(){
  const fam=colorFamily(settings.tool==='eraser'||settings.tool==='laser'||settings.tool==='lasso'?'pen':settings.tool);
  const out=[...settings.recent[fam]];
  for(const c of fam==='highlighter'?HL:INK){ if(out.length>=8) break; if(!out.includes(c)) out.push(c); }
  return {fam,colors:out.slice(0,8)};
}
function openRadial(e){
  closePop(); if(editing) commitText();
  const sx=e.clientX-stageRect.left, sy=e.clientY-stageRect.top, m=RAD_R2+8;
  radial={sx,sy,cx:clamp(sx,m,Math.max(m,cw-m)),cy:clamp(sy,m,Math.max(m,ch-m)),held:true,sticky:false,t0:now(),maxD:0,hl:null,pid:e.pointerId};
  renderRadial();
}
function closeRadial(){ radial=null; $('#radial').hidden=true; invalidateOverlay(); }
function radialMove(e){
  const x=e.clientX-stageRect.left, y=e.clientY-stageRect.top;
  // direction is measured from where the button was pressed, so a flick works even when the menu was nudged away from an edge
  const ox=radial.sticky?radial.cx:radial.sx, oy=radial.sticky?radial.cy:radial.sy;
  const dx=x-ox, dy=y-oy, d=Math.hypot(dx,dy); radial.maxD=Math.max(radial.maxD,d);
  let hl=null;
  if(d>=RAD_R0){
    const ang=(Math.atan2(dx,-dy)+2*Math.PI)%(2*Math.PI), idx=Math.round(ang/(Math.PI/4))%8;
    hl={ring:d>=RAD_R1&&d<=RAD_R2+30?'color':'tool',idx};
  }
  if(JSON.stringify(hl)!==JSON.stringify(radial.hl)){ radial.hl=hl; renderRadial(); }
}
function radialRelease(){
  if(!radial) return;
  if(radial.hl) radialCommit();
  else if(!radial.sticky&&now()-radial.t0<400&&radial.maxD<12){ radial.held=false; radial.sticky=true; renderRadial(); } // quick click: stay open
  else closeRadial();
}
function radialCommit(){
  const hl=radial.hl; closeRadial(); if(!hl) return;
  if(hl.ring==='tool'){ const it=RAD_TOOLS[hl.idx]; if(it.run) it.run(); else setTool(it.tool); toast(it.label,900); }
  else { const {colors}=radialColors(), c=colors[hl.idx]; if(c) pickColor(c); }
}
function radialSize(dir){
  const t=settings.tool, f=dir>0?1.15:1/1.15;
  if(t==='pen'){ const pt=penType(); settings.penSizes[pt.id]=r2(clamp(penSize()*f,0.5,pt.max)); }
  else if(t==='highlighter') tc('highlighter').size=Math.round(clamp(tc('highlighter').size*f,4,80));
  else if(t==='eraser') tc('eraser').size=Math.round(clamp(tc('eraser').size*f,6,120));
  else if(t==='text') tc('text').size=Math.round(clamp(tc('text').size*f,10,120));
  else if(t==='inktext') tc('inktext').size=r2(clamp(tc('inktext').size*f,1,8));
  saveSettings(); updateToolbar(); if(radial) renderRadial();
}
function renderRadial(){
  const el=$('#radial'); if(!radial){ el.hidden=true; return; }
  const S=2*RAD_R2+20, C=S/2, hl=radial.hl;
  const pt=(r,a)=>[C+r*Math.sin(a),C-r*Math.cos(a)];
  const sector=(r1,r2,a0,a1)=>{ const [x0,y0]=pt(r2,a0),[x1,y1]=pt(r2,a1),[x2,y2]=pt(r1,a1),[x3,y3]=pt(r1,a0);
    return `M${x0} ${y0}A${r2} ${r2} 0 0 1 ${x1} ${y1}L${x2} ${y2}A${r1} ${r1} 0 0 0 ${x3} ${y3}Z`; };
  const icAt=(n,x,y,s)=>`<svg x="${x-s/2}" y="${y-s/2}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[n]}</svg>`;
  let html=`<svg width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">`;
  html+=`<circle cx="${C}" cy="${C}" r="${RAD_R1}" fill="var(--panel)" stroke="var(--border)"/>`;
  const step=Math.PI/4, gap=0.03;
  RAD_TOOLS.forEach((it,i)=>{
    const a=i*step, on=hl&&hl.ring==='tool'&&hl.idx===i, cur=it.tool&&it.tool===settings.tool;
    html+=`<path d="${sector(RAD_R0+3,RAD_R1-3,a-step/2+gap,a+step/2-gap)}" fill="${on?'var(--accent)':cur?'var(--accent-soft)':'transparent'}" />`;
    const [x,y]=pt((RAD_R0+RAD_R1)/2,a);
    html+=`<g style="color:${on?'#fff':cur?'var(--accent)':'var(--text)'}">${icAt(it.icon,x,y,22)}</g>`;
  });
  const {colors}=radialColors(), curColor=familyColor(radialColors().fam);
  colors.forEach((c,i)=>{
    const a=i*step, on=hl&&hl.ring==='color'&&hl.idx===i, [x,y]=pt((RAD_R1+RAD_R2)/2+2,a);
    html+=`<circle cx="${x}" cy="${y}" r="${on?17:13}" fill="${c}" stroke="${on?'var(--accent)':c===curColor?'var(--text)':'var(--border)'}" stroke-width="${on||c===curColor?3:1.5}"/>`;
  });
  // center: current size preview (wheel or +/- changes it while the menu is open)
  const t=settings.tool;
  let w=null,col=familyColor(colorFamily());
  if(t==='pen') w=widthAt(penType().stroke,penSize(),0.5); else if(t==='highlighter') w=tc('highlighter').size; else if(t==='inktext') w=tc('inktext').size*1; else if(t==='eraser'){ w=tc('eraser').size; col='transparent'; }
  html+=`<circle cx="${C}" cy="${C}" r="${RAD_R0-2}" fill="var(--panel2)" stroke="var(--border)"/>`;
  if(w!=null) html+=`<circle cx="${C}" cy="${C}" r="${clamp(w/2,1.5,RAD_R0-8)}" fill="${col}" stroke="var(--muted)" stroke-width="1"/>`;
  const label=hl?(hl.ring==='tool'?RAD_TOOLS[hl.idx].label:'Cor'):(radial.sticky?'Escolha uma opção':'');
  html+=`</svg>${label?`<div class="rad-label">${esc(label)}</div>`:''}`;
  el.innerHTML=html; el.style.left=(radial.cx-C)+'px'; el.style.top=(radial.cy-C)+'px'; el.hidden=false;
}
function cancelAction(){ if(!action) return; if(action.type==='erase'){ doc.strokes=action.bS; doc.items=action.bI; } clearTimeout(action.holdT); action=null; mainCv.classList.remove('panning'); invalidate(); }
function endAction(){
  const a=action; if(!a) return; action=null;
  switch(a.type){
    case 'draw': finishStroke(a); break;
    case 'erase': commit(a.bS,a.bI); break;
    case 'lasso': finishLasso(a); break;
    case 'msel': case 'ssel': applySelTransform(); break;
    case 'pan': mainCv.classList.remove('panning'); break;
    case 'laser': laser.forEach(p=>{ p.live=false; p.t=Math.max(p.t,now()-500); }); break;
    case 'ext': if(a.up) a.up(); break;
  }
  invalidate();
}
function finishStroke(a){
  clearTimeout(a.holdT); const L=a.live;
  if(!L.snapped&&L.pts.length&&a.rx!==undefined){ const P=L.pts; if(Math.hypot(a.rx-P[P.length-3],a.ry-P[P.length-2])>0.3) P.push(r2(a.rx),r2(a.ry),Math.round(a.rp*1000)/1000); }
  if(a.consumed||!L.pts.length) return;
  if(a.tool==='inktext'){
    if(isScratch(L.pts)&&scratchOut(L.pts)){ if(pending.ids.size) schedulePending(); return; }
    const s=makeStroke(L), bS=doc.strokes; doc.strokes=bS.concat(s); commit(bS,doc.items);
    pending.ids.add(s.id); schedulePending(); return;
  }
  // two-stroke arrow: a "V" drawn at the end of a line/curve that was just drawn
  if((settings.shapeMode||lastSnapped===doc.strokes[doc.strokes.length-1])&&tryArrowMerge(L,6000)) return;
  if(settings.shapeMode&&!L.snapped){ const sh=recognizeShape(L.pts,L.size,L.tool==='highlighter'); if(sh){ L.pts=sh.pts; L.snapped=true; L.meta=sh.meta; L.shape=sh.type; } }
  const s=makeStroke(L), bS=doc.strokes;
  born.set(s,now()); if(L.snapped){ lastSnapped=s; if(L.meta) arrowMeta.set(s,L.meta); }
  doc.strokes=bS.concat(s); commit(bS,doc.items);
}
// Turns the previous stroke into an arrow when L is a head drawn at one of its ends. Returns true if L was used up.
function tryArrowMerge(L,maxAge){
  const prev=doc.strokes[doc.strokes.length-1];
  if(!prev||prev.tool==='highlighter'||L.tool==='highlighter'||now()-(born.get(prev)||-1e9)>maxAge) return false;
  const meta=arrowMeta.get(prev);
  let S=meta?meta.S:toPts(prev.pts);
  const m=matchArrowHead(S,toPts(L.pts),true); if(!m) return false;
  const key=m.atEnd?'end':'start', heads={...(meta?meta.heads:{})};
  if(heads[key]) return true; // already has that head: just drop the extra stroke
  if(!meta) S=arrowShaft(S);
  if(S.length===2){ // straight shaft: reach the drawn tip if the head was drawn a bit beyond the line
    const i=m.atEnd?1:0, o=S[1-i], E=S[i], dir=Math.atan2(E[1]-o[1],E[0]-o[0]);
    const along=(m.apex[0]-E[0])*Math.cos(dir)+(m.apex[1]-E[1])*Math.sin(dir);
    if(along>3){ S=S.slice(); S[i]=[E[0]+Math.cos(dir)*along,E[1]+Math.sin(dir)*along]; }
  }
  heads[key]=true;
  const hs=Math.max(meta?meta.hs:0,m.size*(m.single?1:0.95));
  const s=makeStroke({...prev,id:uid(),shape:'arrow',conn:prev.conn&&{...prev.conn,heads,hs},pts:buildArrow(S,avgP(prev.pts),prev.size,heads,hs)});
  arrowMeta.set(s,{S,heads,hs}); born.set(s,now()); lastSnapped=s;
  const bS=doc.strokes; doc.strokes=bS.slice(0,-1).concat(s); commit(bS,doc.items);
  return true;
}
function trySnap(a){
  if(action!==a||a.live.snapped) return;
  if(tryArrowMerge(a.live,20000)){ a.consumed=true; a.live.snapped=true; a.live.pts=[]; invalidate(); return; }
  const shape=recognizeShape(a.live.pts,a.live.size,a.tool==='highlighter');
  if(shape){ a.live.pts=shape.pts; a.live.snapped=true; a.live.meta=shape.meta; a.live.shape=shape.type; invalidateOverlay(); }
}
function eraseSeg(ax,ay,bx,by){
  const r=tc('eraser').size/2/view.zoom, mode=tc('eraser').mode;
  const box=[Math.min(ax,bx)-r,Math.min(ay,by)-r,Math.max(ax,bx)+r,Math.max(ay,by)+r];
  let hitAny=false; const out=[];
  for(const s of doc.strokes){
    if(!bbHit(s.bb,box)){ out.push(s); continue; }
    const P=rs(s);
    if(mode==='stroke'){
      let hit=false;
      for(let i=0;i<P.length;i+=3){ if(distToSeg(P[i],P[i+1],ax,ay,bx,by)<=r+widthAt(s.tool,s.size,P[i+2])*0.4){ hit=true; break; } }
      if(hit) hitAny=true; else out.push(s);
    } else {
      const runs=[]; let cur=[], hit=false;
      for(let i=0;i<P.length;i+=3){
        if(distToSeg(P[i],P[i+1],ax,ay,bx,by)<=r+widthAt(s.tool,s.size,P[i+2])*0.3){ hit=true; if(cur.length){ runs.push(cur); cur=[]; } }
        else cur.push(P[i],P[i+1],P[i+2]);
      }
      if(!hit){ out.push(s); continue; }
      if(cur.length) runs.push(cur); hitAny=true;
      for(const run of runs) if(run.length>=6) out.push(makeStroke({...s,id:uid(),pts:run.map(r2)}));
    }
  }
  if(hitAny){ doc.strokes=out; invalidate(); }
}
function finishLasso(a){
  const P=a.pts;
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity; for(let i=0;i<P.length;i+=2){ x0=Math.min(x0,P[i]);x1=Math.max(x1,P[i]);y0=Math.min(y0,P[i+1]);y1=Math.max(y1,P[i+1]); }
  if(Math.max(x1-x0,y1-y0)<6/view.zoom){ // tap: select a single object
    const x=P[0],y=P[1];
    const tol=8/view.zoom;
    for(const o of [...ordered(doc)].reverse()){ // topmost first
      if(o.type){ const r=itemRect(o); if(itemHitTests[o.type]?itemHitTests[o.type](o,x,y):(x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h)){ selectWithContents(o); return; } continue; }
      if(!bbHit(o.bb,[x-tol,y-tol,x+tol,y+tol])) continue;
      if(o.fill&&isClosedShape(o)&&pointInPoly(x,y,polyOf(o))){ selectWithContents(o); return; }
      const Q=rs(o); for(let i=0;i<Q.length;i+=3) if(Math.hypot(Q[i]-x,Q[i+1]-y)<widthAt(o.tool,o.size,Q[i+2])/2+tol){ selectWithContents(o); return; }
    }
    clearSel(); return;
  }
  const lb=[x0,y0,x1,y1], ids=[], its=[];
  for(const s of doc.strokes){
    if(!bbHit(s.bb,lb)) continue; const Q=rs(s); let inn=0,tot=0;
    for(let i=0;i<Q.length;i+=9){ tot++; if(pointInPoly(Q[i],Q[i+1],P)) inn++; }
    if(tot&&inn/tot>=0.5) ids.push(s.id);
  }
  for(const it of doc.items){ if(it.locked) continue; const r=itemRect(it); if(pointInPoly(r.x+r.w/2,r.y+r.h/2,P)) its.push(it.id); }
  setSel(ids,its);
}
// a post-it, frame or closed shape is a container: selecting it also takes what sits inside it
const isContainer=o=>o.type==='sticky'||o.type==='frame'||isClosedShape(o);
function selectWithContents(o){
  const ids=[], its=[]; (o.type?its:ids).push(o.id);
  if(isContainer(o)&&!o.locked){
    const b=objBB(o), inside=q=>{ const r=objBB(q); return r[0]>=b[0]-2&&r[1]>=b[1]-2&&r[2]<=b[2]+2&&r[3]<=b[3]+2; };
    for(const q of ordered(doc)) if(q!==o&&!q.locked&&(o.type==='frame'||q.z>o.z)&&inside(q)) (q.type?its:ids).push(q.id);
  }
  setSel(ids,its);
}

/* --- touch gestures: 1 finger pan, 2 fingers pinch, 2/3 finger tap = undo/redo --- */
function centroid(){ let x=0,y=0; for(const t of touches.values()){ x+=t.x; y+=t.y; } return {x:x/touches.size,y:y/touches.size}; }
function spread(){ if(touches.size<2) return 0; const c=centroid(); let d=0; for(const t of touches.values()) d+=Math.hypot(t.x-c.x,t.y-c.y); return d/touches.size; }
function gestureStart(){ stopInertia(); if(!gest) gest={t0:now(),max:0,moved:0,vx:0,vy:0,lt:now()}; gest.max=Math.max(gest.max,touches.size); gestBase(); }
function gestBase(){ const c=centroid(); gest.cx=c.x; gest.cy=c.y; gest.d=spread(); }
function gestureMove(){
  const c=centroid(), d=spread();
  const dx=c.x-gest.cx, dy=c.y-gest.cy;
  view.x-=dx/view.zoom; view.y-=dy/view.zoom;
  if(touches.size>=2&&gest.d>10&&d>10) zoomAt(c.x-stageRect.left,c.y-stageRect.top,view.zoom*d/gest.d);
  gest.moved+=Math.abs(dx)+Math.abs(dy)+(gest.d&&d?Math.abs(d-gest.d):0);
  const t=now(), dt=Math.max(1,t-gest.lt); gest.vx=0.7*(dx/dt)+0.3*gest.vx; gest.vy=0.7*(dy/dt)+0.3*gest.vy; gest.lt=t;
  gest.cx=c.x; gest.cy=c.y; gest.d=d; invalidate();
}
function gestureEnd(){
  if(touches.size>0){ gestBase(); return; }
  const g=gest; gest=null;
  if(g.moved<14&&now()-g.t0<350){ if(g.max===2) undo(); else if(g.max===3) redo(); }
  else if(g.max===1&&now()-g.lt<60) startInertia(g.vx,g.vy);
}
function startInertia(vx,vy){
  stopInertia(); let lt=now();
  const step=t=>{ const dt=t-lt; lt=t; view.x-=vx*dt/view.zoom; view.y-=vy*dt/view.zoom; const f=Math.pow(0.994,dt); vx*=f; vy*=f; invalidate();
    inertiaId=Math.hypot(vx,vy)>0.03?requestAnimationFrame(step):0; };
  inertiaId=requestAnimationFrame(step);
}
function stopInertia(){ if(inertiaId){ cancelAnimationFrame(inertiaId); inertiaId=0; } }

stage.addEventListener('wheel',e=>{
  e.preventDefault(); stopInertia(); stageRect=stage.getBoundingClientRect();
  if(radial){ radialSize(e.deltaY<0?1:-1); return; }
  const k=e.deltaMode===1?16:e.deltaMode===2?ch:1;
  if(e.ctrlKey){ zoomAt(e.clientX-stageRect.left,e.clientY-stageRect.top,view.zoom*Math.exp(-e.deltaY*k*0.0025)); return; }
  let dx=e.deltaX*k, dy=e.deltaY*k; if(e.shiftKey&&!dx){ dx=dy; dy=0; }
  view.x+=dx/view.zoom; view.y+=dy/view.zoom; invalidate();
},{passive:false});

/* ================= Toolbar UI ================= */
function buildToolbar(){
  for(const [id,icon] of [['btnBack','back'],['btnUndo','undo'],['btnRedo','redo'],['btnFinger','hand'],['btnBg','bg'],['btnMore','more'],['btnShapes','shapes'],['btnImage','insert'],['btnZoomIn','plus'],['btnZoomOut','minus'],['btnFit','fit']]) $('#'+id).innerHTML=ic(icon);
  for(const b of document.querySelectorAll('#toolbar .tool')){
    const t=b.dataset.tool; b.innerHTML=ic(t);
    b.onclick=()=>{ if(settings.tool===t&&t!=='laser') toolPopover(b,t); else { closePop(); setTool(t); } };
  }
  $('#sizeBtn').onclick=e=>{ const t=settings.tool; toolPopover(e.currentTarget,t==='laser'?'pen':t); };
  $('#btnImage').onclick=e=>menu(e.currentTarget,insertMenuItems);
}
function setTool(t){
  if(t!=='lasso') clearSel();
  if(editing&&t!=='text') commitText();
  if(settings.tool==='inktext'&&t!=='inktext') flushPending();
  settings.tool=t; saveSettings(); if(mainCv) mainCv.dataset.tool=t; updateToolbar(); invalidateOverlay();
  if(t==='inktext'&&!REC_ON) recUnavailable();
}
// The bar always shows the same controls (3 recent colors + size), so it never changes size.
function updateToolbar(){
  for(const b of document.querySelectorAll('#toolbar .tool')){
    const t=b.dataset.tool; b.classList.toggle('on',t===settings.tool);
    b.style.setProperty('--tc',t==='pen'||t==='inktext'?tc('pen').color:t==='highlighter'?tc('highlighter').color:t==='text'?tc('text').color:'var(--accent)');
  }
  const t=settings.tool, fam=colorFamily(), cur=familyColor(fam), sw=$('#swatchBar'); sw.innerHTML='';
  const noColor=t==='eraser'||t==='laser'||(t==='lasso'&&!sel);
  for(const c of settings.recent[fam]){ const b=document.createElement('button'); b.className='swatch'+(c===cur&&!noColor&&t!=='lasso'?' on':''); b.style.setProperty('--c',c); b.title=t==='lasso'?'Pintar a seleção':'Cor'; b.onclick=()=>pickColor(c); sw.append(b); }
  const more=document.createElement('button'); more.className='swatch custom'; more.title='Mais cores'; more.onclick=()=>colorPopover(more,fam); sw.append(more);
  let f=null;
  if(t==='pen') f=penSize()/penType().max; else if(t==='highlighter') f=tc('highlighter').size/80; else if(t==='eraser') f=tc('eraser').size/120; else if(t==='text') f=tc('text').size/120; else if(t==='inktext') f=tc('inktext').size/8;
  const sb=$('#sizeBtn'), bar=sb.querySelector('i');
  sb.classList.toggle('dim',f==null); bar.style.height=(f==null?3:clamp(2+f*12,2,13))+'px'; bar.style.background=f==null||t==='eraser'?'var(--text)':cur;
  $('#btnFinger').classList.toggle('on',settings.fingerDraw);
  $('#btnFinger').title=settings.fingerDraw?'Desenhar com o dedo: ligado':'Desenhar com o dedo: desligado (dedo move o quadro)';
  $('#btnShapes').classList.toggle('on',settings.shapeMode);
  $('#btnShapes').title=settings.shapeMode?'Formas automáticas: ligado (S)':'Formas automáticas: desligado (S) · segurar a caneta no fim do traço ainda converte';
}
function pickColor(c){
  if(settings.tool==='lasso'&&sel){ recolorSel(c); return; }
  if(settings.tool==='eraser'||settings.tool==='laser'||settings.tool==='lasso') setTool('pen'); // picking a color means "draw"
  const fam=colorFamily(), r=settings.recent[fam];
  (fam==='highlighter'?tc('highlighter'):fam==='text'?tc('text'):tc('pen')).color=c;
  if(!r.includes(c)){ r.unshift(c); r.length=3; }
  saveSettings(); updateToolbar();
  if(editing&&fam==='text'){ editing.item={...editing.item,color:c}; positionEditor(); }
}
for(const id of ['#topbar','#pop']) $(id).addEventListener('mousedown',e=>{ if(editing&&!e.target.closest('input')) e.preventDefault(); });

/* ---- popovers & menus ---- */
const pop=$('#pop'); let popAnchor=null;
function openPop(anchor){
  pop.hidden=false; popAnchor=anchor; const r=anchor.getBoundingClientRect(), pw=pop.offsetWidth, ph=pop.offsetHeight;
  let x=clamp(r.left+r.width/2-pw/2,8,innerWidth-pw-8), y=r.bottom+8; if(y+ph>innerHeight-8) y=Math.max(8,r.top-ph-8);
  pop.style.left=x+'px'; pop.style.top=y+'px';
}
function closePop(){ if(!pop.hidden){ pop.hidden=true; pop.innerHTML=''; pop.style.width=''; popAnchor=null; } }
document.addEventListener('pointerdown',e=>{ if(!pop.hidden&&!pop.contains(e.target)&&!(popAnchor&&popAnchor.contains(e.target))) closePop(); },true);
function menu(anchor,items){
  if(popAnchor===anchor&&!pop.hidden){ closePop(); return; }
  pop.className='pop'; pop.innerHTML='';
  for(const it of items){
    if(it==='-'){ pop.append(document.createElement('hr')); continue; }
    const b=document.createElement('button'); b.className='mi'+(it.danger?' danger':'');
    b.innerHTML=`<span class="mi-ic">${it.icon?ic(it.icon):''}</span><span class="grow">${esc(it.label)}</span>${it.check!==undefined?`<span class="chk">${it.check?'✓':''}</span>`:''}${it.hint?`<kbd>${it.hint}</kbd>`:''}`;
    b.onclick=()=>{ closePop(); it.action(); }; pop.append(b);
  }
  openPop(anchor);
}
function slider(label,min,max,step,val,fmt,on){
  const row=document.createElement('div'); row.className='row';
  row.innerHTML=`<label>${label}</label><input type="range" min="${min}" max="${max}" step="${step}" value="${val}"><output>${fmt(val)}</output>`;
  const inp=row.querySelector('input'), out=row.querySelector('output'); inp.oninput=()=>{ out.textContent=fmt(+inp.value); on(+inp.value); }; return row;
}
function toggleRow(label,val,on){ const row=document.createElement('div'); row.className='row'; row.innerHTML=`<label>${label}</label><input type="checkbox" class="switch" ${val?'checked':''}>`; row.querySelector('input').onchange=e=>on(e.target.checked); return row; }
// sample squiggle drawn with a given pen, used in the pen picker and the size preview
function drawSample(cv,tool,size,color,vertical){
  const k=2, c=cv.getContext('2d'); cv.width=cv.clientWidth*k||cv.width; cv.height=cv.clientHeight*k||cv.height;
  const W=cv.width/k, H=cv.height/k; c.setTransform(k,0,0,k,0,0); c.clearRect(0,0,W,H);
  const pts=[];
  for(let i=0;i<=80;i++){ const t=i/80, p=0.2+0.7*Math.sin(Math.PI*t);
    if(vertical) pts.push(W/2+Math.sin(t*Math.PI*2.2)*W*0.28, 8+t*(H-16), p);
    else pts.push(14+t*(W-28), H/2+Math.sin(t*Math.PI*2)*H*0.22, p); }
  drawStroke(c,{tool,size,color,pts},PAPERS.white,k,true);
}
function sizeRow(min,max,step,val,on){
  const row=document.createElement('div'); row.className='sz';
  row.innerHTML=`<button class="ib" title="Mais fino">${ic('minus')}</button><input type="range" min="${min}" max="${max}" step="${step}" value="${val}"><button class="ib" title="Mais grosso">${ic('plus')}</button><output>${+(+val).toFixed(1)}</output>`;
  const [minus,plus]=row.querySelectorAll('.ib'), inp=row.querySelector('input'), out=row.querySelector('output');
  const set=v=>{ v=clamp(Math.round(v/step)*step,min,max); inp.value=v; out.textContent=+v.toFixed(1); on(v); };
  const d=Math.max(step,(max-min)/40);
  inp.oninput=()=>set(+inp.value); minus.onclick=()=>set(+inp.value-d); plus.onclick=()=>set(+inp.value+d);
  return row;
}
function paletteBox(fam,onChange){
  const box=document.createElement('div'); box.className='swatches';
  const cur=familyColor(fam);
  for(const c of fam==='highlighter'?HL:INK){ const b=document.createElement('button'); b.className='swatch'+(c===cur?' on':''); b.style.setProperty('--c',c); b.onclick=()=>{ pickColor(c); onChange(); }; box.append(b); }
  const pk=document.createElement('label'); pk.className='swatch custom'; pk.style.cursor='pointer'; pk.title='Cor personalizada';
  pk.innerHTML=`<input type="color" value="${/^#[0-9a-f]{6}$/i.test(cur)?cur:'#2563eb'}" style="opacity:0;width:0;height:0;position:absolute">`;
  pk.querySelector('input').onchange=e=>{ pickColor(e.target.value); onChange(); };
  box.append(pk); emit('palette',box,fam,onChange); return box;
}
function toolPopover(anchor,t){
  if(popAnchor===anchor&&!pop.hidden){ closePop(); return; }
  buildToolPop(t); openPop(anchor);
}
function buildToolPop(t){
  const names={pen:'Caneta',highlighter:'Marca-texto',inktext:'Escrita → texto',eraser:'Borracha',lasso:'Laço',text:'Texto'};
  pop.className='pop pad'; pop.style.width=t==='pen'?'340px':'300px'; pop.innerHTML=`<h4>${names[t]||''}</h4>`;
  const again=()=>buildToolPop(t);
  if(t==='pen'){
    const pens=document.createElement('div'); pens.className='pens';
    for(const pt of PEN_TYPES){
      const b=document.createElement('button'); b.className=pt.id===settings.penType?'on':''; b.title=pt.name;
      const cv=document.createElement('canvas'); b.append(cv); b.append(pt.name);
      b.onclick=()=>{ settings.penType=pt.id; saveSettings(); updateToolbar(); again(); };
      pens.append(b); requestAnimationFrame(()=>drawSample(cv,pt.stroke,Math.min(penSize(pt.id),9),tc('pen').color,true));
    }
    pop.append(pens);
    const pt=penType(), prev=document.createElement('canvas'); prev.className='preview';
    const redraw=()=>drawSample(prev,pt.stroke,penSize(),tc('pen').color,false);
    pop.append(prev); requestAnimationFrame(redraw);
    pop.append(sizeRow(0.5,pt.max,0.5,penSize(),v=>{ settings.penSizes[pt.id]=v; saveSettings(); updateToolbar(); redraw(); }));
    pop.append(paletteBox('pen',again));
    if(pt.pressure) pop.append(toggleRow('Sensível à pressão',tc('pen').pressure!==false,v=>{ tc('pen').pressure=v; saveSettings(); }));
    pop.append(slider('Suavização',0,1,0.05,settings.smoothing,v=>Math.round(v*100)+'%',v=>{ settings.smoothing=v; saveSettings(); }));
    pop.append(toggleRow('Segurar no fim vira forma',settings.holdSnap,v=>{ settings.holdSnap=v; saveSettings(); }));
  } else if(t==='highlighter'){
    const cfg=tc('highlighter'), prev=document.createElement('canvas'); prev.className='preview';
    const redraw=()=>drawSample(prev,'highlighter',cfg.size,cfg.color,false);
    pop.append(prev); requestAnimationFrame(redraw);
    pop.append(sizeRow(4,80,1,cfg.size,v=>{ cfg.size=v; saveSettings(); updateToolbar(); redraw(); }));
    pop.append(paletteBox('highlighter',again));
    pop.append(toggleRow('Segurar no fim vira linha reta',settings.holdSnap,v=>{ settings.holdSnap=v; saveSettings(); }));
  } else if(t==='inktext'){
    pop.insertAdjacentHTML('beforeend','<p>Escreva à mão: quando você para de escrever, vira texto digitado. Setas viram símbolos (→). Rabisque em zigue-zague por cima de algo para apagar.</p>');
    pop.append(slider('Espera antes de converter',400,3000,100,settings.inkDelay,v=>(v/1000).toFixed(1)+'s',v=>{ settings.inkDelay=v; saveSettings(); }));
    pop.append(sizeRow(1,8,0.5,tc('inktext').size,v=>{ tc('inktext').size=v; saveSettings(); updateToolbar(); }));
    pop.append(paletteBox('pen',again));
  } else if(t==='eraser'){
    const cfg=tc('eraser'), seg=document.createElement('div'); seg.className='seg';
    for(const [m,l] of [['stroke','Traço inteiro'],['partial','Parcial']]){ const b=document.createElement('button'); b.textContent=l; b.classList.toggle('on',cfg.mode===m); b.onclick=()=>{ cfg.mode=m; saveSettings(); seg.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b)); }; seg.append(b); }
    pop.append(seg); pop.append(sizeRow(6,120,1,cfg.size,v=>{ cfg.size=v; saveSettings(); updateToolbar(); }));
    const b=document.createElement('button'); b.className='btn ghost'; b.style.width='100%'; b.style.marginTop='6px'; b.textContent='Limpar quadro inteiro'; b.onclick=()=>{ closePop(); clearBoard(); }; pop.append(b);
  } else if(t==='text'){
    pop.append(sizeRow(10,120,1,tc('text').size,v=>{ tc('text').size=v; saveSettings(); updateToolbar(); if(editing){ editing.item={...editing.item,size:v}; positionEditor(); } }));
    pop.append(paletteBox('text',again));
  } else if(t==='lasso'){
    pop.insertAdjacentHTML('beforeend','<p>Contorne para selecionar ou toque num objeto. Arraste para mover; o círculo no canto redimensiona. Na barra que aparece você pode organizar as camadas, mudar a cor e converter escrita em texto.</p>');
    const b=document.createElement('button'); b.className='btn ghost'; b.style.width='100%'; b.style.marginTop='6px'; b.textContent='Selecionar tudo'; b.onclick=()=>{ closePop(); selectAll(); }; pop.append(b);
  }
  emit('toolpop',t,pop,again);
}
function colorPopover(anchor,ct,onPick){
  if(popAnchor===anchor&&!pop.hidden){ closePop(); return; }
  pop.className='pop pad'; pop.innerHTML='<h4>Cor</h4>';
  const pick=onPick||(c=>pickColor(c,ct));
  const pal=ct==='highlighter'?HL:INK, cur=ct?tc(ct).color:'', box=document.createElement('div'); box.className='swatches';
  for(const c of pal){ const b=document.createElement('button'); b.className='swatch'+(c===cur?' on':''); b.style.setProperty('--c',c); b.onclick=()=>{ pick(c); closePop(); }; box.append(b); }
  pop.append(box);
  const pk=document.createElement('div'); pk.className='pick'; pk.innerHTML=`<input type="color" value="${/^#[0-9a-f]{6}$/i.test(cur)?cur:'#2563eb'}"><span style="color:var(--muted)">Personalizada</span>`;
  pk.querySelector('input').onchange=e=>pick(e.target.value); pop.append(pk);
  openPop(anchor);
}
function bgPreview(bg,pk){
  const P=PAPERS[pk], cv=document.createElement('canvas'); cv.width=120; cv.height=80; const c=cv.getContext('2d');
  c.fillStyle=P.bg; c.fillRect(0,0,120,80);
  if(bg==='dots'){ c.fillStyle=P.dot; for(let y=10;y<80;y+=14) for(let x=10;x<120;x+=14) c.fillRect(x-1.2,y-1.2,2.4,2.4); }
  else if(bg!=='blank'){ c.strokeStyle=P.line; c.lineWidth=1.5; c.beginPath(); for(let y=10;y<80;y+=14){ c.moveTo(0,y); c.lineTo(120,y); } if(bg==='grid') for(let x=10;x<120;x+=14){ c.moveTo(x,0); c.lineTo(x,80); } c.stroke(); }
  return cv;
}
function bgPopover(anchor){
  if(popAnchor===anchor&&!pop.hidden){ closePop(); return; }
  pop.className='pop pad'; pop.style.width='330px'; pop.innerHTML='<h4>Fundo</h4>';
  const tiles=document.createElement('div'); tiles.className='tiles';
  const sw=document.createElement('div'); sw.className='swatches';
  const refresh=()=>{
    tiles.innerHTML='';
    for(const [k,l] of BGS){ const d=document.createElement('div'); d.className='tile'+((board.bg||'dots')===k?' on':''); d.append(bgPreview(k,board.paper||'white')); d.append(l); d.onclick=()=>{ board.bg=k; changed(); refresh(); }; tiles.append(d); }
    sw.innerHTML='';
    for(const [k,p] of Object.entries(PAPERS)){ const b=document.createElement('button'); b.className='swatch'+((board.paper||'white')===k?' on':''); b.style.setProperty('--c',p.bg); b.title=p.name; b.onclick=()=>{ board.paper=k; changed(); refresh(); }; sw.append(b); }
  };
  pop.append(tiles); pop.insertAdjacentHTML('beforeend','<h4>Cor</h4>'); pop.append(sw);
  refresh(); openPop(anchor);
}
function moreMenu(anchor){
  menu(anchor,[
    {label:'Exportar como PNG',icon:'download',action:()=>exportPNG(false)},
    {label:'Exportar seleção como PNG',icon:'download',action:()=>exportPNG(true)},
    {label:'Backup do quadro (.json)',icon:'upload',action:()=>exportJSON(board)},
    '-',
    {label:'Desenhar com o dedo',icon:'hand',check:settings.fingerDraw,action:toggleFinger},
    {label:'Formas automáticas',icon:'shapes',hint:'S',check:settings.shapeMode,action:toggleShapes},
    '-',
    {label:'Ver tudo',icon:'fit',hint:'Shift+1',action:fitContent},
    {label:'Limpar quadro',icon:'clear',action:clearBoard},
    {label:'Atalhos e gestos',icon:'keyboard',action:showHelp},
    ...moreMenuItems.flatMap(f=>{ const r=f(); return r.length?['-',...r]:[]; }),
  ]);
}

function toggleFinger(){ settings.fingerDraw=!settings.fingerDraw; saveSettings(); updateToolbar(); toast(settings.fingerDraw?'Dedo desenha · use 2 dedos para mover':'Dedo move o quadro · caneta desenha'); }
function toggleShapes(){ settings.shapeMode=!settings.shapeMode; saveSettings(); updateToolbar(); toast(settings.shapeMode?'Formas automáticas ligadas: círculos, retângulos, setas e linhas viram formas perfeitas':'Formas automáticas desligadas (segurar a caneta ainda converte)',2600); }
function clearBoard(){ const bS=doc.strokes,bI=doc.items; doc.strokes=[]; doc.items=[]; commit(bS,bI); clearSel(); toast('Quadro limpo (Ctrl+Z para desfazer)'); }

$('#btnBack').onclick=closeBoard;
$('#nbTitle').onclick=async()=>{ const v=await askText('Renomear quadro',board.title); if(v){ board.title=v; $('#nbTitle').textContent=v; changed(); } };
$('#btnUndo').onclick=undo; $('#btnRedo').onclick=redo;
$('#btnFinger').onclick=toggleFinger; $('#btnShapes').onclick=toggleShapes;
$('#btnBg').onclick=e=>bgPopover(e.currentTarget);
$('#btnMore').onclick=e=>moreMenu(e.currentTarget);
$('#btnZoomIn').onclick=()=>zoomAt(cw/2,ch/2,view.zoom*1.25);
$('#btnZoomOut').onclick=()=>zoomAt(cw/2,ch/2,view.zoom/1.25);
$('#btnFit').onclick=fitContent;
$('#zoomLbl').onclick=()=>zoomAt(cw/2,ch/2,1);
$('#selBar').addEventListener('pointerdown',e=>e.stopPropagation());
$('#selBar').addEventListener('click',e=>{
  const btn=e.target.closest('button'); const act=btn&&btn.dataset.act; if(!act) return;
  if(act==='copy') copySel();
  else if(act==='dup') dupSel();
  else if(act==='del') deleteSel();
  else if(act==='totext'){ const ids=new Set(sel.ids); clearSel(); convertToText(ids,true); }
  else if(act==='edit'){ const it=selSingleText(); if(it){ setTool('text'); if(itemEditors[it.type]) itemEditors[it.type](it); else startEdit(it,false); } }
  else if(act==='alts'){
    const it=selSingleText(); if(!it) return;
    menu(btn,it.alts.map(t=>({label:t.replace(/\n/g,' ⏎ '),check:t===it.text,action:()=>{ const bI=doc.items, n=fitTextWidth({...it,id:uid(),text:t}); doc.items=bI.map(i=>i.id===it.id?n:i); commit(doc.strokes,bI); setSel([],[n.id]); }})));
  }
  else if(act==='color') colorPopover(btn,null,c=>recolorSel(c));
  else if(act==='order') menu(btn,[{label:'Trazer para a frente',action:()=>orderSel('front')},{label:'Avançar uma camada',action:()=>orderSel('forward')},{label:'Recuar uma camada',action:()=>orderSel('backward')},{label:'Enviar para trás',action:()=>orderSel('back')}]);
  else emit('selaction',act,btn); // buttons added by modules
});

/* ================= Keyboard & clipboard ================= */
document.addEventListener('keydown',e=>{
  if($('#editor').hidden||$('#dlg').open) return;
  if(e.target.closest&&e.target.closest('input,textarea')) return;
  if(claim('key',e)) return; // module shortcuts
  const k=e.key.toLowerCase(), mod=e.ctrlKey||e.metaKey;
  if(mod&&k==='z'){ e.preventDefault(); e.shiftKey?redo():undo(); return; }
  if(mod&&k==='y'){ e.preventDefault(); redo(); return; }
  if(mod&&k==='c'){ if(sel){ e.preventDefault(); copySel(); } return; }
  if(mod&&k==='x'){ if(sel){ e.preventDefault(); copySel(); deleteSel(); } return; }
  if(mod&&k==='d'){ e.preventDefault(); dupSel(); return; }
  if(mod&&k==='a'){ e.preventDefault(); selectAll(); return; }
  if(mod&&(k==='='||k==='+')){ e.preventDefault(); zoomAt(cw/2,ch/2,view.zoom*1.25); return; }
  if(mod&&k==='-'){ e.preventDefault(); zoomAt(cw/2,ch/2,view.zoom/1.25); return; }
  if(mod&&k==='0'){ e.preventDefault(); zoomAt(cw/2,ch/2,1); return; }
  if(mod) return;
  if(e.shiftKey&&(k==='1'||k==='!')){ fitContent(); return; }
  if(k==='delete'||k==='backspace'){ if(sel){ e.preventDefault(); deleteSel(); } return; }
  if(radial){ if(k==='escape') closeRadial(); else if(k==='+'||k==='=') radialSize(1); else if(k==='-') radialSize(-1); e.preventDefault(); return; }
  if(k==='escape'){ closePop(); clearSel(); return; }
  if(k===' '){ e.preventDefault(); if(!spaceHeld){ spaceHeld=true; mainCv.classList.add('panning'); } return; }
  if(k==='s'){ toggleShapes(); return; }
  const map={p:'pen',h:'highlighter',w:'inktext',e:'eraser',l:'lasso',t:'text',k:'laser'};
  if(map[k]) setTool(map[k]); else if(k==='i') $('#fileImage').click();
});
document.addEventListener('keyup',e=>{ if(e.key===' '){ spaceHeld=false; if(!action) mainCv.classList.remove('panning'); } });
document.addEventListener('paste',e=>{
  if($('#editor').hidden||(e.target.closest&&e.target.closest('input,textarea'))) return;
  const items=[...(e.clipboardData?e.clipboardData.items:[])];
  const img=items.find(i=>i.type.startsWith('image/'));
  if(img){ e.preventDefault(); insertImage(img.getAsFile()); return; }
  if(clip){ e.preventDefault(); pasteClip(); return; }
  const text=e.clipboardData&&e.clipboardData.getData('text/plain');
  if(text){ e.preventDefault(); const cfg=tc('text');
    const it={id:uid(),type:'text',x:r2(view.x+cw/view.zoom/2-250),y:r2(view.y+ch/view.zoom/2-40),w:500,text,size:cfg.size,color:cfg.color,z:newZ()}; it.h=textH(it);
    const bI=doc.items; doc.items=bI.concat(it); commit(doc.strokes,bI); setTool('lasso'); setSel([],[it.id]); }
});

/* ================= Export / import ================= */
async function exportPNG(onlySel){
  commitText(); await loadImagesOf(doc);
  let d=doc;
  if(onlySel){ if(!sel){ toast('Selecione algo com o laço primeiro'); return; } d={strokes:doc.strokes.filter(s=>sel.ids.has(s.id)),items:doc.items.filter(i=>sel.itemIds.has(i.id))}; }
  const bb=contentBB(d); if(!bb){ toast('O quadro está vazio'); return; }
  const m=40, b=[bb[0]-m,bb[1]-m,bb[2]+m,bb[3]+m], s=Math.min(2,8000/Math.max(b[2]-b[0],b[3]-b[1]));
  renderToCanvas(d,paper(),b,s).toBlob(bl=>download(`${safeName(board.title)}.png`,bl),'image/png');
}
// Backup = the board record plus its content record as stored (a password-protected board stays encrypted).
async function exportJSON(b){
  if(b===board){ isDirty=true; await flush(); }
  const rec=(await DB.get('content',b.id))||{strokes:[],items:[]};
  const content=rec.enc?rec:{...rec,strokes:(rec.strokes||[]).map(({bb,...s})=>s)};
  const audio=(await DB.all('audio')).filter(a=>a.board===b.id).map(a=>({...a,blob:undefined,data:a.data}));
  const data={app:'vastro',version:2,board:{...b,thumb:undefined},content,audio};
  download(`${safeName(b.title)}.vastro.json`,new Blob([JSON.stringify(data)],{type:'application/json'}));
}
async function importJSON(file){
  try{
    const d=JSON.parse(await file.text()); if(d.app!=='vastro'&&d.app!=='tinta-canvas') throw new Error('Arquivo não é um quadro exportado do Vastro');
    const b={...d.board,id:uid(),title:d.board.title||'Importado',bg:d.board.bg||'dots',paper:d.board.paper||'white',updated:Date.now(),folder:null};
    const src=d.content||{strokes:d.strokes,items:d.items}; // version 1 had strokes/items at the top
    let c;
    if(src.enc) c={id:b.id,enc:src.enc};
    else { c={...src,id:b.id,strokes:(src.strokes||[]).map(s=>makeStroke(s)),items:src.items||[]}; b.thumb=await makeThumb(c,PAPERS[b.paper]||PAPERS.white); }
    for(const a of d.audio||[]) await DB.put('audio',{...a,board:b.id});
    await DB.put('content',c); await DB.put('boards',b);
    toast('Quadro importado'); await loadLibrary();
  }catch(e){ toast('Falha ao importar: '+e.message); }
}

/* ================= Dialogs ================= */
const dlg=$('#dlg');
function dialog(title,body,ok='OK',danger=false,onOpen,noCancel){
  return new Promise(res=>{
    dlg.innerHTML=`<form><h3>${esc(title)}</h3><div class="dlg-body">${body}</div><div class="dlg-actions"><button type="submit" class="btn ${danger?'danger':'primary'}">${esc(ok)}</button>${noCancel?'':'<button type="button" class="btn ghost" data-cancel>Cancelar</button>'}</div></form>`;
    let done=false;
    const finish=v=>{ if(done) return; done=true; dlg.onkeydown=null; dlg.close(); res(v); };
    const form=dlg.querySelector('form');
    form.onsubmit=e=>{ e.preventDefault(); finish(true); };
    const cb=form.querySelector('[data-cancel]'); if(cb) cb.onclick=()=>finish(false);
    dlg.onkeydown=e=>{ if(e.key==='Escape'){ e.preventDefault(); finish(false); } };
    dlg.oncancel=e=>{ e.preventDefault(); finish(false); };
    dlg.showModal(); if(onOpen) onOpen(dlg);
  });
}
const confirmDlg=(t,msg,ok='OK')=>dialog(t,`<p>${esc(msg)}</p>`,ok,true);
async function askText(title,val=''){
  const ok=await dialog(title,`<input class="inp" id="dlgIn" value="${esc(val)}" maxlength="120" autocomplete="off">`,'Salvar',false,d=>{ const i=d.querySelector('#dlgIn'); i.focus(); i.select(); });
  const v=dlg.querySelector('#dlgIn').value.trim(); return ok&&v?v:null;
}
function showHelp(){
  const rows=[['Caneta / Marca-texto','P / H (toque de novo na caneta para escolher o tipo)'],['Organizar camadas','selecione com o laço → Organizar'],['Escrita → texto','W'],['Borracha / Laço / Texto / Laser','E / L / T / K'],['Formas automáticas liga/desliga','S'],['Inserir imagem (ou colar)','I · Ctrl+V'],['Desfazer / Refazer','Ctrl+Z / Ctrl+Y'],['Copiar / Recortar / Duplicar','Ctrl+C / X / D'],['Selecionar tudo','Ctrl+A'],['Excluir seleção','Delete'],['Zoom','Ctrl+roda · Ctrl+ +/−'],['Ver tudo / 100%','Shift+1 / Ctrl+0'],['Mover o quadro','roda · Espaço+arrastar · botão do meio'],['Menu radial','botão lateral da caneta (ou botão direito)']];
  const g=[['Segurar a caneta parada no fim do traço','Vira linha, seta, círculo, elipse, retângulo, triângulo ou polígono'],['Formas automáticas ligadas','Todo traço reconhecido vira forma ao levantar a caneta'],['Linha + um "V" na ponta','Vira seta'],['Escrita → texto','Escreva e pare: vira texto digitado'],['Zigue-zague por cima (Escrita → texto)','Apaga o que estiver embaixo'],['Toque com 2 / 3 dedos','Desfazer / Refazer'],['Pinça com 2 dedos','Zoom'],['Botão lateral da caneta','Menu radial na ponta: aponte e solte, ou dê um puxão na direção (roda do mouse muda a espessura)'],['Ponta borracha ou botão de cima','Apaga temporariamente']];
  dialog('Atalhos e gestos',`<div class="keys">${rows.map(([a,b])=>`<span>${a}</span><span><kbd>${b}</kbd></span>`).join('')}</div><div class="lbl" style="margin-top:6px">Caneta e reconhecimento</div><div class="keys">${g.map(([a,b])=>`<span><b>${a}</b></span><span>${b}</span>`).join('')}</div>`,'Fechar',false,null,true);
}

/* ================= Open / close a board (the library itself is in js/library.js) ================= */
async function openBoard(b){
  const c=await contentCodec.load(b,await DB.get('content',b.id)); if(!c) return; // null: locked and not unlocked
  // older boards have no z: images at the bottom, then ink, then text (the old drawing order)
  if(c.strokes.concat(c.items).some(o=>o.z==null)){ let z=0; for(const o of [...c.items.filter(i=>i.type==='image'),...c.strokes,...c.items.filter(i=>i.type!=='image')]) o.z=++z; }
  zTop=c.strokes.concat(c.items).reduce((m,o)=>Math.max(m,o.z),0);
  board=b; doc={strokes:c.strokes.map(s=>s.bb?s:makeStroke(s)),items:c.items,meta:c.meta||{}};
  history.undo=[]; history.redo=[]; sel=null; editing=null; action=null; clip=null; laser=[]; pending.ids.clear(); isDirty=false; lastSnapped=null;
  $('#library').hidden=true; $('#editor').hidden=false; $('#nbTitle').textContent=b.title; $('#saveState').textContent='';
  resize();
  let v=null; try{ v=JSON.parse(localStorage.getItem('vastro.view.'+b.id)); }catch(e){}
  if(v){ view.x=v.x; view.y=v.y; view.zoom=clamp(v.zoom,MINZ,MAXZ); } else if(contentBB(doc)) fitContent(); else { view.zoom=1; view.x=-cw/2; view.y=-ch/2; }
  updateZoomLbl(); updateUndoBtns(); mainCv.dataset.tool=settings.tool; updateToolbar(); invalidate();
  loadImagesOf(doc);
  emit('open',board,doc);
}
async function closeBoard(){
  commitText(); flushPending(); closePop();
  try{ localStorage.setItem('vastro.view.'+board.id,JSON.stringify(view)); }catch(e){}
  await flush();
  emit('close',board,doc);
  board=null; doc=null; $('#editor').hidden=true; $('#library').hidden=false; await loadLibrary();
}
setInterval(()=>{ if(board) try{ localStorage.setItem('vastro.view.'+board.id,JSON.stringify(view)); }catch(e){} },3000);
if(REC_ON) setInterval(()=>fetch('/ping').catch(()=>{}),20000);

/* ================= Boot ================= */
window.addEventListener('DOMContentLoaded',async()=>{
  buildToolbar(); emit('boot');
  try{ await DB.open(); }catch(e){ document.body.innerHTML='<p style="padding:30px">Não foi possível abrir o armazenamento local (IndexedDB).</p>'; return; }
  if(navigator.storage&&navigator.storage.persist) navigator.storage.persist().catch(()=>{});
  await loadLibrary();
});
