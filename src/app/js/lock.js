'use strict';
/* ================= Password-protected boards =================
   The content record of a locked board is stored encrypted: {id, enc:{iv,data}} (AES-GCM 256,
   key from the password with PBKDF2-SHA256). board.lock = {v, salt, check} where check is a known
   string encrypted with the same key, to tell a wrong password apart.
   Without the password the board cannot be recovered. */
const LOCK_ITER=250000;
const unlockedKeys=new Map(); // board id -> CryptoKey, until the board is closed

function b64(buf){ const u=new Uint8Array(buf); let s=''; for(let i=0;i<u.length;i+=0x8000) s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000)); return btoa(s); }
function unb64(s){ const bin=atob(s), u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i); return u; }
async function deriveKey(pw,salt){
  const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:LOCK_ITER,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function encryptText(key,text){
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(text));
  return {iv:b64(iv),data:b64(data)};
}
async function decryptText(key,enc){
  const out=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(enc.iv)},key,unb64(enc.data));
  return new TextDecoder().decode(out);
}
async function keyFor(b,pw){ // null if the password is wrong
  const key=await deriveKey(pw,unb64(b.lock.salt));
  try{ return ['vastro','tinta'].includes(await decryptText(key,b.lock.check))?key:null; }catch(e){ return null; }
}
async function askUnlock(b){
  for(;;){
    const ok=await dialog(`"${b.title}" está protegido`,`<input class="inp" type="password" id="pwIn" placeholder="Senha" autocomplete="off">`,'Abrir',false,d=>d.querySelector('#pwIn').focus());
    if(!ok) return null;
    const key=await keyFor(b,dlg.querySelector('#pwIn').value);
    if(key){ unlockedKeys.set(b.id,key); return key; }
    toast('Senha incorreta');
  }
}

// wrap the core's content codec
{
  const plain={load:contentCodec.load,save:contentCodec.save};
  contentCodec.load=async(b,rec)=>{
    if(!rec||!rec.enc) return plain.load(b,rec);
    const key=unlockedKeys.get(b.id)||await askUnlock(b); if(!key) return null;
    return {id:b.id,...JSON.parse(await decryptText(key,rec.enc))};
  };
  contentCodec.save=async(b,c)=>{
    if(!b.lock) return plain.save(b,c);
    const key=unlockedKeys.get(b.id); if(!key) throw new Error('quadro protegido sem a senha');
    return {id:c.id,enc:await encryptText(key,JSON.stringify({strokes:c.strokes,items:c.items,meta:c.meta}))};
  };
}
on('close',b=>unlockedKeys.delete(b.id)); // closing the board locks it again

async function setLock(b){
  const ok=await dialog('Proteger com senha',`<p>O conteúdo do quadro fica criptografado. <b>Se você esquecer a senha, não tem como recuperar.</b></p>
    <input class="inp" type="password" id="pw1" placeholder="Senha" autocomplete="new-password">
    <input class="inp" type="password" id="pw2" placeholder="Repita a senha" autocomplete="new-password">`,'Proteger',false,d=>d.querySelector('#pw1').focus());
  if(!ok) return;
  const p1=dlg.querySelector('#pw1').value, p2=dlg.querySelector('#pw2').value;
  if(p1.length<4){ toast('Use pelo menos 4 caracteres'); return; }
  if(p1!==p2){ toast('As senhas não são iguais'); return; }
  const salt=crypto.getRandomValues(new Uint8Array(16)), key=await deriveKey(p1,salt);
  const isOpen=board&&board.id===b.id;
  const c=isOpen?{id:b.id,strokes:doc.strokes,items:doc.items,meta:doc.meta}:await contentCodec.load(b,await DB.get('content',b.id));
  b.lock={v:1,salt:b64(salt),check:await encryptText(key,'vastro')};
  unlockedKeys.set(b.id,key);
  await DB.put('content',await contentCodec.save(b,c));
  b.thumb=null; b.searchText=null; await DB.put('boards',b);
  if(!isOpen) unlockedKeys.delete(b.id);
  toast('Quadro protegido com senha');
  if(!isOpen) renderLibrary();
}
async function removeLock(b){
  const key=unlockedKeys.get(b.id)||await askUnlock(b); if(!key) return;
  const isOpen=board&&board.id===b.id;
  const c=isOpen?{id:b.id,strokes:doc.strokes,items:doc.items,meta:doc.meta}:await contentCodec.load(b,await DB.get('content',b.id));
  delete b.lock; if(!isOpen) unlockedKeys.delete(b.id);
  await DB.put('content',c);
  c.strokes=c.strokes.map(s=>s.bb?s:makeStroke(s));
  b.thumb=await makeThumb(c,PAPERS[b.paper]||PAPERS.white); await DB.put('boards',b);
  toast('Senha removida');
  if(!isOpen) renderLibrary(); else changed();
}
moreMenuItems.push(()=>[{label:board.lock?'Remover senha':'Proteger com senha…',icon:'lock',action:()=>board.lock?removeLock(board):setLock(board)}]);
