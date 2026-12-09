'use strict';
/* ================= PDF in, PDF/SVG out =================
   Import: the server renders each page with the Windows PDF engine (Windows.Data.Pdf); every page becomes
   a locked image item ({locked:true, pdf:{doc,page,name,ptW,ptH}}) at the back, to write on.
   Export PDF: one page per frame if there are frames, else one per imported PDF page (ink included),
   else the whole board on one page. The PDF file is written here (JPEG pages, no library).
   Export SVG: vector strokes, text and images. */

insertMenuItems.push({label:'PDF para anotar…',icon:'pdf',action:()=>$('#filePdf').click()});
moreMenuItems.push(()=>[
  {label:'Exportar PDF',icon:'pdf',hint:'Ctrl+P',action:exportPDF},
  {label:'Exportar SVG (vetor)',icon:'download',action:exportSVG},
]);
on('key',e=>{ if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='p'){ e.preventDefault(); exportPDF(); return true; } });
on('boot',()=>{
  const inp=document.createElement('input'); inp.type='file'; inp.accept='application/pdf,.pdf'; inp.hidden=true; inp.id='filePdf';
  inp.onchange=()=>{ const f=inp.files[0]; if(f) importPDF(f); inp.value=''; };
  document.body.append(inp);
  const b=document.createElement('button'); b.dataset.act='lock'; b.hidden=true; $('#selBar').insertBefore(b,$('#selBar [data-act=del]'));
});
// "Destravar" / "Travar" on the selection bar for PDF pages and other locked items
on('selbar',bar=>{
  const b=bar.querySelector('[data-act=lock]'), its=doc.items.filter(i=>sel.itemIds.has(i.id));
  b.hidden=!its.length; if(!its.length) return;
  b.textContent=sel.locked?'Destravar':'Travar no fundo';
});
on('selaction',act=>{
  if(act!=='lock') return;
  const lock=!sel.locked;
  mapSel(s=>s,i=>({...i,locked:lock||undefined}));
  toast(lock?'Travado: dá para escrever por cima sem mover':'Destravado: agora dá para mover e redimensionar');
});

const blobToDataURL=b=>new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.onerror=rej; r.readAsDataURL(b); });

async function importPDF(file){
  if(!REC_ON){ toast('Abra pelo Vastro.exe para importar PDF',3500); return; }
  toast('Abrindo PDF…',60000);
  let info;
  try{
    const r=await fetch('/pdf-open',{method:'POST',body:file}); info=await r.json();
    if(!r.ok) throw new Error(info.error==='no-pdf'?'leitor de PDF do Windows indisponível':info.error);
  }catch(e){ toast('Não consegui abrir o PDF: '+e.message,4000); return; }
  const arr=v=>Array.isArray(v)?v:[v], sizes=arr(info.sizes);
  const docId=uid(), W=820, gap=40, x=r2(view.x+cw/view.zoom/2-W/2), items=[];
  const cb=contentBB(doc); let y=r2(cb?cb[3]+120:view.y+40); // below what is already on the board
  const zLow=ordered(doc).length?ordered(doc)[0].z:0;
  for(let i=0;i<info.pages;i++){
    toast(`Importando página ${i+1} de ${info.pages}…`,60000);
    const sz=sizes[i]||sizes[0], h=r2(W*sz.h/sz.w);
    const blob=await (await fetch(`/pdf-page?id=${info.id}&i=${i}&w=1700`)).blob();
    items.push({id:uid(),type:'image',src:await blobToDataURL(blob),x,y,w:W,h,z:zLow-info.pages+i,locked:true,
      pdf:{doc:docId,page:i,name:file.name,ptW:sz.w,ptH:sz.h}});
    y=r2(y+h+gap);
  }
  fetch(`/pdf-close?id=${info.id}`).catch(()=>{});
  const bI=doc.items; doc.items=bI.concat(items); commit(doc.strokes,bI);
  await loadImagesOf(doc);
  const f=items[0]; view.zoom=clamp(Math.min(cw/(f.w+80),2),MINZ,MAXZ); view.x=f.x-(cw/view.zoom-f.w)/2; view.y=f.y-30/view.zoom; updateZoomLbl(); invalidate();
  toast(`${info.pages} página(s) importada(s). Elas ficam travadas no fundo: é só escrever por cima.`,4000);
}

