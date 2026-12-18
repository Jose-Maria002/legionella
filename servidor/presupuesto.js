/* ═══ PRESUPUESTO (paso 10) · se calcula con los datos del cliente; precios desde «Mi tarifa» ═══ */
window.PRE=(function(){
'use strict';
const E=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const TK='legionella_tarifa';
/* conceptos de la tarifa: id · grupo · texto · unidad */
const TAR=[
 ['ppcl','doc','Elaboración / actualización del Plan de Prevención y Control de Legionella (PPCL)','ud'],
 ['eval','doc','Evaluación del riesgo de las instalaciones','ud'],
 ['ld_afch','ld','Limpieza y desinfección de la red de agua fría de consumo humano (AFCH)','red'],
 ['ld_dep','ld','Limpieza y desinfección de depósito / aljibe de agua fría','depósito'],
 ['ld_acs','ld','Limpieza y desinfección de la red de agua caliente sanitaria (ACS)','red'],
 ['ld_acum','ld','Limpieza y desinfección de acumulador de ACS','acumulador'],
 ['ld_bie','ld','Limpieza y desinfección del sistema contra incendios (BIEs)','servicio'],
 ['ld_riego','ld','Limpieza y desinfección de red de riego por aspersión','servicio'],
 ['ld_fo','ld','Limpieza y desinfección de fuente ornamental','servicio'],
 ['ld_cond','ld','Limpieza y desinfección de condensador evaporativo / torre','servicio'],
 ['ld_enfr','ld','Limpieza y desinfección de enfriador evaporativo','servicio'],
 ['reg_sem','reg','Visita semanal de control y registro','visita'],
 ['reg_men','reg','Visita mensual de control y registro','visita'],
 ['reg_tri','reg','Revisión trimestral de acumuladores de ACS','revisión'],
 ['reg_dia','reg','Controles diarios','día'],
 ['mues','mu','Toma de muestra y análisis de Legionella (agua sanitaria, SCI, riego, fuentes)','muestra'],
 ['mues_eq','mu','Toma de muestra y análisis en condensador / enfriador evaporativo','muestra'],
 ['form','otr','Formación del personal de mantenimiento','ud'],
 ['desp','otr','Desplazamiento','ud']];
const GR={doc:'Documentación',ld:'Limpieza y desinfección',reg:'Controles y registros',mu:'Análisis (RD 487/2022)',otr:'Otros',ext:'Otros conceptos'};
const COND0='• Los precios no incluyen IVA, que se aplicará al tipo vigente.\n• Los servicios se realizarán según el RD 487/2022 y el PPCL de la instalación, por personal técnico cualificado.\n• Los análisis se realizan en laboratorio acreditado (UNE-EN ISO/IEC 17025).\n• Si hay resultados no conformes, las medidas correctoras, tratamientos excepcionales y nuevos muestreos se presupuestarán aparte.\n• El cliente facilitará el acceso a las instalaciones y la información necesaria para realizar el servicio.';
function tar(){let t=null;try{t=JSON.parse(localStorage.getItem(TK)||'null');}catch(e){}t=Object.assign({p:{},next:1,anio:new Date().getFullYear(),pago:'Transferencia bancaria a 30 días',validez:30,iva:21,cond:COND0},t||{});return t;}
function setTar(t){try{localStorage.setItem(TK,JSON.stringify(t));}catch(e){}}
const num=v=>{const n=parseFloat(String(v==null?'':v).replace(',','.'));return isFinite(n)?n:0;};
const eur=n=>(Math.round(n*100)/100).toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2})+' €';
const has=k=>{try{return HAS(k);}catch(e){return true;}};
const hoy=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const fmt=s=>s?s.split('-').reverse().join('/'):'';
function G(){let p=S.presu;if(!p){const t=tar();p=S.presu={num:'',fecha:hoy(),validez:t.validez,pago:t.pago,iva:t.iva,dto:0,ov:{},extra:[],cond:t.cond,obs:''};}
 p.ov=p.ov||{};p.extra=p.extra||[];return p;}

