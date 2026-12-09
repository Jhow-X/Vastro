'use strict';
/* ================= Handwriting search + handwritten math =================
   A background indexer groups nearby ink into words/lines, asks the Windows recognizer what they say
   (in batches, through /recognize-batch) and keeps the result in doc.meta.index:
     [{ids:[stroke ids], text, bb:[x0,y0,x1,y1]}]
   That feeds: Ctrl+F inside a board, the library search (board.searchText) and the math feature:
   a line like "12 × 7 =" written by hand gets its result written next to it. */

let indexT=0, indexing=false;

function isWritingStroke(s){
  if(s.tool==='highlighter'||s.shape||s.conn) return false;
  const h=s.bb[3]-s.bb[1], w=s.bb[2]-s.bb[0];
  return h<260&&w<900;
}
// group strokes into lines of writing: overlapping vertically and close horizontally
function groupInk(strokes){
  const n=strokes.length, parent=strokes.map((_,i)=>i);
  const find=i=>parent[i]===i?i:(parent[i]=find(parent[i]));
  const order=strokes.map((s,i)=>i).sort((a,b)=>strokes[a].bb[0]-strokes[b].bb[0]);
  for(let a=0;a<n;a++){
    const A=strokes[order[a]].bb, ha=A[3]-A[1];
    for(let b=a+1;b<n;b++){
      const B=strokes[order[b]].bb, hb=B[3]-B[1], h=Math.max(ha,hb,12);
      if(B[0]-A[2]>h*1.3) break; // sorted by x: everything after is farther
      const ov=Math.min(A[3],B[3])-Math.max(A[1],B[1]);
      if(ov>Math.min(ha,hb,40)*0.3||(ov>-h*0.25&&B[0]<A[2])) parent[find(order[a])]=find(order[b]);
    }
  }
  const groups=new Map();
  strokes.forEach((s,i)=>{ const r=find(i); if(!groups.has(r)) groups.set(r,[]); groups.get(r).push(s); });
  return [...groups.values()];
}
function scheduleIndex(delay=2500){ clearTimeout(indexT); indexT=setTimeout(runIndex,delay); }
async function runIndex(){
  if(!board||!REC_ON||indexing||(action&&action.type==='draw')){ if(board) scheduleIndex(); return; }
  const meta=doc.meta, ids=new Set(doc.strokes.map(s=>s.id));
  let index=(meta.index||[]).filter(e=>e.ids.every(id=>ids.has(id)));
  const byId=new Map(doc.strokes.map(s=>[s.id,s]));
  for(const e of index) e.bb=unionBB(e.ids.map(id=>byId.get(id))); // the ink may have been moved
  const covered=new Set(index.flatMap(e=>e.ids));
  const fresh=doc.strokes.filter(s=>!covered.has(s.id)&&!pending.ids.has(s.id)&&isWritingStroke(s));
  const groups=fresh.length?groupInk(fresh).filter(g=>g.length<=120):[];
  let dirtyMeta=index.length!==(meta.index||[]).length;
  if(groups.length){
    indexing=true;
    try{
      const body={groups:groups.map(g=>{ const bb=unionBB(g); return {strokes:g.map(s=>{ const o=[]; for(let i=0;i<s.pts.length;i+=3) o.push(Math.round(s.pts[i]-bb[0]),Math.round(s.pts[i+1]-bb[1])); return o; })}; })};
      const r=await fetch('/recognize-batch',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
      if(r.ok){
        const {results}=await r.json(), arr=v=>Array.isArray(v)?v:(v==null?[]:[v]);
        const live=new Set(doc.strokes.map(s=>s.id));
        arr(results).forEach((res,i)=>{
          const g=groups[i]; if(!g.every(s=>live.has(s.id))) return;
          const words=arr(res.words).map(w=>({alts:arr(w.alts),x:w.x,y:w.y,w:w.w,h:w.h})).filter(w=>w.alts.length);
          const text=words.length?wordsToText(words.map(w=>({...w,x:w.x,y:w.y}))).text:'';
          index.push({ids:g.map(s=>s.id),text,bb:unionBB(g)});
        });
        dirtyMeta=true;
      }
    }catch(e){ console.warn('index',e); }
    indexing=false;
    if(!board) return;
  }
  if(dirtyMeta){
    meta.index=index; isDirty=true; scheduleSave(); // not an undoable edit
    doMath(index);
  }
  updateSearchText();
}
function updateSearchText(){
  if(!board) return;
  const parts=(doc.meta.index||[]).map(e=>e.text).filter(Boolean);
  for(const it of doc.items) if(it.text) parts.push(it.text);
  for(const it of doc.items) if(it.cells) parts.push(it.cells.flat().join(' '));
  const t=board.lock?null:parts.join('\n').slice(0,20000);
  if(t!==board.searchText){ board.searchText=t; isDirty=true; scheduleSave(); }
}
on('open',()=>{ if(REC_ON) scheduleIndex(800); });
on('change',()=>scheduleIndex());
on('close',()=>{ clearTimeout(indexT); closeFind(); });

/* ---------- handwritten math ---------- */
// "12 x 7 =" → 84. Only lines written in this session, only when they end with "=".
function mathExpr(text){
  let t=text.replace(/\s+/g,'').replace(/[×xX✕*]/g,'*').replace(/[÷:]/g,'/').replace(/[−–—]/g,'-')
    .replace(/[lI|]/g,'1').replace(/[oO]/g,'0').replace(/,/g,'.');
  if(!/^[-+*/().^0-9]+=$/.test(t)||!/\d[-+*/^]/.test(t)) return null;
  return t.slice(0,-1);
}
function evalExpr(src){ // tiny recursive-descent parser: + - * / ^ ( ) and unary minus
  let i=0; const peek=()=>src[i], eat=c=>src[i]===c&&++i;
  const num=()=>{ const m=/^\d+(\.\d+)?/.exec(src.slice(i)); if(!m) throw 0; i+=m[0].length; return parseFloat(m[0]); };
  const atom=()=>{ if(eat('-')) return -atom(); if(eat('(')){ const v=sum(); if(!eat(')')) throw 0; return v; } return num(); };
  const pow=()=>{ const b=atom(); return eat('^')?Math.pow(b,pow()):b; };
  const prod=()=>{ let v=pow(); for(;;){ if(eat('*')) v*=pow(); else if(eat('/')) v/=pow(); else return v; } };
  const sum=()=>{ let v=prod(); for(;;){ if(eat('+')) v+=prod(); else if(eat('-')) v-=prod(); else return v; } };
  const v=sum(); if(i!==src.length||!isFinite(v)) throw 0; return v;
}
function formatNum(v,comma){ const s=String(Math.round(v*1e6)/1e6); return comma?s.replace('.',','):s; }
function doMath(index){
  if(!settings.handMath) return;
  const items=[];
  for(const e of index){
    if(e.math||!e.text) continue;
    const strokes=doc.strokes.filter(s=>e.ids.includes(s.id));
    if(!strokes.length||!strokes.every(s=>born.has(s))) continue; // only ink written now
    const ex=mathExpr(e.text); if(!ex) continue;
    let v; try{ v=evalExpr(ex); }catch(err){ continue; }
    const h=e.bb[3]-e.bb[1], size=r2(clamp(h*0.8,14,200));
    const it={id:uid(),type:'text',font:'hand',x:r2(e.bb[2]+size*0.25),y:0,text:formatNum(v,e.text.includes(',')),size,color:strokes[0].color,z:newZ(),mathOf:e.ids};
    fitTextWidth(it); it.y=r2((e.bb[1]+e.bb[3])/2-it.h/2);
    e.math=it.id; items.push(it);
  }
  // results whose expression was erased or rewritten go away too
  const live=new Set(doc.strokes.map(s=>s.id));
  const stale=doc.items.filter(it=>it.mathOf&&!it.mathOf.every(id=>live.has(id)));
  if(items.length||stale.length){
    const bI=doc.items, gone=new Set(stale.map(i=>i.id));
    doc.items=bI.filter(i=>!gone.has(i.id)).concat(items); commit(doc.strokes,bI);
  }
}
moreMenuItems.push(()=>[{label:'Calcular contas escritas à mão',icon:'calc',check:!!settings.handMath,action:()=>{ settings.handMath=!settings.handMath; saveSettings(); toast(settings.handMath?'Escreva uma conta terminando em "=" e o resultado aparece':'Contas automáticas desligadas'); if(settings.handMath) scheduleIndex(300); }}]);
if(settings.handMath===undefined) settings.handMath=true;

/* ---------- Ctrl+F inside a board ---------- */
let find=null; // {q, hits:[{bb,text}], cur}
function openFind(){
  const box=$('#findBox'); box.hidden=false; const inp=box.querySelector('input'); inp.focus(); inp.select();
  if(!REC_ON) $('#findInfo').textContent='Abra pelo Vastro.exe para buscar na escrita à mão';
}
function closeFind(){ find=null; const box=$('#findBox'); if(box) box.hidden=true; invalidateOverlay(); }
function runFind(q){
  const nq=normalize(q.trim());
  if(!nq){ find=null; $('#findInfo').textContent=''; invalidateOverlay(); return; }
  const hits=[];
  for(const e of doc.meta.index||[]) if(normalize(e.text).includes(nq)) hits.push({bb:e.bb,text:e.text});
  for(const it of doc.items){ const t=it.text||(it.cells?it.cells.flat().join(' '):''); if(t&&normalize(t).includes(nq)){ const r=itemRect(it); hits.push({bb:[r.x,r.y,r.x+r.w,r.y+r.h],text:t}); } }
  hits.sort((a,b)=>(a.bb[1]-b.bb[1])||(a.bb[0]-b.bb[0]));
  find={q:nq,hits,cur:0};
  $('#findInfo').textContent=hits.length?`1 de ${hits.length}`:'Nada encontrado';
  if(hits.length) goToHit(0); else invalidateOverlay();
}
function goToHit(i){
  if(!find||!find.hits.length) return;
  find.cur=(i+find.hits.length)%find.hits.length;
  const b=find.hits[find.cur].bb, cx=(b[0]+b[2])/2, cy=(b[1]+b[3])/2;
  const z=clamp(Math.min(cw/((b[2]-b[0])*4),ch/((b[3]-b[1])*6),1.5),MINZ,MAXZ);
  view.zoom=z; view.x=cx-cw/z/2; view.y=cy-ch/z/2; updateZoomLbl(); invalidate();
  $('#findInfo').textContent=`${find.cur+1} de ${find.hits.length}`;
}
on('overlay',c=>{
  if(!find||!find.hits.length) return;
  c.setTransform(dpr,0,0,dpr,0,0);
  find.hits.forEach((h,i)=>{ const b=h.bb, x0=(b[0]-view.x)*view.zoom-5, y0=(b[1]-view.y)*view.zoom-5, x1=(b[2]-view.x)*view.zoom+5, y1=(b[3]-view.y)*view.zoom+5;
    c.fillStyle=i===find.cur?'rgba(250,204,21,.35)':'rgba(250,204,21,.16)'; c.beginPath(); c.roundRect(x0,y0,x1-x0,y1-y0,6); c.fill();
    if(i===find.cur){ c.lineWidth=2; c.strokeStyle='#eab308'; c.stroke(); } });
});
on('boot',()=>{
  const box=document.createElement('div'); box.id='findBox'; box.className='bar'; box.hidden=true;
  box.innerHTML=`${ic('search')}<input placeholder="Buscar neste quadro (inclui escrita à mão)"><span id="findInfo"></span><button class="ib" data-d="-1" title="Anterior">${ic('up')}</button><button class="ib" data-d="1" title="Próximo">${ic('down')}</button><button class="ib" data-close title="Fechar">${ic('close')}</button>`;
  $('#editor').append(box);
  const inp=box.querySelector('input');
  inp.oninput=()=>runFind(inp.value);
  inp.onkeydown=e=>{ e.stopPropagation(); if(e.key==='Enter') goToHit(find?find.cur+(e.shiftKey?-1:1):0); if(e.key==='Escape') closeFind(); };
  box.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>goToHit(find?find.cur+ +b.dataset.d:0));
  box.querySelector('[data-close]').onclick=closeFind;
  const btn=document.createElement('button'); btn.className='ib'; btn.title='Buscar no quadro (Ctrl+F)'; btn.innerHTML=ic('search'); btn.onclick=openFind;
  $('#topbar .right').prepend(btn);
});
on('key',e=>{ if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='f'){ e.preventDefault(); openFind(); return true; } });
