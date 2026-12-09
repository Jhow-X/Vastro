'use strict';
/* ================= Editable shapes, bucket fill, connectors =================
   - Closed shapes (rect, ellipse, polygon, or a hand-drawn loop) can be filled: selection bar → Preenchimento,
     or the bucket tool (tap inside a shape; also recolors post-its).
   - Text tool tapped inside a closed shape writes centered text in it; moving the shape takes the text along
     (closed shapes are containers, see selectWithContents in core.js).
   - Connectors: a straight line/arrow whose end touches a shape or item gets attached to it
     (stroke.conn = {a, b: attached ids or null, pa, pb: current end points, heads, hs}).
     When the attached things move, the connector is rebuilt on the next commit. */

/* ---------- connectors ---------- */
const centerOf=o=>{ const b=objBB(o); return [(b[0]+b[2])/2,(b[1]+b[3])/2]; };
function edgePoint(o,toward,gap=7){ // where the line from o's center to `toward` leaves o
  const b=objBB(o), c=centerOf(o), dx=toward[0]-c[0], dy=toward[1]-c[1], L=Math.hypot(dx,dy)||1, ux=dx/L, uy=dy/L;
  const hw=Math.max(1,(b[2]-b[0])/2), hh=Math.max(1,(b[3]-b[1])/2);
  const t=o.shape==='ellipse'?1/Math.sqrt(ux*ux/(hw*hw)+uy*uy/(hh*hh)):Math.min(Math.abs(ux)>1e-6?hw/Math.abs(ux):Infinity,Math.abs(uy)>1e-6?hh/Math.abs(uy):Infinity);
  return [r2(c[0]+ux*(t+gap)),r2(c[1]+uy*(t+gap))];
}
const canAttach=o=>o.type?(!o.locked&&o.type!=='frame'):isClosedShape(o);
function targetAt(pt,except){
  const m=16/view.zoom;
  for(const o of [...ordered(doc)].reverse()){
    if(o===except||!canAttach(o)) continue;
    const b=objBB(o); if(pt[0]>=b[0]-m&&pt[0]<=b[2]+m&&pt[1]>=b[1]-m&&pt[1]<=b[3]+m) return o;
  }
  return null;
}
const bindChecked=new WeakSet();
function connectorStroke(s,conn){
  return makeStroke({...s,shape:s.shape,conn,pts:buildArrow([conn.pa,conn.pb],avgP(s.pts),s.size,conn.heads||{},conn.hs)});
}
on('precommit',()=>{
  const byId=new Map(); for(const o of doc.strokes) byId.set(o.id,o); for(const i of doc.items) byId.set(i.id,i);
  let touched=false;
  const strokes=doc.strokes.map(s=>{
    // a fresh straight line/arrow touching shapes becomes a connector
    if(!s.conn&&(s.shape==='line'||s.shape==='arrow')&&!bindChecked.has(s)&&born.has(s)){
      bindChecked.add(s);
      const m=arrowMeta.get(s); if(!m||m.S.length!==2) return s;
      const [p0,p1]=m.S, A=targetAt(p0,s), B=targetAt(p1,s);
      if(!A&&!B||A===B) return s;
      const ca=A?centerOf(A):p0, cb=B?centerOf(B):p1;
      const conn={a:A?A.id:null,b:B?B.id:null,pa:A?edgePoint(A,cb):p0,pb:B?edgePoint(B,ca):p1,heads:m.heads||{},hs:m.hs};
      const n=connectorStroke(s,conn); arrowMeta.set(n,{S:[conn.pa,conn.pb],heads:conn.heads,hs:conn.hs}); born.set(n,born.get(s));
      touched=true; return n;
    }
    if(!s.conn) return s;
    // existing connector: follow what it is attached to (an end whose target is gone stays where it was)
    const c=s.conn, A=c.a&&byId.get(c.a), B=c.b&&byId.get(c.b);
    const ca=A?centerOf(A):c.pa, cb=B?centerOf(B):c.pb;
    const pa=A?edgePoint(A,cb):c.pa, pb=B?edgePoint(B,ca):c.pb;
    if(dist(pa,c.pa)<0.5&&dist(pb,c.pb)<0.5&&!!A===!!c.a&&!!B===!!c.b) return s;
    const n=connectorStroke(s,{...c,a:A?c.a:null,b:B?c.b:null,pa,pb});
    arrowMeta.set(n,{S:[pa,pb],heads:c.heads||{},hs:c.hs}); touched=true; return n;
  });
  if(touched) doc.strokes=strokes;
});
// while dragging a selection, draw where attached connectors will go
on('render',c=>{
  if(!sel||!action||(action.type!=='msel'&&action.type!=='ssel')) return;
  const m=sel.m, moved=new Set([...sel.ids,...sel.itemIds]);
  const tf=o=>{ const b=objBB(o); const t=(x,y)=>[m.ax+(x-m.ax)*m.sx+m.dx,m.ay+(y-m.ay)*m.sy+m.dy]; const [x0,y0]=t(b[0],b[1]),[x1,y1]=t(b[2],b[3]); return {bb:[x0,y0,x1,y1],shape:o.shape,type:o.type}; };
  const byId=new Map(); for(const o of doc.strokes) byId.set(o.id,o); for(const i of doc.items) byId.set(i.id,i);
  const ghost=o=>{ const g=moved.has(o.id)?tf(o):{bb:objBB(o),shape:o.shape,type:o.type}; return {...g,x:g.bb[0],y:g.bb[1],w:g.bb[2]-g.bb[0],h:g.bb[3]-g.bb[1]}; };
  for(const s of doc.strokes){
    if(!s.conn||moved.has(s.id)) continue; const C=s.conn;
    if(!(C.a&&moved.has(C.a))&&!(C.b&&moved.has(C.b))) continue;
    const A=C.a&&byId.get(C.a), B=C.b&&byId.get(C.b), ga=A&&ghost(A), gb=B&&ghost(B);
    const ctr=g=>[(g.bb[0]+g.bb[2])/2,(g.bb[1]+g.bb[3])/2], edge=(g,to)=>edgePoint({...g,bb:g.bb},to);
    const pa=ga?edge(ga,gb?ctr(gb):C.pb):C.pa, pb=gb?edge(gb,ga?ctr(ga):C.pa):C.pb;
    c.save(); c.globalAlpha=0.5; drawStroke(c,{tool:s.tool,color:s.color,size:s.size,pts:buildArrow([pa,pb],avgP(s.pts),s.size,C.heads||{},C.hs)},paper(),view.zoom*dpr,true); c.restore();
  }
});