/* ── instalaciones del cliente ── */
function instalaciones(){const R=[],n=a=>(a||[]).length,rd=(m,o)=>[m||[]].concat((o||[]).map(r=>r.puntos||[])).filter(x=>x.length);
 if(has('afch')){const r=rd(S.puntosAFCH,S.otrasRedesAFCH);R.push({i:'Agua fría de consumo humano (AFCH)',d:r.length+' red'+(r.length===1?'':'es')+' · '+r.reduce((a,x)=>a+x.length,0)+' puntos terminales'+(S.aljibe?' · '+(S.aljibeNombre||'aljibe'):'')+((S.filtros||[]).length?' · '+S.filtros.length+' filtro(s)':'')});}
 if(has('acs')){const r=rd(S.puntosACS,S.otrasRedesACS);R.push({i:'Agua caliente sanitaria (ACS)',d:r.length+' red'+(r.length===1?'':'es')+' · '+r.reduce((a,x)=>a+x.length,0)+' puntos terminales · '+n(S.acumuladores)+' acumulador(es)'+(n(S.acumuladores)?' ('+S.acumuladores.join(', ')+')':'')});}
 if(has('bie')&&n(S.bies))R.push({i:'Sistema contra incendios (BIEs)',d:n(S.bies)+' BIEs'+(S.bieDeposito?' · depósito':'')});
 if(has('riego')){const r=S.redesRiego||[];if(r.length)R.push({i:'Riego por aspersión',d:r.length+' red(es) · '+r.reduce((a,x)=>a+n(x.aspersores),0)+' aspersores'});}
 if(has('fo')){const r=S.redesFO||[];if(r.length)R.push({i:'Fuentes ornamentales',d:r.length+' fuente(s)'+(r.some(f=>f.tieneDeposito)?' · con depósito':'')});}
 if(has('cond')&&n(S.condensadores))R.push({i:'Condensadores evaporativos / torres',d:S.condensadores.map(c=>c.nombre).join(', ')});
 if(has('enfr')&&n(S.enfriadores))R.push({i:'Enfriadores evaporativos',d:S.enfriadores.map(c=>c.nombre).join(', ')});
 if(S.alojamiento)R.push({i:'Establecimiento con alojamiento',d:'Nota (1) Tabla 2: los puntos de cada habitación cuentan como uno'});
 return R;}
function muestras(){let r={rows:[]};try{r=planAnaliticoRows();}catch(e){}return r.rows||[];}
const NOMT={AFCH:'Agua fría (AFCH)',ACS:'Agua caliente (ACS)',SCI:'Contra incendios',RIEGO:'Riego',FO:'Fuente ornamental',COND:'Condensador evap.',ENFR:'Enfriador evap.'};

