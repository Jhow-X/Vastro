'use strict';
/* ================= Post-its, tables, text formatting =================
   sticky: {type:'sticky', x,y,w,h, color (paper), text, textColor, size, rich?}
   table:  {type:'table', x,y,w,h, cols:[widths], rows:[heights], cells:[[text]], size, color, head?}
   Their text is edited with the core text editor through a stand-in text item (editing.target = item id). */
const PAD=16, CELL_PAD=8;
const STICKY_COLORS=['#fef08a','#bbf7d0','#bfdbfe','#fbcfe8','#fed7aa','#ddd6fe','#e5e7eb'];
const sumOf=a=>a.reduce((x,y)=>x+y,0);
function stickyColor(c){ // any color → a light paper tone
  if(STICKY_COLORS.includes(c)||HL.includes(c)) return c;
  const [r,g,b]=hexRgb(c), m=v=>Math.round(v+(255-v)*0.72);
  return '#'+[m(r),m(g),m(b)].map(v=>v.toString(16).padStart(2,'0')).join('');
}
const editingTarget=id=>editing&&editing.target===id;

/* ---------- post-it ---------- */
const stickyText=it=>({type:'text',text:it.text||'',x:it.x+PAD,y:it.y+PAD,w:it.w-2*PAD,size:it.size,color:it.textColor||'#1f2937',rich:it.rich,font:it.font});
itemRenderers.sticky=(c,it)=>{
  c.save(); c.shadowColor='rgba(0,0,0,.18)'; c.shadowBlur=10; c.shadowOffsetY=3;
  c.fillStyle=it.color; c.fillRect(it.x,it.y,it.w,it.h); c.restore();
  c.fillStyle='rgba(0,0,0,.05)'; c.fillRect(it.x,it.y,it.w,Math.min(18,it.h*0.08)); // the glued strip
  if(!editingTarget(it.id)&&it.text){ c.save(); c.beginPath(); c.rect(it.x,it.y,it.w,it.h); c.clip(); drawItem(c,stickyText(it)); c.restore(); }
};
svgRenderers.sticky=it=>`<rect x="${n2(it.x)}" y="${n2(it.y)}" width="${n2(it.w)}" height="${n2(it.h)}" fill="${it.color}"/>`+(it.text?textSvg(stickyText(it),it.x+PAD,it.y+PAD,it.w-2*PAD):'');
itemTransforms.sticky=(n,i,m)=>{ n.size=m.sx===m.sy?r2(i.size*m.sx):i.size; };
itemEditors.sticky=it=>{
  const t=stickyText(it);
  startEdit({...t,id:'edit-'+it.id},false,{target:it.id,onCommit:(text,ed)=>{
    const bI=doc.items, cur=bI.find(i=>i.id===it.id); if(!cur) return;
    const n={...cur,text,rich:ed.rich||undefined,textColor:ed.color};
    n.h=Math.max(cur.h,textH(stickyText(n))+2*PAD); // grows to fit the text
    doc.items=bI.map(i=>i===cur?n:i); commit(doc.strokes,bI);
  }});
};
function insertSticky(){
  const w=240, x=r2(view.x+cw/view.zoom/2-w/2), y=r2(view.y+ch/view.zoom/2-w/2);
  const it={id:uid(),type:'sticky',x,y,w,h:w,color:settings.stickyColor||STICKY_COLORS[0],text:'',size:24,textColor:'#1f2937',z:newZ()};
  const bI=doc.items; doc.items=bI.concat(it); commit(doc.strokes,bI);
  setTool('text'); itemEditors.sticky(it);
}

