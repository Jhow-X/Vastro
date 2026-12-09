'use strict';
/* ================= Mini-map, frames, presentation =================
   frame: {type:'frame', x,y,w,h, title, n (order)} — a region of the board, drawn as a dashed outline
   (only on screen). Frames become the slides of the presentation and the pages of the PDF export. */
let presenting=null; // {slides:[bb], i, prevTool}

/* ---------- frames ---------- */
itemRenderers.frame=(c,it)=>{
  if(renderMode==='export'||presenting) return;
  const z=view.zoom, accent=getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()||'#2563eb';
  c.save(); c.setLineDash([10/z,7/z]); c.lineWidth=1.5/z; c.strokeStyle=accent; c.globalAlpha=0.8;
  c.beginPath(); c.roundRect(it.x,it.y,it.w,it.h,8/z); c.stroke(); c.setLineDash([]);
  c.font=`600 ${13/z}px "Segoe UI",sans-serif`; c.fillStyle=accent; c.textBaseline='bottom';
  c.fillText(`${it.n} · ${it.title||'Moldura'}`,it.x+2/z,it.y-5/z); c.restore();
};
// a frame is picked by its border or its label, so tapping inside it still selects what is in it
itemHitTests.frame=(it,x,y)=>{
  const t=12/view.zoom, inX=x>=it.x-t&&x<=it.x+it.w+t, inY=y>=it.y-t&&y<=it.y+it.h+t;
  const onBorder=inX&&inY&&(Math.abs(x-it.x)<t||Math.abs(x-it.x-it.w)<t||Math.abs(y-it.y)<t||Math.abs(y-it.y-it.h)<t);
  const onLabel=x>=it.x&&x<=it.x+200/view.zoom&&y>=it.y-24/view.zoom&&y<=it.y;
  return onBorder||onLabel;
};
svgRenderers.frame=()=>'';
let frameDraw=false;
function startFrame(){ frameDraw=true; mainCv.classList.add('framing'); toast('Arraste para desenhar a moldura (ou toque para um slide 16:9)',3000); }
on('pointerdown',e=>{
  if(!frameDraw) return false;
  frameDraw=false; mainCv.classList.remove('framing');
  const p0=localPt(e); let p1=p0;
  action={type:'ext',pid:e.pointerId,pt:e.pointerType,t0:now(),
    move(ev){ p1=localPt(ev); invalidateOverlay(); },
    up(){
      let x=Math.min(p0.x,p1.x), y=Math.min(p0.y,p1.y), w=Math.abs(p1.x-p0.x), h=Math.abs(p1.y-p0.y);
      if(w*view.zoom<20||h*view.zoom<20){ w=1280; h=720; x=p0.x-w/2; y=p0.y-h/2; } // tap = a 16:9 slide
      const frames=doc.items.filter(i=>i.type==='frame'), n=frames.reduce((m,f)=>Math.max(m,f.n||0),0)+1;
      const low=ordered(doc).length?ordered(doc)[0].z:0;
      const f={id:uid(),type:'frame',x:r2(x),y:r2(y),w:r2(w),h:r2(h),title:`Slide ${n}`,n,z:low-1};
      const bI=doc.items; doc.items=bI.concat(f); commit(doc.strokes,bI); frameRect=null;
    }};
  frameRect=()=>[p0,p1];
  return true;
});
let frameRect=null;
on('overlay',c=>{
  if(!frameRect||!action||action.type!=='ext') return;
  const [a,b]=frameRect(); c.setTransform(dpr,0,0,dpr,0,0); c.setLineDash([8,6]); c.strokeStyle='#2563eb'; c.lineWidth=1.5;
  c.strokeRect((Math.min(a.x,b.x)-view.x)*view.zoom,(Math.min(a.y,b.y)-view.y)*view.zoom,Math.abs(b.x-a.x)*view.zoom,Math.abs(b.y-a.y)*view.zoom); c.setLineDash([]);
});
insertMenuItems.push({label:'Moldura (slide / página)',icon:'frame',action:startFrame});
on('boot',()=>{ const b=document.createElement('button'); b.dataset.act='rename'; b.textContent='Renomear'; b.hidden=true; $('#selBar').insertBefore(b,$('#selBar [data-act=del]')); });
const singleFrame=()=>{ if(!sel||sel.itemIds.size<1) return null; const fs=doc.items.filter(i=>sel.itemIds.has(i.id)&&i.type==='frame'); return fs.length===1?fs[0]:null; };
on('selbar',bar=>{ bar.querySelector('[data-act=rename]').hidden=!singleFrame(); });
on('selaction',async act=>{
  if(act!=='rename') return; const f=singleFrame(); if(!f) return;
  const v=await askText('Nome da moldura',f.title); if(!v) return;
  const bI=doc.items; doc.items=bI.map(i=>i.id===f.id?{...i,title:v}:i); commit(doc.strokes,bI);
});