/* ── líneas calculadas ── */
function auto(){const L=[],t=tar(),P=id=>num(t.p[id]),T=Object.fromEntries(TAR.map(x=>[x[0],x])),rr=S.rr||{},E_=k=>rr[k]==='e';
 const add=(id,qty,freq,det)=>L.push({id,g:T[id][1],c:T[id][2],u:T[id][3],qty,freq,det:det||'',precio:P(id)});
 add('ppcl',1,'Anual');add('eval',1,'Anual');
 if(has('afch')){const r=1+(S.otrasRedesAFCH||[]).filter(x=>(x.puntos||[]).length).length;add('ld_afch',r,'Anual',r>1?r+' redes':'');if(S.aljibe)add('ld_dep',1,'Anual',S.aljibeNombre||'');}
 if(has('acs')){const r=1+(S.otrasRedesACS||[]).filter(x=>(x.puntos||[]).length).length;add('ld_acs',r,'Anual',r>1?r+' redes':'');if((S.acumuladores||[]).length)add('ld_acum',S.acumuladores.length,'Anual',S.acumuladores.join(', '));}
 if(has('bie')&&(S.bies||[]).length){const k=S.bieRecirculacion?2:1;add('ld_bie',k,k===2?'Semestral':'Anual',S.bies.length+' BIEs');}
 if(has('riego')){let q=0;(S.redesRiego||[]).forEach(r=>{if((r.aspersores||[]).length)q+=r.tieneRecirculacion?2:1;});if(q)add('ld_riego',q,q>(S.redesRiego||[]).length?'Semestral':'Anual',(S.redesRiego||[]).length+' red(es)');}
 if(has('fo')){let q=0;(S.redesFO||[]).forEach(f=>q+=f.tieneRecirculacion?2:1);if(q)add('ld_fo',q,q>(S.redesFO||[]).length?'Semestral':'Anual',(S.redesFO||[]).length+' fuente(s)');}
 if(has('cond')&&(S.condensadores||[]).length)add('ld_cond',S.condensadores.length*2,'Semestral',S.condensadores.length+' equipo(s)');
 if(has('enfr')&&(S.enfriadores||[]).length)add('ld_enfr',S.enfriadores.length*2,'Semestral',S.enfriadores.length+' equipo(s)');
 /* controles que hace la empresa (en «Registros», responsable = empresa) */
 const sem=[],men=[];
 if(S.rSemGrifos&&E_('sG'))sem.push('apertura de grifos y duchas');if(S.rSemPurga&&E_('sP')&&(S.acumuladores||[]).length)sem.push('purga de acumuladores');
 if(S.rSemAlj&&E_('sA'))sem.push(S.aljibeNombre||'aljibe');if(S.rSemTurb&&E_('sT'))sem.push('turbidez');
 if(S.rMenDren&&E_('mD'))men.push('revisión de puntos terminales');if(S.rMenFilt&&E_('mF')&&(S.filtros||[]).length)men.push('filtros');
 if(S.rMenBIE&&E_('mBIE')&&(S.bies||[]).length&&has('bie'))men.push('BIEs');if(S.rMenASP&&E_('mASP')&&has('riego')&&(S.redesRiego||[]).length)men.push('riego');
 if(S.rMenFuente&&E_('mFO')&&has('fo')&&(S.redesFO||[]).length)men.push('fuentes');if(S.rMenCond&&E_('mCond')&&has('cond')&&(S.condensadores||[]).length)men.push('condensadores');
 if(S.rMenEnfr&&E_('mEnfr')&&has('enfr')&&(S.enfriadores||[]).length)men.push('enfriadores');
 if(S.rMenPurgaAFCH&&E_('pAFCH')&&S.drenajeAFCHDesc)men.push('purga AFCH');if(S.rMenPurgaACS&&E_('pACS')&&S.drenajeACSDesc)men.push('purga ACS');
 if(sem.length)add('reg_sem',52,'Semanal',sem.join(', '));
 if(men.length)add('reg_men',12,'Mensual',men.join(', '));
 if(S.rTriACS&&E_('tA')&&(S.acumuladores||[]).length&&has('acs'))add('reg_tri',4*S.acumuladores.length,'Trimestral',S.acumuladores.length+' acumulador(es) × 4');
 if((S.rDiarioACS&&E_('dACS'))||(S.rDiarioAFCH&&E_('dAFCH')))add('reg_dia',365,'Diario','temperaturas'+(S.rDiarioAFCH&&E_('dAFCH')?' y cloro':''));
 /* análisis según el plan analítico */
 const M=muestras();let a=0,b=0;const da={},db={};
 M.forEach(r=>{const y=num(r.yr);if(!y)return;if(r.tipo==='COND'||r.tipo==='ENFR'){b+=y;db[r.tipo]=(db[r.tipo]||0)+y;}else{a+=y;da[r.tipo]=(da[r.tipo]||0)+y;}});
 if(a)add('mues',a,'Según RD 487/2022',Object.keys(da).map(k=>(NOMT[k]||k)+': '+da[k]).join(' · '));
 if(b)add('mues_eq',b,'Según RD 487/2022',Object.keys(db).map(k=>(NOMT[k]||k)+': '+db[k]).join(' · '));
 add('form',0,'Puntual');add('desp',0,'—');
 return L;}
/* líneas con los cambios hechos para este cliente */
function lineas(){const p=G();const L=auto().map(l=>{const o=p.ov[l.id]||{};return Object.assign({},l,{
  c:o.c!=null?o.c:l.c,qty:o.qty!=null?num(o.qty):l.qty,precio:o.precio!=null?num(o.precio):l.precio,freq:o.freq!=null?o.freq:l.freq,off:!!o.off,_q:o.qty!=null,_p:o.precio!=null});});
 p.extra.forEach((x,i)=>L.push({id:'x'+i,g:'ext',c:x.c||'',u:'ud',qty:num(x.qty),freq:x.freq||'',det:'',precio:num(x.precio),off:false,extra:i}));
 return L;}
