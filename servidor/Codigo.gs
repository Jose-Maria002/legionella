/**
 * Control de Legionella · Servidor de sincronización y usuarios
 * ---------------------------------------------------------------
 * Pégalo en una Hoja de cálculo de Google → Extensiones → Apps Script.
 * Ejecuta una vez «configurar» y luego Implementar → Nueva implementación →
 * Aplicación web (Ejecutar como: Yo · Quién tiene acceso: Cualquier usuario).
 *
 * - Usuarios: pestaña «Usuarios» de la hoja (Usuario | Contraseña | Activo | Nombre).
 *   Escribe la contraseña en claro: al primer acceso se sustituye por su huella cifrada.
 * - Datos: carpeta «Legionella · Datos sincronizados» de tu Google Drive.
 */

const HOJA = 'Usuarios';
const DIAS_SESION = 60;

function configurar() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(HOJA);
  if (!sh) {
    sh = ss.insertSheet(HOJA);
    sh.appendRow(['Usuario', 'Contraseña', 'Activo', 'Nombre']);
    sh.appendRow(['jose', 'cambia-esta-clave', 'SI', 'José María Luque Sánchez']);
    sh.getRange('A1:D1').setFontWeight('bold').setBackground('#0d2340').setFontColor('#ffffff');
    sh.setColumnWidths(1, 4, 200);
  }
  carpeta_();
  Logger.log('Listo. Cambia la contraseña de la pestaña «Usuarios» e implementa como aplicación web.');
}

/* ───────── utilidades ───────── */
function P_() { return PropertiesService.getScriptProperties(); }
function carpeta_() {
  const p = P_();
  let id = p.getProperty('CARPETA');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  const f = DriveApp.createFolder('Legionella · Datos sincronizados');
  p.setProperty('CARPETA', f.getId());
  return f;
}
function indice_() { try { return JSON.parse(P_().getProperty('INDICE') || '{}'); } catch (e) { return {}; } }
function hex_(bytes) { return bytes.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
function huella_(sal, clave) { return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, sal + '|' + clave, Utilities.Charset.UTF_8)); }
function salida_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function comprobarUsuario_(u, clave) {
  const sh = SpreadsheetApp.getActive().getSheetByName(HOJA);
  if (!sh) return null;
  const datos = sh.getDataRange().getValues();
  for (let i = 1; i < datos.length; i++) {
    const fila = datos[i];
    if (String(fila[0]).trim().toLowerCase() !== String(u).trim().toLowerCase()) continue;
    if (String(fila[2]).trim().toUpperCase() === 'NO') return null;
    let guardada = String(fila[1]);
    if (guardada.indexOf('sha256$') !== 0) {           // contraseña en claro → se cifra
      const sal = Utilities.getUuid();
      const ok = guardada === String(clave);
      guardada = 'sha256$' + sal + '$' + huella_(sal, guardada);
      sh.getRange(i + 1, 2).setValue(guardada);
      return ok ? { u: String(fila[0]).trim(), nombre: String(fila[3] || fila[0]) } : null;
    }
    const partes = guardada.split('$');
    return huella_(partes[1], String(clave)) === partes[2] ? { u: String(fila[0]).trim(), nombre: String(fila[3] || fila[0]) } : null;
  }
  return null;
}

function sesion_(tk) {
  if (!tk) return null;
  const v = P_().getProperty('tk_' + tk);
  if (!v) return null;
  const s = JSON.parse(v);
  if (s.exp < Date.now()) { P_().deleteProperty('tk_' + tk); return null; }
  return s;
}

/* ───────── punto de entrada ───────── */
function doGet() { return salida_({ ok: true, app: 'legionella-sync', v: 1 }); }

function doPost(e) {
  let r;
  try { r = JSON.parse(e.postData.contents); } catch (err) { return salida_({ ok: false, error: 'Petición no válida' }); }
  try {
    if (r.a === 'login') {
      const us = comprobarUsuario_(r.u, r.p);
      if (!us) return salida_({ ok: false, error: 'Usuario o contraseña incorrectos' });
      const props = P_().getProperties(), ahora = Date.now();          // limpia sesiones caducadas
      Object.keys(props).forEach(function (k) { if (k.indexOf('tk_') === 0) { try { if (JSON.parse(props[k]).exp < ahora) P_().deleteProperty(k); } catch (e) {} } });
      const tk = Utilities.getUuid() + Utilities.getUuid().slice(0, 8);
      P_().setProperty('tk_' + tk, JSON.stringify({ u: us.u, nombre: us.nombre, exp: Date.now() + DIAS_SESION * 864e5 }));
      return salida_({ ok: true, token: tk, u: us.u, nombre: us.nombre });
    }
    const s = sesion_(r.tk);
    if (!s) return salida_({ ok: false, error: 'sesion', msg: 'La sesión ha caducado: vuelve a entrar' });

    if (r.a === 'logout') { P_().deleteProperty('tk_' + r.tk); return salida_({ ok: true }); }

    if (r.a === 'estado') {
      const idx = indice_();
      return salida_({ ok: true, rev: Number(P_().getProperty('REV') || 0), claves: Object.keys(idx).length, u: s.u, nombre: s.nombre });
    }

    if (r.a === 'pull') {
      const idx = indice_(), desde = Number(r.since || 0), items = [];
      Object.keys(idx).forEach(function (k) {
        const m = idx[k];
        if (m.rev > desde) {
          let v = null;
          try { v = DriveApp.getFileById(m.fid).getBlob().getDataAsString('UTF-8'); } catch (err) {}
          if (v !== null) items.push({ k: k, v: v, t: m.t, rev: m.rev, by: m.by });
        }
      });
      return salida_({ ok: true, rev: Number(P_().getProperty('REV') || 0), items: items });
    }

    if (r.a === 'push') {
      const lock = LockService.getScriptLock();
      lock.waitLock(30000);
      try {
        const idx = indice_(), dir = carpeta_(), acc = [], rech = [];
        let rev = Number(P_().getProperty('REV') || 0);
        (r.items || []).forEach(function (it) {
          const cur = idx[it.k];
          if (cur && !r.forzar && Number(it.t) < Number(cur.t)) { rech.push(it.k); return; }
          rev++;
          let fid = cur && cur.fid;
          try { if (fid) DriveApp.getFileById(fid).setContent(it.v); else fid = null; } catch (err) { fid = null; }
          if (!fid) fid = dir.createFile(encodeURIComponent(it.k) + '.json', it.v, 'application/json').getId();
          idx[it.k] = { rev: rev, t: Number(it.t), by: s.u, fid: fid };
          acc.push(it.k);
        });
        P_().setProperty('INDICE', JSON.stringify(idx));
        P_().setProperty('REV', String(rev));
        return salida_({ ok: true, rev: rev, aceptadas: acc, rechazadas: rech });
      } finally { lock.releaseLock(); }
    }
    return salida_({ ok: false, error: 'Acción desconocida' });
  } catch (err) {
    return salida_({ ok: false, error: String(err && err.message || err) });
  }
}
