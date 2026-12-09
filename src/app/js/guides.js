'use strict';
/* ================= Ruler and protractor =================
   On-screen guides (they stay put while you pan/zoom, like on the iPad). A stroke that starts next to
   the ruler's edge is drawn straight along it; next to the protractor's arc or base, along them.
   Move a guide by dragging it; rotate it by dragging the round handle or with the mouse wheel over it
   (Shift = 1°). guide = {type:'ruler'|'protractor', sx, sy (screen center), ang (rad)} */
let guide=null;
const RULER_L=900, RULER_H=70, PROT_R=230, SNAP=36;

function toggleGuide(type){
  if(guide&&guide.type===type){ guide=null; invalidateOverlay(); return; }
  guide={type,sx:cw/2,sy:ch/2,ang:0}; invalidateOverlay();
  toast(type==='ruler'?'Régua: desenhe encostado na borda para uma linha reta. Arraste para mover; o círculo gira.':'Transferidor: desenhe ao longo do arco ou da base. Arraste para mover; o círculo gira.',3500);
}
insertMenuItems.push(
  {label:'Régua',icon:'ruler',hint:'R',action:()=>toggleGuide('ruler')},
  {label:'Transferidor',icon:'protractor',action:()=>toggleGuide('protractor')},
);
on('key',e=>{ if(!e.ctrlKey&&!e.metaKey&&e.key.toLowerCase()==='r'){ toggleGuide('ruler'); return true; } if(e.key==='Escape'&&guide){ guide=null; invalidateOverlay(); return true; } });
on('close',()=>{ guide=null; });

// guide-local coordinates: u along the guide, v across it (screen pixels)
function toLocal(sx,sy){ const dx=sx-guide.sx, dy=sy-guide.sy, c=Math.cos(guide.ang), s=Math.sin(guide.ang); return [dx*c+dy*s,-dx*s+dy*c]; }
function toScreen(u,v){ const c=Math.cos(guide.ang), s=Math.sin(guide.ang); return [guide.sx+u*c-v*s,guide.sy+u*s+v*c]; }
const handlePos=()=>guide.type==='ruler'?toScreen(RULER_L/2-28,0):toScreen(0,-PROT_R*0.55);
function onBody(u,v){ return guide.type==='ruler'?Math.abs(u)<=RULER_L/2&&Math.abs(v)<=RULER_H/2:(v<=0&&Math.hypot(u,v)<=PROT_R); }
const degOf=a=>((Math.round(a*180/Math.PI)%360)+360)%360;

// drag / rotate the guide
on('pointerdown',e=>{
  if(!guide||e.button===2) return false;
  const sx=e.clientX-stageRect.left, sy=e.clientY-stageRect.top, [u,v]=toLocal(sx,sy), [hx,hy]=handlePos();
  if(Math.hypot(sx-hx,sy-hy)<22){
    const a0=Math.atan2(sy-guide.sy,sx-guide.sx)-guide.ang;
    action={type:'ext',pid:e.pointerId,pt:e.pointerType,t0:now(),move(ev){ const x=ev.clientX-stageRect.left, y=ev.clientY-stageRect.top; let a=Math.atan2(y-guide.sy,x-guide.sx)-a0; const st=Math.PI/12; if(Math.abs(a-Math.round(a/st)*st)<0.035) a=Math.round(a/st)*st; guide.ang=a; invalidateOverlay(); }};
    return true;
  }
  if(onBody(u,v)){
    const ox=sx-guide.sx, oy=sy-guide.sy;
    action={type:'ext',pid:e.pointerId,pt:e.pointerType,t0:now(),move(ev){ guide.sx=ev.clientX-stageRect.left-ox; guide.sy=ev.clientY-stageRect.top-oy; invalidateOverlay(); }};
    return true;
  }
  return false;
});
stage.addEventListener('wheel',e=>{
  if(!guide||e.ctrlKey) return;
  const [u,v]=toLocal(e.clientX-stageRect.left,e.clientY-stageRect.top); if(!onBody(u,v)) return;
  e.preventDefault(); e.stopImmediatePropagation();
  guide.ang+=(e.deltaY>0?1:-1)*(e.shiftKey?1:5)*Math.PI/180; invalidateOverlay();
},{passive:false,capture:true});