function totales(L){const p=G(),base=L.filter(l=>!l.off&&l.qty>0).reduce((a,l)=>a+l.qty*l.precio,0),dto=base*num(p.dto)/100,bi=base-dto,iva=bi*num(p.iva)/100;return{base,dto,bi,iva,total:bi+iva};}

/* ── pantalla ── */
let verTar=false;
function render(){const r=document.getElementById('pre-root');if(!r)return;const p=G(),t=tar(),L=lineas(),I=instalaciones(),M=muestras();
 if(!p.num)p.num=(t.anio===new Date().getFullYear()?t.anio:new Date().getFullYear())+'-'+String(t.anio===new Date().getFullYear()?t.next:1).padStart(3,'0');
 const fld=(k,l,type,ph,ex)=>'<div class="field"><label>'+l+'</label><input type="'+(type||'text')+'" value="'+E(p[k])+'" placeholder="'+E(ph||'')+'" oninput="PRE.s(\''+k+'\',this.value)"'+(ex||'')+'></div>';
 const sinPrecio=TAR.filter(x=>!num(t.p[x[0]])).length;
 let h='<p class="hint" style="margin-bottom:12px">Presupuesto para <b>'+E(S.nombre||'(sin nombre)')+'</b>. Las cantidades salen de lo que has puesto en el cliente (instalaciones, puntos, registros y plan analítico) y los precios de <b>⚙ Mi tarifa</b>. Puedes cambiar cualquier línea solo para este presupuesto.</p>';
 if(sinPrecio===TAR.length)h+='<div class="pre-alert">💶 Aún no has puesto tus precios. Ábre <b>⚙ Mi tarifa</b> (abajo) y rellénala una vez: valdrá para todos los presupuestos.</div>';
 h+='<div class="card"><div class="card-title">🧾 Datos del presupuesto</div><div class="grid-2">'+fld('num','Nº de presupuesto')+fld('fecha','Fecha','date')+
  fld('validez','Validez (días)','number','30',' min="1"')+fld('pago','Forma de pago','text','Transferencia bancaria a 30 días')+fld('iva','IVA (%)','number','21',' step="any"')+fld('dto','Descuento (%)','number','0',' step="any"')+'</div></div>';
 h+='<div class="card"><div class="card-title">🏢 Instalaciones y puntos</div>'+(I.length?'<div class="mu-wrap"><table class="mu-t pre-t"><tr><th>Instalación</th><th>Detalle</th></tr>'+I.map(x=>'<tr><td><b>'+E(x.i)+'</b></td><td>'+E(x.d)+'</td></tr>').join('')+'</table></div>':'<p class="hint">No hay instalaciones marcadas en «Tipos de instalación».</p>')+
  '<div class="card-title" style="margin-top:14px">🧪 Muestras al año (RD 487/2022)</div>'+(M.length?'<div class="mu-wrap"><table class="mu-t pre-t"><tr><th>Sistema</th><th>Red / instalación</th><th>Nº P.T.</th><th>Frecuencia</th><th>Muestras/año</th></tr>'+
  M.map(x=>'<tr><td>'+E(NOMT[x.tipo]||x.tipo)+'</td><td>'+E(x.nombre)+'</td><td class="c">'+E(x.n)+'</td><td class="c">'+E(x.q)+'</td><td class="c"><b>'+E(x.yr)+'</b></td></tr>').join('')+
  '<tr class="tt"><td colspan="4">Total muestras al año</td><td class="c"><b>'+M.reduce((a,x)=>a+num(x.yr),0)+'</b></td></tr></table></div>':'<p class="hint">Sin muestras: revisa los puntos terminales y el plan analítico.</p>')+'</div>';
 /* líneas */
 const grupos=['doc','ld','reg','mu','otr','ext'];
 h+='<div class="card"><div class="card-title">💶 Servicios, frecuencias y precios <span style="margin-left:auto;display:flex;gap:6px"><button class="btn btn-outline btn-sm" onclick="PRE.reset()" title="Quita los cambios hechos a mano en las líneas">↺ Recalcular</button><button class="btn btn-outline btn-sm" onclick="PRE.addX()">➕ Línea</button></span></div>'+
  '<div class="mu-wrap"><table class="mu-t pre-t pre-l"><tr><th style="width:28px"></th><th>Concepto</th><th>Frecuencia</th><th style="width:70px">Cant.</th><th style="width:90px">Precio ud.</th><th style="width:90px">Importe</th></tr>';
 grupos.forEach(g=>{const lg=L.filter(l=>l.g===g);if(!lg.length)return;h+='<tr class="gr"><td colspan="6">'+E(GR[g])+'</td></tr>';
  lg.forEach(l=>{const id=l.id,x=l.extra!=null;const dim=l.off||!(l.qty>0);
   h+='<tr class="'+(dim?'off':'')+'" data-id="'+id+'"><td class="c">'+(x?'<button class="cr-x" title="Quitar" onclick="PRE.delX('+l.extra+')">✕</button>':'<input type="checkbox" '+(l.off?'':'checked')+' title="Incluir en el presupuesto" onchange="PRE.ov(\''+id+'\',\'off\',!this.checked,1)">')+'</td>'+
    '<td><input class="pre-in" value="'+E(l.c)+'" oninput="PRE.'+(x?'x('+l.extra+',\'c\'':'ov(\''+id+'\',\'c\'')+',this.value)">'+(l.det?'<small class="pre-det">'+E(l.det)+'</small>':'')+'</td>'+
    '<td><input class="pre-in" value="'+E(l.freq)+'" oninput="PRE.'+(x?'x('+l.extra+',\'freq\'':'ov(\''+id+'\',\'freq\'')+',this.value)"></td>'+
    '<td><input class="pre-in r'+(l._q?' mod':'')+'" type="number" step="any" min="0" value="'+(l.qty||0)+'" oninput="PRE.'+(x?'x('+l.extra+',\'qty\'':'ov(\''+id+'\',\'qty\'')+',this.value)"></td>'+
    '<td><input class="pre-in r'+(l._p?' mod':'')+'" type="number" step="any" min="0" value="'+(l.precio||'')+'" placeholder="0,00" oninput="PRE.'+(x?'x('+l.extra+',\'precio\'':'ov(\''+id+'\',\'precio\'')+',this.value)"></td>'+
    '<td class="r imp">'+(dim?'—':eur(l.qty*l.precio))+'</td></tr>';});});
 const T=totales(L);
 h+='</table></div><div class="pre-tot" id="pre-tot">'+totHtml(T)+'</div><p class="hint">Las líneas con cantidad 0 o desmarcadas no salen en el presupuesto. Los números en <span class="mod" style="padding:0 4px;border-radius:4px">amarillo</span> están cambiados a mano para este cliente.</p></div>';
 h+='<div class="card"><div class="card-title">📄 Condiciones y observaciones</div><div class="field"><label>Condiciones</label><textarea rows="6" style="width:100%" oninput="PRE.s(\'cond\',this.value)">'+E(p.cond)+'</textarea></div>'+
  '<div class="field"><label>Observaciones (opcional)</label><textarea rows="2" style="width:100%" oninput="PRE.s(\'obs\',this.value)">'+E(p.obs)+'</textarea></div></div>';
 h+='<div style="display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 16px"><button class="btn btn-primary" onclick="PRE.print()">🖨 Ver e imprimir el presupuesto (PDF)</button><button class="btn btn-outline" onclick="PRE.nuevo()">🆕 Nuevo número</button></div>';
 /* tarifa */
 h+='<div class="card"><div class="card-title" style="cursor:pointer" onclick="PRE.tar()">⚙ Mi tarifa <small style="font-weight:400;color:#64748b">· precios sin IVA, valen para todos los clientes'+(sinPrecio?' · '+sinPrecio+' sin precio':'')+'</small><span style="margin-left:auto">'+(verTar?'▲':'▼')+'</span></div>';
 if(verTar){h+='<div class="mu-wrap"><table class="mu-t pre-t">'+['doc','ld','reg','mu','otr'].map(g=>'<tr class="gr"><td colspan="3">'+GR[g]+'</td></tr>'+TAR.filter(x=>x[1]===g).map(x=>'<tr><td>'+E(x[2])+'</td><td class="c" style="width:90px">/ '+E(x[3])+'</td><td style="width:110px"><input class="pre-in r" type="number" step="any" min="0" value="'+(t.p[x[0]]||'')+'" placeholder="0,00" oninput="PRE.tp(\''+x[0]+'\',this.value)"></td></tr>').join('')).join('')+'</table></div>'+
  '<div class="grid-2" style="margin-top:10px"><div class="field"><label>Forma de pago por defecto</label><input value="'+E(t.pago)+'" oninput="PRE.td(\'pago\',this.value)"></div><div class="field"><label>Validez por defecto (días)</label><input type="number" value="'+E(t.validez)+'" oninput="PRE.td(\'validez\',this.value)"></div></div>'+
  '<div class="field"><label>Condiciones por defecto</label><textarea rows="5" style="width:100%" oninput="PRE.td(\'cond\',this.value)">'+E(t.cond)+'</textarea></div>';}
 h+='</div>';
 r.innerHTML=h;}