/* ---------- table ---------- */
const cellText=(it,r,c,x,y)=>({type:'text',text:it.cells[r][c]||'',x:x+CELL_PAD,y:y+CELL_PAD*0.75,w:it.cols[c]-2*CELL_PAD,size:it.size,color:it.color,rich:true,bold:!!(it.head&&r===0)});
function cellAt(it,x,y){
  let cx=it.x,cy=it.y,c=-1,r=-1;
  for(let i=0;i<it.cols.length;i++){ if(x>=cx&&x<cx+it.cols[i]){ c=i; break; } cx+=it.cols[i]; }
  for(let i=0;i<it.rows.length;i++){ if(y>=cy&&y<cy+it.rows[i]){ r=i; break; } cy+=it.rows[i]; }
  return r<0||c<0?null:[r,c];
}
const cellOrigin=(it,r,c)=>[it.x+sumOf(it.cols.slice(0,c)),it.y+sumOf(it.rows.slice(0,r))];
itemRenderers.table=(c,it)=>{
  const [r0,g0,b0]=hexRgb(it.color);
  if(it.head){ c.fillStyle=`rgba(${r0},${g0},${b0},.08)`; c.fillRect(it.x,it.y,it.w,it.rows[0]); }
  c.strokeStyle=`rgba(${r0},${g0},${b0},.45)`; c.lineWidth=1.2; c.beginPath();
  let y=it.y; for(let r=0;r<=it.rows.length;r++){ c.moveTo(it.x,y); c.lineTo(it.x+it.w,y); y+=it.rows[r]||0; }
  let x=it.x; for(let k=0;k<=it.cols.length;k++){ c.moveTo(x,it.y); c.lineTo(x,it.y+it.h); x+=it.cols[k]||0; }
  c.stroke();
  for(let r=0;r<it.rows.length;r++) for(let k=0;k<it.cols.length;k++){
    if(!it.cells[r][k]||(editing&&editing.target===it.id&&editing.cell[0]===r&&editing.cell[1]===k)) continue;
    const [cx,cy]=cellOrigin(it,r,k); c.save(); c.beginPath(); c.rect(cx,cy,it.cols[k],it.rows[r]); c.clip(); drawItem(c,cellText(it,r,k,cx,cy)); c.restore();
  }
};
svgRenderers.table=it=>{
  let out=`<g stroke="${it.color}" stroke-opacity=".45" fill="none"><rect x="${n2(it.x)}" y="${n2(it.y)}" width="${n2(it.w)}" height="${n2(it.h)}"/>`;
  let y=it.y; for(const h of it.rows.slice(0,-1)){ y+=h; out+=`<line x1="${n2(it.x)}" y1="${n2(y)}" x2="${n2(it.x+it.w)}" y2="${n2(y)}"/>`; }
  let x=it.x; for(const w of it.cols.slice(0,-1)){ x+=w; out+=`<line x1="${n2(x)}" y1="${n2(it.y)}" x2="${n2(x)}" y2="${n2(it.y+it.h)}"/>`; }
  out+='</g>';
  for(let r=0;r<it.rows.length;r++) for(let k=0;k<it.cols.length;k++) if(it.cells[r][k]){ const [cx,cy]=cellOrigin(it,r,k); out+=textSvg({...cellText(it,r,k,cx,cy),rich:false,text:it.cells[r][k]},cx+CELL_PAD,cy+CELL_PAD*0.75,it.cols[k]-2*CELL_PAD); }
  return out;
};
itemTransforms.table=(n,i,m)=>{ n.cols=i.cols.map(v=>r2(v*m.sx)); n.rows=i.rows.map(v=>r2(v*m.sy)); n.w=sumOf(n.cols); n.h=sumOf(n.rows); n.size=m.sx===m.sy?r2(i.size*m.sx):i.size; };
function fitRows(t){ // every row tall enough for its text
  const minH=t.size*1.3+CELL_PAD*1.5;
  t.rows=t.rows.map((h,r)=>Math.max(minH,...t.cells[r].map((txt,k)=>txt?textH(cellText(t,r,k,0,0))+CELL_PAD*1.5:0),Math.min(h,minH)));
  t.w=sumOf(t.cols); t.h=sumOf(t.rows); return t;
}
function updateTable(id,fn){ const bI=doc.items, cur=bI.find(i=>i.id===id); if(!cur) return null; const n=fitRows(fn({...cur,cells:cur.cells.map(r=>r.slice()),cols:cur.cols.slice(),rows:cur.rows.slice()})); doc.items=bI.map(i=>i===cur?n:i); commit(doc.strokes,bI); return n; }
function editCell(id,r,c){
  const it=doc.items.find(i=>i.id===id); if(!it) return;
  const [cx,cy]=cellOrigin(it,r,c), t=cellText(it,r,c,cx,cy);
  startEdit({...t,text:it.cells[r][c]||'',id:'edit-'+id},false,{target:id,cell:[r,c],
    onCommit:text=>{ if(text!==(it.cells[r][c]||'')) updateTable(id,t=>{ t.cells[r][c]=text; return t; }); },
    onTab:back=>{
      commitText();
      const cur=doc.items.find(i=>i.id===id); let nr=r, nc=c+(back?-1:1);
      if(nc>=cur.cols.length){ nc=0; nr++; } if(nc<0){ nc=cur.cols.length-1; nr--; }
      if(nr<0) return;
      if(nr>=cur.rows.length) updateTable(id,t=>{ t.cells.push(t.cols.map(()=> '')); t.rows.push(0); return t; });
      editCell(id,nr,nc);
    }});
}
itemEditors.table=(it,p)=>{ const cell=p&&cellAt(it,p.x,p.y)||[0,0]; editCell(it.id,cell[0],cell[1]); };
function insertTable(){
  const cols=[160,160,160], rows=[0,0,0], x=r2(view.x+cw/view.zoom/2-240), y=r2(view.y+ch/view.zoom/2-70);
  const t=fitRows({id:uid(),type:'table',x,y,cols,rows,cells:rows.map(()=>cols.map(()=> '')),size:20,color:'#1f2937',head:true,z:newZ()});
  const bI=doc.items; doc.items=bI.concat(t); commit(doc.strokes,bI);
  setTool('text'); editCell(t.id,0,0);
}
const singleTable=()=>{ if(!sel||sel.ids.size||sel.itemIds.size!==1) return null; const it=doc.items.find(i=>sel.itemIds.has(i.id)); return it&&it.type==='table'?it:null; };
on('boot',()=>{
  const del=$('#selBar [data-act=del]');
  for(const [act,label] of [['row+','+ Linha'],['col+','+ Coluna'],['row-','− Linha'],['col-','− Coluna'],['head','Cabeçalho']]){ const b=document.createElement('button'); b.dataset.act=act; b.textContent=label; b.hidden=true; $('#selBar').insertBefore(b,del); }
});
on('selbar',bar=>{ const t=singleTable(); for(const a of ['row+','col+','row-','col-','head']) bar.querySelector(`[data-act="${a}"]`).hidden=!t; });
on('selaction',act=>{
  const t=singleTable(); if(!t) return;
  const n=updateTable(t.id,x=>{
    if(act==='row+'){ x.cells.push(x.cols.map(()=> '')); x.rows.push(0); }
    else if(act==='col+'){ x.cells.forEach(r=>r.push('')); x.cols.push(140); }
    else if(act==='row-'&&x.rows.length>1){ x.cells.pop(); x.rows.pop(); }
    else if(act==='col-'&&x.cols.length>1){ x.cells.forEach(r=>r.pop()); x.cols.pop(); }
    else if(act==='head') x.head=!x.head;
    return x;
  });
  if(n) setSel([],[n.id]);
});