/* ---------- presentation ---------- */
function slides(){
  const fr=doc.items.filter(i=>i.type==='frame').sort((a,b)=>(a.n||0)-(b.n||0));
  if(fr.length) return fr.map(f=>[f.x,f.y,f.x+f.w,f.y+f.h]);
  const bb=contentBB(doc); return bb?[[bb[0]-40,bb[1]-40,bb[2]+40,bb[3]+40]]:[];
}
function flyTo(bb,ms=450){
  const W=cw, H=ch, z=clamp(Math.min(W/(bb[2]-bb[0]),H/(bb[3]-bb[1]))*0.96,MINZ,MAXZ);
  const tx=(bb[0]+bb[2])/2-W/z/2, ty=(bb[1]+bb[3])/2-H/z/2;
  const from={x:view.x,y:view.y,z:view.zoom}, t0=now();
  const step=()=>{ const k=ms>0?Math.min(1,(now()-t0)/ms):1, e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
    // interpolate zoom in log space so it feels even
    view.zoom=Math.exp(Math.log(from.z)+(Math.log(z)-Math.log(from.z))*e);
    const cx=(from.x+W/from.z/2)+((tx+W/z/2)-(from.x+W/from.z/2))*e, cy=(from.y+H/from.z/2)+((ty+H/z/2)-(from.y+H/from.z/2))*e;
    view.x=cx-W/view.zoom/2; view.y=cy-H/view.zoom/2; invalidate(); updateZoomLbl();
    if(k<1) requestAnimationFrame(step); };
  step();
}
async function startPresentation(){
  const s=slides(); if(!s.length){ toast('O quadro está vazio'); return; }
  commitText(); clearSel(); closePop();
  presenting={slides:s,i:0,prevTool:settings.tool,view:{...view}};
  document.body.classList.add('presenting');
  try{ await document.documentElement.requestFullscreen(); }catch(e){}
  setTool('laser'); resize(); setTimeout(()=>{ resize(); flyTo(s[0],0); renderSlideNum(); },120);
  toast('Setas ou toque para avançar · caneta = laser · Esc para sair',3000);
}
function endPresentation(){
  if(!presenting) return; const p=presenting; presenting=null;
  document.body.classList.remove('presenting');
  if(document.fullscreenElement) document.exitFullscreen().catch(()=>{});
  setTool(p.prevTool); setTimeout(()=>{ resize(); Object.assign(view,p.view); updateZoomLbl(); invalidate(); },120);
}
function goSlide(d){ if(!presenting) return; const i=clamp(presenting.i+d,0,presenting.slides.length-1); if(i===presenting.i) return; presenting.i=i; flyTo(presenting.slides[i]); renderSlideNum(); }
function renderSlideNum(){ const el=$('#slideNum'); if(el) el.textContent=presenting?`${presenting.i+1} / ${presenting.slides.length}`:''; }
document.addEventListener('fullscreenchange',()=>{ if(!document.fullscreenElement&&presenting) endPresentation(); });
on('key',e=>{
  if(!presenting) return false;
  if(['ArrowRight','ArrowDown','PageDown',' '].includes(e.key)){ e.preventDefault(); goSlide(1); return true; }
  if(['ArrowLeft','ArrowUp','PageUp'].includes(e.key)){ e.preventDefault(); goSlide(-1); return true; }
  if(e.key==='Escape'){ endPresentation(); return true; }
  return true; // no other shortcuts while presenting
});
on('pointerdown',e=>{ // mouse click / finger tap = next slide (the pen keeps being a laser)
  if(!presenting||e.pointerType==='pen') return false;
  goSlide(e.button===2?-1:1); return true;
});
on('boot',()=>{
  const b=document.createElement('button'); b.className='ib'; b.title='Apresentar (F5)'; b.innerHTML=ic('present'); b.onclick=startPresentation;
  $('#topbar .right').prepend(b);
  const n=document.createElement('div'); n.id='slideNum'; $('#editor').append(n);
});
on('key',e=>{ if(e.key==='F5'){ e.preventDefault(); startPresentation(); return true; } });
on('close',()=>endPresentation());

