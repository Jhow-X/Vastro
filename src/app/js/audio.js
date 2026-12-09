'use strict';
/* ================= Audio recording synced with the ink (like Notability) =================
   While recording, every stroke gets rec = {id, t} (recording id, ms since it started).
   Recordings live in the 'audio' store ({id, board, created, dur, mime, data: data URL}) and are listed in
   doc.meta.recordings. Playing one back fades the ink written after the current moment; with the laço tool,
   tapping a stroke jumps the audio to when it was written. */
let recState=null;   // {id, t0, recorder, chunks, stream}
let player=null;     // {id, audio: HTMLAudioElement}

on('drawstart',a=>{ if(recState) a.live.rec={id:recState.id,t:Math.round(now()-recState.t0)}; });

async function startRecording(){
  if(recState) return;
  let stream;
  try{ stream=await navigator.mediaDevices.getUserMedia({audio:true}); }
  catch(e){ toast('Sem acesso ao microfone: '+(e.message||e.name),4000); return; }
  const mime=MediaRecorder.isTypeSupported('audio/webm;codecs=opus')?'audio/webm;codecs=opus':'';
  const recorder=new MediaRecorder(stream,mime?{mimeType:mime}:undefined), chunks=[];
  recorder.ondataavailable=e=>{ if(e.data.size) chunks.push(e.data); };
  recState={id:uid(),t0:now(),recorder,chunks,stream,board:board.id};
  recorder.start(1000); stopPlayback(); renderAudioBar();
  recState.timer=setInterval(renderAudioBar,500);
}
async function stopRecording(){
  const r=recState; if(!r) return; recState=null; clearInterval(r.timer);
  await new Promise(res=>{ r.recorder.onstop=res; r.recorder.stop(); });
  r.stream.getTracks().forEach(t=>t.stop());
  const blob=new Blob(r.chunks,{type:r.recorder.mimeType||'audio/webm'}), dur=Math.round(now()-r.t0);
  const data=await blobToDataURL(blob);
  await DB.put('audio',{id:r.id,board:r.board,created:Date.now(),dur,mime:blob.type,data});
  if(board&&board.id===r.board){
    doc.meta.recordings=(doc.meta.recordings||[]).concat({id:r.id,created:Date.now(),dur});
    isDirty=true; scheduleSave();
  }
  toast('Gravação salva');
  renderAudioBar();
}
async function playRecording(id,fromMs=0){
  if(recState) return;
  if(!player||player.id!==id){
    stopPlayback();
    const a=await DB.get('audio',id); if(!a){ toast('Áudio não encontrado'); return; }
    const audio=new Audio(a.data); player={id,audio,dur:a.dur};
    audio.addEventListener('ended',()=>{ renderAudioBar(); invalidate(); });
    strokeAlpha=s=>!player?null:(s.rec&&s.rec.id===player.id&&s.rec.t>player.audio.currentTime*1000?0.18:null);
  }
  player.audio.currentTime=fromMs/1000; await player.audio.play().catch(()=>{});
  tick();
}
function tick(){ if(!player) return; renderAudioBar(); invalidate(); if(!player.audio.paused) requestAnimationFrame(tick); }
function stopPlayback(){ if(player){ player.audio.pause(); player=null; strokeAlpha=null; invalidate(); } }
async function deleteRecording(id){
  if(!await confirmDlg('Apagar gravação?','O áudio será apagado. A escrita continua no quadro.','Apagar')) return;
  if(player&&player.id===id) stopPlayback();
  await DB.del('audio',id);
  doc.meta.recordings=(doc.meta.recordings||[]).filter(r=>r.id!==id); isDirty=true; scheduleSave(); renderAudioBar();
}
const fmtTime=ms=>{ const s=Math.max(0,Math.round(ms/1000)); return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`; };

function renderAudioBar(){
  const bar=$('#audioBar'); if(!bar) return;
  const recs=board?(doc.meta.recordings||[]):[];
  if(!board||(!recState&&!recs.length&&!player)){ bar.hidden=true; return; }
  bar.hidden=false;
  if(recState){ bar.innerHTML=`<span class="rec-dot"></span><b>Gravando</b><span class="t">${fmtTime(now()-recState.t0)}</span><button class="ib" data-a="stop" title="Parar">${ic('stop')}</button>`; }
  else {
    const cur=player?recs.find(r=>r.id===player.id):recs[recs.length-1];
    const playing=player&&!player.audio.paused, pos=player?player.audio.currentTime*1000:0, dur=cur?cur.dur:0;
    bar.innerHTML=`<button class="ib" data-a="${playing?'pause':'play'}" title="${playing?'Pausar':'Ouvir'}">${ic(playing?'pause':'play')}</button>
      <input type="range" min="0" max="${dur}" value="${Math.round(pos)}" data-a="seek">
      <span class="t">${fmtTime(pos)} / ${fmtTime(dur)}</span>
      ${recs.length>1?`<select data-a="pick">${recs.map((r,i)=>`<option value="${r.id}" ${cur&&r.id===cur.id?'selected':''}>Gravação ${i+1} · ${fmtTime(r.dur)}</option>`).join('')}</select>`:''}
      <button class="ib" data-a="del" title="Apagar gravação">${ic('trash')}</button>
      <button class="ib" data-a="close" title="Fechar o player">${ic('close')}</button>`;
    bar.dataset.cur=cur?cur.id:'';
  }
}
on('boot',()=>{
  const bar=document.createElement('div'); bar.id='audioBar'; bar.className='bar'; bar.hidden=true; $('#editor').append(bar);
  bar.addEventListener('click',e=>{
    const a=e.target.closest('[data-a]'); if(!a) return; const id=bar.dataset.cur;
    if(a.dataset.a==='stop') stopRecording();
    else if(a.dataset.a==='play') playRecording(id,player&&player.id===id?player.audio.currentTime*1000:0);
    else if(a.dataset.a==='pause'){ player.audio.pause(); renderAudioBar(); }
    else if(a.dataset.a==='del') deleteRecording(id);
    else if(a.dataset.a==='close'){ stopPlayback(); bar.hidden=true; }
  });
  bar.addEventListener('input',e=>{ if(e.target.dataset.a==='seek'){ const id=bar.dataset.cur; if(player&&player.id===id){ player.audio.currentTime=+e.target.value/1000; invalidate(); } else playRecording(id,+e.target.value); } });
  bar.addEventListener('change',e=>{ if(e.target.dataset.a==='pick'){ stopPlayback(); bar.dataset.cur=e.target.value; playRecording(e.target.value,0); } });
  const btn=document.createElement('button'); btn.className='ib'; btn.id='btnRec'; btn.title='Gravar áudio sincronizado com a escrita'; btn.innerHTML=ic('mic');
  btn.onclick=()=>recState?stopRecording():startRecording();
  $('#topbar .right').prepend(btn);
});
setInterval(()=>{ const b=$('#btnRec'); if(b) b.classList.toggle('rec',!!recState); },300);
on('open',()=>renderAudioBar());
on('close',()=>{ if(recState) stopRecording(); stopPlayback(); const bar=$('#audioBar'); if(bar) bar.hidden=true; });
// laço + tap on ink written during the recording being played → jump there
on('pointerdown',e=>{
  if(!player||settings.tool!=='lasso') return false;
  const p=localPt(e), tol=10/view.zoom;
  const hit=[...doc.strokes].reverse().find(s=>s.rec&&s.rec.id===player.id&&bbHit(s.bb,[p.x-tol,p.y-tol,p.x+tol,p.y+tol]));
  if(!hit) return false;
  playRecording(player.id,Math.max(0,hit.rec.t-1500)); return true;
});