// snapping: decide at the first point of a stroke which edge (if any) it follows
on('drawstart',(a,e)=>{
  if(!guide||a.tool==='inktext') return;
  const sx=e.clientX-stageRect.left, sy=e.clientY-stageRect.top, [u,v]=toLocal(sx,sy);
  const world=(px,py)=>[px/view.zoom+view.x,py/view.zoom+view.y], scr=(x,y)=>[(x-view.x)*view.zoom,(y-view.y)*view.zoom];
  if(guide.type==='ruler'){
    if(Math.abs(u)>RULER_L/2+20) return;
    const edge=v<0?-RULER_H/2:RULER_H/2;
    if(Math.abs(v-edge)>SNAP||Math.abs(v)<RULER_H/2-4) return; // must start just outside the edge
    a.guide=(x,y)=>{ const [px,py]=scr(x,y), [uu]=toLocal(px,py), [qx,qy]=toScreen(uu,edge); return world(qx,qy); };
  } else {
    const r=Math.hypot(u,v);
    if(v<=4&&Math.abs(r-PROT_R)<SNAP){ // along the arc
      a.guide=(x,y)=>{ const [px,py]=scr(x,y), [uu,vv]=toLocal(px,py), t=Math.atan2(Math.min(vv,0),uu), [qx,qy]=toScreen(Math.cos(t)*PROT_R,Math.sin(t)*PROT_R); return world(qx,qy); };
    } else if(Math.abs(v)<SNAP&&Math.abs(u)<=PROT_R+20){ // along the base
      a.guide=(x,y)=>{ const [px,py]=scr(x,y), [uu]=toLocal(px,py), [qx,qy]=toScreen(clamp(uu,-PROT_R-40,PROT_R+40),0); return world(qx,qy); };
    }
  }
});

on('overlay',c=>{
  if(!guide) return;
  c.setTransform(dpr,0,0,dpr,0,0); c.save(); c.translate(guide.sx,guide.sy); c.rotate(guide.ang);
  const dark=matchMedia('(prefers-color-scheme: dark)').matches, ink=dark?'#e5e7eb':'#1f2937';
  c.fillStyle=dark?'rgba(40,40,46,.78)':'rgba(255,255,255,.78)'; c.strokeStyle=dark?'rgba(255,255,255,.35)':'rgba(0,0,0,.28)'; c.lineWidth=1;
  c.font='11px "Segoe UI",sans-serif'; c.textAlign='center'; c.textBaseline='middle';
  if(guide.type==='ruler'){
    c.beginPath(); c.roundRect(-RULER_L/2,-RULER_H/2,RULER_L,RULER_H,10); c.fill(); c.stroke();
    // ticks every 10 screen px, numbered every 100 (in board units at the current zoom)
    c.strokeStyle=ink; c.fillStyle=ink;
    for(let x=-RULER_L/2+20,i=0;x<=RULER_L/2-20;x+=10,i++){
      const L=i%10===0?16:i%5===0?11:6; c.globalAlpha=.7;
      c.beginPath(); c.moveTo(x,-RULER_H/2); c.lineTo(x,-RULER_H/2+L); c.moveTo(x,RULER_H/2); c.lineTo(x,RULER_H/2-L); c.stroke();
      if(i%10===0&&i) c.fillText(Math.round(i*10/view.zoom),x,-RULER_H/2+26);
    }
    c.globalAlpha=1; c.font='600 13px "Segoe UI",sans-serif'; c.fillText(degOf(-guide.ang)+'°',0,8);
  } else {
    c.beginPath(); c.moveTo(-PROT_R,0); c.arc(0,0,PROT_R,Math.PI,0); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle=ink; c.fillStyle=ink;
    for(let d=0;d<=180;d++){
      const t=Math.PI+d*Math.PI/180, L=d%10===0?16:d%5===0?10:5; c.globalAlpha=.7;
      c.beginPath(); c.moveTo(Math.cos(t)*PROT_R,Math.sin(t)*PROT_R); c.lineTo(Math.cos(t)*(PROT_R-L),Math.sin(t)*(PROT_R-L)); c.stroke();
      if(d%30===0){ c.fillText(d,Math.cos(t)*(PROT_R-30),Math.sin(t)*(PROT_R-30)); }
    }
    c.globalAlpha=1; c.beginPath(); c.arc(0,0,4,0,Math.PI*2); c.fill();
    // live angle under the pen
    if(hover){ const [u,v]=toLocal(hover.sx,hover.sy); if(v<0&&Math.hypot(u,v)<PROT_R+60){ const d=Math.round(180-Math.atan2(-v,u)*180/Math.PI); c.globalAlpha=.6; c.setLineDash([4,4]); c.beginPath(); c.moveTo(0,0); c.lineTo(u,v); c.stroke(); c.setLineDash([]); c.globalAlpha=1; c.font='600 14px "Segoe UI",sans-serif'; c.fillText(d+'°',0,-PROT_R*0.3); } }
  }
  c.restore();
  const [hx,hy]=handlePos(); c.beginPath(); c.arc(hx,hy,11,0,Math.PI*2); c.fillStyle='#2563eb'; c.fill(); c.strokeStyle='#fff'; c.lineWidth=2; c.stroke();
});
mainCv.addEventListener('pointermove',()=>{ if(guide&&guide.type==='protractor') invalidateOverlay(); });