/* ---------- mini-map ---------- */
if(settings.showMap===undefined) settings.showMap=true;
let mapCache=null, mapT=0; // {cv, bounds, s}
function buildMap(){
  const W=200,H=130, bb=contentBB(doc); if(!bb){ mapCache=null; drawMap(); return; }
  const pad=Math.max(bb[2]-bb[0],bb[3]-bb[1])*0.15+50, b=[bb[0]-pad,bb[1]-pad,bb[2]+pad,bb[3]+pad];
  const s=Math.min(W/(b[2]-b[0]),H/(b[3]-b[1])), cv=document.createElement('canvas'); cv.width=W*2; cv.height=H*2;
  const c=cv.getContext('2d'); c.setTransform(2*s,0,0,2*s,(-b[0]+((W/s-(b[2]-b[0]))/2))*2*s,(-b[1]+((H/s-(b[3]-b[1]))/2))*2*s);
  renderMode='export'; try{ drawContent(c,doc,{scale:2*s}); } finally { renderMode='screen'; }
  mapCache={cv,s,ox:b[0]-((W/s-(b[2]-b[0]))/2),oy:b[1]-((H/s-(b[3]-b[1]))/2)}; drawMap();
}
function drawMap(){
  const el=$('#miniMap'); if(!el) return;
  el.hidden=!settings.showMap||!board||!mapCache||!!presenting; if(el.hidden) return;
  const c=el.getContext('2d'), {s,ox,oy}=mapCache; c.setTransform(2,0,0,2,0,0); c.clearRect(0,0,200,130);
  c.fillStyle=paper().bg; c.fillRect(0,0,200,130); c.drawImage(mapCache.cv,0,0,200,130);
  const x=(view.x-ox)*s, y=(view.y-oy)*s, w=cw/view.zoom*s, h=ch/view.zoom*s;
  c.fillStyle='rgba(37,99,235,.10)'; c.fillRect(x,y,w,h); c.strokeStyle='#2563eb'; c.lineWidth=1.5; c.strokeRect(x,y,w,h);
}
on('open',()=>{ mapCache=null; buildMap(); });
on('change',()=>{ clearTimeout(mapT); mapT=setTimeout(buildMap,400); });
on('overlay',()=>drawMap());
on('close',()=>{ const el=$('#miniMap'); if(el) el.hidden=true; });
on('boot',()=>{
  const el=document.createElement('canvas'); el.id='miniMap'; el.width=400; el.height=260; el.hidden=true; el.title='Mini-mapa: clique ou arraste para ir até lá';
  $('#editor').append(el);
  const go=e=>{ if(!mapCache) return; const r=el.getBoundingClientRect(), x=(e.clientX-r.left)/mapCache.s+mapCache.ox, y=(e.clientY-r.top)/mapCache.s+mapCache.oy; view.x=x-cw/view.zoom/2; view.y=y-ch/view.zoom/2; invalidate(); };
  el.addEventListener('pointerdown',e=>{ el.setPointerCapture(e.pointerId); go(e); el.onpointermove=ev=>{ if(ev.buttons) go(ev); }; });
});
moreMenuItems.push(()=>[
  {label:'Mini-mapa',icon:'map',check:!!settings.showMap,action:()=>{ settings.showMap=!settings.showMap; saveSettings(); drawMap(); }},
  {label:'Apresentar',icon:'present',hint:'F5',action:startPresentation},
]);