/* ---------- export PDF ---------- */
function exportRegions(){
  const frames=doc.items.filter(i=>i.type==='frame').sort((a,b)=>(a.n||0)-(b.n||0)||a.y-b.y||a.x-b.x);
  if(frames.length) return frames.map(f=>({bb:[f.x,f.y,f.x+f.w,f.y+f.h]}));
  const pages=doc.items.filter(i=>i.pdf).sort((a,b)=>a.pdf.doc===b.pdf.doc?a.pdf.page-b.pdf.page:a.y-b.y);
  if(pages.length) return pages.map(it=>({bb:[it.x,it.y,it.x+it.w,it.y+it.h],pt:[it.pdf.ptW,it.pdf.ptH]}));
  const bb=contentBB(doc); if(!bb) return [];
  const m=40; return [{bb:[bb[0]-m,bb[1]-m,bb[2]+m,bb[3]+m]}];
}
async function exportPDF(){
  commitText(); await loadImagesOf(doc);
  const regions=exportRegions(); if(!regions.length){ toast('O quadro está vazio'); return; }
  toast('Gerando PDF…',60000);
  const pages=[];
  renderMode='export';
  try{
    for(const r of regions){
      const w=r.bb[2]-r.bb[0], h=r.bb[3]-r.bb[1], s=Math.min(3,2200/Math.max(w,h));
      const cv=renderToCanvas(doc,paper(),r.bb,s);
      const jpeg=new Uint8Array(await (await new Promise(res=>cv.toBlob(res,'image/jpeg',0.9))).arrayBuffer());
      // page size in points: the original PDF size, or A4-wide keeping the region's proportions
      const pt=r.pt||(w>=h?[842,842*h/w]:[595,595*h/w]);
      pages.push({jpeg,pxW:cv.width,pxH:cv.height,ptW:pt[0],ptH:pt[1]});
    }
  } finally { renderMode='screen'; }
  download(`${safeName(board.title)}.pdf`,makePDF(pages));
  toast(`PDF com ${pages.length} página(s) exportado`);
}
// minimal PDF 1.4 writer: each page is one full-page JPEG
function makePDF(pages){
  const enc=new TextEncoder(), chunks=[], offs=[]; let len=0;
  const push=x=>{ const b=typeof x==='string'?enc.encode(x):x; chunks.push(b); len+=b.length; };
  const obj=(n,body)=>{ offs[n]=len; push(`${n} 0 obj\n`); body(); push('\nendobj\n'); };
  const f=v=>(+v).toFixed(2);
  push('%PDF-1.4\n');
  obj(1,()=>push('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2,()=>push(`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_,k)=>`${3+3*k} 0 R`).join(' ')}] >>`));
  pages.forEach((pg,k)=>{
    const P=3+3*k, C=P+1, I=P+2, cs=`q ${f(pg.ptW)} 0 0 ${f(pg.ptH)} 0 0 cm /Im0 Do Q`;
    obj(P,()=>push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${f(pg.ptW)} ${f(pg.ptH)}] /Resources << /XObject << /Im0 ${I} 0 R >> >> /Contents ${C} 0 R >>`));
    obj(C,()=>{ push(`<< /Length ${cs.length} >>\nstream\n`); push(cs); push('\nendstream'); });
    obj(I,()=>{ push(`<< /Type /XObject /Subtype /Image /Width ${pg.pxW} /Height ${pg.pxH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${pg.jpeg.length} >>\nstream\n`); push(pg.jpeg); push('\nendstream'); });
  });
  const xref=len, total=3+3*pages.length;
  push(`xref\n0 ${total}\n0000000000 65535 f \n`);
  for(let i=1;i<total;i++) push(String(offs[i]).padStart(10,'0')+' 00000 n \n');
  push(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(chunks,{type:'application/pdf'});
}

/* ---------- export SVG ---------- */
const n2=v=>Math.round(v*100)/100;
function strokeSvgPath(s){ // same geometry as buildPath, as an SVG path
  const P=s.pts, n=P.length/3; if(!n) return '';
  const CR=s.tool==='callig'?calligRadii(P,s.size):null, rad=i=>CR?CR[i]:widthAt(s.tool,s.size,P[i*3+2])/2;
  const circle=(x,y,r)=>`M${n2(x+r)} ${n2(y)}a${n2(r)} ${n2(r)} 0 1 0 ${n2(-2*r)} 0a${n2(r)} ${n2(r)} 0 1 0 ${n2(2*r)} 0Z`;
  let px=P[0],py=P[1],pr=rad(0), d=circle(px,py,pr);
  for(let i=1;i<n;i++){
    const x=P[i*3],y=P[i*3+1],r=rad(i),dx=x-px,dy=y-py,l=Math.hypot(dx,dy); if(l<0.05) continue;
    const nx=-dy/l, ny=dx/l;
    d+=`M${n2(px+nx*pr)} ${n2(py+ny*pr)}L${n2(px-nx*pr)} ${n2(py-ny*pr)}L${n2(x-nx*r)} ${n2(y-ny*r)}L${n2(x+nx*r)} ${n2(y+ny*r)}Z`+circle(x,y,r);
    px=x;py=y;pr=r;
  }
  return d;
}
function textSvg(it,x,y,w,align){
  const lines=layoutText(it), fam=esc(fontOf(it)).replace(/&quot;/g,"'");
  const ax=align==='center'?x+w/2:x, anchor=align==='center'?' text-anchor="middle"':'';
  return `<text font-family="${fam}" font-size="${n2(it.size)}" fill="${it.color}"${anchor}>`+lines.map((l,k)=>`<tspan x="${n2(ax)}" y="${n2(y+k*it.size*1.3+it.size*1.02)}">${esc(l)}</tspan>`).join('')+'</text>';
}
function exportSVG(){
  commitText();
  const bb=contentBB(doc); if(!bb){ toast('O quadro está vazio'); return; }
  const m=40, x=bb[0]-m, y=bb[1]-m, w=bb[2]-bb[0]+2*m, h=bb[3]-bb[1]+2*m, P=paper();
  const out=[`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${n2(x)} ${n2(y)} ${n2(w)} ${n2(h)}" width="${Math.round(w)}" height="${Math.round(h)}">`,
    `<rect x="${n2(x)}" y="${n2(y)}" width="${n2(w)}" height="${n2(h)}" fill="${P.bg}"/>`];
  for(const o of ordered(doc)){
    if(!o.type){
      if(o.fill&&isClosedShape(o)) out.push(`<polygon points="${polyOf(o).map(n2).join(' ')}" fill="${o.fill}" fill-opacity="0.9"/>`);
      const extra=o.tool==='highlighter'?` fill-opacity="${P.dark?0.5:0.42}"${P.dark?'':' style="mix-blend-mode:multiply"'}`:o.tool==='pencil'?' fill-opacity="0.92"':'';
      out.push(`<path d="${strokeSvgPath(o)}" fill="${o.color}"${extra}/>`);
    } else if(o.type==='image') out.push(`<image href="${o.src}" x="${n2(o.x)}" y="${n2(o.y)}" width="${n2(o.w)}" height="${n2(o.h)}" preserveAspectRatio="none"/>`);
    else if(o.type==='text') out.push(textSvg(o,o.x,o.y,o.w,o.align));
    else if(svgRenderers[o.type]) out.push(svgRenderers[o.type](o));
  }
  out.push('</svg>');
  download(`${safeName(board.title)}.svg`,new Blob([out.join('\n')],{type:'image/svg+xml'}));
  toast('SVG exportado');
}