function totHtml(T){const p=G();return'<div><span>Base</span><b>'+eur(T.base)+'</b></div>'+(num(p.dto)?'<div><span>Descuento '+num(p.dto)+'%</span><b>−'+eur(T.dto)+'</b></div><div><span>Base imponible</span><b>'+eur(T.bi)+'</b></div>':'')+
 '<div><span>IVA '+num(p.iva)+'%</span><b>'+eur(T.iva)+'</b></div><div class="big"><span>TOTAL anual</span><b>'+eur(T.total)+'</b></div>';}
/* actualiza importes y totales sin repintar (para no perder el foco al escribir) */
function refresco(){const L=lineas();L.forEach(l=>{const tr=document.querySelector('#pre-root tr[data-id="'+l.id+'"]');if(!tr)return;const dim=l.off||!(l.qty>0);tr.classList.toggle('off',dim);const c=tr.querySelector('.imp');if(c)c.textContent=dim?'—':eur(l.qty*l.precio);});
 const t=document.getElementById('pre-tot');if(t)t.innerHTML=totHtml(totales(L));}
function save(){try{autoSave();}catch(e){}}

/* ── documento ── */
function print(){const p=G(),L=lineas().filter(l=>!l.off&&l.qty>0),T=totales(lineas()),I=instalaciones(),M=muestras(),K=window.DOCK;
 if(!K){alert('No se puede generar el documento');return;}
 if(!L.length&&!confirm('El presupuesto no tiene ninguna línea con cantidad. ¿Generarlo igualmente?'))return;
 const vf=(()=>{if(!p.fecha)return'';const d=new Date(p.fecha);d.setDate(d.getDate()+num(p.validez||30));return d.toLocaleDateString('es-ES');})();
 const cli=[['Cliente',S.nombre],['CIF / NIF',S.nif],['Dirección',[S.dir,S.municipio,S.provincia].filter(Boolean).join(', ')],['Teléfono',S.tel],['Responsable',S.resp&&S.resp!=='Personal propio del centro'?S.resp:'']].filter(x=>x[1]);
 let b='<table class="wrap"><tfoot><tr><td><div style="height:24mm"></div></td></tr></tfoot><tbody><tr><td>'+K.cabDoc()+
  '<div class="tit"><div><h1>PRESUPUESTO</h1><div class="sub">Servicio de prevención y control de <i>Legionella</i> · RD 487/2022</div></div><table class="pn"><tr><td>Nº</td><td><b>'+E(p.num)+'</b></td></tr><tr><td>Fecha</td><td>'+E(fmt(p.fecha))+'</td></tr><tr><td>Válido hasta</td><td>'+E(vf)+'</td></tr></table></div>'+
  '<div class="box"><table class="kv">'+cli.map(x=>'<tr><td>'+x[0]+'</td><td><b>'+E(x[1])+'</b></td></tr>').join('')+'</table></div>';
 if(I.length)b+='<h2>1. Instalaciones</h2><table class="t"><thead><tr><th style="width:38%">Instalación</th><th>Detalle</th></tr></thead><tbody>'+I.map(x=>'<tr><td><b>'+E(x.i)+'</b></td><td>'+E(x.d)+'</td></tr>').join('')+'</tbody></table>';
 if(M.length)b+='<h2>2. Muestras al año según el RD 487/2022</h2><table class="t"><thead><tr><th>Sistema</th><th>Red / instalación</th><th class="c">Nº P.T.</th><th class="c">Frecuencia</th><th class="c">Muestras/año</th></tr></thead><tbody>'+
  M.map(x=>'<tr><td>'+E(NOMT[x.tipo]||x.tipo)+'</td><td>'+E(x.nombre)+'</td><td class="c">'+E(x.n)+'</td><td class="c">'+E(x.q)+'</td><td class="c"><b>'+E(x.yr)+'</b></td></tr>').join('')+
  '<tr class="tt"><td colspan="4">Total</td><td class="c"><b>'+M.reduce((a,x)=>a+num(x.yr),0)+'</b></td></tr></tbody></table>';
 b+='<h2>'+(I.length||M.length?'3. ':'')+'Servicios, frecuencias y precios</h2><table class="t"><thead><tr><th>Concepto</th><th class="c" style="width:16%">Frecuencia</th><th class="c" style="width:9%">Cant.</th><th class="r" style="width:13%">Precio ud.</th><th class="r" style="width:13%">Importe</th></tr></thead><tbody>';
 ['doc','ld','reg','mu','otr','ext'].forEach(g=>{const lg=L.filter(l=>l.g===g);if(!lg.length)return;b+='<tr class="gr"><td colspan="5">'+E(GR[g])+'</td></tr>'+
  lg.map(l=>'<tr><td>'+E(l.c)+(l.det?'<div class="det">'+E(l.det)+'</div>':'')+'</td><td class="c">'+E(l.freq)+'</td><td class="c">'+(Math.round(l.qty*100)/100).toLocaleString('es-ES')+'</td><td class="r">'+eur(l.precio)+'</td><td class="r">'+eur(l.qty*l.precio)+'</td></tr>').join('');});
 b+='</tbody></table><table class="tot"><tr><td>Base</td><td>'+eur(T.base)+'</td></tr>'+(num(p.dto)?'<tr><td>Descuento '+num(p.dto)+'%</td><td>−'+eur(T.dto)+'</td></tr><tr><td>Base imponible</td><td>'+eur(T.bi)+'</td></tr>':'')+
  '<tr><td>IVA '+num(p.iva)+'%</td><td>'+eur(T.iva)+'</td></tr><tr class="big"><td>TOTAL ANUAL</td><td>'+eur(T.total)+'</td></tr></table>';
 b+='<h2>Condiciones</h2><div class="cond">'+E(p.cond).replace(/\n/g,'<br>')+'<br>• Forma de pago: '+E(p.pago||'')+'<br>• Validez del presupuesto: '+E(p.validez||30)+' días'+(vf?' (hasta el '+E(vf)+')':'')+'.</div>'+
  (p.obs?'<h2>Observaciones</h2><div class="cond">'+E(p.obs).replace(/\n/g,'<br>')+'</div>':'')+
  '<div class="firmas"><div><b>Por Avesan Sanidad Ambiental, S.L.</b><span>Firma y sello</span></div><div><b>Aceptación del cliente</b><span>Nombre, firma, sello y fecha</span></div></div>'+
  '</td></tr></tbody></table>'+K.pieDoc();
 const css='table.wrap,table.wrap>tbody>tr>td,table.wrap>tfoot>tr>td{border:0!important;padding:0!important}table.wrap{width:100%;border-collapse:collapse}'+
  '.tit{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #235B1B;padding-bottom:6px;margin:6px 0 10px}.tit h1{margin:0;font-size:20pt;color:#235B1B;letter-spacing:1px}.sub{font-size:9pt;color:#475569}'+
  '.pn{border-collapse:collapse;font-size:9pt}.pn td{padding:2px 6px;border:1px solid #cbd5e1}.pn td:first-child{background:#f1f5f9;color:#475569}'+
  '.box{border:1px solid #cbd5e1;border-radius:6px;padding:6px 10px;margin-bottom:8px}.kv{font-size:9.5pt;border-collapse:collapse}.kv td{padding:1px 8px 1px 0;vertical-align:top}.kv td:first-child{color:#64748b;width:90px}'+
  'h2{font-size:11pt;color:#0d2340;border-left:4px solid #235B1B;padding-left:6px;margin:14px 0 6px;break-after:avoid}'+
  '.t{width:100%;border-collapse:collapse;font-size:9pt}.t th{background:#235B1B;color:#fff;padding:4px 6px;text-align:left;font-size:8.5pt}.t td{border-bottom:1px solid #e2e8f0;padding:4px 6px;vertical-align:top}.t tr{break-inside:avoid}'+
  '.c{text-align:center!important}.r{text-align:right!important;white-space:nowrap}.gr td{background:#eef5ec;font-weight:700;color:#235B1B;font-size:8.5pt;text-transform:uppercase;letter-spacing:.4px}.tt td{background:#f1f5f9;font-weight:700}.det{font-size:8pt;color:#64748b}'+
  '.tot{margin:8px 0 0 auto;border-collapse:collapse;font-size:10pt;min-width:44%}.tot td{padding:3px 8px;border-bottom:1px solid #e2e8f0}.tot td:last-child{text-align:right;white-space:nowrap}.tot .big td{background:#235B1B;color:#fff;font-weight:800;font-size:11.5pt}'+
  '.cond{font-size:9pt;line-height:1.45;color:#1e293b}.firmas{display:flex;gap:16px;margin-top:18px;break-inside:avoid}.firmas div{flex:1;border:1px solid #94a3b8;border-radius:6px;height:30mm;padding:6px 8px;display:flex;flex-direction:column;justify-content:space-between;font-size:9pt}.firmas span{color:#64748b;font-size:8pt}';
 K.docWin('Presupuesto '+(p.num||'')+' · '+(S.nombre||''),b,css);
 const t=tar(),m=String(p.num||'').match(/^(\d{4})-(\d+)$/);if(m&&+m[1]===new Date().getFullYear()&&+m[2]>=t.next){t.anio=+m[1];t.next=+m[2]+1;setTar(t);}}