/* ---------- fill: selection bar + bucket tool ---------- */
const fillable=o=>o.type==='sticky'||(!o.type&&isClosedShape(o));
on('boot',()=>{
  const b=document.createElement('button'); b.dataset.act='fill'; b.textContent='Preenchimento'; b.hidden=true;
  $('#selBar').insertBefore(b,$('#selBar [data-act=order]'));
  const t=document.createElement('button'); t.className='ib tool'; t.dataset.tool='bucket'; t.title='Balde: preencher forma (G)'; t.innerHTML=ic('bucket');
  t.onclick=()=>{ closePop(); setTool('bucket'); };
  $('#toolbar [data-tool=lasso]').after(t);
});
on('selbar',bar=>{ bar.querySelector('[data-act=fill]').hidden=!ordered(doc).some(o=>(o.type?sel.itemIds:sel.ids).has(o.id)&&fillable(o)); });
function fillSel(color){
  mapSel(s=>isClosedShape(s)?makeStroke({...s,fill:color||undefined}):s, i=>i.type==='sticky'&&color?{...i,color}:i);
}
on('selaction',(act,btn)=>{
  if(act!=='fill') return;
  pop.className='pop pad'; pop.innerHTML='<h4>Preenchimento</h4>';
  const none=document.createElement('button'); none.className='btn ghost'; none.style.width='100%'; none.style.marginBottom='8px'; none.textContent='Sem preenchimento';
  none.onclick=()=>{ fillSel(null); closePop(); }; pop.append(none);
  const box=document.createElement('div'); box.className='swatches';
  for(const c of [...HL,...INK]){ const s=document.createElement('button'); s.className='swatch'; s.style.setProperty('--c',c); s.onclick=()=>{ fillSel(c); closePop(); }; box.append(s); }
  pop.append(box); openPop(btn);
});
function isLoop(s){ // hand-drawn closed outline
  if(s.shape||s.tool==='highlighter'||s.pts.length<30) return false;
  const P=s.pts, a=[P[0],P[1]], b=[P[P.length-3],P[P.length-2]], diag=Math.hypot(s.bb[2]-s.bb[0],s.bb[3]-s.bb[1]);
  return diag>30&&dist(a,b)<Math.max(20,diag*0.2);
}
on('pointerdown',e=>{
  if(settings.tool!=='bucket'||e.button!==0&&e.pointerType==='mouse') return false;
  const p=localPt(e), color=tc('pen').color;
  for(const o of [...ordered(doc)].reverse()){
    if(o.type==='sticky'){ const r=itemRect(o); if(p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h){ const bI=doc.items; doc.items=bI.map(i=>i===o?{...i,color:stickyColor(color)}:i); commit(doc.strokes,bI); return true; } continue; }
    if(o.type||o.tool==='highlighter') continue;
    if(!bbHit(o.bb,[p.x,p.y,p.x,p.y])) continue;
    const closed=isClosedShape(o)||isLoop(o);
    if(closed&&pointInPoly(p.x,p.y,polyOf(o))){
      const bS=doc.strokes; doc.strokes=bS.map(s=>s===o?makeStroke({...s,shape:s.shape||'free',fill:color}):s); commit(bS,doc.items); return true;
    }
  }
  toast('Toque dentro de uma forma fechada ou de um post-it');
  return true;
});
on('key',e=>{ if(!e.ctrlKey&&!e.metaKey&&e.key.toLowerCase()==='g'){ setTool('bucket'); return true; } });

/* ---------- text inside a closed shape ---------- */
on('pointerdown',e=>{
  if(settings.tool!=='text'||editing) return false;
  const p=localPt(e);
  if(doc.items.some(it=>it.type==='text'&&(r=>p.x>=r.x-6&&p.x<=r.x+r.w+6&&p.y>=r.y-6&&p.y<=r.y+r.h+6)(itemRect(it)))) return false;
  const shape=[...ordered(doc)].reverse().find(o=>!o.type&&isClosedShape(o)&&bbHit(o.bb,[p.x,p.y,p.x,p.y])&&pointInPoly(p.x,p.y,polyOf(o)));
  if(!shape) return false;
  const b=shape.bb, pad=Math.min(24,(b[2]-b[0])*0.12), size=tc('text').size;
  startEdit({id:uid(),type:'text',align:'center',x:r2(b[0]+pad),y:r2((b[1]+b[3])/2-size*0.65),w:r2(Math.max(40,b[2]-b[0]-2*pad)),text:'',size,color:tc('text').color,z:newZ()},true);
  return true;
});
