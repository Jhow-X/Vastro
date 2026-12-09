'use strict';
/* ================= Library: boards, folders, favorites, tags ================= */
// board fields used here: folder (folder id | null), fav (bool), tags (string[]), lock (see lock.js),
// searchText (handwriting + typed text, kept by search.js)
let folders=[];
let libFilter={kind:'all'}; // all | fav | locked | folder (id) | tag (name)

const fmtDate=t=>new Intl.DateTimeFormat('pt-BR',{day:'numeric',month:'short',year:new Date(t).getFullYear()!==new Date().getFullYear()?'numeric':undefined}).format(t);
const normalize=s=>(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');

async function loadLibrary(){
  [boards,folders]=await Promise.all([DB.all('boards'),DB.all('folders')]);
  folders.sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
  if(libFilter.kind==='folder'&&!folders.some(f=>f.id===libFilter.id)) libFilter={kind:'all'};
  renderLibrary();
}
function allTags(){ const m=new Map(); for(const b of boards) for(const t of b.tags||[]) m.set(t,(m.get(t)||0)+1); return [...m].sort((a,b)=>a[0].localeCompare(b[0],'pt-BR')); }
function inFilter(b){
  switch(libFilter.kind){
    case 'fav': return !!b.fav;
    case 'locked': return !!b.lock;
    case 'folder': return b.folder===libFilter.id;
    case 'tag': return (b.tags||[]).includes(libFilter.id);
    default: return true;
  }
}
// search: title, tags and (for boards without a password) what is written on them
function matches(b,q){
  if(!q) return {ok:true};
  if(normalize(b.title).includes(q)||(b.tags||[]).some(t=>normalize(t).includes(q))) return {ok:true};
  const txt=normalize(b.searchText);
  const i=txt.indexOf(q); if(i<0) return {ok:false};
  const raw=b.searchText||''; return {ok:true,snippet:raw.slice(Math.max(0,i-24),i+q.length+24)};
}

function renderSidebar(){
  const side=$('#libSide'), item=(kind,id,label,icon,count)=>{
    const on=libFilter.kind===kind&&(libFilter.id||null)===(id||null);
    return `<button class="side-item${on?' on':''}" data-kind="${kind}" data-id="${esc(id||'')}">${ic(icon)}<span>${esc(label)}</span>${count!=null?`<em>${count}</em>`:''}</button>`;
  };
  let h=item('all',null,'Todos os quadros','grid',boards.length)+item('fav',null,'Favoritos','star',boards.filter(b=>b.fav).length);
  if(boards.some(b=>b.lock)) h+=item('locked',null,'Com senha','lock',boards.filter(b=>b.lock).length);
  h+=`<div class="side-head"><span>Pastas</span><button class="ib" id="btnNewFolder" title="Nova pasta">${ic('plus')}</button></div>`;
  for(const f of folders) h+=item('folder',f.id,f.name,'folder',boards.filter(b=>b.folder===f.id).length);
  if(!folders.length) h+=`<p class="side-empty">Arraste quadros para uma pasta.</p>`;
  const tags=allTags();
  if(tags.length){ h+=`<div class="side-head"><span>Tags</span></div><div class="side-tags">`+tags.map(([t,n])=>`<button class="tag${libFilter.kind==='tag'&&libFilter.id===t?' on':''}" data-kind="tag" data-id="${esc(t)}">#${esc(t)} <em>${n}</em></button>`).join('')+`</div>`; }
  side.innerHTML=h;
  side.querySelectorAll('[data-kind]').forEach(el=>{
    el.onclick=()=>{ libFilter={kind:el.dataset.kind,id:el.dataset.id||undefined}; renderLibrary(); };
    if(el.dataset.kind==='folder'){
      el.oncontextmenu=e=>{ e.preventDefault(); folderMenu(el,folders.find(f=>f.id===el.dataset.id)); };
      el.ondragover=e=>{ e.preventDefault(); el.classList.add('drop'); };
      el.ondragleave=()=>el.classList.remove('drop');
      el.ondrop=async e=>{ e.preventDefault(); el.classList.remove('drop'); const b=boards.find(x=>x.id===e.dataTransfer.getData('text/vastro-board')); if(b){ b.folder=el.dataset.id; await DB.put('boards',b); toast(`Movido para "${folders.find(f=>f.id===b.folder).name}"`); renderLibrary(); } };
    }
    if(el.dataset.kind==='all'){ // drop on "Todos" = take out of the folder
      el.ondragover=e=>{ e.preventDefault(); el.classList.add('drop'); }; el.ondragleave=()=>el.classList.remove('drop');
      el.ondrop=async e=>{ e.preventDefault(); el.classList.remove('drop'); const b=boards.find(x=>x.id===e.dataTransfer.getData('text/vastro-board')); if(b&&b.folder){ b.folder=null; await DB.put('boards',b); renderLibrary(); } };
    }
  });
  $('#btnNewFolder').onclick=async()=>{ const name=await askText('Nova pasta',''); if(name){ const f={id:uid(),name,created:Date.now()}; await DB.put('folders',f); libFilter={kind:'folder',id:f.id}; await loadLibrary(); } };
}
function folderMenu(anchor,f){
  menu(anchor,[
    {label:'Renomear pasta',icon:'edit',action:async()=>{ const v=await askText('Renomear pasta',f.name); if(v){ f.name=v; await DB.put('folders',f); loadLibrary(); } }},
    {label:'Excluir pasta',icon:'trash',danger:true,action:async()=>{
      if(!await confirmDlg('Excluir pasta?',`A pasta "${f.name}" será excluída. Os quadros dela não são apagados: voltam para "Todos os quadros".`,'Excluir pasta')) return;
      for(const b of boards.filter(b=>b.folder===f.id)){ b.folder=null; await DB.put('boards',b); }
      await DB.del('folders',f.id); libFilter={kind:'all'}; loadLibrary(); }},
  ]);
}
function libTitle(){
  switch(libFilter.kind){
    case 'fav': return 'Favoritos'; case 'locked': return 'Com senha';
    case 'folder': return (folders.find(f=>f.id===libFilter.id)||{}).name||'Pasta';
    case 'tag': return '#'+libFilter.id; default: return 'Todos os quadros';
  }
}
function renderLibrary(){
  renderSidebar();
  const q=normalize($('#search').value.trim()), grid=$('#grid');
  $('#libTitle').textContent=q?`Resultados para "${$('#search').value.trim()}"`:libTitle();
  const list=boards.map(b=>[b,matches(b,q)]).filter(([b,m])=>m.ok&&(q||inFilter(b))).sort((a,b)=>(b[0].fav-a[0].fav)||(b[0].updated-a[0].updated));
  grid.innerHTML=''; $('#empty').hidden=boards.length>0;
  $('#noResults').hidden=!boards.length||list.length>0;
  for(const [n,m] of list){
    const d=document.createElement('div'); d.className='card'; d.draggable=true;
    const folder=n.folder&&folders.find(f=>f.id===n.folder);
    d.innerHTML=`<div class="cover">${n.lock?`<div class="locked">${ic('lock')}<span>Protegido por senha</span></div>`:n.thumb?`<img src="${n.thumb}" alt="">`:''}
        <button class="fav${n.fav?' on':''}" title="${n.fav?'Tirar dos favoritos':'Favoritar'}">${ic('star')}</button></div>
      <div class="meta"><div class="name">${esc(n.title)}</div>
        <div class="date">${folder?`${esc(folder.name)} · `:''}Editado ${fmtDate(n.updated)}</div>
        ${m.snippet?`<div class="snippet">…${esc(m.snippet)}…</div>`:''}
        ${(n.tags||[]).length?`<div class="card-tags">${n.tags.map(t=>`<span>#${esc(t)}</span>`).join('')}</div>`:''}</div>
      <button class="ib more" title="Opções">${ic('more')}</button>`;
    d.onclick=e=>{ if(e.target.closest('.more,.fav')) return; openBoard(n); };
    d.ondragstart=e=>{ e.dataTransfer.setData('text/vastro-board',n.id); e.dataTransfer.effectAllowed='move'; };
    d.querySelector('.fav').onclick=async e=>{ e.stopPropagation(); n.fav=!n.fav; await DB.put('boards',n); renderLibrary(); };
    d.querySelector('.more').onclick=e=>{ e.stopPropagation(); boardMenu(e.currentTarget,n); };
    d.oncontextmenu=e=>{ e.preventDefault(); boardMenu(d.querySelector('.more'),n); };
    grid.append(d);
  }
}
function boardMenu(anchor,n){
  menu(anchor,[
    {label:'Abrir',icon:'open',action:()=>openBoard(n)},
    {label:'Renomear',icon:'edit',action:async()=>{ const v=await askText('Renomear quadro',n.title); if(v){ n.title=v; await DB.put('boards',n); renderLibrary(); } }},
    {label:n.fav?'Tirar dos favoritos':'Favoritar',icon:'star',action:async()=>{ n.fav=!n.fav; await DB.put('boards',n); renderLibrary(); }},
    {label:'Mover para pasta…',icon:'folder',action:()=>moveToFolder(n)},
    {label:'Tags…',icon:'tag',action:()=>editTags(n)},
    {label:n.lock?'Remover senha':'Proteger com senha…',icon:'lock',action:()=>n.lock?removeLock(n):setLock(n)},
    {label:'Duplicar',icon:'copy',action:async()=>{ const c=(await DB.get('content',n.id))||{strokes:[],items:[]}; const b={...n,id:uid(),title:n.title+' (cópia)',created:Date.now(),updated:Date.now()}; await DB.put('content',{...c,id:b.id}); await DB.put('boards',b); loadLibrary(); }},
    {label:'Exportar backup (.json)',icon:'upload',action:()=>exportJSON(n)},
    '-',
    {label:'Excluir quadro',icon:'trash',danger:true,action:async()=>{ if(await confirmDlg('Excluir quadro?',`"${n.title}" será apagado permanentemente.`,'Excluir')){ await DB.del('content',n.id); await DB.del('boards',n.id); await deleteBoardAudio(n.id); await loadLibrary(); } }},
  ]);
}
async function moveToFolder(n){
  const opts=[`<label class="pick-row"><input type="radio" name="fd" value="" ${!n.folder?'checked':''}> Sem pasta</label>`]
    .concat(folders.map(f=>`<label class="pick-row"><input type="radio" name="fd" value="${f.id}" ${n.folder===f.id?'checked':''}> ${esc(f.name)}</label>`));
  const ok=await dialog('Mover para pasta',`<div class="pick-list">${opts.join('')}</div><input class="inp" id="newFolder" placeholder="…ou crie uma pasta nova">`,'Mover');
  if(!ok) return;
  const name=dlg.querySelector('#newFolder').value.trim();
  if(name){ const f={id:uid(),name,created:Date.now()}; await DB.put('folders',f); n.folder=f.id; }
  else n.folder=dlg.querySelector('input[name=fd]:checked').value||null;
  await DB.put('boards',n); loadLibrary();
}
async function editTags(n){
  const ok=await dialog('Tags',`<p>Separe por vírgula. Ex.: faculdade, cálculo, provas</p><input class="inp" id="tagsIn" value="${esc((n.tags||[]).join(', '))}">
    ${allTags().length?`<div class="side-tags">${allTags().map(([t])=>`<button type="button" class="tag" data-t="${esc(t)}">#${esc(t)}</button>`).join('')}</div>`:''}`,'Salvar',false,d=>{
    const inp=d.querySelector('#tagsIn'); inp.focus();
    d.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{ const cur=inp.value.split(',').map(s=>s.trim()).filter(Boolean); if(!cur.includes(b.dataset.t)) cur.push(b.dataset.t); inp.value=cur.join(', '); });
  });
  if(!ok) return;
  n.tags=[...new Set(dlg.querySelector('#tagsIn').value.split(',').map(s=>s.trim().replace(/^#/,'')).filter(Boolean))];
  await DB.put('boards',n); renderLibrary();
}
async function newBoard(){
  const b={id:uid(),title:`Quadro ${boards.length+1}`,bg:'dots',paper:'white',created:Date.now(),updated:Date.now(),
    folder:libFilter.kind==='folder'?libFilter.id:null,fav:libFilter.kind==='fav',tags:libFilter.kind==='tag'?[libFilter.id]:[]};
  const c={id:b.id,strokes:[],items:[]};
  b.thumb=await makeThumb(c,PAPERS.white);
  await DB.put('content',c); await DB.put('boards',b); boards.push(b);
  openBoard(b);
}
$('#btnNew').onclick=newBoard; $('#btnNew2').onclick=newBoard;
$('#search').oninput=renderLibrary;
$('#btnImport').onclick=()=>$('#fileImport').click();
$('#fileImport').addEventListener('change',e=>{ const f=e.target.files[0]; if(f) importJSON(f); e.target.value=''; });
document.addEventListener('keydown',e=>{ if(!$('#library').hidden&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='f'){ e.preventDefault(); $('#search').focus(); } });