return{render,
 s:(k,v)=>{G()[k]=v;save();if(k==='iva'||k==='dto')refresco();},
 ov:(id,k,v,re)=>{const p=G();p.ov[id]=p.ov[id]||{};p.ov[id][k]=v;save();if(re)render();else refresco();},
 x:(i,k,v)=>{const p=G();if(p.extra[i])p.extra[i][k]=v;save();refresco();},
 addX:()=>{G().extra.push({c:'',qty:1,precio:'',freq:''});save();render();},
 delX:i=>{G().extra.splice(i,1);save();render();},
 reset:()=>{if(!confirm('¿Quitar los cambios hechos a mano en las líneas y volver a calcular con la instalación y tu tarifa?'))return;G().ov={};save();render();},
 nuevo:()=>{const t=tar(),y=new Date().getFullYear();if(t.anio!==y){t.anio=y;t.next=1;}G().num=y+'-'+String(t.next).padStart(3,'0');G().fecha=hoy();save();render();},
 tar:()=>{verTar=!verTar;render();},
 tp:(id,v)=>{const t=tar();t.p[id]=v;setTar(t);refresco();},
 td:(k,v)=>{const t=tar();t[k]=k==='validez'?num(v):v;setTar(t);},
 print,_lineas:lineas,_totales:totales};
})();
(function(){
 const _g=window.goStep;window.goStep=function(n){_g(n);if(n===10)PRE.render();};
 const _cs=collectSave;collectSave=function(){const o=_cs();o.presu=S.presu||null;return o;};
 const _a=window.applyLoad;window.applyLoad=function(d){const r=_a.apply(this,arguments);S.presu=(d&&d.presu)||null;try{PRE.render();}catch(e){}return r;};
})();