insertMenuItems.push(
  {label:'Post-it',icon:'sticky',action:insertSticky},
  {label:'Tabela',icon:'table',action:insertTable},
);

/* ---------- text formatting bar (while editing text) ---------- */
const FMT=[['b','<b>N</b>','Negrito (Ctrl+B)'],['i','<i>I</i>','Itálico (Ctrl+I)'],['h','T<sub>1</sub>','Título'],['ul','•','Lista'],['ol','1.','Lista numerada'],['ck','☐','Checklist']];
on('boot',()=>{
  const bar=document.createElement('div'); bar.id='fmtBar'; bar.className='floatbar'; bar.hidden=true;
  bar.innerHTML=FMT.map(([k,l,t])=>`<button data-f="${k}" title="${t}">${l}</button>`).join('');
  bar.addEventListener('mousedown',e=>e.preventDefault()); // keep the focus in the text
  bar.onclick=e=>{ const b=e.target.closest('[data-f]'); if(b) applyFormat(b.dataset.f); };
  $('#stage').append(bar);
  ta.addEventListener('keydown',e=>{ if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&editing){ const k=e.key.toLowerCase(); if(k==='b'||k==='i'){ e.preventDefault(); applyFormat(k); } } },true);
});
function applyFormat(f){
  if(!editing) return;
  const v=ta.value, s0=ta.selectionStart, s1=ta.selectionEnd;
  if(f==='b'||f==='i'){
    const mk=f==='b'?'**':'*', sel=v.slice(s0,s1)||'texto';
    ta.value=v.slice(0,s0)+mk+sel+mk+v.slice(s1); ta.setSelectionRange(s0+mk.length,s0+mk.length+sel.length);
  } else {
    const prefix={h:'# ',ul:'- ',ol:'1. ',ck:'[ ] '}[f], ls=v.lastIndexOf('\n',s0-1)+1, line=v.slice(ls).split('\n')[0];
    const strip=line.replace(/^(#\s+|[-•]\s+|\d+[.)]\s+|\[[ xX]\]\s?)/,''), had=line.startsWith(prefix);
    const nl=(had?'':prefix)+strip; ta.value=v.slice(0,ls)+nl+v.slice(ls+line.length);
    const caret=ls+nl.length; ta.setSelectionRange(caret,caret);
  }
  editing.item.rich=true; ta.focus(); positionEditor();
}
on('editstart',ed=>{ $('#fmtBar').hidden=!!ed.cell; });
on('editpos',ed=>{
  const bar=$('#fmtBar'); if(bar.hidden) return;
  const r=ta.getBoundingClientRect(), sr=stageRect;
  bar.style.left=clamp(r.left-sr.left,8,cw-bar.offsetWidth-8)+'px'; bar.style.top=Math.max(8,r.top-sr.top-bar.offsetHeight-12)+'px';
});
on('editend',()=>{ $('#fmtBar').hidden=true; });
// Enter continues a list / checklist on the next line
ta.addEventListener('keydown',e=>{
  if(e.key!=='Enter'||e.ctrlKey||e.shiftKey||!editing||!editing.item.rich) return;
  const v=ta.value, s0=ta.selectionStart, ls=v.lastIndexOf('\n',s0-1)+1, line=v.slice(ls,s0);
  const m=/^([-•]\s+|\d+[.)]\s+|\[[ xX]\]\s?)(.*)$/.exec(line); if(!m) return;
  e.preventDefault();
  if(!m[2].trim()){ ta.value=v.slice(0,ls)+v.slice(s0); ta.setSelectionRange(ls,ls); positionEditor(); return; } // empty item ends the list
  let next=m[1]; const num=/^(\d+)([.)]\s+)$/.exec(next); if(num) next=(+num[1]+1)+num[2]; if(/^\[/.test(next)) next='[ ] ';
  ta.value=v.slice(0,s0)+'\n'+next+v.slice(s0); const c=s0+1+next.length; ta.setSelectionRange(c,c); positionEditor();
},true);

// tapping a checklist box (laço or texto tool) ticks it
on('pointerdown',e=>{
  if(settings.tool!=='lasso'&&settings.tool!=='text'||editing) return false;
  const p=localPt(e);
  for(const it of [...ordered(doc)].reverse()){
    if(it.type!=='text'&&it.type!=='sticky') continue;
    const t=it.type==='sticky'?stickyText(it):it, para=richCheckAt(t,p.x,p.y); if(para<0) continue;
    const lines=it.text.split('\n'); lines[para]=lines[para].replace(/^\[([ xX])\]/,(m0,x)=>x===' '?'[x]':'[ ]');
    const bI=doc.items; doc.items=bI.map(i=>i===it?{...i,text:lines.join('\n')}:i); commit(doc.strokes,bI); return true;
  }
  return false;
});
