'use strict';
/* ================= Pen feel and quick access =================
   - Stabilizer (settings.stabilizer, px): the ink trails the pen on a short "string" (applied in core addPoint).
   - Pressure curve (settings.pressureGamma, settings.pressureMin): applied by pressureOf in core.
   - Eyedropper: picks a color from the board.
   - Favorite pens: a side bar of saved pens (type + color + size), one tap to switch. */

/* ---------- settings in the pen panel ---------- */
on('toolpop',(t,pop)=>{
  if(t!=='pen'&&t!=='highlighter') return;
  pop.insertAdjacentHTML('beforeend','<hr>');
  pop.append(slider('Estabilizador',0,40,1,settings.stabilizer||0,v=>v?v+'px':'off',v=>{ settings.stabilizer=v; saveSettings(); }));
  if(t!=='pen'||!penType().pressure) return;
  const wrap=document.createElement('div'); wrap.className='curve';
  const cv=document.createElement('canvas'); cv.width=120; cv.height=80;
  const draw=()=>{ const c=cv.getContext('2d'); c.clearRect(0,0,120,80); c.strokeStyle='rgba(128,128,128,.4)'; c.strokeRect(0.5,0.5,119,79);
    c.strokeStyle=getComputedStyle(document.documentElement).getPropertyValue('--accent'); c.lineWidth=2.5; c.beginPath();
    for(let i=0;i<=40;i++){ const x=i/40, y=pressureOf(x); c[i?'lineTo':'moveTo'](x*118+1,79-y*78); } c.stroke(); };
  const g2s=g=>Math.round(Math.log(g)/Math.log(2.5)*50+50), s2g=v=>Math.pow(2.5,(v-50)/50); // 0..100 ↔ gamma 0.4..2.5
  const col=document.createElement('div');
  col.append(slider('Pressão',0,100,1,g2s(settings.pressureGamma||1),v=>v<45?'macia':v>55?'firme':'normal',v=>{ settings.pressureGamma=s2g(v); saveSettings(); draw(); }));
  col.append(slider('Mínimo',0,50,1,Math.round((settings.pressureMin||0)*100),v=>v+'%',v=>{ settings.pressureMin=v/100; saveSettings(); draw(); }));
  wrap.append(cv,col); pop.append(wrap); draw();
});

/* ---------- eyedropper ---------- */
let dropper=null; // callback while picking
on('palette',(box,fam,onChange)=>{
  const b=document.createElement('button'); b.className='swatch dropper'; b.title='Conta-gotas: pegar uma cor do quadro'; b.innerHTML=ic('dropper');
  b.onclick=()=>{ closePop(); dropper=c=>{ pickColor(c); onChange&&onChange(); }; mainCv.classList.add('picking'); toast('Toque numa cor do quadro',2500); };
  box.append(b);
});
on('pointerdown',e=>{
  if(!dropper) return false;
  const x=Math.round((e.clientX-stageRect.left)*dpr), y=Math.round((e.clientY-stageRect.top)*dpr);
  const [r,g,b]=mctx.getImageData(x,y,1,1).data, hex='#'+[r,g,b].map(v=>v.toString(16).padStart(2,'0')).join('');
  const cb=dropper; dropper=null; mainCv.classList.remove('picking'); cb(hex); toast('Cor '+hex);
  return true;
});

/* ---------- favorite pens ---------- */
if(!settings.favPens) settings.favPens=[
  {tool:'pen',penType:'fountain',color:'#1f2937',size:3},{tool:'pen',penType:'ball',color:'#2563eb',size:2.5},
  {tool:'pen',penType:'brush',color:'#dc2626',size:8},{tool:'highlighter',color:'#fde047',size:22},
];
if(settings.showFavs===undefined) settings.showFavs=true;
const favStroke=f=>f.tool==='highlighter'?'highlighter':(PEN_TYPES.find(p=>p.id===f.penType)||PEN_TYPES[0]).stroke;
const isCurrentFav=f=>settings.tool===f.tool&&(f.tool==='highlighter'?tc('highlighter').color===f.color&&tc('highlighter').size===f.size:settings.penType===f.penType&&tc('pen').color===f.color&&penSize()===f.size);
function useFav(f){
  if(f.tool==='highlighter'){ tc('highlighter').color=f.color; tc('highlighter').size=f.size; }
  else { settings.penType=f.penType; tc('pen').color=f.color; settings.penSizes[f.penType]=f.size; }
  const r=settings.recent[colorFamily(f.tool)]; if(!r.includes(f.color)){ r.unshift(f.color); r.length=3; }
  setTool(f.tool); saveSettings(); renderFavs();
}
function addFav(){
  const t=settings.tool;
  if(t!=='pen'&&t!=='highlighter'){ toast('Escolha uma caneta ou o marca-texto para salvar'); return; }
  const f=t==='pen'?{tool:'pen',penType:settings.penType,color:tc('pen').color,size:penSize()}:{tool:'highlighter',color:tc('highlighter').color,size:tc('highlighter').size};
  if(settings.favPens.some(x=>JSON.stringify(x)===JSON.stringify(f))){ toast('Essa caneta já está nas favoritas'); return; }
  settings.favPens.push(f); if(settings.favPens.length>10) settings.favPens.shift();
  saveSettings(); renderFavs(); toast('Caneta salva nas favoritas');
}
function renderFavs(){
  const bar=$('#favBar'); if(!bar) return;
  bar.hidden=!settings.showFavs||!board;
  if(bar.hidden) return;
  bar.innerHTML='';
  settings.favPens.forEach((f,i)=>{
    const b=document.createElement('button'); b.className='fav-pen'+(isCurrentFav(f)?' on':''); b.title='Toque para usar · botão direito para remover';
    const cv=document.createElement('canvas'); b.append(cv);
    b.onclick=()=>useFav(f);
    b.oncontextmenu=e=>{ e.preventDefault(); settings.favPens.splice(i,1); saveSettings(); renderFavs(); };
    bar.append(b); requestAnimationFrame(()=>drawSample(cv,favStroke(f),Math.min(f.size,f.tool==='highlighter'?14:8),f.color,false));
  });
  const add=document.createElement('button'); add.className='ib'; add.title='Salvar a caneta atual'; add.innerHTML=ic('plus'); add.onclick=addFav; bar.append(add);
}
on('boot',()=>{ const bar=document.createElement('div'); bar.id='favBar'; bar.className='bar'; bar.hidden=true; $('#editor').append(bar); });
on('open',renderFavs);
on('close',()=>{ const b=$('#favBar'); if(b) b.hidden=true; });
moreMenuItems.push(()=>[{label:'Canetas favoritas na lateral',icon:'pens',check:!!settings.showFavs,action:()=>{ settings.showFavs=!settings.showFavs; saveSettings(); renderFavs(); }}]);
// keep the highlight in step with the current pen
{ const base=updateToolbar; updateToolbar=function(){ base(); renderFavsSoon(); }; }
let favT=0; function renderFavsSoon(){ clearTimeout(favT); favT=setTimeout(renderFavs,60); }
