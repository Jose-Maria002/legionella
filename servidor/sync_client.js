/* ═══ SINCRONIZACIÓN CON GOOGLE DRIVE + ACCESO CON USUARIO Y CONTRASEÑA ═══
   Los datos siguen guardándose en el dispositivo (funciona sin conexión) y además se suben/bajan
   de tu Google Drive a través de tu script de Google (servidor/Codigo.gs). */
window.SYNC=(function(){
 const DEFAULT_URL='https://script.google.com/macros/s/AKfycbxJUWv9QFK_phz-KpT9uJQiRjw3IyV33EAQfnu_xgV7EzLT7qkpEJHgbm54Xz-XVHJH/exec';                       /* dirección del script de Google (se puede poner también desde la app) */
 const LS=window.localStorage,rawSet=Storage.prototype.setItem.bind(LS),rawGet=Storage.prototype.getItem.bind(LS),rawRem=Storage.prototype.removeItem.bind(LS);
 const isApp=k=>/^legionella|^hiperclor|^mues_/.test(k);
 const EXC=/^legsync_|^legionella_autocopia$|^legionella_ultima_copia$|^legionella_v2$|^_lastFile$/;
 const syncable=k=>isApp(k)&&!EXC.test(k);
 const IDBK=new Set();let bloqueado=false,arrancado=false,oculto=0;const BLOQ_MIN=15;let ready=false,suppress=false,busy=false,tPush=null,state='off',lastOk=null,banner=null;
 const J=(k,d)=>{try{const v=rawGet(k);return v?JSON.parse(v):d;}catch(e){return d;}};
 const cfg=()=>Object.assign({url:DEFAULT_URL},J('legsync_cfg',{}));
 const meta=()=>Object.assign({rev:0,inited:0,dirty:{},pt:{},h:{}},J('legsync_meta',{}));
 const setMeta=m=>{try{rawSet('legsync_meta',JSON.stringify(m));}catch(e){}};
 const tk=()=>rawGet('legsync_tk')||'',user=()=>J('legsync_user',{});
 const hash=s=>{let h=5381,i=s.length;while(i)h=(h*33)^s.charCodeAt(--i);return s.length+':'+(h>>>0).toString(36);};
 const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 async function pwHash(u,p,salt){const e=new TextEncoder(),k=await crypto.subtle.importKey('raw',e.encode(p),'PBKDF2',false,['deriveBits']);
  const b=await crypto.subtle.deriveBits({name:'PBKDF2',salt:e.encode(salt+'|'+String(u).toLowerCase()),iterations:120000,hash:'SHA-256'},k,256);return Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,'0')).join('');}
 function toast(t,c,ms){try{showToast(t,c||'#e2e8f0',ms||4000);}catch(e){console.log(t);}}

 /* ── marcar cambios locales ── */
 function mark(id){if(suppress||!ready||!cfg().url||!tk())return;const m=meta();m.dirty[id]=Date.now();setMeta(m);setState('pend');clearTimeout(tPush);tPush=setTimeout(()=>push(),8000);}
 const SI=Storage.prototype.setItem,SR=Storage.prototype.removeItem;
 Storage.prototype.setItem=function(k,v){SI.call(this,k,v);if(this===LS&&syncable(k))mark((IDBK.has(k)?'i:':'l:')+k);};
 Storage.prototype.removeItem=function(k){SR.call(this,k);};
 if(window.BIG){const bs=BIG.save,bset=BIG.set;
  BIG.save=function(k,v){IDBK.add(k);const r=bs.apply(BIG,arguments);if(syncable(k))mark('i:'+k);return r;};
  BIG.set=function(k,v){IDBK.add(k);const r=bset.apply(BIG,arguments);if(syncable(k))mark('i:'+k);return r;};
  BIG.all().then(o=>Object.keys(o).forEach(k=>IDBK.add(k)));}

 /* ── leer / escribir valores locales ── */
 async function val(id){const k=id.slice(2);if(id[0]==='i'){const v=await BIG.get(k);return v==null?null:JSON.stringify(v);}return rawGet(k);}
 async function allIds(){const o=await BIG.all(),ids=[];Object.keys(o).forEach(k=>{IDBK.add(k);if(syncable(k))ids.push('i:'+k);});
  for(let i=0;i<LS.length;i++){const k=LS.key(i);if(syncable(k)&&!IDBK.has(k))ids.push('l:'+k);}return ids;}
 async function apply(items){suppress=true;try{for(const it of items){const k=it.k.slice(2);if(it.v==null)continue;
   if(it.k[0]==='i'){IDBK.add(k);let o;try{o=JSON.parse(it.v);}catch(e){continue;}await BIG.set(k,o);try{rawSet(k,it.v);}catch(e){try{rawRem(k);}catch(_){}}}
   else{try{rawSet(k,it.v);}catch(e){}}}}finally{suppress=false;}}
 async function hasLocal(){const c=await BIG.get('legionella_clients_v1'),d=await BIG.get('legionella_cronograma_v1');
  let lc=c;if(!lc){try{lc=JSON.parse(rawGet('legionella_clients_v1')||'[]');}catch(e){lc=[];}}
  return (Array.isArray(lc)&&lc.length>0)||!!(d&&d.clientes&&d.clientes.length);}

 /* ── comunicación con el script de Google ── */
 async function api(o){const u=cfg().url;if(!u)throw new Error('Sin servidor configurado');
  const r=await fetch(u,{method:'POST',body:JSON.stringify(o),headers:{'Content-Type':'text/plain;charset=utf-8'},redirect:'follow'});
  const j=await r.json();if(!j.ok&&j.error==='sesion'){rawRem('legsync_tk');setState('off');showLogin('La sesión ha caducado: vuelve a entrar.');throw new Error('sesion');}return j;}

 /* ── subir cambios ── */
 async function push(all,forzar){if(busy||!tk())return;if(!navigator.onLine){setState('offline');return;}
  const m=meta();let ids=all?await allIds():Object.keys(m.dirty);if(!ids.length){setState('ok');return;}
  busy=true;setState('sync');
  try{const items=[],stamp={};for(const id of ids){const v=await val(id);if(v==null)continue;const h=hash(v);
    if(!all&&m.h[id]===h){delete m.dirty[id];continue;}
    const t=all?Date.now():(m.dirty[id]||Date.now());stamp[id]={t,h,d:m.dirty[id]};items.push({k:id,v,t});}
   if(items.length){const r=await api({a:'push',tk:tk(),items,forzar:!!forzar});if(!r.ok)throw new Error(r.error||'error');
    const m2=meta();(r.aceptadas||[]).forEach(id=>{m2.pt[id]=stamp[id].t;m2.h[id]=stamp[id].h;if(m2.dirty[id]===stamp[id].d)delete m2.dirty[id];});
    if(r.rev===m.rev+(r.aceptadas||[]).length)m2.rev=r.rev;if(all)m2.dirty={};setMeta(m2);
    if((r.rechazadas||[]).length)await pull(false);}
   else setMeta(m);
   lastOk=new Date();setState(Object.keys(meta().dirty).length?'pend':'ok');}
  catch(e){if(e.message!=='sesion'){setState(navigator.onLine?'err':'offline');console.warn('SYNC push',e);}}
  finally{busy=false;}}

 /* ── bajar cambios ── */
 async function pull(startup){if(!tk())return;if(!navigator.onLine){setState('offline');return;}
  busy=true;setState('sync');let r;
  try{r=await api({a:'pull',tk:tk(),since:meta().rev});}catch(e){busy=false;if(e.message!=='sesion')setState(navigator.onLine?'err':'offline');return;}
  busy=false;if(!r.ok){setState('err');return;}
  const m=meta();
  if(!m.inited){                                   /* primera vez en este dispositivo */
   const local=await hasLocal();
   if(!r.items.length){m.inited=1;setMeta(m);ready=true;await push(true);toast('☁ Datos de este dispositivo subidos a tu Google Drive','#86efac',5000);return;}
   if(local){const q=await elegir(r.items);if(q==='local'){m.inited=1;setMeta(m);ready=true;await push(true,true);toast('☁ Tus datos de este dispositivo han sustituido a los de la nube','#86efac',5000);return;}}
   await apply(r.items);m.inited=1;m.rev=r.rev;m.dirty={};r.items.forEach(it=>{m.pt[it.k]=it.t;m.h[it.k]=hash(it.v);});setMeta(m);
   recargar('☁ Datos descargados de tu Google Drive');return;}
  const nuevos=r.items.filter(it=>m.pt[it.k]!==it.t);
  const aplicar=nuevos.filter(it=>!(m.dirty[it.k]&&m.dirty[it.k]>it.t));
  r.items.forEach(it=>{if(m.pt[it.k]===it.t)m.h[it.k]=hash(it.v);});
  if(!aplicar.length){m.rev=r.rev;setMeta(m);ready=true;lastOk=new Date();setState(Object.keys(m.dirty).length?'pend':'ok');return;}
  if(startup||(!Object.keys(m.dirty).length&&(document.hidden||startup===null))){await hecho(aplicar,r.rev);return;}
  ready=true;mostrarAviso(aplicar,r.rev);setState('remote');}
 async function hecho(aplicar,rev){const m=meta();await apply(aplicar);aplicar.forEach(it=>{m.pt[it.k]=it.t;m.h[it.k]=hash(it.v);delete m.dirty[it.k];});m.rev=rev;setMeta(m);
  recargar('☁ Actualizado con los cambios de otro dispositivo');}
 function recargar(msg){try{sessionStorage.setItem('legsync_msg',msg);sessionStorage.setItem('legsync_ok',String(Date.now()));}catch(e){}
  let n=0;try{n=Number(sessionStorage.getItem('legsync_rl')||0);sessionStorage.setItem('legsync_rl',String(n+1));}catch(e){}
  if(n>3){toast(msg+' (recarga la página)');return;}location.reload();}
 function mostrarAviso(aplicar,rev){if(banner)banner.remove();banner=document.createElement('div');
  banner.style.cssText='position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:99998;background:#0d2340;color:#fff;padding:10px 14px;border-radius:12px;box-shadow:0 8px 30px rgba(0,0,0,.35);display:flex;gap:10px;align-items:center;font:600 13px/1.3 Inter,system-ui,sans-serif;max-width:calc(100% - 24px)';
  banner.innerHTML='<span>☁ Hay cambios hechos desde otro dispositivo.</span><button style="background:#22c55e;color:#fff;border:0;border-radius:8px;padding:6px 10px;font-weight:700;cursor:pointer">Actualizar ahora</button>';
  banner.querySelector('button').onclick=async()=>{const m=meta();if(Object.keys(m.dirty).length)await push();await hecho(aplicar,rev);};document.body.appendChild(banner);}

 /* ── primera sincronización con datos en los dos lados ── */
 function elegir(items){return new Promise(res=>{const o=document.createElement('div');o.style.cssText='position:fixed;inset:0;z-index:100000;background:rgba(13,35,64,.75);display:flex;align-items:center;justify-content:center;padding:16px';
  const by=[...new Set(items.map(i=>i.by).filter(Boolean))].join(', ');
  o.innerHTML='<div style="background:#fff;border-radius:16px;max-width:480px;width:100%;padding:20px;font:14px/1.45 Inter,system-ui,sans-serif;color:#0f172a"><h3 style="margin:0 0 8px;color:#0d2340">☁ Ya hay datos en tu Google Drive</h3>'+
  '<p>Este dispositivo también tiene datos. ¿Con cuáles te quedas?</p>'+
  '<button data-q="nube" style="width:100%;margin:6px 0;padding:11px;border-radius:10px;border:0;background:#1d4ed8;color:#fff;font-weight:700;cursor:pointer">⬇ Usar los de la nube'+(by?' (subidos por '+esc(by)+')':'')+'<br><small style="font-weight:400">Recomendado si ya los subiste desde otro dispositivo</small></button>'+
  '<button data-q="local" style="width:100%;margin:6px 0;padding:11px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;color:#0d2340;font-weight:700;cursor:pointer">⬆ Subir los de este dispositivo<br><small style="font-weight:400">Sustituyen a los de la nube</small></button>'+
  '<p style="font-size:12px;color:#64748b;margin:8px 0 0">Consejo: antes de elegir, si dudas, haz una «🛡 Copia de seguridad» de este dispositivo.</p></div>';
  o.querySelectorAll('button').forEach(b=>b.onclick=()=>{o.remove();res(b.dataset.q);});document.body.appendChild(o);});}

 /* ── pantalla de acceso ── */
 function showLogin(msg){bloqueado=true;let o=document.getElementById('sync-login');if(o)o.remove();o=document.createElement('div');o.id='sync-login';
  o.style.cssText='position:fixed;inset:0;z-index:100001;background:linear-gradient(160deg,#0d2340,#1e3a8a);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Inter,system-ui,sans-serif';
  const u=user();o.innerHTML='<form style="background:#fff;border-radius:18px;max-width:380px;width:100%;padding:26px 22px;box-shadow:0 20px 60px rgba(0,0,0,.4)">'+
  '<div style="display:flex;gap:12px;align-items:center;margin-bottom:18px"><img src="icons/icon-192.png" alt="" style="width:46px;height:46px;border-radius:12px"><div><b style="font-size:18px;color:#0d2340">Control de Legionella</b><div style="font-size:12px;color:#64748b">RD 487/2022 · acceso</div></div></div>'+
  '<label style="font-size:12px;font-weight:700;color:#334155">Usuario</label><input name="u" autocomplete="username" required value="'+esc(u.u||'')+'" style="width:100%;box-sizing:border-box;margin:4px 0 12px;padding:11px;border:1px solid #cbd5e1;border-radius:10px;font-size:15px">'+
  '<label style="font-size:12px;font-weight:700;color:#334155">Contraseña</label><input name="p" type="password" autocomplete="current-password" required style="width:100%;box-sizing:border-box;margin:4px 0 12px;padding:11px;border:1px solid #cbd5e1;border-radius:10px;font-size:15px">'+
  '<div id="sync-lerr" style="color:#b91c1c;font-size:13px;min-height:18px;margin-bottom:6px">'+esc(msg||'')+'</div>'+
  '<button style="width:100%;padding:12px;border:0;border-radius:10px;background:#1d4ed8;color:#fff;font-weight:700;font-size:15px;cursor:pointer">Entrar</button>'+
  '<div style="text-align:center;margin-top:12px"><a href="#" id="sync-lcfg" style="font-size:12px;color:#64748b">Servidor de sincronización…</a></div></form>';
  document.body.appendChild(o);const f=o.querySelector('form');setTimeout(()=>f[u.u?'p':'u'].focus(),50);
  o.querySelector('#sync-lcfg').onclick=e=>{e.preventDefault();const v=prompt('Dirección (URL) de tu script de Google:',cfg().url||'');if(v!=null){const c=cfg();c.url=v.trim();rawSet('legsync_cfg',JSON.stringify(c));}};
  f.onsubmit=async e=>{e.preventDefault();const er=o.querySelector('#sync-lerr'),b=f.querySelector('button');er.textContent='';b.disabled=true;b.textContent='Entrando…';
   const uu=f.u.value.trim(),pp=f.p.value;
   try{if(!cfg().url)throw new Error('Falta la dirección del servidor (enlace de abajo)');let r=null,red=false;
    try{r=await api({a:'login',u:uu,p:pp});}catch(e2){red=true;}
    if(red){/* sin conexión: se comprueba con la huella guardada en el último acceso */
     const L=J('legsync_pw',null);if(!L||L.u.toLowerCase()!==uu.toLowerCase())throw new Error('Sin conexión con el servidor. La primera vez en este dispositivo necesitas internet.');
     if(await pwHash(uu,pp,L.s)!==L.h)throw new Error('Usuario o contraseña incorrectos');
     desbloquear(o,user().nombre||uu,true);return;}
    if(!r.ok)throw new Error(r.error||'No se ha podido entrar');rawSet('legsync_tk',r.token);rawSet('legsync_user',JSON.stringify({u:r.u,nombre:r.nombre}));
    try{const sl=Math.random().toString(36).slice(2)+Date.now().toString(36);rawSet('legsync_pw',JSON.stringify({u:r.u,s:sl,h:await pwHash(r.u,pp,sl)}));}catch(e3){}
    desbloquear(o,r.nombre||r.u,false);}
   catch(err){er.textContent=err.message;b.disabled=false;b.textContent='Entrar';f.p.value='';f.p.focus();}};}
 async function desbloquear(o,nombre,offline){o.remove();bloqueado=false;toast('👋 Hola, '+nombre+(offline?' · sin conexión: se sincronizará al volver internet':''),'#86efac');pintar();
  if(tk()){if(!arrancado){arrancado=true;await pull(true);}else await pull(null);}programar();}

 /* ── indicador y ventana de sincronización ── */
 const ST={off:['☁','Sincronización desactivada'],ok:['☁✓','Sincronizado'],pend:['☁…','Cambios pendientes de subir'],sync:['☁↻','Sincronizando…'],offline:['☁✕','Sin conexión: se subirá al volver'],err:['☁⚠','Error al sincronizar'],remote:['☁↓','Hay cambios de otro dispositivo']};
 function setState(s){state=s;pintar();}
 function pintar(){const b=document.getElementById('sync-btn');if(!b)return;const on=!!(cfg().url&&tk()),x=on?ST[state]||ST.ok:ST.off;
  b.textContent=x[0]+' '+(on?(user().nombre||user().u||'Nube').split(' ')[0]:'Nube');b.title=x[1]+(lastOk?' · '+lastOk.toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'}):'');
  b.style.borderColor=state==='err'?'#f87171':state==='pend'||state==='remote'?'#f59e0b':'';}
 function panel(){const c=cfg(),u=user(),on=!!(c.url&&tk()),m=meta();const o=document.createElement('div');o.className='cr-ov';o.id='sync-ov';o.onclick=e=>{if(e.target===o)o.remove();};
  o.innerHTML='<div class="cr-modal" style="max-width:540px"><h2 style="color:#0d2340">☁ Sincronización con Google Drive</h2>'+
  (on?'<p class="cr-note">Conectado como <b>'+esc(u.nombre||u.u)+'</b>. Estado: <b>'+esc((ST[state]||ST.ok)[1])+'</b>'+(lastOk?' · última vez '+lastOk.toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'}):'')+(Object.keys(m.dirty).length?' · '+Object.keys(m.dirty).length+' cambio(s) por subir':'')+'</p>'
   :'<p class="cr-note">Guarda tus datos en tu Google Drive y los tienes iguales en el ordenador, la tablet y el móvil, entrando con tu usuario y contraseña.</p>')+
  '<div class="field" style="margin:8px 0"><label style="font-size:12px;font-weight:700">Dirección del script de Google</label><input id="sync-url" class="cr-in" style="width:100%" placeholder="https://script.google.com/macros/s/…/exec" value="'+esc(c.url||'')+'"></div>'+
  '<div style="display:flex;flex-direction:column;gap:8px;margin:10px 0">'+
  (on?'<button class="cr-btn g" onclick="SYNC.ahora()">↻ Sincronizar ahora</button><button class="cr-btn o" onclick="SYNC.bajarTodo()">⬇ Descargar todo de la nube (sustituye este dispositivo)</button><button class="cr-btn o" onclick="SYNC.subirTodo()">⬆ Subir todo este dispositivo (sustituye la nube)</button><button class="cr-btn o" onclick="SYNC.salir()">🚪 Cerrar sesión</button>'
   :'<button class="cr-btn g" onclick="SYNC.conectar()">🔐 Guardar dirección y entrar</button>')+
  '</div><p class="cr-note">Los datos se siguen guardando en este dispositivo, así que la app funciona sin internet; los cambios se suben solos en cuanto hay conexión. Si usas dos dispositivos a la vez sobre el mismo cliente, se queda el último cambio guardado.</p>'+
  '<div style="display:flex;justify-content:flex-end"><button class="cr-btn o" onclick="document.getElementById(\'sync-ov\').remove()">Cerrar</button></div></div>';
  document.body.appendChild(o);}
 const cerrarPanel=()=>{const o=document.getElementById('sync-ov');if(o)o.remove();};
 let timers=false;function programar(){if(timers)return;timers=true;
  setInterval(()=>{if(!tk()||bloqueado)return;push().then(()=>pull(false));},90000);
  document.addEventListener('visibilitychange',()=>{if(!tk())return;if(document.hidden)push();else if(!bloqueado)push().then(()=>pull(null));});
  window.addEventListener('online',()=>{if(tk())push().then(()=>pull(false));});window.addEventListener('offline',()=>setState('offline'));}
 async function init(){const b=document.getElementById('sync-btn');if(b)b.onclick=panel;
  try{const msg=sessionStorage.getItem('legsync_msg');if(msg){sessionStorage.removeItem('legsync_msg');setTimeout(()=>toast(msg,'#86efac',5000),800);}setTimeout(()=>{try{sessionStorage.removeItem('legsync_rl');}catch(e){}},15000);}catch(e){}
  pintar();if(!cfg().url)return;
  let pase=0;try{pase=Number(sessionStorage.getItem('legsync_ok')||0);sessionStorage.removeItem('legsync_ok');}catch(e){}
  if(pase&&Date.now()-pase<30000&&tk()){arrancado=true;await pull(true);programar();}else showLogin();
  document.addEventListener('visibilitychange',()=>{if(document.hidden){oculto=Date.now();return;}if(!bloqueado&&oculto&&Date.now()-oculto>BLOQ_MIN*60000)showLogin('Has estado fuera un rato: vuelve a introducir tu contraseña.');});}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else setTimeout(init,0);
 return{panel,
  conectar:()=>{const v=(document.getElementById('sync-url')||{}).value||'';const c=cfg();c.url=v.trim();rawSet('legsync_cfg',JSON.stringify(c));cerrarPanel();if(!c.url){toast('Pega primero la dirección del script');return;}showLogin();},
  ahora:async()=>{cerrarPanel();await push();await pull(null);toast('☁ Sincronizado','#86efac');},
  bajarTodo:async()=>{if(!confirm('Se sustituirán los datos de ESTE dispositivo por los de tu Google Drive. ¿Seguir?'))return;cerrarPanel();const m=meta();m.rev=0;m.dirty={};m.pt={};setMeta(m);
   const r=await api({a:'pull',tk:tk(),since:0});if(!r.ok)return toast('Error: '+r.error);await hecho(r.items,r.rev);},
  subirTodo:async()=>{if(!confirm('Los datos de ESTE dispositivo sustituirán a los de tu Google Drive. ¿Seguir?'))return;cerrarPanel();await push(true,true);toast('☁ Subido todo','#86efac');},
  salir:async()=>{if(!confirm('¿Cerrar sesión en este dispositivo? (los datos se quedan guardados aquí)'))return;cerrarPanel();const m=meta();if(Object.keys(m.dirty).length)await push();
   try{await api({a:'logout',tk:tk()});}catch(e){}rawRem('legsync_tk');rawRem('legsync_pw');setState('off');showLogin();},
  marcarTodo:async()=>{const ids=await allIds(),m=meta(),t=Date.now();ids.forEach(id=>m.dirty[id]=t);m.h={};setMeta(m);},
  _meta:meta,_push:push,_pull:pull};})();
