/* Mediary — js/core/supabase-api.js */
if (!window.IS_APPS_SCRIPT) { window.addEventListener('DOMContentLoaded', () => { const btnMig = document.getElementById('btn-migrar-sheets'); if (btnMig) btnMig.style.display = 'none'; const pAuth = document.getElementById('auth-input-pass'); if (pAuth) pAuth.value = ''; }); const SB_URL = 'https://cpksupowjteqilsiklde.supabase.co/rest/v1';
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNwa3N1cG93anRlcWlsc2lrbGRlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM0NzIxMTUsImV4cCI6MjEwOTA0ODExNX0.-ojqwNdX7wXkCUGDU6wHComRNi2Uy-XrWket6zeEAVU';
const uuid_ = () => (crypto && crypto.randomUUID) ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16); });
window.uuid_ = uuid_;
const normEm_ = em => String(em || '').trim().toLowerCase(); const hashP_ = async raw => { if (!raw) return ''; const buf = new TextEncoder().encode(String(raw) + '_mb_salt_v1'); const dig = await crypto.subtle.digest('SHA-256', buf);
return Array.from(new Uint8Array(dig)).map(b => ('0' + b.toString(16)).slice(-2)).join(''); }; const sbFetch_ = async (endpoint, method = 'GET', payload = null, prefer = 'return=representation') => {
const opts = { method: method.toUpperCase(), cache: 'no-store', headers: { 'apikey': SB_KEY, 'Authorization': 'Bearer ' + SB_KEY, 'Content-Type': 'application/json', 'Prefer': prefer } }; if (payload !== null) opts.body = JSON.stringify(payload); const r = await fetch(`${SB_URL}/${endpoint}`, opts);
const txt = await r.text(); if (r.ok) { if (!txt) return []; try { return JSON.parse(txt); } catch (e) { return []; } }
throw new Error(`Supabase (${r.status}): ${txt}`); }; const fmtFecha_ = v => { if (!v || v === 'Sin fecha' || v === '' || v === 'undefined') return 'Sin fecha'; if (v instanceof Date) return `${String(v.getDate()).padStart(2,'0')}/${String(v.getMonth()+1).padStart(2,'0')}/${v.getFullYear()}`; const s = String(v).trim(); if (s === 'Sin fecha') return 'Sin fecha';
if (s.startsWith('Aún ') || s.startsWith('Aun ') || s.startsWith('Still ') || s.includes('viendo') || s.includes('escuchando') || s.includes('jugando') || s.includes('leyendo')) return s;
if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(s)) { const p = s.split('/'); return `${p[0].padStart(2,'0')}/${p[1].padStart(2,'0')}/${p[2]}`; }
if (/^\d{4}-\d{2}-\d{2}$/.test(s)) { const p = s.split('-'); return `${p[2]}/${p[1]}/${p[0]}`; }
if (s.includes('➔') || s.includes(' - ') || s.startsWith('Semana') || /^[a-záéíóúñ]+\s+\d{4}$/i.test(s) || /^\d{4}$/.test(s)) return s;
const d = new Date(s); return isNaN(d.getTime()) ? s : `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`; }; window.fmtFecha_ = fmtFecha_; const parseTs_ = v => timestampDeFecha(v); const fmtTitIdioma_ = (origTitle, engTitle, origLang) => { const tOrig = String(origTitle || engTitle || '').trim(), tEng = String(engTitle || '').trim(), lang = String(origLang || '').toLowerCase();
const mostrarIngles = (lang && lang !== 'en' && lang !== 'es') && tEng && tEng.toLowerCase() !== tOrig.toLowerCase(); return { titulo: tOrig, tituloOriginal: tOrig, tituloIngles: mostrarIngles ? tEng : '' }; };
const traducirRolMusical_ = (r) => {
  if (!r) return '';
  const s = String(r).toLowerCase().trim();
  const en = typeof getLang_ === 'function' && getLang_() === 'en';
  if (s.includes('lead vocals') || s.includes('lead vocal')) return en ? 'Lead vocals' : 'Vocalista principal';
  if (s.includes('backing vocals') || s.includes('background vocal')) return en ? 'Backing vocals' : 'Coros';
  if (s.includes('vocal') || s.includes('singer')) return en ? 'Vocals' : 'Vocalista';
  if (s.includes('lead guitar')) return en ? 'Lead guitar' : 'Guitarrista líder';
  if (s.includes('rhythm guitar')) return en ? 'Rhythm guitar' : 'Guitarrista rítmico';
  if (s.includes('acoustic guitar')) return en ? 'Acoustic guitar' : 'Guitarra acústica';
  if (s.includes('bass guitar') || s.includes('bass') || s.includes('bajo')) return en ? 'Bass' : 'Bajista';
  if (s.includes('guitar') || s.includes('guitarra')) return en ? 'Guitar' : 'Guitarrista';
  if (s.includes('drum') || s.includes('percussion') || s.includes('bater')) return en ? 'Drums' : 'Baterista';
  if (s.includes('keyboard') || s.includes('piano') || s.includes('organ') || s.includes('synthesizer') || s.includes('teclado')) return en ? 'Keyboards' : 'Tecladista';
  if (s.includes('saxophone') || s.includes('sax')) return en ? 'Saxophone' : 'Saxofonista';
  if (s.includes('trumpet') || s.includes('trompeta')) return en ? 'Trumpet' : 'Trompetista';
  if (s.includes('violin')) return en ? 'Violin' : 'Violinista';
  if (s.includes('producer') || s.includes('productor')) return en ? 'Producer' : 'Productor';
  if (s.includes('composer') || s.includes('songwriter') || s.includes('compositor')) return en ? 'Songwriter' : 'Compositor';
  return r.charAt(0).toUpperCase() + r.slice(1);
};
const SERVER_API = { async obtenerDatosAmigosUsuario(userEmail) { try { const email = normEm_(userEmail); if (!email) return { exito: false, error: tLang('Sin sesión', 'Not signed in') }; const myP = await SERVER_API.obtenerPerfilUsuario(email); const prefs = myP.preferencias || {}; const amigosEmails = prefs.amigos || []; const solicitudesEmails = prefs.solicitudes_recibidas || []; const [amigosRowsList, solicitudesRowsList, amigosRegsList] = await Promise.all([
  Promise.all(amigosEmails.map(aEmail => sbFetch_('perfiles?user_email=eq.' + encodeURIComponent(normEm_(aEmail)) + '&select=*', 'GET').catch(() => []))),
  Promise.all(solicitudesEmails.map(sEmail => sbFetch_('perfiles?user_email=eq.' + encodeURIComponent(normEm_(sEmail)) + '&select=*', 'GET').catch(() => []))),
  Promise.all(amigosEmails.map(aEmail => sbFetch_('registros?user_email=eq.' + encodeURIComponent(normEm_(aEmail)) + '&select=categoria,subcategoria,calificacion', 'GET').catch(() => [])))
]);
const amigosData = [];
amigosRowsList.forEach((rows, idx) => {
  const aEmail = amigosEmails[idx];
  const p = (rows && rows.length > 0) ? rows[0] : null;
  if (p) {
    const pPrefs = (typeof p.preferencias === 'string') ? (JSON.parse(p.preferencias) || {}) : (p.preferencias || {});
    const pFavs = (typeof p.favoritos === 'string') ? (JSON.parse(p.favoritos) || {}) : (p.favoritos || {});
    const priv = pPrefs.privacidad || {};
    const regs = (amigosRegsList && amigosRegsList[idx]) ? amigosRegsList[idx] : [];
    let sumC = 0, numC = 0;
    const catCount = {};
    regs.forEach(r => {
      const c = r.categoria || 'Otro';
      catCount[c] = (catCount[c] || 0) + 1;
      const cal = Number(r.calificacion);
      if (cal > 0) { sumC += cal; numC++; }
    });
    let topCatName = '';
    let maxCount = 0;
    Object.keys(catCount).forEach(k => {
      if (catCount[k] > maxCount) { maxCount = catCount[k]; topCatName = `${(typeof traducirNombreCat === 'function') ? traducirNombreCat(k) : k} (${maxCount})`; }
    });
    const stats = priv.ocultarEstadisticas ? null : {
      total: regs.length,
      promedio: (!priv.ocultarCalificaciones && numC) ? (sumC / numC).toFixed(1) : null,
      topCat: topCatName
    };
    let portAmigo = pPrefs.portada || pFavs.portada || p.portada || pPrefs.cover || 'predeterminada';
    if (typeof portAmigo === 'string' && portAmigo.startsWith('cover-')) portAmigo = portAmigo.replace(/^cover-/, '');
    const songFav = pFavs.cancionFavorita || pPrefs.cancionFavorita || null;
    amigosData.push({ email: p.user_email || aEmail, nickname: p.nickname || (p.user_email || aEmail).split('@')[0], bio: p.bio || '', avatar: p.avatar || '🦊', userId: pPrefs.userId || aEmail, portada: portAmigo, cancionFavorita: songFav, stats: stats });
    if (typeof estado !== 'undefined' && Array.isArray(estado.registros) && estado.registros.length && Array.isArray(pPrefs.likes_dados) && typeof perfilUsuario !== 'undefined' && perfilUsuario) {
      const dados = new Set(pPrefs.likes_dados.map(String));
      const aEmNorm = normEm_(p.user_email || aEmail);
      if (!perfilUsuario.preferencias) perfilUsuario.preferencias = {};
      if (!perfilUsuario.preferencias.likes_recibidos) perfilUsuario.preferencias.likes_recibidos = {};
      let chg = false;
      estado.registros.forEach(r => {
        const rid = String(r.id);
        const cur = Array.isArray(perfilUsuario.preferencias.likes_recibidos[rid]) ? perfilUsuario.preferencias.likes_recibidos[rid].map(e => String(e).toLowerCase()) : [];
        if (dados.has(rid) && !cur.includes(aEmNorm)) {
          cur.push(aEmNorm);
          perfilUsuario.preferencias.likes_recibidos[rid] = cur;
          chg = true;
        } else if (!dados.has(rid) && cur.includes(aEmNorm)) {
          const next = cur.filter(e => e !== aEmNorm);
          if (next.length) perfilUsuario.preferencias.likes_recibidos[rid] = next;
          else delete perfilUsuario.preferencias.likes_recibidos[rid];
          chg = true;
        }
      });
      if (chg && typeof guardarPerfilLocal === 'function') guardarPerfilLocal();
    }
  } else if (aEmail) {
    amigosData.push({ email: aEmail, nickname: aEmail.split('@')[0], bio: '', avatar: '🦊', userId: aEmail, portada: 'predeterminada', cancionFavorita: null, stats: null });
  }
}); const solicitudesData = []; solicitudesRowsList.forEach((rows, idx) => { const sEmail = solicitudesEmails[idx]; if (rows && rows.length > 0) { const p = rows[0]; solicitudesData.push({ email: p.user_email, nickname: p.nickname || p.user_email.split('@')[0], avatar: p.avatar || '🦊', userId: p.preferencias?.userId || sEmail }); } }); return { exito: true, amigos: amigosData, solicitudes: solicitudesData }; } catch (e) { return { exito: false, error: e.toString() }; } }, async enviarSolicitudAmistad(miEmail, idBuscado) { try { const miEm = normEm_(miEmail); const busq = String(idBuscado || '').trim(); if (!miEm) return { exito: false, error: tLang('Inicia sesión primero.', 'Please sign in first.') }; if (!busq) return { exito: false, error: tLang('Ingresa un ID válido.', 'Enter a valid ID.') }; let rows = await sbFetch_('perfiles?preferencias->>userId=eq.' + encodeURIComponent(busq) + '&select=*', 'GET'); if (!rows || !rows.length) { rows = await sbFetch_('perfiles?user_email=eq.' + encodeURIComponent(busq.toLowerCase()) + '&select=*', 'GET'); } if (!rows || !rows.length) { const todos = await sbFetch_('perfiles?select=*', 'GET') || []; rows = todos.filter(p => { const uId = p.preferencias?.userId || ''; return uId.toLowerCase() === busq.toLowerCase() || p.user_email.toLowerCase() === busq.toLowerCase(); }); } if (!rows || !rows.length) { return { exito: false, error: tLang('No se encontró ningún usuario con ese ID.', 'No user found with that ID.') }; } const targetUser = rows[0]; const targetEmail = targetUser.user_email; if (targetEmail.toLowerCase() === miEm.toLowerCase()) { return { exito: false, error: tLang('No puedes agregarte a ti mismo.', 'You cannot add yourself.') }; } const miPerfil = await SERVER_API.obtenerPerfilUsuario(miEm); const misPrefs = miPerfil.preferencias || {}; const misAmigos = misPrefs.amigos || []; if (misAmigos.includes(targetEmail)) { const tNick = targetUser.nickname || tLang('este usuario', 'this user'); return { exito: false, error: tLang('Ya tienes a ' + tNick + ' en tu lista de amigos.', tNick + ' is already on your friends list.') }; } const targetPrefs = targetUser.preferencias || {}; const targetRecibidas = targetPrefs.solicitudes_recibidas || []; if (!targetRecibidas.includes(miEm)) { targetRecibidas.push(miEm); targetPrefs.solicitudes_recibidas = targetRecibidas; await sbFetch_('perfiles?user_email=eq.' + encodeURIComponent(targetEmail), 'PATCH', { preferencias: targetPrefs, updated_at: new Date().toISOString() }); } const destName = targetUser.nickname || targetEmail; return { exito: true, mensaje: tLang('¡Solicitud enviada con éxito a ' + destName + '!', 'Friend request sent to ' + destName + '!') }; } catch (e) { return { exito: false, error: e.toString() }; } }, async procesarRespuestaSolicitud(miEmail, emailAmigo, aceptar) { try { const miEm = normEm_(miEmail); const amigoEm = normEm_(emailAmigo); if (!miEm || !amigoEm) return { exito: false, error: tLang('Datos incompletos', 'Incomplete data') }; const miPerfil = await SERVER_API.obtenerPerfilUsuario(miEm); const misPrefs = miPerfil.preferencias || {}; misPrefs.solicitudes_recibidas = (misPrefs.solicitudes_recibidas || []).filter(e => e !== amigoEm); if (aceptar) { const misAmigos = misPrefs.amigos || []; if (!misAmigos.includes(amigoEm)) misAmigos.push(amigoEm); misPrefs.amigos = misAmigos; } await sbFetch_('perfiles?user_email=eq.' + encodeURIComponent(miEm), 'PATCH', { preferencias: misPrefs, updated_at: new Date().toISOString() }); const rows = await sbFetch_('perfiles?user_email=eq.' + encodeURIComponent(amigoEm) + '&select=*', 'GET'); if (rows && rows.length > 0) { const amigoP = rows[0]; const amigoPrefs = amigoP.preferencias || {}; if (aceptar) { const suListaAmigos = amigoPrefs.amigos || []; if (!suListaAmigos.includes(miEm)) suListaAmigos.push(miEm); amigoPrefs.amigos = suListaAmigos; } else { amigoPrefs.amigos = (amigoPrefs.amigos || []).filter(e => e !== miEm); } await sbFetch_('perfiles?user_email=eq.' + encodeURIComponent(amigoEm), 'PATCH', { preferencias: amigoPrefs, updated_at: new Date().toISOString() }); } return { exito: true }; } catch (e) { return { exito: false, error: e.toString() }; } }, async obtenerRegistrosAmigo(emailAmigo) {
  try {
    const email = normEm_(emailAmigo);
    if (!email) return { exito: false, error: tLang('Email inválido', 'Invalid email') };
    const rows = await sbFetch_('perfiles?user_email=eq.' + encodeURIComponent(email) + '&select=*', 'GET').catch(() => []);
    const p = (rows && rows.length) ? rows[0] : {};
    const priv = p.preferencias?.privacidad || {};
    if (priv.ocultarRegistros) {
      return { exito: true, privado: true, registros: [] };
    }
    const data = await sbFetch_('registros?user_email=eq.' + encodeURIComponent(email) + '&select=*&order=created_at.desc', 'GET').catch(() => []) || [];
    const registros = (Array.isArray(data) ? data : []).map(r => {
      const fI = typeof sanitizarFechaFrontend === 'function' ? sanitizarFechaFrontend(r.fecha_inicio || r.fechaInicio) : (typeof fmtFecha_ === 'function' ? fmtFecha_(r.fecha_inicio || r.fechaInicio) : (r.fecha_inicio || r.fechaInicio || 'Sin fecha'));
      const fF = typeof sanitizarFechaFrontend === 'function' ? sanitizarFechaFrontend(r.fecha_fin || r.fechaFin) : (typeof fmtFecha_ === 'function' ? fmtFecha_(r.fecha_fin || r.fechaFin) : (r.fecha_fin || r.fechaFin || 'Sin fecha'));
      return {
        id: r.id,
        titulo: r.titulo || '',
        subtitulo: r.subtitulo || '',
        categoria: r.categoria || '',
        subcategoria: r.subcategoria || '',
        poster: r.poster || '',
        calificacion: priv.ocultarCalificaciones ? 0 : (r.calificacion || 0),
        fechaInicio: fI,
        fechaFin: fF,
        horas: r.horas || '',
        comentario: priv.ocultarComentarios ? '' : (r.comentario || ''),
        esRewatch: !!r.es_rewatch,
        creador: r.creador || '',
        anio: r.anio || '',
        created_at: r.created_at || '',
        likes: (p.preferencias?.likes_recibidos && p.preferencias.likes_recibidos[r.id]) ? p.preferencias.likes_recibidos[r.id] : []
      };
    });
    return { exito: true, privado: false, registros: registros, privacidad: priv, amigoPrefs: p.preferencias };
  } catch (e) {
    return { exito: false, error: e.toString() };
  }
},
async obtenerPerfilAmigoCompleto(emailAmigo) { try { const email = normEm_(emailAmigo); if (!email) return { exito: false, error: tLang('Email inválido', 'Invalid email') }; const rows = await sbFetch_('perfiles?user_email=eq.' + encodeURIComponent(email) + '&select=*', 'GET'); if (!rows || !rows.length) return { exito: false, error: tLang('Perfil no encontrado', 'Profile not found') }; const p = rows[0]; const regs = await sbFetch_('registros?user_email=eq.' + encodeURIComponent(email) + '&select=*', 'GET') || []; let totalHoras = 0, totalHorasVistas = 0, sumCalif = 0, nCalif = 0; regs.forEach(r => { if (Number(r.calificacion) > 0) { sumCalif += Number(r.calificacion); nCalif++; } if (r.categoria === 'Juegos' && r.horas) { const h = parseFloat(String(r.horas).replace('hrs','').trim()); if (!isNaN(h)) totalHoras += h; } if (r.categoria === 'Peliculas' && r.horas) { const h = parseFloat(String(r.horas).replace('hrs','').trim()); if (!isNaN(h)) totalHorasVistas += h; } else if (r.categoria === 'Series' && r.horas && (String(r.subcategoria||'').includes('Temporada') || /\[S\d+\]/i.test(r.titulo))) { const h = parseFloat(String(r.horas).replace('hrs','').trim()); if (!isNaN(h)) totalHorasVistas += h; } }); const priv = p.preferencias?.privacidad || {}; const desglose = { Peliculas: { total: 0, subs: {} }, Series: { total: 0, subs: {} }, Musica: { total: 0, subs: {} }, Juegos: { total: 0, subs: {} }, Lecturas: { total: 0, subs: {} } }; regs.forEach(r => { const c = r.categoria; if (desglose[c]) { desglose[c].total++; const s = r.subcategoria || 'General'; desglose[c].subs[s] = (desglose[c].subs[s] || 0) + 1; } }); const rawFavs = priv.ocultarFavoritos ? {} : (p.favoritos || {}); const favs = {}; Object.keys(rawFavs).forEach(k => { if (k !== 'portada' && k !== 'personajeFavorito' && k !== 'cancionFavorita' && k.includes('__') && rawFavs[k] && typeof rawFavs[k] === 'object' && rawFavs[k].titulo) { favs[k] = rawFavs[k]; } }); const charFav = (p.favoritos?.personajeFavorito || p.preferencias?.personajeFavorito || null); const songFav = (p.favoritos?.cancionFavorita || p.preferencias?.cancionFavorita || null); const portAmigo = (p.preferencias?.portada || p.favoritos?.portada || 'predeterminada'); return { exito: true, amigo: { email: p.user_email, nickname: p.nickname || email.split('@')[0], bio: p.bio || '', avatar: p.avatar || '🦊', userId: p.preferencias?.userId || email, favoritos: favs, portada: portAmigo, personajeFavorito: charFav, cancionFavorita: songFav }, privacidad: priv, desglose: priv.ocultarEstadisticas ? null : desglose, metricas: priv.ocultarEstadisticas ? null : { total: regs.length, promedio: (priv.ocultarCalificaciones || !nCalif) ? 0 : (sumCalif / nCalif), horasJuegos: totalHoras, horasVistas: (totalHorasVistas % 1 === 0) ? totalHorasVistas : parseFloat(totalHorasVistas.toFixed(1)) } }; } catch (e) { return { exito: false, error: e.toString() }; } }, async obtenerPerfilUsuario(userEmail) { try {
const email = normEm_(userEmail); if (!email) return { exito: false, sinSesion: true, emailGoogle: '', logueadoGoogle: false, nickname: tLang('Invitado', 'Guest'), avatar: '🦊', bio: tLang('Inicia sesión para guardar tus listas en Supabase', 'Sign in to save your lists in Supabase'), favoritos: {}, favoritosOcultos: {}, diasLectura: [], tiemposLectura: {} };
const rows = await sbFetch_(`perfiles?user_email=eq.${encodeURIComponent(email)}&select=*`, 'GET'); if (rows && rows.length > 0) { const p = rows[0];
const pPrefs = p.preferencias || {};
const dLect = pPrefs.rachas?.diasLectura || pPrefs.diasLectura || [];
const tLect = pPrefs.rachas?.tiemposLectura || pPrefs.tiemposLectura || {};
return { exito: true, emailGoogle: p.user_email, logueadoGoogle: true, nickname: p.nickname || email.split('@')[0], avatar: p.avatar || '🦊', bio: p.bio || 'Coleccionando historias en Mediary', favoritos: p.favoritos || {}, favoritosOcultos: p.favoritos_ocultos || {}, preferencias: pPrefs, diasLectura: dLect, tiemposLectura: tLect, created_at: p.created_at || pPrefs.createdAt || '' };
}
const nuevo = { user_email: email, nickname: email.includes('@') ? email.split('@')[0] : email, bio: 'Coleccionando historias en Mediary', avatar: '🦊', favoritos: {}, favoritos_ocultos: {}, preferencias: { authMethod: 'google' }, created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
await sbFetch_('perfiles?on_conflict=user_email', 'POST', nuevo, 'resolution=merge-duplicates,return=representation');
return { exito: true, emailGoogle: email, logueadoGoogle: true, nickname: nuevo.nickname, avatar: nuevo.avatar, bio: nuevo.bio, favoritos: {}, favoritos_ocultos: {}, preferencias: nuevo.preferencias, diasLectura: [], tiemposLectura: {}, created_at: nuevo.created_at };
} catch (e) { return { exito: false, error: e.toString(), emailGoogle: userEmail || '', logueadoGoogle: false }; }
}, async autenticarUsuarioSupabase(datos) { try { const modo = datos?.modo || 'login'; const email = normEm_(datos?.email); const pass = String(datos?.password || ''); if (!email) return { exito: false, error: tLang('Ingresa tu correo o nombre de usuario.', 'Enter your email or username.') };
const passHash = pass ? await hashP_(pass) : ''; const existentes = await sbFetch_(`perfiles?user_email=eq.${encodeURIComponent(email)}&select=*`, 'GET'); const actual = existentes && existentes[0] ? existentes[0] : null; if (modo === 'registro') {
if (actual && actual.preferencias?.passwordHash) return { exito: false, error: tLang('Esta cuenta ya existe. Inicia sesión con tu contraseña o con Google.', 'This account already exists. Sign in with your password or Google.') }; if (!pass || pass.length < 3) return { exito: false, error: tLang('Crea una contraseña de al menos 3 caracteres.', 'Create a password with at least 3 characters.') };
const nickDefault = (datos?.nickname || '').trim() || (email.includes('@') ? email.split('@')[0] : email); const prefs = Object.assign({}, actual?.preferencias || {}, { passwordHash: passHash, authMethod: email.endsWith('@gmail.com') ? 'google_password' : 'password' });
const nuevo = { user_email: email, nickname: nickDefault, bio: actual?.bio || 'Coleccionando historias en Mediary', avatar: actual?.avatar || '🦊', favoritos: actual?.favoritos || {}, favoritos_ocultos: actual?.favoritos_ocultos || {}, preferencias: prefs, updated_at: new Date().toISOString() };
await sbFetch_('perfiles?on_conflict=user_email', 'POST', nuevo, 'resolution=merge-duplicates,return=representation'); return await SERVER_API.obtenerPerfilUsuario(email); }
if (modo === 'google') { if (actual && actual.preferencias?.passwordHash && passHash && actual.preferencias.passwordHash !== passHash) return { exito: false, error: tLang('La contraseña de esta cuenta no coincide.', 'The password for this account does not match.') }; if (!actual) { const nickG = (datos?.nickname || '').trim() || email.split('@')[0];
const prefsG = passHash ? { passwordHash: passHash, authMethod: 'google' } : { authMethod: 'google' };
await sbFetch_('perfiles?on_conflict=user_email', 'POST', { user_email: email, nickname: nickG, bio: 'Coleccionando historias en Mediary', avatar: datos?.avatar || '🦊', favoritos: {}, favoritos_ocultos: {}, preferencias: prefsG, updated_at: new Date().toISOString() }, 'resolution=merge-duplicates,return=representation');
} else if (passHash && !actual.preferencias?.passwordHash) { const prefsUpd = Object.assign({}, actual.preferencias || {}, { passwordHash: passHash, authMethod: 'google' });
await sbFetch_(`perfiles?user_email=eq.${encodeURIComponent(email)}`, 'PATCH', { preferencias: prefsUpd, updated_at: new Date().toISOString() }); }
return await SERVER_API.obtenerPerfilUsuario(email); }
if (!actual) return { exito: false, error: tLang('No existe una cuenta con ese correo/usuario. Pulsa en "Crear Cuenta" o "Continuar con Google".', 'No account exists with that email/username. Click "Create Account" or "Continue with Google".') }; const savedHash = actual.preferencias?.passwordHash || ''; if (savedHash && savedHash !== passHash) return { exito: false, error: tLang('Contraseña incorrecta.', 'Incorrect password.') };
if (!savedHash && passHash) { const prefsUpd = Object.assign({}, actual.preferencias || {}, { passwordHash: passHash }); await sbFetch_(`perfiles?user_email=eq.${encodeURIComponent(email)}`, 'PATCH', { preferencias: prefsUpd, updated_at: new Date().toISOString() }); }
return await SERVER_API.obtenerPerfilUsuario(email); } catch (e) { return { exito: false, error: e.toString() }; }
}, async iniciarSesionConGoogle(emailManual, passwordOpcional) { const em = normEm_(emailManual); if (!em) return { exito: false, necesitaInputGoogle: true }; return await SERVER_API.autenticarUsuarioSupabase({ modo: 'google', email: em, password: passwordOpcional || '' });
}, async guardarPerfilUsuario(datos, userEmail) { try { const email = normEm_(userEmail || datos?.emailGoogle); if (!email) return { exito: false, error: tLang('Inicia sesión primero para guardar tu perfil.', 'Sign in first to save your profile.') };
const existentes = await sbFetch_(`perfiles?user_email=eq.${encodeURIComponent(email)}&select=*`, 'GET'); const actual = existentes && existentes[0] ? existentes[0] : {};
const actualPrefs = actual.preferencias || {};
const inPrefs = datos.preferencias || {};
const prefsObj = Object.assign({}, actualPrefs, inPrefs);
if (actualPrefs.configuracion_ui && inPrefs.configuracion_ui) {
  const prevTs = Number(actualPrefs.configuracion_ui.updatedAt) || 0;
  const nextTs = Number(inPrefs.configuracion_ui.updatedAt) || 0;
  if (prevTs > nextTs && nextTs > 0) {
    prefsObj.configuracion_ui = actualPrefs.configuracion_ui;
  }
}
const actualCuentas = actualPrefs.cuentas_vinculadas || actualPrefs.cuentasVinculadas;
const inCuentas = inPrefs.cuentas_vinculadas || inPrefs.cuentasVinculadas;
if (actualCuentas && inCuentas) {
  const prevCTs = Number(actualCuentas.updatedAt) || 0;
  const nextCTs = Number(inCuentas.updatedAt) || 0;
  if (prevCTs > nextCTs && nextCTs > 0) {
    prefsObj.cuentas_vinculadas = actualCuentas;
    prefsObj.cuentasVinculadas = actualCuentas;
  }
}
if (actualPrefs.actividad && inPrefs.actividad) {
  const prevATs = Number(actualPrefs.actividad.updatedAt) || 0;
  const nextATs = Number(inPrefs.actividad.updatedAt) || 0;
  if (prevATs > nextATs && nextATs > 0) {
    prefsObj.actividad = actualPrefs.actividad;
  }
}
const portVal = datos.portada || inPrefs.portada || datos.preferencias?.portada;
if (portVal) prefsObj.portada = portVal;
if (datos.cancionFavorita !== undefined) {
  prefsObj.cancionFavorita = datos.cancionFavorita;
  if (!datos.favoritos) datos.favoritos = Object.assign({}, actual.favoritos || {});
  if (datos.cancionFavorita) {
    datos.favoritos.cancionFavorita = datos.cancionFavorita;
  } else {
    delete datos.favoritos.cancionFavorita;
  }
}
const prevDias = Array.isArray(actualPrefs.rachas?.diasLectura) ? actualPrefs.rachas.diasLectura : (Array.isArray(actualPrefs.diasLectura) ? actualPrefs.diasLectura : []);
const inDias = Array.isArray(datos.diasLectura) ? datos.diasLectura : (Array.isArray(inPrefs.rachas?.diasLectura) ? inPrefs.rachas.diasLectura : []);
const prevTiempos = (actualPrefs.rachas?.tiemposLectura && typeof actualPrefs.rachas.tiemposLectura === 'object') ? actualPrefs.rachas.tiemposLectura : ((actualPrefs.tiemposLectura && typeof actualPrefs.tiemposLectura === 'object') ? actualPrefs.tiemposLectura : {});
const inTiempos = (datos.tiemposLectura && typeof datos.tiemposLectura === 'object') ? datos.tiemposLectura : ((inPrefs.rachas?.tiemposLectura && typeof inPrefs.rachas.tiemposLectura === 'object') ? inPrefs.rachas.tiemposLectura : {});
const prevTiempoPorObra = (actualPrefs.rachas?.tiempoPorObra && typeof actualPrefs.rachas.tiempoPorObra === 'object') ? actualPrefs.rachas.tiempoPorObra : {};
const inTiempoPorObra = (inPrefs.rachas?.tiempoPorObra && typeof inPrefs.rachas.tiempoPorObra === 'object') ? inPrefs.rachas.tiempoPorObra : {};
const mergeTiempoPorObra_ = (a, b) => {
  const out = {};
  const add = (src) => {
    if (!src || typeof src !== 'object') return;
    Object.keys(src).forEach(id => {
      const it = src[id];
      if (!it || typeof it !== 'object') return;
      const prev = out[id] || { totalMinutos: 0, sesionesPorDia: {} };
      const ses = Object.assign({}, prev.sesionesPorDia || {});
      if (it.sesionesPorDia && typeof it.sesionesPorDia === 'object') {
        Object.keys(it.sesionesPorDia).forEach(f => {
          const v = Number(it.sesionesPorDia[f]) || 0;
          if (v > (Number(ses[f]) || 0)) ses[f] = v;
        });
      }
      const sum = Object.values(ses).reduce((acc, v) => acc + (Number(v) || 0), 0);
      out[id] = { sesionesPorDia: ses, totalMinutos: Math.max(Number(prev.totalMinutos) || 0, Number(it.totalMinutos) || 0, sum) };
    });
  };
  add(a); add(b);
  return out;
};
if (datos.diasLectura !== undefined || datos.tiemposLectura !== undefined || inPrefs.rachas) {
  const finalDias = Array.isArray(datos.diasLectura) ? datos.diasLectura : (Array.isArray(inPrefs.rachas?.diasLectura) ? inPrefs.rachas.diasLectura : prevDias);
  const finalTiempos = (datos.tiemposLectura && typeof datos.tiemposLectura === 'object') ? datos.tiemposLectura : ((inPrefs.rachas?.tiemposLectura && typeof inPrefs.rachas.tiemposLectura === 'object') ? inPrefs.rachas.tiemposLectura : prevTiempos);
  const finalTiempoPorObra = mergeTiempoPorObra_(prevTiempoPorObra, inTiempoPorObra);
  prefsObj.rachas = { diasLectura: finalDias, tiemposLectura: finalTiempos, tiempoPorObra: finalTiempoPorObra, updatedAt: Date.now() };
}
const payload = { user_email: email,
nickname: datos.nickname !== undefined ? String(datos.nickname) : (actual.nickname || email.split('@')[0]), bio: datos.bio !== undefined ? String(datos.bio) : (actual.bio || 'Coleccionando historias en Mediary'),
avatar: datos.avatar !== undefined ? String(datos.avatar) : (actual.avatar || '🦊'), favoritos: datos.favoritos !== undefined ? datos.favoritos : (actual.favoritos || {}), favoritos_ocultos: datos.favoritosOcultos !== undefined ? datos.favoritosOcultos : (actual.favoritos_ocultos || {}),
preferencias: prefsObj, updated_at: new Date().toISOString()
}; await sbFetch_('perfiles?on_conflict=user_email', 'POST', payload, 'resolution=merge-duplicates,return=representation'); return { exito: true, emailGoogle: email }; } catch (e) { return { exito: false, error: e.toString() }; }
}, async obtenerRegistros(userEmail) { try { const email = normEm_(userEmail); if (!email) return []; const data = await sbFetch_(`registros?user_email=eq.${encodeURIComponent(email)}&select=*&order=created_at.asc`, 'GET') || [];
const lista = data.map(r => {
let fIni = fmtFecha_(r.fecha_inicio);
let fFin = fmtFecha_(r.fecha_fin);
const cat = String(r.categoria || '');
const sub = String(r.subcategoria || '');
const tieneRango = subTieneRango(cat, sub);

if (!tieneRango) {
  // Subcategorías de una única fecha (Películas, Documentales, Discos, Conciertos)
  let fUnica = 'Sin fecha';
  if (fIni && fIni !== 'Sin fecha' && !esEnProgresoTexto(fIni)) {
    fUnica = fIni;
  } else if (fFin && fFin !== 'Sin fecha' && !esEnProgresoTexto(fFin)) {
    fUnica = fFin;
  }
  fIni = fUnica;
  fFin = fUnica;
} else {
  // Subcategorías que sí admiten rango (Series, Artistas/Grupos, Videojuegos, Libros, etc.)
  const fFinLower = String(fFin || '').trim().toLowerCase();
  const fIniLower = String(fIni || '').trim().toLowerCase();
  const esSinFechaFin = (!fFin || fFinLower === 'sin fecha' || fFinLower === '');
  const fIniValida = (fIni && fIniLower !== 'sin fecha');
  const tieneProgTexto = esEnProgresoTexto(r.fecha_fin || r.fechaFin || fFin);
  if ((esSinFechaFin && fIniValida) || tieneProgTexto) {
    fFin = obtenerTextoEnProgreso(cat, sub) || 'Aún viendo';
  }
}

return {
id: String(r.id || ''), categoria: cat, subcategoria: sub, titulo: String(r.titulo || ''), subtitulo: String(r.subtitulo || ''),
creador: String(r.creador || ''), anio: String(r.anio || ''), fechaInicio: fIni, fechaFin: fFin, calificacion: Number(r.calificacion) || 0, comentario: String(r.comentario || ''), poster: String(r.poster || ''), horas: String(r.horas || ''),
esRewatch: !!r.es_rewatch || String(r.subcategoria || '').includes('Rewatch'),
created_at: r.created_at || ''
};
});
return lista.sort((a, b) => {
  const vA = (a.fechaFin && a.fechaFin !== 'Sin fecha' && !esEnProgresoTexto(a.fechaFin)) ? parseTs_(a.fechaFin) : parseTs_(a.fechaInicio);
  const vB = (b.fechaFin && b.fechaFin !== 'Sin fecha' && !esEnProgresoTexto(b.fechaFin)) ? parseTs_(b.fechaFin) : parseTs_(b.fechaInicio);
  return vA - vB;
}); } catch (e) { return null; }
}, async guardarRegistro(d, userEmail) { try { const email = normEm_(userEmail || d?.userEmail); if (!email) return { exito: false, error: tLang('Inicia sesión para guardar registros.', 'Sign in to save records.') };
const genId = () => (typeof window.uuid_ === 'function' ? window.uuid_() : (typeof uuid_ === 'function' ? uuid_() : 'reg_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7)));
const buildObj = o => {
  const admiteRango = subTieneRango(o.categoria, o.subcategoria);
  let fIni = o.fechaInicio === 'Sin fecha' ? 'Sin fecha' : fmtFecha_(o.fechaInicio);
  let fFin = o.fechaFin === 'Sin fecha' ? 'Sin fecha' : fmtFecha_(o.fechaFin);
  if (!admiteRango) {
    const fUnica = (fIni && fIni !== 'Sin fecha' && !esEnProgresoTexto(fIni)) ? fIni : ((fFin && fFin !== 'Sin fecha' && !esEnProgresoTexto(fFin)) ? fFin : 'Sin fecha');
    fIni = fUnica;
    fFin = fUnica;
  }
  return {
    id: (o.id && typeof o.id === 'string' && o.id.length > 5) ? o.id : genId(), user_email: email, categoria: o.categoria || '', subcategoria: o.subcategoria || '', titulo: o.titulo || tLang('Sin título', 'Untitled'), subtitulo: o.subtitulo || '',
    creador: o.creador || '', anio: String(o.anio || ''), fecha_inicio: fIni, fecha_fin: fFin, calificacion: Number(o.calificacion) || 0, comentario: o.comentario || '',
    poster: o.poster || '', horas: o.horas || '', es_rewatch: !!o.esRewatch
  };
}; const rows = [buildObj(d)];
if (d.esTemporadaUnica && d.categoria === 'Series' && (d.subcategoria === 'Temporadas' || d.subcategoria.includes('Temporada'))) {
  const baseTitle = (d.tituloBase || d.titulo.replace(/\s*\[s\d+\]$/i, '')).trim();
  try {
    const wExisting = await sbFetch_(`registros?user_email=eq.${encodeURIComponent(email)}&categoria=eq.Series&subcategoria=eq.Series%20Completas&titulo=eq.${encodeURIComponent(baseTitle)}&select=id`, 'GET') || [];
    if (wExisting && wExisting.length > 0) {
      const patchObj = {
        fecha_inicio: d.fechaInicio === 'Sin fecha' ? 'Sin fecha' : fmtFecha_(d.fechaInicio),
        fecha_fin: d.fechaFin === 'Sin fecha' ? 'Sin fecha' : fmtFecha_(d.fechaFin),
        calificacion: Number(d.calificacion) || 0,
        comentario: d.comentario || '',
        es_rewatch: !!d.esRewatch
      };
      await sbFetch_(`registros?id=eq.${encodeURIComponent(wExisting[0].id)}&user_email=eq.${encodeURIComponent(email)}`, 'PATCH', patchObj);
    } else {
      rows.push(buildObj(Object.assign({}, d, { id: genId(), subcategoria: 'Series Completas', titulo: baseTitle })));
    }
  } catch (errSC) {
    rows.push(buildObj(Object.assign({}, d, { id: genId(), subcategoria: 'Series Completas', titulo: baseTitle })));
  }
}
const seenIds = new Set();
rows.forEach(r => {
  if (!r.id || seenIds.has(r.id)) {
    r.id = genId();
  }
  seenIds.add(r.id);
});
await sbFetch_('registros', 'POST', rows); let estabaEnWatchlist = false, tituloWatchlist = ''; try { const wData = await sbFetch_(`watchlist?user_email=eq.${encodeURIComponent(email)}&categoria=eq.${encodeURIComponent(d.categoria || '')}&select=*`, 'GET') || [];
const titNorm = String(d.tituloBase || d.titulo || '').toLowerCase().replace(/\s*\[s\d+\]$/i, '').trim(); for (const w of wData) { const itemTit = String(w.titulo || '').toLowerCase().trim(); if (itemTit === titNorm || (itemTit && (titNorm.startsWith(itemTit) || itemTit.startsWith(titNorm)))) {
estabaEnWatchlist = true; tituloWatchlist = String(w.titulo); await sbFetch_(`watchlist?id=eq.${encodeURIComponent(w.id)}&user_email=eq.${encodeURIComponent(email)}`, 'DELETE'); }
}
} catch (ew) {}
return { exito: true, id: rows[0].id, removidoDeWatchlist: estabaEnWatchlist, tituloRemovido: tituloWatchlist }; } catch (e) { return { exito: false, error: e.toString() }; }
}, async importarRegistrosMasivos(lista, userEmail) { try { const email = normEm_(userEmail); if (!email) return { exito: false, error: tLang('Inicia sesión primero para importar registros.', 'Sign in first to import records.') }; if (!Array.isArray(lista) || !lista.length) return { exito: false, error: tLang('Lista vacía', 'Empty list') };
const buscarPosterAuto = lista.length <= 20; const nuevasFilas = []; for (const o of lista) { const cat = String(o.categoria || 'Peliculas').trim(), sub = String(o.subcategoria || 'Películas').trim(); const tit = String(o.titulo || tLang('Sin título', 'Untitled')).trim(), subtit = String(o.subtitulo || '').trim();
const creador = String(o.creador || 'Desconocido').trim(), anio = String(o.anio || '').trim(); const fIni = (!o.fechaInicio || o.fechaInicio === 'Sin fecha') ? 'Sin fecha' : fmtFecha_(o.fechaInicio); const fFin = (!o.fechaFin || o.fechaFin === 'Sin fecha') ? fIni : fmtFecha_(o.fechaFin);
const calif = isNaN(Number(o.calificacion)) ? 0 : Number(o.calificacion); let com = String(o.comentario || '').trim(); if (com && !/[.!?:;]$/.test(com)) com += '.'; let poster = String(o.poster || '').trim();
if (!poster && buscarPosterAuto) { try { poster = await SERVER_API.buscarPortadaGenerica(tit, creador !== 'Desconocido' ? creador : '', cat) || ''; } catch (e) {} }
let horas = String(o.horas || '').trim(); if (horas && /^\d+(\.\d+)?$/.test(horas)) horas = `${horas} hrs`; const esRw = (o.esRewatch === true || /^(s[ií]|yes|true|1|rewatch)$/i.test(String(o.esRewatch || '').trim()));
nuevasFilas.push({ id: uuid_(), user_email: email, categoria: cat, subcategoria: sub, titulo: tit, subtitulo: subtit, creador, anio, fecha_inicio: fIni, fecha_fin: fFin, calificacion: calif, comentario: com, poster, horas, es_rewatch: esRw }); }
await sbFetch_('registros', 'POST', nuevasFilas); return { exito: true, insertados: nuevasFilas.length }; } catch (e) { return { exito: false, error: e.toString() }; }
}, async actualizarRegistro(id, c, userEmail) { try { const email = normEm_(userEmail); const target = String(id || '').trim(); if (!target) return { exito: false, error: tLang('ID inválido', 'Invalid ID') }; const patch = {};
if (c.fechaInicio !== undefined) patch.fecha_inicio = c.fechaInicio === 'Sin fecha' ? 'Sin fecha' : fmtFecha_(c.fechaInicio); if (c.fechaFin !== undefined) patch.fecha_fin = c.fechaFin === 'Sin fecha' ? 'Sin fecha' : fmtFecha_(c.fechaFin);
if (c.calificacion !== undefined) patch.calificacion = Number(c.calificacion) || 0; if (c.comentario !== undefined) patch.comentario = c.comentario; if (c.horas !== undefined) patch.horas = c.horas; if (c.esRewatch !== undefined) patch.es_rewatch = !!c.esRewatch;
const fEm = email ? `&user_email=eq.${encodeURIComponent(email)}` : ''; const patched = await sbFetch_(`registros?id=eq.${encodeURIComponent(target)}${fEm}`, 'PATCH', patch);
if ((!Array.isArray(patched) || patched.length === 0) && c.fallbackTitulo && email) {
  const fCat = c.fallbackCategoria ? `&categoria=eq.${encodeURIComponent(c.fallbackCategoria)}` : '';
  const fSub = c.fallbackSubcategoria ? `&subcategoria=eq.${encodeURIComponent(c.fallbackSubcategoria)}` : '';
  await sbFetch_(`registros?user_email=eq.${encodeURIComponent(email)}&titulo=eq.${encodeURIComponent(c.fallbackTitulo)}${fCat}${fSub}`, 'PATCH', patch);
}
return { exito: true }; } catch (e) { return { exito: false, error: e.toString() }; }
}, async eliminarRegistro(id, fallbackInfo, userEmail) { try { const email = normEm_(userEmail); const targetId = String(id || '').trim(); const fEm = email ? `&user_email=eq.${encodeURIComponent(email)}` : '';
if (targetId) { await sbFetch_(`registros?id=eq.${encodeURIComponent(targetId)}${fEm}`, 'DELETE'); return { exito: true }; }
if (fallbackInfo && fallbackInfo.titulo && email) { await sbFetch_(`registros?user_email=eq.${encodeURIComponent(email)}&titulo=eq.${encodeURIComponent(fallbackInfo.titulo)}`, 'DELETE'); return { exito: true }; }
return { exito: false, error: tLang('Registro no encontrado', 'Record not found') }; } catch (e) { return { exito: false, error: e.toString() }; }
}, async obtenerWatchlist(userEmail) { try { const email = normEm_(userEmail); if (!email) return []; const data = await sbFetch_(`watchlist?user_email=eq.${encodeURIComponent(email)}&select=*&order=created_at.asc`, 'GET') || []; return data.map(r => ({
id: String(r.id || ''), categoria: String(r.categoria || ''), subcategoria: String(r.subcategoria || ''), titulo: String(r.titulo || ''),
subtitulo: String(r.subtitulo || ''), creador: String(r.creador || ''), anio: String(r.anio || ''), poster: String(r.poster || ''), fechaAgregado: fmtFecha_(r.fecha_agregado)
})); } catch (e) { return null; }
}, async guardarEnWatchlist(item, userEmail) { try { const email = normEm_(userEmail || item?.userEmail); if (!email) return { exito: false, error: tLang('Inicia sesión para guardar en tu Watchlist.', 'Sign in to save to your Watchlist.') }; const hoy = new Date();
const fechaTxt = `${String(hoy.getDate()).padStart(2,'0')}/${String(hoy.getMonth()+1).padStart(2,'0')}/${hoy.getFullYear()}`;
await sbFetch_('watchlist', 'POST', { id: uuid_(), user_email: email, categoria: item.categoria || '', subcategoria: item.subcategoria || '', titulo: item.titulo || tLang('Sin título', 'Untitled'), subtitulo: item.subtitulo || '', creador: item.creador || '', anio: String(item.anio || ''), poster: item.poster || '', fecha_agregado: fechaTxt });
return { exito: true }; } catch (e) { return { exito: false, error: e.toString() }; }
}, async eliminarDeWatchlist(id, userEmail) { try { const email = normEm_(userEmail); const fEm = email ? `&user_email=eq.${encodeURIComponent(email)}` : ''; await sbFetch_(`watchlist?id=eq.${encodeURIComponent(String(id))}${fEm}`, 'DELETE'); return { exito: true };
} catch (e) { return { exito: false, error: e.toString() }; }
}, async sincronizarYRepararRegistros(userEmail) {
  try {
    const email = normEm_(userEmail);
    if (!email) return { reparados: 0, detalles: [] };
    const [data, wlData] = await Promise.all([
      sbFetch_(`registros?user_email=eq.${encodeURIComponent(email)}&select=*`, 'GET').catch(() => []),
      sbFetch_(`watchlist?user_email=eq.${encodeURIComponent(email)}&select=*`, 'GET').catch(() => [])
    ]);
    const registros = Array.isArray(data) ? data : [];
    const watchlists = Array.isArray(wlData) ? wlData : [];
    let reparados = 0;
    const detallesReparados = [];
    let resolucionesExternas = 0;

    // Helper para detectar creadores faltantes, genéricos o erróneos
    const esCreadorInvalido_ = (cr) => {
      if (!cr) return true;
      const s = String(cr).trim().toLowerCase();
      return ['desconocido', 'sin creador', 'n/d', 'nd', 'null', 'undefined', 'cine', 'documental', 'serie tv', 'docuserie', 'videojuego', 'artista', 'autor', 'manga', 'director desconocido', 'desconocida'].includes(s);
    };

    // Helper para normalizar formato fecha ISO YYYY-MM-DD -> DD/MM/YYYY
    const normalizarFechaFormato_ = (f) => {
      if (!f || f === 'Sin fecha' || f === 'null' || f === 'undefined') return 'Sin fecha';
      const mIso = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(String(f).trim());
      if (mIso) {
        const dia = String(mIso[3]).padStart(2, '0');
        const mes = String(mIso[2]).padStart(2, '0');
        const anio = mIso[1];
        return `${dia}/${mes}/${anio}`;
      }
      return String(f).trim();
    };

    // Helper para resolver creador o director real consultando las APIs correspondientes
    const resolverCreadorFaltante_ = async (cat, sub, tit) => {
      if (!tit) return null;
      const q = encodeURIComponent(String(tit).replace(/\s*\[S\d+\]$/, '').split(':')[0].trim());
      try {
        if (cat === 'Peliculas') {
          const m = (await getJson_(`https://api.themoviedb.org/3/search/movie?api_key=${TMDB_K}&query=${q}&language=es-ES`))?.results?.[0];
          if (m) {
            const credits = await getJson_(`https://api.themoviedb.org/3/movie/${m.id}/credits?api_key=${TMDB_K}`).catch(() => null);
            const dirs = (credits?.crew || []).filter(x => x.job === 'Director').map(x => x.name);
            const cr = dirs.length ? dirs.slice(0, 2).join(', ') : null;
            const poster = m.poster_path ? `https://image.tmdb.org/t/p/w185${m.poster_path}` : null;
            const anio = m.release_date ? m.release_date.substring(0, 4) : null;
            return { creador: cr, poster, anio };
          }
        } else if (cat === 'Series') {
          const s = (await getJson_(`https://api.themoviedb.org/3/search/tv?api_key=${TMDB_K}&query=${q}&language=es-ES`))?.results?.[0];
          if (s) {
            const det = await getJson_(`https://api.themoviedb.org/3/tv/${s.id}?api_key=${TMDB_K}`).catch(() => null);
            const crs = (det?.created_by || []).map(x => x.name);
            const net = (det?.networks || []).map(x => x.name).join(', ');
            const cr = crs.length ? crs.slice(0, 2).join(', ') : (net || null);
            const poster = s.poster_path ? `https://image.tmdb.org/t/p/w185${s.poster_path}` : null;
            const anio = s.first_air_date ? s.first_air_date.substring(0, 4) : null;
            return { creador: cr, poster, anio };
          }
        } else if (cat === 'Juegos') {
          const g = (await getJson_(`https://api.rawg.io/api/games?key=${RAWG_K}&search=${q}&page_size=1`))?.results?.[0];
          if (g) {
            const det = await getJson_(`https://api.rawg.io/api/games/${g.id}?key=${RAWG_K}`).catch(() => null);
            const devs = (det?.developers || []).map(x => x.name);
            const pubs = (det?.publishers || []).map(x => x.name);
            const cr = devs.length ? devs.slice(0, 2).join(', ') : (pubs.slice(0, 2).join(', ') || null);
            const poster = optimizarUrlPoster(g.background_image, "thumb") || null;
            const anio = g.released ? g.released.substring(0, 4) : null;
            return { creador: cr, poster, anio };
          }
          const stm = (await getSteamJson_(`https://store.steampowered.com/api/storesearch/?term=${q}&l=spanish&cc=US`))?.items?.[0];
          if (stm) {
            const stmDet = (await getSteamJson_(`https://store.steampowered.com/api/appdetails?appids=${stm.id}&l=spanish`))?.[stm.id]?.data;
            const devs = stmDet?.developers || [];
            const pubs = stmDet?.publishers || [];
            const cr = devs.length ? devs.slice(0, 2).join(', ') : (pubs.slice(0, 2).join(', ') || 'Steam');
            const poster = stmDet?.header_image || `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${stm.id}/header.jpg`;
            const anio = stmDet?.release_date?.date ? (stmDet.release_date.date.match(/\d{4}/)?.[0] || null) : null;
            return { creador: cr, poster, anio };
          }
        } else if (cat === 'Lecturas') {
          const ol = await getJson_(`https://openlibrary.org/search.json?q=${q}&limit=1`).catch(() => null);
          const doc = ol?.docs?.[0];
          if (doc) {
            const cr = doc.author_name?.length ? doc.author_name.slice(0, 2).join(', ') : null;
            const poster = doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` : null;
            const anio = doc.first_publish_year ? String(doc.first_publish_year) : null;
            return { creador: cr, poster, anio };
          }
        } else if (cat === 'Musica') {
          const it = (await getJson_(`https://itunes.apple.com/search?term=${q}&entity=album&limit=1`))?.results?.[0];
          if (it?.artistName) {
            return {
              creador: it.artistName,
              poster: (it.artworkUrl100 || '').replace('100x100bb', '600x600bb'),
              anio: it.releaseDate ? it.releaseDate.substring(0, 4) : null
            };
          }
        }
      } catch (err) {}
      return null;
    };

    // 1. AUDITAR Y REPARAR TABLA DE REGISTROS
    for (const r of registros) {
      const patch = {};

      // A. Inconsistencias de formato de fechas (ISO YYYY-MM-DD -> DD/MM/YYYY)
      const fInorm = normalizarFechaFormato_(r.fecha_inicio);
      const fFnorm = normalizarFechaFormato_(r.fecha_fin);
      if (fInorm !== (r.fecha_inicio || 'Sin fecha')) patch.fecha_inicio = fInorm;
      if (fFnorm !== (r.fecha_fin || 'Sin fecha')) patch.fecha_fin = fFnorm;

      // B. Subcategorías que solo llevan 1 fecha (Películas, Cortometrajes, Documentales, Discos, Conciertos)
      const subLow = String(r.subcategoria || '').toLowerCase();
      const esArtistaMusica = subLow === 'artistas/grupos' || subLow === 'artista' || subLow === 'artistas' || subLow.includes('artista');
      const esFechaUnica = (r.categoria === 'Peliculas' && !subLow.includes('serie')) ||
                           (r.categoria === 'Documentales' && !subLow.includes('serie') && !subLow.includes('docuserie')) ||
                           (r.categoria === 'Musica' && !esArtistaMusica) ||
                           subLow === 'película' || subLow === 'películas' || subLow === 'cortometraje' || subLow === 'cortometrajes' || subLow === 'documental' || subLow === 'documentales' || subLow === 'discos' || subLow === 'disco' || subLow === 'conciertos' || subLow === 'concierto';
      if (esFechaUnica) {
        if (fInorm === 'Sin fecha' && fFnorm !== 'Sin fecha') {
          patch.fecha_inicio = fFnorm;
          patch.fecha_fin = 'Sin fecha';
        } else if (fFnorm !== 'Sin fecha') {
          patch.fecha_fin = 'Sin fecha';
        }
      }

      // C. Normalizar nombres antiguos o singulares de subcategoría y migrar Documentales/Docuseries
      if (subLow === 'pelicula') patch.subcategoria = 'Películas';
      else if (subLow === 'cortometraje') patch.subcategoria = 'Cortometrajes';
      else if (subLow === 'documental') patch.subcategoria = 'Documentales';
      else if (subLow === 'serie') patch.subcategoria = 'Series Completas';
      else if (subLow === 'docuserie') patch.subcategoria = 'Series Documentales';
      else if (subLow === 'videojuego') patch.subcategoria = 'Videojuegos';
      else if (subLow === 'disco') patch.subcategoria = 'Discos';
      else if (subLow === 'artista' || subLow === 'artistas') patch.subcategoria = 'Artistas/Grupos';
      else if (subLow === 'comic') patch.subcategoria = 'Cómics';
      else if (subLow === 'manga') patch.subcategoria = 'Mangas';
      else if (subLow === 'libro') patch.subcategoria = 'Libros';

      const subFinal = patch.subcategoria || r.subcategoria || '';
      if ((r.categoria === 'Peliculas' && subFinal === 'Documentales') || (r.categoria === 'Series' && subFinal === 'Series Documentales')) {
        patch.categoria = 'Documentales';
      }

      // D. Comentario con puntuación adecuada
      const com = String(r.comentario || '').trim();
      if (com !== '' && !/[.!?:;]$/.test(com)) {
        patch.comentario = `${com}.`;
      }

      // E. Creador / Director ausente, erróneo o genérico (máx 3 llamadas externas por auditoría para rapidez)
      if (resolucionesExternas < 3 && esCreadorInvalido_(r.creador)) {
        try {
          const info = await resolverCreadorFaltante_(r.categoria, r.subcategoria, r.titulo);
          resolucionesExternas++;
          if (info && info.creador) {
            patch.creador = info.creador;
            if (!r.poster && info.poster) patch.poster = info.poster;
            if (!r.anio && info.anio) patch.anio = info.anio;
          }
        } catch (e) {}
      }

      // F. Póster faltante si sigue vacío
      if (resolucionesExternas < 3 && !r.poster && !patch.poster) {
        try {
          const pGen = await SERVER_API.buscarPortadaGenerica(r.titulo, patch.creador || r.creador, r.categoria);
          resolucionesExternas++;
          if (pGen) patch.poster = pGen;
        } catch (e) {}
      }

      // Aplicar actualización si hubo correcciones
      if (Object.keys(patch).length > 0) {
        await sbFetch_(`registros?id=eq.${encodeURIComponent(r.id)}&user_email=eq.${encodeURIComponent(email)}`, 'PATCH', patch);
        reparados++;
        detallesReparados.push(r.titulo);
      }
    }

    // 2. AUDITAR Y REPARAR TABLA WATCHLIST
    for (const w of watchlists) {
      const wPatch = {};
      const subLow = String(w.subcategoria || '').toLowerCase();
      if (subLow === 'pelicula') wPatch.subcategoria = 'Películas';
      else if (subLow === 'comic') wPatch.subcategoria = 'Cómics';
      else if (subLow === 'manga') wPatch.subcategoria = 'Mangas';
      else if (subLow === 'libro') wPatch.subcategoria = 'Libros';

      if (resolucionesExternas < 5 && esCreadorInvalido_(w.creador)) {
        try {
          const info = await resolverCreadorFaltante_(w.categoria, w.subcategoria, w.titulo);
          resolucionesExternas++;
          if (info && info.creador) {
            wPatch.creador = info.creador;
            if (!w.poster && info.poster) wPatch.poster = info.poster;
          }
        } catch (e) {}
      }
      if (resolucionesExternas < 5 && !w.poster && !wPatch.poster) {
        try {
          const pGen = await SERVER_API.buscarPortadaGenerica(w.titulo, wPatch.creador || w.creador, w.categoria);
          resolucionesExternas++;
          if (pGen) wPatch.poster = pGen;
        } catch (e) {}
      }
      if (Object.keys(wPatch).length > 0) {
        await sbFetch_(`watchlist?id=eq.${encodeURIComponent(w.id)}&user_email=eq.${encodeURIComponent(email)}`, 'PATCH', wPatch);
        reparados++;
      }
    }

    // 3. AUDITAR Y ACTUALIZAR PROMEDIOS DE ARTISTAS Y SERIES COMPLETAS
    const discosMusica = registros.filter(r => r.categoria === 'Musica' && (r.subcategoria === 'Discos' || r.subcategoria === 'Disco'));
    const artistasMusica = registros.filter(r => r.categoria === 'Musica' && (r.subcategoria === 'Artistas/Grupos' || r.subcategoria === 'Artistas' || r.subcategoria.includes('Artista')));
    for (const art of artistasMusica) {
      const artNorm = String(art.titulo || art.creador || '').trim().toLowerCase();
      if (!artNorm) continue;
      const discosArt = discosMusica.filter(d => {
        const cr = String(d.creador || '').trim().toLowerCase();
        const ti = String(d.titulo || '').trim().toLowerCase();
        return (cr === artNorm || ti === artNorm) && Number(d.calificacion) > 0;
      });
      if (discosArt.length > 0) {
        const promArt = Math.round((discosArt.reduce((a, b) => a + Number(b.calificacion), 0) / discosArt.length) * 10) / 10;
        if (Number(art.calificacion) !== promArt) {
          await sbFetch_(`registros?id=eq.${encodeURIComponent(art.id)}&user_email=eq.${encodeURIComponent(email)}`, 'PATCH', { calificacion: promArt });
          reparados++;
          detallesReparados.push(`Calificación promedio de ${art.titulo} (${promArt})`);
        }
      }
    }

    const temporadasSeries = registros.filter(r => r.categoria === 'Series' && (r.subcategoria === 'Temporadas' || r.subcategoria.includes('Temporada')));
    const seriesCompletas = registros.filter(r => r.categoria === 'Series' && (r.subcategoria === 'Series Completas' || r.subcategoria.includes('Completa')));
    for (const sc of seriesCompletas) {
      const titNorm = String(sc.titulo || '').trim().toLowerCase();
      if (!titNorm) continue;
      const tempsSc = temporadasSeries.filter(t => {
        const tTit = String(t.titulo || '').trim().toLowerCase();
        return (tTit.startsWith(titNorm + ' [') || tTit === titNorm) && Number(t.calificacion) > 0;
      });
      if (tempsSc.length > 0) {
        const promSc = Math.round((tempsSc.reduce((a, b) => a + Number(b.calificacion), 0) / tempsSc.length) * 10) / 10;
        if (Number(sc.calificacion) !== promSc) {
          await sbFetch_(`registros?id=eq.${encodeURIComponent(sc.id)}&user_email=eq.${encodeURIComponent(email)}`, 'PATCH', { calificacion: promSc });
          reparados++;
          detallesReparados.push(`Calificación promedio de ${sc.titulo} (${promSc})`);
        }
      }
    }

    return { reparados, detalles: detallesReparados };
  } catch (e) {
    return { reparados: 0, error: e.toString() };
  }
}, async obtenerDescubrimientos(seedPage, gustosUsuario = null) {
  const isEn = (typeof getLang_ === 'function' && getLang_() === 'en');
  const tmdbLang = 'en-US';
  const datos = {
    peliculas: [],
    documentales: [],
    series: [],
    docuseries: [],
    musica: [],
    juegos: [],
    libros: [],
    comics: [],
    mangas: [],
    timestamp: new Date().toLocaleTimeString(isEn ? 'en-US' : 'es-CL', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  };
  const sNum = Math.max(1, Number(seedPage) || 1);
  const p1 = ((sNum - 1) % 8) + 1;
  const p2 = ((sNum + 1) % 6) + 1;
  const offOl = (p1 - 1) * 18;
  const offK1 = (p1 - 1) * 20;

  const listPeli = Array.isArray(gustosUsuario?.peliculas) ? gustosUsuario.peliculas : [];
  const listSerie = Array.isArray(gustosUsuario?.series) ? gustosUsuario.series : [];
  const listLibro = Array.isArray(gustosUsuario?.libros) ? gustosUsuario.libros : [];
  const favPeli = listPeli.length ? listPeli[(sNum - 1) % listPeli.length] : null;
  const favSerie = listSerie.length ? listSerie[(sNum - 1) % listSerie.length] : null;
  const favLibro = listLibro.length ? listLibro[(sNum - 1) % listLibro.length] : null;

  const peliQuery = (favPeli?.cr || favPeli?.tit) ? `https://api.themoviedb.org/3/search/movie?api_key=${TMDB_K}&query=${encodeURIComponent(favPeli.cr || favPeli.tit)}&language=${tmdbLang}&page=1` : null;
  const serieQuery = (favSerie?.cr || favSerie?.tit) ? `https://api.themoviedb.org/3/search/tv?api_key=${TMDB_K}&query=${encodeURIComponent(favSerie.cr || favSerie.tit)}&language=${tmdbLang}&page=1` : null;
  const libroQuery = favLibro?.cr ? `https://openlibrary.org/search.json?author=${encodeURIComponent(favLibro.cr)}&limit=10` : null;

  const urls = [
    `https://api.themoviedb.org/3/trending/movie/week?api_key=${TMDB_K}&language=${tmdbLang}&page=${p1}`,
    `https://api.themoviedb.org/3/discover/movie?api_key=${TMDB_K}&without_genres=99&primary_release_date.gte=1998-01-01&sort_by=vote_count.desc&language=${tmdbLang}&page=${p1}`,
    `https://api.themoviedb.org/3/discover/movie?api_key=${TMDB_K}&without_genres=99&primary_release_date.gte=2024-01-01&sort_by=popularity.desc&vote_count.gte=25&language=${tmdbLang}&page=${p2}`,
    `https://api.themoviedb.org/3/discover/movie?api_key=${TMDB_K}&with_genres=99&primary_release_date.gte=2010-01-01&sort_by=vote_count.desc&language=${tmdbLang}&page=${p1}`,
    `https://api.themoviedb.org/3/discover/movie?api_key=${TMDB_K}&with_genres=99&primary_release_date.gte=2023-01-01&sort_by=popularity.desc&language=${tmdbLang}&page=${p2}`,
    `https://api.themoviedb.org/3/trending/tv/week?api_key=${TMDB_K}&language=${tmdbLang}&page=${p1}`,
    `https://api.themoviedb.org/3/discover/tv?api_key=${TMDB_K}&without_genres=99&first_air_date.gte=1999-01-01&sort_by=vote_count.desc&language=${tmdbLang}&page=${p1}`,
    `https://api.themoviedb.org/3/discover/tv?api_key=${TMDB_K}&without_genres=99&first_air_date.gte=2023-01-01&sort_by=popularity.desc&vote_count.gte=15&language=${tmdbLang}&page=${p2}`,
    `https://api.themoviedb.org/3/discover/tv?api_key=${TMDB_K}&with_genres=99&first_air_date.gte=2012-01-01&sort_by=vote_count.desc&language=${tmdbLang}&page=${p1}`,
    `https://api.themoviedb.org/3/discover/tv?api_key=${TMDB_K}&with_genres=99&first_air_date.gte=2022-01-01&sort_by=popularity.desc&language=${tmdbLang}&page=${p2}`,
    `https://api.deezer.com/chart/0/albums?index=${offOl}&limit=28`,
    `https://api.deezer.com/chart/0/artists?index=${offOl}&limit=14`,
    `https://api.rawg.io/api/games?key=${RAWG_K}&dates=2010-01-01,2026-12-31&ordering=-added&page_size=30&page=${p1}`,
    `https://openlibrary.org/search.json?q=bestseller+fiction&sort=editions&limit=30&offset=${offOl}`,
    `https://openlibrary.org/search.json?publisher=Marvel+Comics&sort=new&limit=35&offset=${offOl}`,
    `https://openlibrary.org/search.json?publisher=DC+Comics&sort=new&limit=35&offset=${offOl}`,
    `https://kitsu.io/api/edge/manga?sort=-user_count&page[limit]=20&page[offset]=${offK1}&include=staff.person`
  ];

  try {
    const resps = await Promise.all([
      ...urls.map(u => getJson_(u)),
      peliQuery ? getJson_(peliQuery) : Promise.resolve(null),
      serieQuery ? getJson_(serieQuery) : Promise.resolve(null),
      libroQuery ? getJson_(libroQuery) : Promise.resolve(null)
    ]);

    const tmdbPeliTrend = resps[0], tmdbPeliPop = resps[1], tmdbPeliDisc = resps[2];
    const tmdbDocu1 = resps[3], tmdbDocu2 = resps[4];
    const tmdbTvTrend = resps[5], tmdbTvPop = resps[6], tmdbTvDisc = resps[7];
    const tmdbDocTv1 = resps[8], tmdbDocTv2 = resps[9];
    const dzAlbums = resps[10]?.data || [], dzArtists = resps[11]?.data || [];
    const rawgGames = resps[12]?.results || [];
    const olBooks = resps[13]?.docs || [];
    const olMarvel = resps[14]?.docs || [];
    const olDc = resps[15]?.docs || [];
    const kitsuManga = resps[16]?.data || [];
    const customPeli = resps[17]?.results || [];
    const customSerie = resps[18]?.results || [];
    const customLibro = resps[19]?.docs || [];

    // --- 1. PELÍCULAS (Tendencias + Populares/Aclamadas + Gustos) ---
    const vistosPeli = new Set();
    const agregarPeli = (m, motivo) => {
      if (!m || !m.poster_path || (Array.isArray(m.genre_ids) && m.genre_ids.includes(99)) || vistosPeli.has(m.id) || datos.peliculas.length >= 48) return;
      vistosPeli.add(m.id);
      const tits = fmtTitIdioma_(m.original_title, m.title, m.original_language);
      datos.peliculas.push({
        idRef: m.id,
        categoria: 'Peliculas',
        subcategoria: 'Películas',
        titulo: tits.titulo,
        tituloOriginal: tits.tituloOriginal,
        tituloIngles: tits.tituloIngles,
        creador: '',
        anio: m.release_date ? m.release_date.substring(0, 4) : '2026',
        sinopsis: m.overview || '',
        poster: `https://image.tmdb.org/t/p/w185${m.poster_path}`,
        motivo: motivo
      });
    };
    customPeli.forEach(m => agregarPeli(m, favPeli?.cr ? tLang(`Porque te gusta ${favPeli.cr}`, `Because you like ${favPeli.cr}`) : tLang('Recomendado', 'Recommended')));
    (tmdbPeliTrend?.results || []).slice(0, 8).forEach(m => agregarPeli(m, tLang('Tendencia', 'Trending')));
    (tmdbPeliPop?.results || []).slice(0, 10).forEach(m => agregarPeli(m, tLang('Popular / Aclamada', 'Popular / Acclaimed')));
    (tmdbPeliDisc?.results || []).forEach(m => agregarPeli(m, tLang('Estreno reciente', 'Recent release')));

    // --- 2. DOCUMENTALES ---
    const vistosDoc = new Set();
    const agregarDoc = (m, motivo = tLang('Aclamado', 'Acclaimed')) => {
      if (!m || !m.poster_path || vistosDoc.has(m.id) || datos.documentales.length >= 48) return;
      vistosDoc.add(m.id);
      const tits = fmtTitIdioma_(m.original_title, m.title, m.original_language);
      datos.documentales.push({
        idRef: m.id,
        categoria: 'Documentales',
        subcategoria: 'Documentales',
        titulo: tits.titulo,
        tituloOriginal: tits.tituloOriginal,
        tituloIngles: tits.tituloIngles,
        creador: '',
        anio: m.release_date ? m.release_date.substring(0, 4) : '2025',
        sinopsis: m.overview || '',
        poster: `https://image.tmdb.org/t/p/w185${m.poster_path}`,
        motivo: motivo
      });
    };
    (tmdbDocu1?.results || []).slice(0, 12).forEach(m => agregarDoc(m, tLang('Documental Aclamado', 'Acclaimed Documentary')));
    (tmdbDocu2?.results || []).forEach(m => agregarDoc(m, tLang('Reciente', 'Recent')));

    // --- 3. SERIES (Tendencias + Populares/Aclamadas + Gustos) ---
    const vistosTv = new Set();
    const agregarTv = (s, motivo) => {
      if (!s || !s.poster_path || (Array.isArray(s.genre_ids) && s.genre_ids.includes(99)) || vistosTv.has(s.id) || datos.series.length >= 48) return;
      vistosTv.add(s.id);
      const tits = fmtTitIdioma_(s.original_name, s.name, s.original_language);
      datos.series.push({
        idRef: s.id,
        categoria: 'Series',
        subcategoria: 'Series Completas',
        titulo: tits.titulo,
        tituloOriginal: tits.tituloOriginal,
        tituloIngles: tits.tituloIngles,
        creador: '',
        anio: s.first_air_date ? s.first_air_date.substring(0, 4) : '2026',
        sinopsis: s.overview || '',
        poster: `https://image.tmdb.org/t/p/w185${s.poster_path}`,
        motivo: motivo
      });
    };
    customSerie.forEach(s => agregarTv(s, favSerie?.cr ? tLang(`Porque te gusta ${favSerie.cr}`, `Because you like ${favSerie.cr}`) : tLang('Recomendado', 'Recommended')));
    (tmdbTvTrend?.results || []).slice(0, 8).forEach(s => agregarTv(s, tLang('En emisión', 'Airing Now')));
    (tmdbTvPop?.results || []).slice(0, 10).forEach(s => agregarTv(s, tLang('Aclamada / Popular', 'Acclaimed / Popular')));
    (tmdbTvDisc?.results || []).forEach(s => agregarTv(s, tLang('Tendencia', 'Trending')));

    // --- 4. DOCUSERIES ---
    const vistosDocTv = new Set();
    [...(tmdbDocTv1?.results || []), ...(tmdbDocTv2?.results || [])].forEach(s => {
      if (!s || !s.poster_path || vistosDocTv.has(s.id) || datos.docuseries.length >= 48) return;
      vistosDocTv.add(s.id);
      const tits = fmtTitIdioma_(s.original_name, s.name, s.original_language);
      datos.docuseries.push({
        idRef: s.id,
        categoria: 'Documentales',
        subcategoria: 'Series Documentales',
        titulo: tits.titulo,
        tituloOriginal: tits.tituloOriginal,
        tituloIngles: tits.tituloIngles,
        creador: '',
        anio: s.first_air_date ? s.first_air_date.substring(0, 4) : '2025',
        sinopsis: s.overview || '',
        poster: `https://image.tmdb.org/t/p/w185${s.poster_path}`,
        motivo: tLang('Docuserie', 'Docuseries')
      });
    });

    // --- ENRIQUECER CREADORES EN PELÍCULAS, DOCUMENTALES Y SERIES EN PARALELO ---
    try {
      const topPelis = datos.peliculas.slice(0, 16);
      const topDocs = datos.documentales.slice(0, 10);
      const topTvSeries = datos.series.slice(0, 16);
      const topDocSeries = datos.docuseries.slice(0, 10);

      const [peliCredits, docCredits, tvDetails, docTvDetails] = await Promise.all([
        Promise.all(topPelis.map(m => getJson_(`https://api.themoviedb.org/3/movie/${m.idRef}/credits?api_key=${TMDB_K}`).catch(() => null))),
        Promise.all(topDocs.map(m => getJson_(`https://api.themoviedb.org/3/movie/${m.idRef}/credits?api_key=${TMDB_K}`).catch(() => null))),
        Promise.all(topTvSeries.map(s => getJson_(`https://api.themoviedb.org/3/tv/${s.idRef}?api_key=${TMDB_K}`).catch(() => null))),
        Promise.all(topDocSeries.map(s => getJson_(`https://api.themoviedb.org/3/tv/${s.idRef}?api_key=${TMDB_K}`).catch(() => null)))
      ]);

      peliCredits.forEach((c, idx) => {
        const dirs = (c?.crew || []).filter(x => x.job === 'Director').map(x => x.name);
        if (dirs.length) topPelis[idx].creador = dirs.slice(0, 2).join(', ');
      });
      docCredits.forEach((c, idx) => {
        const dirs = (c?.crew || []).filter(x => x.job === 'Director').map(x => x.name);
        if (dirs.length) topDocs[idx].creador = dirs.slice(0, 2).join(', ');
      });
      tvDetails.forEach((det, idx) => {
        const crs = (det?.created_by || []).map(x => x.name);
        if (crs.length) topTvSeries[idx].creador = crs.slice(0, 2).join(', ');
      });
      docTvDetails.forEach((det, idx) => {
        const crs = (det?.created_by || []).map(x => x.name);
        if (crs.length) topDocSeries[idx].creador = crs.slice(0, 2).join(', ');
      });
    } catch(e) {}

    // --- 5. MÚSICA (Tendencias + Álbumes Aclamados y Populares) ---
    const ALBUMS_ICONICOS_POPULARES = [
      { titulo: 'Discovery', creador: 'Daft Punk', anio: '2001', poster: 'https://e-cdns-images.dzcdn.net/images/cover/2e018122cb56986277102d2041a592c8/500x500.jpg', motivo: tLang('Álbum Aclamado', 'Acclaimed Album') },
      { titulo: 'DAMN.', creador: 'Kendrick Lamar', anio: '2017', poster: 'https://e-cdns-images.dzcdn.net/images/cover/9079f8fae54148e658ec9a187cbcf493/500x500.jpg', motivo: tLang('Ganador Pulitzer', 'Pulitzer Winner') },
      { titulo: 'OK Computer', creador: 'Radiohead', anio: '1997', poster: 'https://e-cdns-images.dzcdn.net/images/cover/018b14a8449e0c5213d2f9540b6e6815/500x500.jpg', motivo: tLang('Clásico Moderno', 'Modern Classic') },
      { titulo: 'MOTOMAMI', creador: 'Rosalía', anio: '2022', poster: 'https://e-cdns-images.dzcdn.net/images/cover/dc657fa4cb8547285513264ec4d9be2b/500x500.jpg', motivo: tLang('Tendencia Global', 'Global Trending') },
      { titulo: 'Demon Days', creador: 'Gorillaz', anio: '2005', poster: 'https://e-cdns-images.dzcdn.net/images/cover/3c4e17ef749b5c3be6d7d427d14b03ea/500x500.jpg', motivo: tLang('Álbum Aclamado', 'Acclaimed Album') },
      { titulo: 'AM', creador: 'Arctic Monkeys', anio: '2013', poster: 'https://e-cdns-images.dzcdn.net/images/cover/f04c6ca9c76c0ee78ddcfdbb5059d47d/500x500.jpg', motivo: 'Bestseller' },
      { titulo: 'The Dark Side of the Moon', creador: 'Pink Floyd', anio: '1973', poster: 'https://e-cdns-images.dzcdn.net/images/cover/6c62c2f6f4dcfbc0ef0528659d6e42b2/500x500.jpg', motivo: tLang('Hito Histórico', 'Historic Milestone') },
      { titulo: 'After Hours', creador: 'The Weeknd', anio: '2020', poster: 'https://e-cdns-images.dzcdn.net/images/cover/36a10738a9d166ec9d71fa5178f5f68b/500x500.jpg', motivo: tLang('Top Mundial', 'Global Top') }
    ];

    for (let i = 0; i < Math.max(dzAlbums.length, dzArtists.length); i++) {
      if (dzAlbums[i] && datos.musica.length < 24) {
        const al = dzAlbums[i];
        datos.musica.push({
          categoria: 'Musica',
          subcategoria: 'Discos',
          titulo: al.title,
          tituloOriginal: al.title,
          tituloIngles: '',
          creador: al.artist?.name || tLang('Artista', 'Artist'),
          anio: tLang('Disco', 'Album'),
          poster: al.cover_big || al.cover_medium || '',
          motivo: tLang('Álbum en Tendencia', 'Trending Album')
        });
      }
      if (dzArtists[i] && datos.musica.length < 24) {
        const a = dzArtists[i];
        datos.musica.push({
          categoria: 'Musica',
          subcategoria: 'Artistas/Grupos',
          titulo: a.name,
          tituloOriginal: a.name,
          tituloIngles: '',
          creador: a.name || '',
          anio: '',
          poster: a.picture_big || a.picture_medium || '',
          motivo: tLang('Artista Top', 'Top Artist')
        });
      }
      if (ALBUMS_ICONICOS_POPULARES[i] && datos.musica.length < 24) {
        const iconico = ALBUMS_ICONICOS_POPULARES[i];
        datos.musica.push({
          categoria: 'Musica',
          subcategoria: 'Discos',
          titulo: iconico.titulo,
          tituloOriginal: iconico.titulo,
          tituloIngles: '',
          creador: iconico.creador,
          anio: iconico.anio,
          poster: iconico.poster,
          motivo: iconico.motivo
        });
      }
    }

    // --- 6. VIDEOJUEGOS (Populares + Tendencias) ---
    datos.juegos = rawgGames.slice(0, 24).map(g => ({
      idRef: g.id,
      categoria: 'Juegos',
      subcategoria: 'Videojuegos',
      titulo: g.name,
      tituloOriginal: g.name,
      tituloIngles: '',
      creador: '',
      anio: g.released ? g.released.substring(0, 4) : '2025',
      poster: optimizarUrlPoster(g.background_image, "thumb") || '',
      motivo: (g.rating && g.rating >= 4.2) || (g.added && g.added > 8000) ? tLang('Popular / Aclamado', 'Popular / Acclaimed') : tLang('Tendencia', 'Trending')
    }));

    // Obtener estudio desarrollador para los mejores juegos en paralelo
    try {
      const topGames = datos.juegos.slice(0, 16);
      const gameDets = await Promise.all(topGames.map(g => getJson_(`https://api.rawg.io/api/games/${g.idRef}?key=${RAWG_K}`).catch(() => null)));
      gameDets.forEach((det, idx) => {
        const devs = (det?.developers || []).map(d => d.name).filter(Boolean);
        if (devs.length) topGames[idx].creador = devs.slice(0, 2).join(', ');
      });
    } catch(e) {}

    // --- 7. LIBROS (Bestsellers Populares y Novedades sin obras arcaicas) ---
    const vistosLibros = new Set();
    const agregarLibro = (b, motivo) => {
      if (!b || !b.title || vistosLibros.has(b.title.toLowerCase()) || datos.libros.length >= 48) return;
      const anioPub = Number(b.first_publish_year);
      // Obras modernas populares (>= 1975) evitando textos del siglo XIX
      if (anioPub && anioPub < 1975) return;
      vistosLibros.add(b.title.toLowerCase());
      datos.libros.push({
        categoria: 'Lecturas',
        subcategoria: 'Libros',
        titulo: b.title,
        tituloOriginal: b.title,
        tituloIngles: '',
        creador: b.author_name?.length ? b.author_name.slice(0, 2).join(', ') : tLang('Autor', 'Author'),
        anio: b.first_publish_year ? String(b.first_publish_year) : '2025',
        poster: b.cover_i ? `https://covers.openlibrary.org/b/id/${b.cover_i}-M.jpg` : '',
        motivo: motivo || tLang('Destacado', 'Featured')
      });
    };
    customLibro.forEach(b => agregarLibro(b, favLibro?.cr ? tLang(`Porque te gusta ${favLibro.cr}`, `Because you like ${favLibro.cr}`) : tLang('Recomendado', 'Recommended')));
    olBooks.forEach(b => agregarLibro(b, (b.edition_count > 60) ? tLang('Bestseller Popular', 'Popular Bestseller') : tLang('Destacado', 'Featured')));

    // --- 8. CÓMICS (Exclusivamente MARVEL y DC - Recientes y Tendencias) ---
    const COMICS_FALLBACK = [
      { categoria: 'Lecturas', subcategoria: 'Cómics', titulo: 'Absolute Batman Vol. 1', tituloOriginal: 'Absolute Batman Vol. 1', tituloIngles: '', creador: 'Scott Snyder, Nick Dragotta', anio: '2025', poster: 'https://covers.openlibrary.org/b/id/15113626-M.jpg', motivo: tLang('DC Comics • Novedad', 'DC Comics • New') },
      { categoria: 'Lecturas', subcategoria: 'Cómics', titulo: 'Thunderbolts', tituloOriginal: 'Thunderbolts', tituloIngles: '', creador: 'Collin Kelly, Jackson Lanzing', anio: '2024', poster: 'https://covers.openlibrary.org/b/id/15203284-M.jpg', motivo: tLang('Marvel Comics • Tendencia', 'Marvel Comics • Trending') },
      { categoria: 'Lecturas', subcategoria: 'Cómics', titulo: 'Absolute Superman, Vol. 1', tituloOriginal: 'Absolute Superman, Vol. 1', tituloIngles: '', creador: 'Jason Aaron, Rafa Sandoval', anio: '2025', poster: 'https://covers.openlibrary.org/b/id/15138771-M.jpg', motivo: tLang('DC Comics • Novedad', 'DC Comics • New') },
      { categoria: 'Lecturas', subcategoria: 'Cómics', titulo: 'Daredevil by Chip Zdarsky Omnibus, Vol. 1', tituloOriginal: 'Daredevil by Chip Zdarsky Omnibus, Vol. 1', tituloIngles: '', creador: 'Chip Zdarsky, Marco Checchetto', anio: '2024', poster: 'https://covers.openlibrary.org/b/id/15249017-M.jpg', motivo: tLang('Marvel Comics • Aclamado', 'Marvel Comics • Acclaimed') },
      { categoria: 'Lecturas', subcategoria: 'Cómics', titulo: 'Absolute Wonder Woman, Vol. 1', tituloOriginal: 'Absolute Wonder Woman, Vol. 1', tituloIngles: '', creador: 'Kelly Thompson, Hayden Sherman', anio: '2025', poster: 'https://covers.openlibrary.org/b/id/15108588-M.jpg', motivo: tLang('DC Comics • Novedad', 'DC Comics • New') },
      { categoria: 'Lecturas', subcategoria: 'Cómics', titulo: 'King in Black', tituloOriginal: 'King in Black', tituloIngles: '', creador: 'Donny Cates, Ryan Stegman', anio: '2021', poster: 'https://covers.openlibrary.org/b/id/12381210-M.jpg', motivo: tLang('Marvel Comics • Tendencia', 'Marvel Comics • Trending') },
      { categoria: 'Lecturas', subcategoria: 'Cómics', titulo: 'Supergirl: Woman of Tomorrow', tituloOriginal: 'Supergirl: Woman of Tomorrow', tituloIngles: '', creador: 'Tom King, Bilquis Evely', anio: '2022', poster: 'https://covers.openlibrary.org/b/id/13195853-M.jpg', motivo: tLang('DC Comics • Aclamado', 'DC Comics • Acclaimed') },
      { categoria: 'Lecturas', subcategoria: 'Cómics', titulo: 'House of X / Powers of X', tituloOriginal: 'House of X / Powers of X', tituloIngles: '', creador: 'Jonathan Hickman, Pepe Larraz', anio: '2020', poster: 'https://covers.openlibrary.org/b/id/9409849-M.jpg', motivo: tLang('Marvel Comics • Hito', 'Marvel Comics • Milestone') },
      { categoria: 'Lecturas', subcategoria: 'Cómics', titulo: 'Nightwing Vol. 1: Leaping into the Light', tituloOriginal: 'Nightwing Vol. 1: Leaping into the Light', tituloIngles: '', creador: 'Tom Taylor, Bruno Redondo', anio: '2021', poster: 'https://covers.openlibrary.org/b/id/12649586-M.jpg', motivo: tLang('DC Comics • Top Ventas', 'DC Comics • Bestseller') },
      { categoria: 'Lecturas', subcategoria: 'Cómics', titulo: 'Moon Knight Vol. 1: Midnight Mission', tituloOriginal: 'Moon Knight Vol. 1: Midnight Mission', tituloIngles: '', creador: 'Jed MacKay, Alessandro Cappuccio', anio: '2022', poster: 'https://covers.openlibrary.org/b/id/12780721-M.jpg', motivo: tLang('Marvel Comics • Novedad', 'Marvel Comics • New') },
      { categoria: 'Lecturas', subcategoria: 'Cómics', titulo: 'Dark Nights: Death Metal', tituloOriginal: 'Dark Nights: Death Metal', tituloIngles: '', creador: 'Scott Snyder, Greg Capullo', anio: '2022', poster: 'https://covers.openlibrary.org/b/id/13167440-M.jpg', motivo: tLang('DC Comics • Evento', 'DC Comics • Event') },
      { categoria: 'Lecturas', subcategoria: 'Cómics', titulo: 'Immortal Hulk Vol. 1', tituloOriginal: 'Immortal Hulk Vol. 1', tituloIngles: '', creador: 'Al Ewing, Joe Bennett', anio: '2019', poster: 'https://covers.openlibrary.org/b/id/8813267-M.jpg', motivo: tLang('Marvel Comics • Aclamado', 'Marvel Comics • Acclaimed') }
    ];

    const vistosComics = new Set();
    const mapearDocComic = (b, editorial, defCr) => {
      const cId = b?.cover_i || b?.cover_id;
      if (!b || !b.title || !cId) return null;
      const tit = (b.title || '').trim();
      const tLow = tit.toLowerCase();
      // Excluir libros que no correspondan a cómics reales o literatura clásica
      if (tLow.includes('coloring book') || tLow.includes('calendar') || tLow.includes('stationery') || tLow.includes('notebook') || tLow.includes('sensibility') || tLow.includes('treasure island') || tLow.includes('land of oz') || tLow.includes('war of the worlds') || tLow.includes('screwtape') || tLow.includes('novelization')) return null;

      const anioPub = Number(b.first_publish_year);
      // REGLA: Exclusivamente cómics recientes (>= 2018) o lanzamientos muy recientes sin año
      if (anioPub && anioPub < 2018) return null;

      let creador = '';
      if (b.author_name?.length) {
        creador = b.author_name.slice(0, 2).join(', ');
      } else if (b.authors?.[0]?.name) {
        creador = b.authors[0].name;
      }
      if (creador && creador.length > 50) creador = '';

      return {
        categoria: 'Lecturas',
        subcategoria: 'Cómics',
        titulo: tit,
        tituloOriginal: tit,
        tituloIngles: '',
        creador: creador,
        anio: b.first_publish_year ? String(b.first_publish_year) : '2025',
        poster: `https://covers.openlibrary.org/b/id/${cId}-M.jpg`,
        motivo: editorial === 'Marvel' ? 'Marvel Comics' : 'DC Comics'
      };
    };

    const comicsMarvel = (olMarvel || []).map(b => mapearDocComic(b, 'Marvel', '')).filter(Boolean);
    const comicsDc = (olDc || []).map(b => mapearDocComic(b, 'DC', '')).filter(Boolean);

    // Intercalar Marvel y DC
    const maxComics = Math.max(comicsMarvel.length, comicsDc.length);
    for (let i = 0; i < maxComics; i++) {
      if (comicsMarvel[i] && !vistosComics.has(comicsMarvel[i].titulo.toLowerCase()) && datos.comics.length < 24) {
        vistosComics.add(comicsMarvel[i].titulo.toLowerCase());
        datos.comics.push(comicsMarvel[i]);
      }
      if (comicsDc[i] && !vistosComics.has(comicsDc[i].titulo.toLowerCase()) && datos.comics.length < 24) {
        vistosComics.add(comicsDc[i].titulo.toLowerCase());
        datos.comics.push(comicsDc[i]);
      }
    }

    // Complementar con cómics recientes y tendencias emblemáticas para asegurar variedad y alta calidad
    COMICS_FALLBACK.forEach(fb => {
      const k = fb.titulo.toLowerCase();
      if (!vistosComics.has(k) && datos.comics.length < 24) {
        vistosComics.add(k);
        datos.comics.push(fb);
      }
    });

    if (datos.comics.length === 0) {
      datos.comics = [...COMICS_FALLBACK];
    }

    // --- 9. MANGAS (Con Mangaka Real extraído de Kitsu Staff) ---
    const peopleMap = new Map();
    const mediaStaffMap = new Map();
    (resps[16]?.included || []).forEach(inc => {
      if (inc.type === 'people' && inc.attributes?.name) {
        peopleMap.set(inc.id, inc.attributes.name);
      } else if (inc.type === 'mediaStaff') {
        const pId = inc.relationships?.person?.data?.id;
        if (pId) mediaStaffMap.set(inc.id, pId);
      }
    });

    const mIds = new Set();
    kitsuManga.forEach(it => {
      if (!it || mIds.has(it.id) || datos.mangas.length >= 48) return;
      mIds.add(it.id);
      const a = it.attributes || {}, tOrig = a.titles?.en_jp || a.canonicalTitle || a.titles?.ja_jp || 'Manga', tEng = a.titles?.en || '';
      const staffRefs = it.relationships?.staff?.data || [];
      const mangakas = [];
      staffRefs.forEach(ref => {
        const pId = mediaStaffMap.get(ref.id);
        if (pId && peopleMap.has(pId)) {
          const nom = peopleMap.get(pId);
          if (!mangakas.includes(nom)) mangakas.push(nom);
        }
      });
      datos.mangas.push({
        categoria: 'Lecturas',
        subcategoria: 'Mangas',
        titulo: tOrig,
        tituloOriginal: tOrig,
        tituloIngles: (tEng && tEng.toLowerCase() !== tOrig.toLowerCase()) ? tEng : '',
        creador: mangakas.slice(0, 2).join(', '),
        anio: a.startDate ? a.startDate.substring(0, 4) : '2025',
        sinopsis: a.synopsis || '',
        poster: a.posterImage?.medium || a.posterImage?.small || '',
        motivo: tLang('Manga Top', 'Top Manga')
      });
    });
  } catch (e) {}
  return datos;
}, async obtenerDatosSerieInfo(showId, numTemp) { try { const seasons = await getJson_(`https://api.tvmaze.com/shows/${showId}/seasons`); if (seasons?.length) { const s = seasons.find(x => Number(x.number) === Number(numTemp));
return { anioFinTemp: (s?.endDate || s?.premiereDate || '').substring(0, 4), totalTemporadas: seasons.length }; }
} catch (e) {}
return { anioFinTemp: '', totalTemporadas: 0 }; }, async obtenerEpisodiosTemporada(tmdbId, seasonNumber) {
  if (!tmdbId || !seasonNumber) return [];
  try {
    const isEn = (typeof getLang_ === 'function' && getLang_() === 'en');
    const tmdbLang = isEn ? 'en-US' : 'es-ES';
    const data = await getJson_(`https://api.themoviedb.org/3/tv/${tmdbId}/season/${seasonNumber}?api_key=${TMDB_K}&language=${tmdbLang}`);
    return (data?.episodes || []).map(ep => ({
      episodeNumber: ep.episode_number,
      name: ep.name || '',
      airDate: ep.air_date || '',
      runtime: ep.runtime || 0,
      rating5: ep.vote_average ? Number(ep.vote_average) / 2 : 0,
      overview: ep.overview || ''
    }));
  } catch (_) {
    return [];
  }
}, async detectarPaisUsuario() {
  try {
    const manual = localStorage.getItem('mediary_user_country_manual');
    if (manual && /^[A-Z]{2}$/.test(manual)) return manual;
    const cachedRaw = localStorage.getItem('mediary_user_country_auto');
    if (cachedRaw) {
      const parsed = JSON.parse(cachedRaw);
      if (parsed?.code && parsed?.ts && (Date.now() - parsed.ts < 12 * 3600 * 1000)) {
        return parsed.code;
      }
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2200);
    const r = await fetch('https://api.country.is/', { signal: ctrl.signal }).catch(() => null);
    clearTimeout(timer);
    if (r && r.ok) {
      const data = await r.json().catch(() => null);
      if (data?.country && /^[A-Z]{2}$/.test(data.country)) {
        localStorage.setItem('mediary_user_country_auto', JSON.stringify({ code: data.country, ts: Date.now() }));
        return data.country;
      }
    }
  } catch (_) {}
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const tzMap = {
      'America/Santiago': 'CL', 'America/Punta_Arenas': 'CL', 'Pacific/Easter': 'CL',
      'America/Argentina': 'AR', 'America/Buenos_Aires': 'AR',
      'America/Mexico_City': 'MX', 'America/Monterrey': 'MX', 'America/Cancun': 'MX', 'America/Tijuana': 'MX',
      'Europe/Madrid': 'ES', 'Atlantic/Canary': 'ES',
      'America/Bogota': 'CO', 'America/Lima': 'PE', 'America/Montevideo': 'UY',
      'America/Caracas': 'VE', 'America/Guayaquil': 'EC', 'America/La_Paz': 'BO',
      'America/Asuncion': 'PY', 'America/New_York': 'US', 'America/Los_Angeles': 'US',
      'America/Chicago': 'US', 'Europe/London': 'GB', 'America/Sao_Paulo': 'BR'
    };
    for (const [k, v] of Object.entries(tzMap)) {
      if (tz.startsWith(k)) return v;
    }
    const lang = navigator.language || '';
    const m = lang.match(/-([A-Z]{2})$/i);
    if (m) return m[1].toUpperCase();
  } catch (_) {}
  return 'US';
}, async buscarPortadaGenerica(t, cr, cat) { if (!t) return ''; const q = encodeURIComponent(t.trim()), qC = encodeURIComponent(`${t} ${cr || ''}`.trim()); try { if (cat === 'Peliculas' || cat === 'Documentales') {
const d = await getJson_(`https://api.themoviedb.org/3/search/movie?api_key=${TMDB_K}&query=${q}`); if (d?.results?.[0]?.poster_path) return `https://image.tmdb.org/t/p/w185${d.results[0].poster_path}`; if (cat === 'Documentales') { const dt = await getJson_(`https://api.tvmaze.com/search/shows?q=${q}`); if (dt?.[0]?.show?.image) return dt[0].show.image.original || dt[0].show.image.medium || ''; } } else if (cat === 'Series') {
const d = await getJson_(`https://api.tvmaze.com/search/shows?q=${q}`); if (d?.[0]?.show?.image) return d[0].show.image.original || d[0].show.image.medium || ''; } else if (cat === 'Musica') { const it = await getJson_(`https://itunes.apple.com/search?term=${qC}&entity=album&limit=1`);
if (it?.results?.[0]?.artworkUrl100) return it.results[0].artworkUrl100.replace('100x100bb', '600x600bb'); const d = await getJson_(`https://api.deezer.com/search?q=${qC}&limit=1`); return d?.data?.[0]?.album?.cover_big || d?.data?.[0]?.artist?.picture_big || ''; } else if (cat === 'Juegos') {
const d = await getJson_(`https://api.rawg.io/api/games?key=${RAWG_K}&search=${q}&page_size=1`); if (d?.results?.[0]?.background_image) return d.results[0].background_image;
const stm = (await getSteamJson_(`https://store.steampowered.com/api/storesearch/?term=${q}&l=spanish&cc=US`))?.items?.[0]; if (stm?.id) return `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${stm.id}/header.jpg`;
const igdb = await getIgdbGames_(t, 1); if (igdb?.[0]?.cover?.url) return ('https:' + igdb[0].cover.url).replace('/t_thumb/', '/t_cover_big/');
return ''; } else if (cat === 'Lecturas') { const ol = await getJson_(`https://openlibrary.org/search.json?q=${qC}&limit=1`);
if (ol?.docs?.[0]?.cover_i) return `https://covers.openlibrary.org/b/id/${ol.docs[0].cover_i}-L.jpg`; const gb = await getJson_(`https://www.googleapis.com/books/v1/volumes?q=${qC}&maxResults=1`); return (gb?.items?.[0]?.volumeInfo?.imageLinks?.thumbnail || '').replace('http://', 'https://'); }
} catch (e) {}
return ''; }, async obtenerDetalleTecnicoModal(titulo, creador, cat, sub, anio = '', extraOpts = null) {
  const normCat = cat || '';
  const normSub = (sub || '').toLowerCase();
  let tipoFicha = 'peliculas';
  if (normCat === 'Peliculas') tipoFicha = 'peliculas';
  else if (normCat === 'Documentales') tipoFicha = (normSub.includes('serie') || normSub.includes('docuserie')) ? 'series' : 'peliculas';
  else if (normCat === 'Series') tipoFicha = 'series';
  else if (normCat === 'Musica') tipoFicha = (normSub.includes('artista') || normSub.includes('concierto')) ? 'artistas' : 'discos';
  else if (normCat === 'Juegos') tipoFicha = 'juegos';
  else if (normCat === 'Lecturas') {
    if (normSub.includes('manga')) tipoFicha = 'manga';
    else if (normSub.includes('cómic') || normSub.includes('comic')) tipoFicha = 'comics';
    else tipoFicha = 'libros';
  }

  const isEn = (typeof getLang_ === 'function' && getLang_() === 'en');
  const tmdbLang = isEn ? 'en-US' : 'es-ES';
  const steamLang = isEn ? 'english' : 'spanish';
  const wikiLang = isEn ? 'en' : 'es';
  const noReg = tLang('No registrada', 'Not recorded');
  const noEsp = tLang('No especificado', 'Not specified');
  const noEsps = tLang('No especificados', 'Not specified');
  const noEspF = tLang('No especificada', 'Not specified');
  const sinSinopsis = tLang('Sin sinopsis disponible.', 'No synopsis available.');

  const res = {
    tipoFicha: tipoFicha,
    titulo: titulo || '',
    subtitulo: '',
    poster: '',
    backdrop: '',
    rating: '',
    rating5: 0,
    ratingSource: '',
    estreno: noReg,
    fechaSalida: noReg,
    director: noEsp,
    showrunner: noEsp,
    escritor: noEsp,
    escritores: noEsps,
    protagonista: noEsp,
    protagonistas: noEsps,
    compositor: noEsp,
    fotografia: noEsp,
    artista: creador || tLang('Artista', 'Artist'),
    productor: noEsp,
    sello: noEsp,
    canciones: [],
    genero: '',
    integrantes: [],
    roles: '',
    desarrolladora: creador || noEspF,
    distribuidora: noEspF,
    editorial: noEspF,
    paginas: '',
    dibujantes: noEsp,
    mangaka: creador || noEsp,
    sinopsis: sinSinopsis,
    duracionHoras: ''
  };

  const cleanTit = String(titulo || '').replace(/\s*\[S\d+\]$/i, '').replace(/\s*\(\d{4}\)$/, '').trim();
  const q = encodeURIComponent(cleanTit);
  const yearStr = String(anio || '').match(/\b(19\d{2}|20\d{2})\b/)?.[1] || '';
  const _normMatch = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
  const targetTitN = _normMatch(cleanTit);
  const targetCreN = _normMatch(creador);
  const _pickBestMatch = (items, getTitle, getCreator, getYear) => {
    if (!Array.isArray(items) || !items.length) return null;
    let best = items[0], bestScore = -999;
    items.forEach((item, idx) => {
      let score = Math.max(0, 10 - idx);
      const tList = [].concat(getTitle ? getTitle(item) : []).filter(Boolean);
      const tNorms = tList.map(_normMatch).filter(Boolean);
      if (tNorms.includes(targetTitN)) score += 100;
      else if (tNorms.some(tn => tn.startsWith(targetTitN) || targetTitN.startsWith(tn))) score += 45;
      else if (tNorms.some(tn => tn.includes(targetTitN) || targetTitN.includes(tn))) score += 20;
      if (targetCreN && getCreator) {
        const cNorm = _normMatch(getCreator(item));
        if (cNorm && (cNorm.includes(targetCreN) || targetCreN.includes(cNorm))) score += 65;
      }
      if (yearStr && getYear) {
        const y = String(getYear(item) || '').match(/\b(19\d{2}|20\d{2})\b/)?.[1] || '';
        if (y === yearStr) score += 55;
        else if (y && Math.abs(Number(y) - Number(yearStr)) <= 1) score += 20;
        else if (y && Math.abs(Number(y) - Number(yearStr)) > 2) score -= 25;
      }
      if (score > bestScore) { bestScore = score; best = item; }
    });
    return best;
  };

  try {
    if (tipoFicha === 'peliculas') {
      const mRes = await getJson_(`https://api.themoviedb.org/3/search/movie?api_key=${TMDB_K}&query=${q}&language=${tmdbLang}${yearStr ? `&year=${yearStr}` : ''}`);
      let mList = mRes?.results || [];
      if (!mList.length && yearStr) {
        mList = (await getJson_(`https://api.themoviedb.org/3/search/movie?api_key=${TMDB_K}&query=${q}&language=${tmdbLang}`))?.results || [];
      }
      const m = _pickBestMatch(mList.slice(0, 6), x => [x.title, x.original_title], null, x => x.release_date);
      if (m) {
        res.poster = m.poster_path ? `https://image.tmdb.org/t/p/w342${m.poster_path}` : '';
        const [det, creds] = await Promise.all([
          getJson_(`https://api.themoviedb.org/3/movie/${m.id}?api_key=${TMDB_K}&language=${tmdbLang}&append_to_response=watch/providers,release_dates`),
          getJson_(`https://api.themoviedb.org/3/movie/${m.id}/credits?api_key=${TMDB_K}`)
        ]);
        if (det?.['watch/providers']?.results) res.watchProviders = det['watch/providers'].results;
        if (det?.release_dates?.results) res.releaseDatesByCountry = det.release_dates.results;
        if (det?.release_date || m.release_date) res.releaseDateIso = det?.release_date || m.release_date;
        const bdPath = det?.backdrop_path || m.backdrop_path;
        if (bdPath) res.backdrop = `https://image.tmdb.org/t/p/w780${bdPath}`;
        if (det?.genres?.length) res.genero = det.genres.map(g => g.name).slice(0, 4).join(', ');
        const vote = det?.vote_average || m.vote_average;
        if (vote && Number(vote) > 0) {
          res.rating5 = Number(vote) / 2;
          res.rating = res.rating5.toFixed(1);
          res.ratingSource = 'TMDB / 10';
        }
        res.estreno = fmtFecha_(det?.release_date || m.release_date) || noReg;
        let movieOverview = det?.overview || m.overview || '';
        if (!movieOverview && tmdbLang !== 'en-US') {
          const enDet = await getJson_(`https://api.themoviedb.org/3/movie/${m.id}?api_key=${TMDB_K}&language=en-US`).catch(() => null);
          movieOverview = enDet?.overview || '';
        }
        res.sinopsis = movieOverview || res.sinopsis;
        if (det?.runtime) res.duracionHoras = (det.runtime / 60).toFixed(1);
        if (creds) {
          const dirs = (creds.crew || []).filter(x => x.job === 'Director').map(x => x.name);
          const wrs = Array.from(new Set((creds.crew || []).filter(x => ['Screenplay', 'Writer', 'Story', 'Characters'].includes(x.job)).map(x => x.name)));
          const comps = Array.from(new Set((creds.crew || []).filter(x => ['Original Music Composer', 'Music'].includes(x.job)).map(x => x.name)));
          const dops = Array.from(new Set((creds.crew || []).filter(x => x.job === 'Director of Photography').map(x => x.name)));
          const cast = (creds.cast || []).slice(0, 5).map(x => x.name);
          res.director = dirs.length ? dirs.join(', ') : (creador || tLang('Director desconocido', 'Unknown director'));
          res.escritor = wrs.length ? wrs.slice(0, 3).join(', ') : noEsp;
          res.compositor = comps.length ? comps.slice(0, 2).join(', ') : noEsp;
          res.fotografia = dops.length ? dops.slice(0, 2).join(', ') : noEsp;
          res.protagonista = cast.length ? cast.join(', ') : noEsp;
        }
      }
    } else if (tipoFicha === 'series') {
      const tvRes = await getJson_(`https://api.tvmaze.com/search/shows?q=${q}`);
      const sPick = _pickBestMatch((tvRes || []).slice(0, 6).map(x => x.show).filter(Boolean), x => x.name, null, x => x.premiered);
      const s = sPick;
      if (s) {
        res.poster = s.image?.original || s.image?.medium || '';
        res.estreno = s.premiered ? fmtFecha_(s.premiered) : (s.premiered || noReg);
        res.sinopsis = s.summary ? s.summary.replace(/<[^>]*>?/gm, '').trim() : res.sinopsis;
        if (s.genres?.length) res.genero = s.genres.slice(0, 4).join(', ');
        if (s.rating?.average) {
          res.rating5 = Number(s.rating.average) / 2;
          res.rating = res.rating5.toFixed(1);
          res.ratingSource = 'TVMaze / 10';
        }
        const [crew, cast, episodes] = await Promise.all([
          getJson_(`https://api.tvmaze.com/shows/${s.id}/crew`),
          getJson_(`https://api.tvmaze.com/shows/${s.id}/cast`),
          getJson_(`https://api.tvmaze.com/shows/${s.id}/episodes`)
        ]);
        const showrunners = Array.from(new Set((crew || []).filter(x => x.type === 'Creator' || x.type === 'Showrunner').map(x => x.person?.name).filter(Boolean)));
        const writers = Array.from(new Set((crew || []).filter(x => /writer|story|screenplay/i.test(x.type || '')).map(x => x.person?.name).filter(Boolean)));
        const actors = Array.from(new Set((cast || []).slice(0, 5).map(x => x.person?.name).filter(Boolean)));
        const crVal = (typeof esCreadorValido === 'function' ? esCreadorValido(creador, 'Series', normSub) : creador) ? creador : '';
        res.showrunner = showrunners.length ? showrunners.join(', ') : (crVal || noEsp);
        res.escritores = writers.length ? writers.slice(0, 4).join(', ') : noEsps;
        res.protagonistas = actors.length ? actors.join(', ') : noEsps;

        const sMatch = String(titulo).match(/\[S(\d+)\]/i);
        const sNum = sMatch ? parseInt(sMatch[1], 10) : 1;
        const sEps = (episodes || []).filter(e => e.season === sNum);
        if (sEps.length) {
          const totM = sEps.reduce((acc, ep) => acc + (ep.runtime || s.averageRuntime || s.runtime || 45), 0);
          res.duracionHoras = (totM / 60).toFixed(1);
        } else if (s.averageRuntime || s.runtime) {
          res.duracionHoras = ((8 * (s.averageRuntime || s.runtime)) / 60).toFixed(1);
        }

        const tmdbTvList = (await getJson_(`https://api.themoviedb.org/3/search/tv?api_key=${TMDB_K}&query=${q}&language=${tmdbLang}${yearStr ? `&first_air_date_year=${yearStr}` : ''}`))?.results || [];
        const tmdbTv = _pickBestMatch(tmdbTvList.slice(0, 6), x => [x.name, x.original_name], null, x => x.first_air_date);
        if (tmdbTv) {
          const tmdbDet = await getJson_(`https://api.themoviedb.org/3/tv/${tmdbTv.id}?api_key=${TMDB_K}&append_to_response=credits,watch/providers&language=${tmdbLang}`);
          if (tmdbDet?.['watch/providers']?.results) res.watchProviders = tmdbDet['watch/providers'].results;
          const bdTv = tmdbDet?.backdrop_path || tmdbTv.backdrop_path;
          if (bdTv) res.backdrop = `https://image.tmdb.org/t/p/w780${bdTv}`;
          if (!res.rating5 && (tmdbDet?.vote_average || tmdbTv.vote_average)) {
            res.rating5 = Number(tmdbDet?.vote_average || tmdbTv.vote_average) / 2;
            res.rating = res.rating5.toFixed(1);
            res.ratingSource = 'TMDB / 10';
          }
          if (!res.genero && tmdbDet?.genres?.length) res.genero = tmdbDet.genres.map(g => g.name).slice(0, 4).join(', ');
          if ((!res.sinopsis || res.sinopsis === sinSinopsis) && tmdbDet?.overview) res.sinopsis = tmdbDet.overview;
          if (res.showrunner === noEsp && tmdbDet?.created_by?.length) {
            res.showrunner = tmdbDet.created_by.map(x => x.name).join(', ');
          }
          if (res.escritores === noEsps && tmdbDet?.credits?.crew?.length) {
            const tWrs = tmdbDet.credits.crew.filter(x => ['Writer', 'Story', 'Screenplay'].includes(x.job)).map(x => x.name);
            if (tWrs.length) res.escritores = Array.from(new Set(tWrs)).slice(0, 4).join(', ');
          }
          if (res.compositor === noEsp && tmdbDet?.credits?.crew?.length) {
            const tComps = tmdbDet.credits.crew.filter(x => ['Original Music Composer', 'Music'].includes(x.job)).map(x => x.name);
            if (tComps.length) res.compositor = Array.from(new Set(tComps)).slice(0, 2).join(', ');
          }
          if (res.protagonistas === noEsps && tmdbDet?.credits?.cast?.length) {
            res.protagonistas = tmdbDet.credits.cast.slice(0, 5).map(x => x.name).join(', ');
          }
          res.tmdbId = tmdbTv.id;
          if (Array.isArray(tmdbDet?.seasons)) {
            res.seasons = tmdbDet.seasons
              .filter(s => Number(s.season_number) > 0)
              .map(s => ({
                seasonNumber: Number(s.season_number),
                name: s.name || '',
                episodeCount: Number(s.episode_count) || 0,
                airDate: s.air_date || '',
                poster: s.poster_path ? `https://image.tmdb.org/t/p/w185${s.poster_path}` : '',
                rating5: s.vote_average ? Number(s.vote_average) / 2 : 0,
                overview: s.overview || ''
              }));
          }
        }
      }
    } else if (tipoFicha === 'discos') {
      const qDisc = encodeURIComponent(`${cleanTit} ${creador || ''}`.trim());
      const mbQuery = creador ? `releasegroup:"${cleanTit}" AND artist:"${creador}"` : `releasegroup:"${cleanTit}"`;
      const [itData, dzData, mbRgData] = await Promise.all([
        getJson_(`https://itunes.apple.com/search?term=${qDisc}&entity=album&limit=5`),
        getJson_(`https://api.deezer.com/search/album?q=${qDisc}&limit=5`),
        getJson_(`https://musicbrainz.org/ws/2/release-group?query=${encodeURIComponent(mbQuery)}&fmt=json&limit=5`).catch(() => null)
      ]);
      const it = _pickBestMatch(itData?.results || [], x => x.collectionName, x => x.artistName, x => x.releaseDate);
      const dz = _pickBestMatch(dzData?.data || [], x => x.title, x => x.artist?.name, null);
      const mbRg = _pickBestMatch(mbRgData?.['release-groups'] || [], x => x.title, x => (x['artist-credit'] || []).map(a => a.name).join(' '), x => x['first-release-date']);
      const [dzDet, mbRgDet] = await Promise.all([
        dz?.id ? getJson_(`https://api.deezer.com/album/${dz.id}`) : Promise.resolve(null),
        mbRg?.id ? getJson_(`https://musicbrainz.org/ws/2/release-group/${mbRg.id}?inc=ratings&fmt=json`).catch(() => null) : Promise.resolve(null)
      ]);
      res.poster = (it?.artworkUrl100 || '').replace('100x100bb', '600x600bb') || dzDet?.cover_big || dz?.cover_big || '';
      res.fechaSalida = it?.releaseDate ? fmtFecha_(it.releaseDate.split('T')[0]) : (dzDet?.release_date ? fmtFecha_(dzDet.release_date) : (it?.releaseDate?.substring(0, 4) || noReg));
      res.artista = it?.artistName || dzDet?.artist?.name || creador || tLang('Artista desconocido', 'Unknown artist');
      res.sello = dzDet?.label || (it?.copyright ? it.copyright.replace(/^[℗©\d\s]+/i, '').trim() : '') || tLang('Discográfica no especificada', 'Record label not specified');
      res.genero = it?.primaryGenreName || dzDet?.genres?.data?.[0]?.name || tLang('Música', 'Music');
      let prod = '';
      if (dzDet?.contributors) {
        const prods = dzDet.contributors.filter(c => /producer/i.test(c.role || '')).map(c => c.name);
        if (prods.length) prod = prods.join(', ');
      }
      res.productor = prod || noEsp;
      if (dzDet?.tracks?.data?.length) {
        res.canciones = dzDet.tracks.data.slice(0, 6).map(t => t.title).filter(Boolean);
      }
      if (mbRgDet?.rating?.value) {
        res.rating5 = Number(mbRgDet.rating.value);
        res.rating = res.rating5.toFixed(1);
        res.ratingSource = 'MusicBrainz';
      }
      res.backdrop = dzDet?.artist?.picture_xl || dzDet?.artist?.picture_big || dzDet?.artist?.picture_medium || '';
      if (!res.backdrop && res.artista && res.artista !== tLang('Artista desconocido', 'Unknown artist')) {
        const dzArtRes = await getJson_(`https://api.deezer.com/search/artist?q=${encodeURIComponent(res.artista)}&limit=3`).catch(() => null);
        const dzArtPick = _pickBestMatch(dzArtRes?.data || [], x => x.name, null, null);
        if (dzArtPick?.picture_xl || dzArtPick?.picture_big) {
          res.backdrop = dzArtPick.picture_xl || dzArtPick.picture_big;
        }
      }
    } else if (tipoFicha === 'artistas') {
      const qArt = encodeURIComponent(String(cleanTit || creador || '').trim());
      const [mbRes, dzRes, wikiRes] = await Promise.all([
        getJson_(`https://musicbrainz.org/ws/2/artist?query=artist:${qArt}&fmt=json&limit=5`),
        getJson_(`https://api.deezer.com/search/artist?q=${qArt}&limit=5`),
        getJson_(`https://${wikiLang}.wikipedia.org/api/rest_v1/page/summary/${qArt}`)
      ]);
      const artObj = _pickBestMatch(mbRes?.artists || [], x => x.name, null, null);
      const dzArtObj = _pickBestMatch(dzRes?.data || [], x => x.name, null, null);
      let integrantes = [];
      if (artObj?.id) {
        const mbRel = await getJson_(`https://musicbrainz.org/ws/2/artist/${artObj.id}?inc=artist-rels+ratings&fmt=json`);
        if (mbRel?.rating?.value) {
          res.rating5 = Number(mbRel.rating.value);
          res.rating = res.rating5.toFixed(1);
          res.ratingSource = 'MusicBrainz';
        }
        const rels = (mbRel?.relations || []).filter(r => r.type === 'member of band' && r.artist);
        const memberMap = new Map();
        rels.forEach(r => {
          const mName = r.artist.name;
          const attrs = (r.attributes || []).map(traducirRolMusical_).filter(Boolean);
          if (!memberMap.has(mName)) memberMap.set(mName, new Set(attrs));
          else attrs.forEach(a => memberMap.get(mName).add(a));
        });
        for (const [name, set] of memberMap.entries()) {
          const roles = Array.from(set);
          const roleTxt = roles.length ? roles.join(', ') : tLang('Integrante', 'Member');
          integrantes.push(`${roleTxt}: ${name}`);
        }
      }
      if (dzArtObj?.picture_big) res.poster = dzArtObj.picture_big;
      if (!integrantes.length) {
        const mainRole = wikiRes?.description || tLang('Voz principal, composición e instrumentos', 'Lead vocals, songwriting & instruments');
        integrantes.push(`${mainRole}: ${titulo || creador}`);
      }
      res.artista = titulo || creador;
      res.integrantes = integrantes;
      res.sinopsis = wikiRes?.extract || (artObj?.disambiguation ? tLang(`Artista musical (${artObj.disambiguation})`, `Music artist (${artObj.disambiguation})`) : tLang('Artista musical.', 'Music artist.'));
      res.tipoMusica = 'artista';

      try {
        const spToken = (typeof obtenerTokenSpotifyValido === 'function')
          ? await obtenerTokenSpotifyValido().catch(() => null)
          : null;
        const spFetchArtistAlbums = async () => {
          if (!spToken) return [];
          try {
            const sRes = await fetch(`https://api.spotify.com/v1/search?q=${qArt}&type=artist&limit=3`, {
              headers: { Authorization: `Bearer ${spToken}` }
            });
            if (!sRes.ok) return [];
            const sJson = await sRes.json();
            const spArt = _pickBestMatch(sJson?.artists?.items || [], x => x.name, null, null);
            if (!spArt?.id) return [];
            let url = `https://api.spotify.com/v1/artists/${spArt.id}/albums?include_groups=album&limit=50`;
            const out = [];
            while (url && out.length < 150) {
              const aRes = await fetch(url, { headers: { Authorization: `Bearer ${spToken}` } });
              if (!aRes.ok) break;
              const aJson = await aRes.json();
              if (Array.isArray(aJson?.items)) out.push(...aJson.items);
              url = aJson?.next || null;
            }
            return out;
          } catch (_) {
            return [];
          }
        };

        const [mbRgArt, itArtAlbums, spAlbums] = await Promise.all([
          artObj?.id ? getJson_(`https://musicbrainz.org/ws/2/release-group?artist=${artObj.id}&type=album&inc=url-rels&fmt=json&limit=100`).catch(() => null) : Promise.resolve(null),
          getJson_(`https://itunes.apple.com/search?term=${qArt}&entity=album&limit=50`).catch(() => null),
          spFetchArtistAlbums()
        ]);
        const normAlb = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\([^)]*\)|\[[^\]]*\]/g, '').replace(/[^a-z0-9]/g, '');
        const isNonStudioTitle = t => /\b(live at|live in|in concert|mtv unplugged|greatest hits|best of|anthology|complete collection|box set|karaoke|instrumental version)\b/i.test(String(t || ''));

        const itList = (itArtAlbums?.results || []).filter(al => {
          const aName = normAlb(al.artistName);
          const targetName = normAlb(res.artista);
          return !targetName || aName.includes(targetName) || targetName.includes(aName);
        });
        const itMap = new Map();
        itList.forEach(al => {
          const k = normAlb(al.collectionName);
          if (k && !itMap.has(k)) itMap.set(k, al);
        });

        const spMap = new Map();
        (spAlbums || []).forEach(al => {
          if (al.album_group !== 'album' && al.album_type !== 'album') return;
          if (isNonStudioTitle(al.name)) return;
          const k = normAlb(al.name);
          if (k && !spMap.has(k)) spMap.set(k, al);
        });

        let studioAlbums = [];
        const mbRgs = (mbRgArt?.['release-groups'] || [])
          .filter(rg => {
            const pType = (rg['primary-type'] || '').toLowerCase();
            const secTypes = rg['secondary-types'] || [];
            return pType === 'album' && secTypes.length === 0 && !isNonStudioTitle(rg.title);
          })
          .sort((a, b) => (a['first-release-date'] || '9999').localeCompare(b['first-release-date'] || '9999'));

        if (mbRgs.length) {
          const seenAlb = new Set();
          mbRgs.forEach(rg => {
            const k = normAlb(rg.title);
            if (!k || seenAlb.has(k)) return;
            seenAlb.add(k);
            const itMatch = itMap.get(k);
            const spMatch = spMap.get(k);
            const mbSpRel = (rg.relations || []).find(rel => /open\.spotify\.com\/album\//i.test(rel?.url?.resource || ''));
            const fecha = rg['first-release-date'] || spMatch?.release_date || (itMatch?.releaseDate ? itMatch.releaseDate.split('T')[0] : '');
            const anioAlb = fecha ? fecha.substring(0, 4) : '';
            const posterAlb = spMatch?.images?.[0]?.url
              || (itMatch?.artworkUrl100 ? itMatch.artworkUrl100.replace('100x100bb', '300x300bb') : '')
              || `https://coverartarchive.org/release-group/${rg.id}/front-250`;
            const directSpotify = spMatch?.external_urls?.spotify || mbSpRel?.url?.resource || '';
            studioAlbums.push({
              titulo: rg.title,
              anio: anioAlb,
              fecha,
              poster: posterAlb,
              mbId: rg.id,
              rating5: 0,
              spotifyUrl: directSpotify || `https://open.spotify.com/search/${encodeURIComponent(`${res.artista} ${rg.title}`)}`,
              hasDirectSpotify: Boolean(directSpotify)
            });
          });
        } else if (spMap.size) {
          spMap.forEach(al => {
            const fecha = al.release_date || '';
            const directSpotify = al.external_urls?.spotify || '';
            studioAlbums.push({
              titulo: al.name,
              anio: fecha ? fecha.substring(0, 4) : '',
              fecha,
              poster: al.images?.[0]?.url || '',
              mbId: '',
              rating5: 0,
              spotifyUrl: directSpotify || `https://open.spotify.com/search/${encodeURIComponent(`${res.artista} ${al.name}`)}`,
              hasDirectSpotify: Boolean(directSpotify)
            });
          });
        } else if (itList.length) {
          const seenAlb = new Set();
          itList.forEach(al => {
            const nameRaw = al.collectionName || '';
            if (isNonStudioTitle(nameRaw) || /\b(deluxe|remaster|remix|single|ep)\b/i.test(nameRaw)) return;
            const k = normAlb(nameRaw);
            if (!k || seenAlb.has(k)) return;
            seenAlb.add(k);
            const fecha = al.releaseDate ? al.releaseDate.split('T')[0] : '';
            studioAlbums.push({
              titulo: nameRaw,
              anio: fecha ? fecha.substring(0, 4) : '',
              fecha,
              poster: (al.artworkUrl100 || '').replace('100x100bb', '300x300bb'),
              mbId: '',
              rating5: 0,
              spotifyUrl: `https://open.spotify.com/search/${encodeURIComponent(`${res.artista} ${nameRaw}`)}`,
              hasDirectSpotify: false
            });
          });
        }

        studioAlbums.sort((a, b) => {
          const fa = a.fecha || a.anio || '9999';
          const fb = b.fecha || b.anio || '9999';
          return fa.localeCompare(fb);
        });
        res.studioAlbums = studioAlbums;
      } catch (_) {
        res.studioAlbums = [];
      }
    } else if (tipoFicha === 'juegos') {
      const isDlcItem = (typeof esSubDlcJuegos === 'function') && esSubDlcJuegos(sub);
      const normGameStr = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s*\(\d{4}\)$/, '').replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ').trim();
      const parentMatches = (candParent, expParent) => {
        const nc = normGameStr(candParent);
        const ne = normGameStr(expParent);
        if (!nc || !ne) return false;
        if (nc === ne) return true;
        if (ne.length >= 3 && nc.includes(ne)) return true;
        if (nc.length >= 3 && ne.includes(nc)) return true;
        return false;
      };

      let expectedParent = isDlcItem ? String(extraOpts?.juegoBase || '').trim() : '';
      if (isDlcItem && !expectedParent && String(cleanTit).includes(':')) {
        expectedParent = (typeof extraerJuegoBaseDeTituloDlc === 'function')
          ? extraerJuegoBaseDeTituloDlc(cleanTit)
          : String(cleanTit).slice(0, String(cleanTit).lastIndexOf(':')).trim();
      }
      let bareDlcTit = cleanTit;
      if (isDlcItem && expectedParent) {
        const escParent = expectedParent.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const stripped = String(cleanTit).replace(new RegExp(`^${escParent}\\s*[:\\-–—]?\\s*`, 'i'), '').trim();
        if (stripped && stripped.length >= 2) bareDlcTit = stripped;
      }

      const idRefStr = String(extraOpts?.idRef || '').trim();
      const qSearchTerm = isDlcItem ? bareDlcTit : cleanTit;
      const qSearchEnc = encodeURIComponent(isDlcItem && expectedParent ? `${expectedParent} ${bareDlcTit}` : qSearchTerm);
      const qBareEnc = encodeURIComponent(qSearchTerm);

      const directSteamId = (isDlcItem && /^steam_(\d+)$/i.test(idRefStr)) ? idRefStr.replace(/^steam_/i, '') : '';
      const directRawgId = (isDlcItem && /^\d+$/.test(idRefStr)) ? idRefStr : '';

      const [steamSearch, igdbData, rawgSearch, rawgBareSearch] = await Promise.all([
        directSteamId
          ? Promise.resolve(null)
          : getSteamJson_(`https://store.steampowered.com/api/storesearch/?term=${qSearchEnc}&l=${steamLang}&cc=US`).catch(() => null),
        getIgdbGames_(qSearchTerm, 10, { mode: isDlcItem ? 'dlc' : 'base' }).catch(() => null),
        directRawgId
          ? Promise.resolve(null)
          : getJson_(`https://api.rawg.io/api/games?key=${RAWG_K}&search=${qSearchEnc}&page_size=8`).catch(() => null),
        (isDlcItem && !directRawgId && qSearchEnc !== qBareEnc)
          ? getJson_(`https://api.rawg.io/api/games?key=${RAWG_K}&search=${qBareEnc}&page_size=8`).catch(() => null)
          : Promise.resolve(null)
      ]);

      let steamDet = null;
      if (directSteamId) {
        const sDetails = await getSteamJson_(`https://store.steampowered.com/api/appdetails?appids=${directSteamId}&l=${steamLang}`).catch(() => null);
        if (sDetails && sDetails[directSteamId]?.success) {
          const candDet = sDetails[directSteamId].data;
          if (!expectedParent || !candDet.fullgame?.name || parentMatches(candDet.fullgame.name, expectedParent)) {
            steamDet = candDet;
          }
        }
      } else {
        const steamCandidates = (steamSearch?.items || []).slice(0, isDlcItem ? 5 : 3);
        if (isDlcItem) {
          const sDets = await Promise.all(
            steamCandidates.map(it =>
              getSteamJson_(`https://store.steampowered.com/api/appdetails?appids=${it.id}&l=${steamLang}`)
                .then(r => (r && r[it.id]?.success ? r[it.id].data : null))
                .catch(() => null)
            )
          );
          for (const candDet of sDets) {
            if (!candDet || (candDet.type !== 'dlc' && !candDet.fullgame)) continue;
            if (expectedParent) {
              if (candDet.fullgame?.name && parentMatches(candDet.fullgame.name, expectedParent)) {
                steamDet = candDet;
                break;
              }
              continue;
            }
            if (normGameStr(candDet.name).includes(normGameStr(bareDlcTit)) || normGameStr(bareDlcTit).includes(normGameStr(candDet.name))) {
              steamDet = candDet;
              break;
            }
          }
        } else {
          const steamItem = _pickBestMatch(steamCandidates, x => x.name, null, null);
          const steamAppId = steamItem?.id;
          if (steamAppId) {
            const sDetails = await getSteamJson_(`https://store.steampowered.com/api/appdetails?appids=${steamAppId}&l=${steamLang}`).catch(() => null);
            if (sDetails && sDetails[steamAppId]?.success) {
              steamDet = sDetails[steamAppId].data;
            }
          }
        }
      }

      const igdbArrRaw = Array.isArray(igdbData) ? igdbData : [];
      const igdbArr = isDlcItem
        ? igdbArrRaw.filter(x => {
            if (!x || !x.name) return false;
            const isDlcCat = [1, 2, 4].includes(Number(x.category));
            if (expectedParent) {
              if (x.parent_game?.name && parentMatches(x.parent_game.name, expectedParent)) return true;
              return isDlcCat && normGameStr(x.name).includes(normGameStr(expectedParent));
            }
            return isDlcCat || !!x.parent_game;
          })
        : igdbArrRaw;
      const igdbGame = _pickBestMatch(igdbArr, x => x.name, null, x => x.first_release_date ? new Date(x.first_release_date * 1000).getFullYear() : '');

      const rawgCombined = [
        ...(rawgSearch?.results || []),
        ...(rawgBareSearch?.results || [])
      ];
      const _seenRawgIds = new Set();
      const rawgUnique = rawgCombined.filter(x => {
        if (!x || !x.id || _seenRawgIds.has(x.id)) return false;
        _seenRawgIds.add(x.id);
        return true;
      });
      const rawgList = rawgUnique.filter(x => isDlcItem ? true : !x.parent_game);

      let g = null;
      let rawgDet = null, rawgTeam = null, rawgAdditions = null;
      if (isDlcItem && directRawgId) {
        const [dDet, dTeam] = await Promise.all([
          getJson_(`https://api.rawg.io/api/games/${directRawgId}?key=${RAWG_K}`).catch(() => null),
          getJson_(`https://api.rawg.io/api/games/${directRawgId}/development-team?key=${RAWG_K}`).catch(() => null)
        ]);
        if (dDet && dDet.id) {
          g = { id: dDet.id, name: dDet.name, background_image: dDet.background_image, released: dDet.released };
          rawgDet = dDet;
          rawgTeam = dTeam;
        }
      } else if (isDlcItem && expectedParent) {
        const nBare = normGameStr(bareDlcTit);
        const rawgCands = rawgList.filter(x => {
          const nx = normGameStr(x.name);
          return nx && (nx === nBare || nx.includes(nBare) || nBare.includes(nx));
        }).slice(0, 4);
        const verified = await Promise.all(
          rawgCands.map(async (cand) => {
            if (cand.parent_game?.name && parentMatches(cand.parent_game.name, expectedParent)) {
              return cand;
            }
            const pRes = await getJson_(`https://api.rawg.io/api/games/${cand.id}/parent-games?key=${RAWG_K}&page_size=2`).catch(() => null);
            const pGame = pRes?.results?.[0];
            if (pGame?.name && parentMatches(pGame.name, expectedParent)) {
              return cand;
            }
            return null;
          })
        );
        g = verified.find(Boolean) || null;
      } else if (!isDlcItem) {
        g = _pickBestMatch(rawgList, x => x.name, null, x => x.released);
      }

      if (g?.id && !rawgDet) {
        [rawgDet, rawgTeam, rawgAdditions] = await Promise.all([
          getJson_(`https://api.rawg.io/api/games/${g.id}?key=${RAWG_K}`).catch(() => null),
          getJson_(`https://api.rawg.io/api/games/${g.id}/development-team?key=${RAWG_K}`).catch(() => null),
          !isDlcItem ? getJson_(`https://api.rawg.io/api/games/${g.id}/additions?key=${RAWG_K}&page_size=24`).catch(() => null) : Promise.resolve(null)
        ]);
      }

      // 1. Poster (para DLCs, si ninguna fuente externa coincidió con el juego base, mantener el poster verificado recibido)
      if (steamDet?.header_image) res.poster = steamDet.header_image;
      else if (igdbGame?.cover?.url) res.poster = ('https:' + igdbGame.cover.url).replace('/t_thumb/', '/t_cover_big/');
      else if (g?.background_image) res.poster = g.background_image;
      else if (isDlcItem && extraOpts?.poster) res.poster = extraOpts.poster;

      res.backdrop = rawgDet?.background_image || g?.background_image || steamDet?.background || steamDet?.header_image || (isDlcItem && extraOpts?.poster ? extraOpts.poster : '');
      if (rawgDet?.rating) { res.rating5 = Number(rawgDet.rating); res.rating = res.rating5.toFixed(1); res.ratingSource = 'RAWG'; }
      else if (igdbGame?.rating) { res.rating5 = Number(igdbGame.rating) / 20; res.rating = res.rating5.toFixed(1); res.ratingSource = 'IGDB'; }
      else if (steamDet?.metacritic?.score) { res.rating5 = Number(steamDet.metacritic.score) / 20; res.rating = res.rating5.toFixed(1); }

      // 2. Fecha de salida (para DLCs, fecha de salida de la expansión)
      if (isDlcItem && igdbGame?.first_release_date) {
        try { res.fechaSalida = fmtFecha_(new Date(igdbGame.first_release_date * 1000)); } catch(e){}
      } else if (steamDet?.release_date?.date) {
        res.fechaSalida = fmtFecha_(steamDet.release_date.date);
      } else if (igdbGame?.first_release_date) {
        try { res.fechaSalida = fmtFecha_(new Date(igdbGame.first_release_date * 1000)); } catch(e){}
      } else if (rawgDet?.released) {
        res.fechaSalida = fmtFecha_(rawgDet.released);
      } else if (isDlcItem && extraOpts?.fechaSalida) {
        res.fechaSalida = extraOpts.fechaSalida;
      }

      if (isDlcItem) {
        res.juegoBase = steamDet?.fullgame?.name || igdbGame?.parent_game?.name || expectedParent || '';
        res.esDlc = true;
      }

      // 3. Desarrolladora
      const steamDevs = (steamDet?.developers || []).join(', ');
      const igdbDevs = (igdbGame?.involved_companies || []).filter(c => c.developer).map(c => c.company?.name).filter(Boolean).join(', ');
      const rawgDevs = (rawgDet?.developers || []).map(x => x.name).join(', ');
      res.desarrolladora = steamDevs || igdbDevs || rawgDevs || creador || noEspF;

      // 4. Distribuidora
      const steamPubs = (steamDet?.publishers || []).join(', ');
      const igdbPubs = (igdbGame?.involved_companies || []).filter(c => c.publisher).map(c => c.company?.name).filter(Boolean).join(', ');
      const rawgPubs = (rawgDet?.publishers || []).map(x => x.name).join(', ');
      res.distribuidora = steamPubs || igdbPubs || rawgPubs || noEspF;

      // 5. Director, Compositor y Escritor
      const dirs = (rawgTeam?.results || []).filter(p => (p.positions || []).some(pos => /director/i.test(pos.name))).map(p => p.name);
      const comps = (rawgTeam?.results || []).filter(p => (p.positions || []).some(pos => /composer|music|audio/i.test(pos.name))).map(p => p.name);
      const wrsJ = (rawgTeam?.results || []).filter(p => (p.positions || []).some(pos => /writer|narrative|story/i.test(pos.name))).map(p => p.name);
      res.director = dirs.length ? dirs.slice(0, 2).join(', ') : noEsp;
      res.compositor = comps.length ? comps.slice(0, 2).join(', ') : noEsp;
      res.escritor = wrsJ.length ? wrsJ.slice(0, 2).join(', ') : noEsp;

      // 6. Género
      const steamGenres = (steamDet?.genres || []).map(x => x.description).join(', ');
      const igdbGenres = (igdbGame?.genres || []).map(x => x.name).join(', ');
      const rawgGenres = (rawgDet?.genres || []).map(x => x.name).join(', ');
      res.genero = steamGenres || igdbGenres || rawgGenres || (isDlcItem ? tLang('DLC / Expansión', 'DLC / Expansion') : tLang('Videojuego', 'Video Game'));

      // 7. Sinopsis
      const _steamPlain = steamDet?.detailed_description ? steamDet.detailed_description.replace(/<[^>]*>?/gm, '').trim() : '';
      const steamSin = steamDet?.short_description || (_steamPlain ? (_steamPlain.length > 360 ? _steamPlain.substring(0, 360) + '...' : _steamPlain) : null);
      const igdbSin = igdbGame?.summary || igdbGame?.storyline;
      const _rawgPlain = rawgDet?.description_raw ? rawgDet.description_raw.trim() : '';
      const rawgSin = _rawgPlain ? (_rawgPlain.length > 360 ? _rawgPlain.substring(0, 360) + '...' : _rawgPlain) : null;
      const dlcFallbackSin = (isDlcItem && extraOpts?.sinopsis) ? extraOpts.sinopsis : (isDlcItem && expectedParent ? `${tLang('DLC / Expansión de', 'DLC / Expansion for')} ${expectedParent}` : null);
      res.sinopsis = steamSin || igdbSin || rawgSin || dlcFallbackSin || res.sinopsis;

      // 8. Lista de DLCs y expansiones disponibles para juegos base
      if (!isDlcItem) {
        const dlcMap = new Map();
        const baseName = steamDet?.name || igdbGame?.name || rawgDet?.name || cleanTit;
        const baseKey = baseName.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w\s]/g, '').trim();
        const isEditionReissue = (nm) => (typeof esReedicionOColeccionDlc === 'function')
          ? esReedicionOColeccionDlc(nm)
          : /\b(complete edition|game of the year|goty|definitive edition|enhanced edition|deluxe edition|ultimate edition|digital deluxe|collector'?s edition|collection|trilogy|anthology|compilation|bundle|hd|remaster(?:ed)?|remake|soundtrack|artbook|wallpaper)\b/i.test(String(nm || ''));
        const addDlcEntry = (dObj) => {
          if (!dObj || !dObj.titulo || isEditionReissue(dObj.titulo)) return;
          const parentGame = dObj.juegoBase || baseName;
          const formattedTitle = (typeof formatearTituloDlcConJuego === 'function')
            ? formatearTituloDlcConJuego(dObj.titulo, parentGame)
            : dObj.titulo;
          const entry = { ...dObj, titulo: formattedTitle, juegoBase: parentGame };
          const k = formattedTitle.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w\s]/g, '').trim();
          const bareK = String(dObj.titulo).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w\s]/g, '').trim();
          if (!k || k === baseKey || bareK === baseKey) return;
          if (!dlcMap.has(k)) {
            dlcMap.set(k, entry);
          } else {
            const ex = dlcMap.get(k);
            if (!ex.poster && entry.poster) ex.poster = entry.poster;
            if (!ex.fechaSalida && entry.fechaSalida) ex.fechaSalida = entry.fechaSalida;
            if (!ex.anio && entry.anio) ex.anio = entry.anio;
          }
        };

        let rawgAddItems = Array.isArray(rawgAdditions?.results) ? rawgAdditions.results : [];
        // Si el primer match de RAWG no devolvió additions, probar con otro candidato del search
        if (!rawgAddItems.length && rawgList.length > 1) {
          const altCandidates = rawgList.filter(x => x && x.id && x.id !== g?.id).slice(0, 2);
          const altAdds = await Promise.all(
            altCandidates.map(ac =>
              getJson_(`https://api.rawg.io/api/games/${ac.id}/additions?key=${RAWG_K}&page_size=24`).catch(() => null)
            )
          );
          altAdds.forEach(ar => {
            if (Array.isArray(ar?.results) && ar.results.length) {
              rawgAddItems = rawgAddItems.concat(ar.results);
            }
          });
        }

        rawgAddItems.forEach(ad => {
          addDlcEntry({
            idRef: ad.id,
            titulo: ad.name || '',
            anio: ad.released ? ad.released.substring(0, 4) : '',
            fechaSalida: ad.released ? fmtFecha_(ad.released) : '',
            poster: ad.background_image ? optimizarUrlPoster(ad.background_image, 'thumb') : '',
            juegoBase: baseName,
            creador: res.desarrolladora && res.desarrolladora !== noEspF ? res.desarrolladora : (creador || ''),
            sinopsis: ad.released ? `${tLang('Expansión de', 'Expansion for')} ${baseName}` : `${tLang('DLC de', 'DLC for')} ${baseName}`
          });
        });

        // Steam DLC IDs desde appdetails del juego base
        const steamDlcIds = Array.isArray(steamDet?.dlc) ? steamDet.dlc.slice(0, 8) : [];
        if (steamDlcIds.length) {
          const steamDlcDets = await Promise.all(
            steamDlcIds.map(dId =>
              getSteamJson_(`https://store.steampowered.com/api/appdetails?appids=${dId}&l=${steamLang}`)
                .then(r => (r && r[dId]?.success ? r[dId].data : null))
                .catch(() => null)
            )
          );
          steamDlcDets.forEach(sd => {
            if (!sd || sd.type !== 'dlc' || !sd.name) return;
            const relStr = sd.release_date?.date || '';
            const yrMatch = String(relStr).match(/\b(19|20)\d{2}\b/);
            addDlcEntry({
              idRef: `steam_${sd.steam_appid || ''}`,
              titulo: sd.name,
              anio: yrMatch ? yrMatch[0] : '',
              fechaSalida: relStr ? fmtFecha_(relStr) : '',
              poster: sd.header_image || '',
              juegoBase: baseName,
              creador: (sd.developers || []).join(', ') || (res.desarrolladora !== noEspF ? res.desarrolladora : (creador || '')),
              sinopsis: `${tLang('DLC de', 'DLC for')} ${baseName}`
            });
          });
        }

        const igdbExtras = [
          ...(Array.isArray(igdbGame?.expansions) ? igdbGame.expansions : []),
          ...(Array.isArray(igdbGame?.dlcs) ? igdbGame.dlcs : [])
        ];
        igdbExtras.forEach(ex => {
          if (!ex || typeof ex !== 'object' || !ex.name) return;
          let yr = '', fSal = '';
          if (ex.first_release_date) {
            try {
              const dt = new Date(ex.first_release_date * 1000);
              yr = String(dt.getFullYear());
              fSal = fmtFecha_(dt);
            } catch (_) {}
          }
          addDlcEntry({
            idRef: ex.id ? `igdb_${ex.id}` : '',
            titulo: ex.name,
            anio: yr,
            fechaSalida: fSal,
            poster: ex.cover?.url ? ('https:' + ex.cover.url).replace('/t_thumb/', '/t_cover_big/') : '',
            juegoBase: baseName,
            creador: res.desarrolladora && res.desarrolladora !== noEspF ? res.desarrolladora : (creador || ''),
            sinopsis: `${tLang('DLC / Expansión de', 'DLC / Expansion for')} ${baseName}`
          });
        });

        // Wikidata (P8646 "expansion of"): captura expansiones gratuitas que RAWG y Steam no listan
        // (ej. Hidden Dreams, The Grimm Troupe, Lifeblood, Godmaster de Hollow Knight, Sea of Sorrow de Silksong)
        if (typeof getWikidataGameDlcs_ === 'function') {
          const wdDlcs = await getWikidataGameDlcs_(baseName).catch(() => []);
          const existingBareKeys = new Set(
            Array.from(dlcMap.keys()).map(ek => ek.replace(new RegExp(`^${baseKey}\\s*`), '').trim() || ek)
          );
          (wdDlcs || []).forEach(wd => {
            const wdBare = String(wd.name || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w\s]/g, '').trim()
              .replace(new RegExp(`^${baseKey}\\s*`), '').trim();
            if (wdBare && existingBareKeys.has(wdBare)) return;
            addDlcEntry({
              idRef: `wd_${wd.id}`,
              titulo: wd.name,
              anio: wd.released ? wd.released.slice(0, 4) : '',
              fechaSalida: wd.released ? fmtFecha_(wd.released) : '',
              poster: wd.poster || res.poster || '',
              juegoBase: baseName,
              creador: res.desarrolladora && res.desarrolladora !== noEspF ? res.desarrolladora : (creador || ''),
              sinopsis: `${tLang('DLC / Expansión de', 'DLC / Expansion for')} ${baseName}`
            });
          });
        }

        res.dlcs = Array.from(dlcMap.values()).sort((a, b) => (b.anio || '').localeCompare(a.anio || ''));
      } else {
        res.dlcs = [];
      }
    } else if (tipoFicha === 'libros') {
      const qLibro = creador ? encodeURIComponent(`intitle:${cleanTit} inauthor:${creador}`) : q;
      const [gb, olBook] = await Promise.all([
        getJson_(`https://www.googleapis.com/books/v1/volumes?q=${qLibro}&maxResults=5`).catch(() => null),
        getJson_(`https://openlibrary.org/search.json?title=${q}${creador ? `&author=${encodeURIComponent(creador)}` : ''}&limit=5`).catch(() => null)
      ]);
      const gbPick = _pickBestMatch(gb?.items || [], x => x.volumeInfo?.title, x => (x.volumeInfo?.authors || []).join(' '), x => x.volumeInfo?.publishedDate);
      const b = gbPick?.volumeInfo || {};
      const d = _pickBestMatch(olBook?.docs || [], x => x.title, x => (x.author_name || []).join(' '), x => x.first_publish_year) || {};
      res.poster = (b.imageLinks?.thumbnail || b.imageLinks?.smallThumbnail || '').replace('http://', 'https://') || (d?.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg` : '');
      res.fechaSalida = b.publishedDate ? fmtFecha_(b.publishedDate) : (d?.first_publish_year ? String(d.first_publish_year) : noReg);
      res.escritor = b.authors?.join(', ') || d?.author_name?.slice(0, 2).join(', ') || creador || tLang('Autor desconocido', 'Unknown author');
      res.editorial = b.publisher || d?.publisher?.[0] || noEspF;
      if (b.pageCount) res.paginas = String(b.pageCount);
      else if (d?.number_of_pages_median) res.paginas = String(d.number_of_pages_median);
      res.genero = b.categories?.join(', ') || (d?.subject ? d.subject.slice(0, 3).join(', ') : tLang('Literatura', 'Literature'));
      const _gbDescPlain = b.description ? String(b.description).replace(/<[^>]*>?/gm, '').trim() : '';
      if (_gbDescPlain) {
        res.sinopsis = _gbDescPlain.length > 380 ? _gbDescPlain.substring(0, 380) + '...' : _gbDescPlain;
      } else if (d?.key) {
        const olWork = await getJson_(`https://openlibrary.org${d.key}.json`).catch(() => null);
        const rawOlDesc = typeof olWork?.description === 'string' ? olWork.description : (olWork?.description?.value || '');
        const cleanOlDesc = String(rawOlDesc || '').replace(/<[^>]*>?/gm, '').replace(/\r?\n{2,}/g, ' ').trim();
        if (cleanOlDesc) {
          res.sinopsis = cleanOlDesc.length > 380 ? cleanOlDesc.substring(0, 380) + '...' : cleanOlDesc;
        }
      }
      if (b.averageRating) {
        res.rating5 = Number(b.averageRating);
        res.rating = res.rating5.toFixed(1);
        res.ratingSource = 'Google Books';
      } else if (d?.ratings_average) {
        res.rating5 = Number(d.ratings_average);
        res.rating = res.rating5.toFixed(1);
        res.ratingSource = 'OpenLibrary';
      }
    } else if (tipoFicha === 'comics') {
      const [cvRes, mvRes, olDoc, gbItem] = await Promise.all([
        COMICVINE_K ? getJson_(`https://comicvine.gamespot.com/api/search/?api_key=${COMICVINE_K}&resources=volume,issue&query=${q}&limit=5`).catch(() => null) : Promise.resolve(null),
        MARVEL_K ? getJson_(`https://gateway.marvel.com/v1/public/comics?titleStartsWith=${q}&apikey=${MARVEL_K}&limit=5`).catch(() => null) : Promise.resolve(null),
        getJson_(`https://openlibrary.org/search.json?title=${q}&limit=5`).catch(() => null),
        getJson_(`https://www.googleapis.com/books/v1/volumes?q=${q}+comic&maxResults=5`).catch(() => null)
      ]);
      const cv = _pickBestMatch(cvRes?.results || [], x => [x.name, x.volume?.name], x => x.publisher?.name, x => x.start_year || x.cover_date);
      const mv = _pickBestMatch(mvRes?.data?.results || [], x => x.title, null, x => (x.dates || []).find(dt => dt.type === 'onsaleDate')?.date);
      const d = _pickBestMatch(olDoc?.docs || [], x => x.title, x => (x.author_name || []).join(' '), x => x.first_publish_year);
      const gbPickC = _pickBestMatch(gbItem?.items || [], x => x.volumeInfo?.title, x => (x.volumeInfo?.authors || []).join(' '), x => x.volumeInfo?.publishedDate);
      const b = gbPickC?.volumeInfo || {};

      if (mv) {
        res.editorial = 'Marvel Comics';
        const onSale = (mv.dates || []).find(x => x.type === 'onsaleDate')?.date;
        if (onSale) res.fechaSalida = fmtFecha_(onSale.substring(0, 10));
        const writers = (mv.creators?.items || []).filter(c => c.role === 'writer').map(c => c.name);
        const pencilers = (mv.creators?.items || []).filter(c => ['penciler', 'penciller', 'artist', 'inker'].includes(c.role)).map(c => c.name);
        if (writers.length) res.escritores = writers.join(', ');
        if (pencilers.length) res.dibujantes = pencilers.join(', ');
        if (mv.description) res.sinopsis = mv.description.replace(/<[^>]*>?/gm, '').trim();
        if (mv.thumbnail?.path && mv.thumbnail?.extension) res.poster = `${mv.thumbnail.path}/portrait_incredible.${mv.thumbnail.extension}`.replace('http://', 'https://');
      } else if (cv) {
        if (cv.publisher?.name) res.editorial = cv.publisher.name;
        const dateStr = cv.cover_date || (cv.start_year ? String(cv.start_year) : '');
        if (dateStr) res.fechaSalida = fmtFecha_(dateStr);
        if (Array.isArray(cv.person_credits) && cv.person_credits.length) {
          const cvWriters = cv.person_credits.filter(p => /writer|script|story|plotter/i.test(p.role || '')).map(p => p.name).filter(Boolean);
          const cvArtists = cv.person_credits.filter(p => /penciler|penciller|artist|illustrator|inker|cover/i.test(p.role || '')).map(p => p.name).filter(Boolean);
          if (cvWriters.length) res.escritores = Array.from(new Set(cvWriters)).slice(0, 4).join(', ');
          if (cvArtists.length) res.dibujantes = Array.from(new Set(cvArtists)).slice(0, 4).join(', ');
        }
        if (cv.deck || cv.description) res.sinopsis = (cv.deck || cv.description).replace(/<[^>]*>?/gm, '').trim();
        if (cv.image?.medium_url || cv.image?.original_url) res.poster = String(cv.image.medium_url || cv.image.original_url).replace('http://', 'https://');
      }

      if (res.poster.includes('data:image') || !res.poster) {
        res.poster = (b.imageLinks?.thumbnail || '').replace('http://', 'https://') || (d?.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg` : res.poster);
      }
      if (res.fechaSalida === noReg) {
        res.fechaSalida = b.publishedDate ? fmtFecha_(b.publishedDate) : (d?.first_publish_year ? String(d.first_publish_year) : res.fechaSalida);
      }
      if (res.editorial === noEspF || !res.editorial) {
        res.editorial = b.publisher || d?.publisher?.[0] || (/marvel/i.test(cleanTit) ? 'Marvel Comics' : (/dc/i.test(cleanTit) ? 'DC Comics' : tLang('Editorial de cómics', 'Comic publisher')));
      }
      if (res.escritores === noEsps || !res.escritores) {
        const authors = b.authors || d?.author_name || [];
        res.escritores = authors[0] || creador || noEsp;
        if (authors.length > 1 && (res.dibujantes === noEsp || !res.dibujantes)) {
          res.dibujantes = authors.slice(1).join(', ');
        }
      }
      if (!res.sinopsis || res.sinopsis === sinSinopsis) {
        res.sinopsis = b.description ? String(b.description).replace(/<[^>]*>?/gm, '').trim() : (d?.subject ? d.subject.slice(0, 4).join(', ') : tLang('Cómic / Novela gráfica.', 'Comic / Graphic novel.'));
      }
      if (b.averageRating) {
        res.rating5 = Number(b.averageRating);
        res.rating = res.rating5.toFixed(1);
        res.ratingSource = 'Google Books';
      } else if (d?.ratings_average) {
        res.rating5 = Number(d.ratings_average);
        res.rating = res.rating5.toFixed(1);
        res.ratingSource = 'OpenLibrary';
      }
    } else if (tipoFicha === 'manga') {
      const kRes = await getJson_(`https://kitsu.io/api/edge/manga?filter[text]=${q}&include=genres,categories,staff.person&page[limit]=5`);
      const mItem = _pickBestMatch(kRes?.data || [], x => [x.attributes?.canonicalTitle, x.attributes?.titles?.en, x.attributes?.titles?.en_jp], null, x => x.attributes?.startDate);
      const a = mItem?.attributes || {};
      let mangakas = [];
      const genreIds = new Set((mItem?.relationships?.genres?.data || []).map(x => String(x.id)));
      const catIds = new Set((mItem?.relationships?.categories?.data || []).map(x => String(x.id)));
      if (kRes?.included?.length) {
        const peopleMap = new Map();
        const mediaStaffMap = new Map();
        kRes.included.forEach(inc => {
          if (inc.type === 'people' && inc.attributes?.name) peopleMap.set(inc.id, inc.attributes.name);
          else if (inc.type === 'mediaStaff') {
            const pId = inc.relationships?.person?.data?.id;
            if (pId) mediaStaffMap.set(inc.id, pId);
          }
        });
        const staffRefs = mItem?.relationships?.staff?.data || [];
        staffRefs.forEach(ref => {
          const pId = mediaStaffMap.get(ref.id);
          if (pId && peopleMap.has(pId)) {
            const nom = peopleMap.get(pId);
            if (!mangakas.includes(nom)) mangakas.push(nom);
          }
        });
      }
      res.poster = a.posterImage?.original || a.posterImage?.medium || '';
      res.backdrop = a.coverImage?.large || a.coverImage?.original || a.coverImage?.small || '';
      if (a.averageRating) { res.rating5 = Number(a.averageRating) / 20; res.rating = res.rating5.toFixed(1); res.ratingSource = 'Kitsu'; }
      res.fechaSalida = a.startDate ? fmtFecha_(a.startDate) : noReg;
      const crValM = (typeof esCreadorValido === 'function' ? esCreadorValido(creador, 'Lecturas', 'Mangas') : creador) ? creador : '';
      res.mangaka = mangakas.length ? mangakas.join(', ') : (crValM || noEsp);
      const matchedGenres = (kRes?.included || [])
        .filter(x => (x.type === 'genres' && genreIds.has(String(x.id))) || (x.type === 'categories' && catIds.has(String(x.id))))
        .map(x => x.attributes?.title || x.attributes?.name)
        .filter(Boolean);
      const genres = Array.from(new Set(matchedGenres)).slice(0, 4).join(', ');
      res.genero = genres || 'Manga, Shonen / Seinen';
      res.sinopsis = a.synopsis || res.sinopsis;
    }
  } catch (e) {}
  return res; }, async buscarEnServidor(qRaw, cat, sub) { if (!qRaw || qRaw.trim().length < 2) return []; const qTrim = qRaw.trim(); const curLang = (typeof getLang_ === 'function' ? getLang_() : 'es'); const tmdbLang = curLang === 'en' ? 'en-US' : 'es-ES'; const steamLang = curLang === 'en' ? 'english' : 'spanish'; const sinSinopsis = tLang('Sin sinopsis disponible.', 'No synopsis available.'); const videojuegoLbl = tLang('Videojuego', 'Video Game'); const cacheKey = `${curLang}_${cat}_${sub || ''}_${qTrim.toLowerCase()}`; if (!SERVER_API._searchMemCache) SERVER_API._searchMemCache = new Map(); if (SERVER_API._searchMemCache.has(cacheKey)) return SERVER_API._searchMemCache.get(cacheKey); if (!SERVER_API._searchInFlight) SERVER_API._searchInFlight = new Map(); if (SERVER_API._searchInFlight.has(cacheKey)) return SERVER_API._searchInFlight.get(cacheKey); const q = encodeURIComponent(qTrim); const qLow = qTrim.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); const raceTimeout = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]).catch(() => null);

const TMDB_MOVIE_GENRES = { 'accion': 28, 'action': 28, 'aventura': 12, 'adventure': 12, 'animacion': 16, 'animation': 16, 'anime': 16, 'comedia': 35, 'comedy': 35, 'crimen': 80, 'crime': 80, 'documental': 99, 'documentary': 99, 'drama': 18, 'familia': 10751, 'family': 10751, 'fantasia': 14, 'fantasy': 14, 'historia': 36, 'history': 36, 'terror': 27, 'horror': 27, 'musica': 10402, 'music': 10402, 'misterio': 9648, 'mystery': 9648, 'romance': 10749, 'ciencia ficcion': 878, 'sci-fi': 878, 'scifi': 878, 'suspenso': 53, 'thriller': 53, 'belica': 10752, 'war': 10752, 'western': 37 };
const TMDB_TV_GENRES = { 'accion': 10759, 'action': 10759, 'aventura': 10759, 'adventure': 10759, 'animacion': 16, 'animation': 16, 'anime': 16, 'comedia': 35, 'comedy': 35, 'crimen': 80, 'crime': 80, 'documental': 99, 'documentary': 99, 'drama': 18, 'familia': 10751, 'family': 10751, 'misterio': 9648, 'mystery': 9648, 'ciencia ficcion': 10765, 'sci-fi': 10765, 'scifi': 10765, 'fantasia': 10765, 'fantasy': 10765, 'western': 37 };
const RAWG_GENRES = { 'accion': 'action', 'action': 'action', 'indie': 'indie', 'aventura': 'adventure', 'adventure': 'adventure', 'rpg': 'role-playing-games-rpg', 'rol': 'role-playing-games-rpg', 'estrategia': 'strategy', 'strategy': 'strategy', 'shooter': 'shooter', 'disparos': 'shooter', 'casual': 'casual', 'simulacion': 'simulation', 'simulation': 'simulation', 'puzzle': 'puzzle', 'arcade': 'arcade', 'plataformas': 'platformer', 'platformer': 'platformer', 'carreras': 'racing', 'racing': 'racing', 'deportes': 'sports', 'sports': 'sports', 'lucha': 'fighting', 'fighting': 'fighting', 'multijugador': 'massively-multiplayer' };

const _exec = async () => {
const subLow = String(sub || '').toLowerCase();
if (cat === 'Peliculas' || (cat === 'Documentales' && !subLow.includes('serie') && !subLow.includes('docuserie'))) {
  const genreId = TMDB_MOVIE_GENRES[qLow] || null;
  const [movieRes, personRes, genreRes] = await Promise.all([
    raceTimeout(getJson_(`https://api.themoviedb.org/3/search/movie?api_key=${TMDB_K}&query=${q}&language=${tmdbLang}`), 2000),
    qTrim.length >= 3 ? raceTimeout(getJson_(`https://api.themoviedb.org/3/search/person?api_key=${TMDB_K}&query=${q}&language=${tmdbLang}`), 1200) : Promise.resolve(null),
    genreId ? raceTimeout(getJson_(`https://api.themoviedb.org/3/discover/movie?api_key=${TMDB_K}&with_genres=${genreId}&sort_by=popularity.desc&language=${tmdbLang}`), 1500) : Promise.resolve(null)
  ]);

  let personMovies = [];
  const topPerson = personRes?.results?.[0];
  if (topPerson && (topPerson.popularity > 2 || (topPerson.name || '').toLowerCase().includes(qLow))) {
    const pCreds = await raceTimeout(getJson_(`https://api.themoviedb.org/3/person/${topPerson.id}/movie_credits?api_key=${TMDB_K}&language=${tmdbLang}`), 1000);
    if (pCreds) {
      const directed = (pCreds.crew || []).filter(c => c.job === 'Director');
      const acted = (pCreds.cast || []);
      const combinedP = [...directed, ...acted].sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
      personMovies = combinedP.slice(0, 6);
    }
  }

  const merged = [];
  const seenIds = new Set();
  const addMovie = m => {
    if (!m || !m.id || seenIds.has(m.id)) return;
    seenIds.add(m.id);
    merged.push(m);
  };
  const sortedMovies = [...(movieRes?.results || [])].sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
  sortedMovies.slice(0, 6).forEach(addMovie);
  personMovies.forEach(addMovie);
  [...(genreRes?.results || [])].sort((a, b) => (b.popularity || 0) - (a.popularity || 0)).slice(0, 6).forEach(addMovie);

  merged.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
  const list = merged.slice(0, 8);
  return await Promise.all(list.map(async m => {
    let dirs = [], durHoras = null;
    try {
      const [cr, det] = await Promise.all([
        raceTimeout(getJson_(`https://api.themoviedb.org/3/movie/${m.id}/credits?api_key=${TMDB_K}`), 550),
        raceTimeout(getJson_(`https://api.themoviedb.org/3/movie/${m.id}?api_key=${TMDB_K}&language=${tmdbLang}`), 550)
      ]);
      dirs = (cr?.crew || []).filter(x => x.job === "Director").map(x => x.name);
      if (det?.runtime) durHoras = (det.runtime / 60).toFixed(1);
    } catch(e){}
    const noEs = m.original_language !== 'es' && m.original_language !== 'en';
    return { idRef: m.id, tituloOriginal: m.original_title || m.title || '', tituloIngles: (noEs && m.title && m.title !== m.original_title) ? m.title : '', creador: dirs.length ? dirs.join(', ') : '', anio: m.release_date?.substring(0, 4) || '', sinopsis: m.overview || sinSinopsis, poster: m.poster_path ? `https://image.tmdb.org/t/p/w185${m.poster_path}` : '', duracionHoras: durHoras };
  }));
}

if (cat === 'Series' || (cat === 'Documentales' && (subLow.includes('serie') || subLow.includes('docuserie')))) {
  const tvGenreId = TMDB_TV_GENRES[qLow] || null;
  const [tvMazeRes, personRes, genreRes] = await Promise.all([
    raceTimeout(getJson_(`https://api.tvmaze.com/search/shows?q=${q}`), 1800),
    qTrim.length >= 3 ? raceTimeout(getJson_(`https://api.themoviedb.org/3/search/person?api_key=${TMDB_K}&query=${q}&language=${tmdbLang}`), 1100) : Promise.resolve(null),
    tvGenreId ? raceTimeout(getJson_(`https://api.themoviedb.org/3/discover/tv?api_key=${TMDB_K}&with_genres=${tvGenreId}&sort_by=popularity.desc&language=${tmdbLang}`), 1300) : Promise.resolve(null)
  ]);

  const list = [...(tvMazeRes || [])].sort((a, b) => {
    const scoreA = (Number(a.score || 0) * 100) + Number(a.show?.weight || 0) * 0.25;
    const scoreB = (Number(b.score || 0) * 100) + Number(b.show?.weight || 0) * 0.25;
    return scoreB - scoreA;
  }).slice(0, 6);
  const tvMazeMapped = await Promise.all(list.map(async it => {
    const s = it.show;
    let crew = null, sList = null;
    try {
      [crew, sList] = await Promise.all([
        raceTimeout(getJson_(`https://api.tvmaze.com/shows/${s.id}/crew`), 500),
        raceTimeout(getJson_(`https://api.tvmaze.com/shows/${s.id}/seasons`), 500)
      ]);
    } catch(e){}
    const crs = Array.from(new Set((crew || []).filter(x => x.type === 'Creator' || x.type === 'Showrunner').map(x => x.person?.name).filter(Boolean)));
    let creadorSerie = crs.length ? crs.join(', ') : '';
    const aIni = s.premiered ? s.premiered.substring(0, 4) : '', aFin = s.ended ? s.ended.substring(0, 4) : (s.status === 'Running' ? tLang('presente', 'present') : '');
    const avgRun = s.averageRuntime || s.runtime || 45;
    let durHoras = (sList && sList.length && sList[0].episodeOrder) ? ((sList[0].episodeOrder * avgRun) / 60).toFixed(1) : ((8 * avgRun) / 60).toFixed(1);
    return { idRef: s.id, tituloOriginal: s.name || '', tituloIngles: '', creador: creadorSerie, anio: (aIni && aFin && aIni !== aFin) ? `${aIni}-${aFin}` : aIni, totalSeasons: sList?.length || 0, estadoSerie: s.status || '', sinopsis: s.summary ? s.summary.replace(/<[^>]*>?/gm, '') : sinSinopsis, poster: s.image?.medium || s.image?.original || '', duracionHoras: durHoras, seasonsList: sList || [], avgRuntime: avgRun };
  }));

  const seenNames = new Set(tvMazeMapped.map(x => x.tituloOriginal.toLowerCase()));
  const extraTmdb = [];
  const topPerson = personRes?.results?.[0];
  if (topPerson && (topPerson.popularity > 2 || (topPerson.name || '').toLowerCase().includes(qLow))) {
    const pTv = await raceTimeout(getJson_(`https://api.themoviedb.org/3/person/${topPerson.id}/tv_credits?api_key=${TMDB_K}&language=${tmdbLang}`), 900);
    if (pTv) {
      const combinedTv = [...(pTv.crew || []).filter(c => /creator|producer|director/i.test(c.job || '')), ...(pTv.cast || [])].sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
      combinedTv.slice(0, 5).forEach(t => {
        const nom = t.name || t.original_name || '';
        if (nom && !seenNames.has(nom.toLowerCase())) {
          seenNames.add(nom.toLowerCase());
          extraTmdb.push({ idRef: `tmdb_${t.id}`, tituloOriginal: nom, tituloIngles: '', creador: topPerson.name || '', anio: t.first_air_date?.substring(0, 4) || '', totalSeasons: 0, estadoSerie: '', sinopsis: t.overview || sinSinopsis, poster: t.poster_path ? `https://image.tmdb.org/t/p/w185${t.poster_path}` : '', duracionHoras: '6.0', seasonsList: [], avgRuntime: 45 });
        }
      });
    }
  }
  (genreRes?.results || []).slice(0, 5).forEach(t => {
    const nom = t.name || t.original_name || '';
    if (nom && !seenNames.has(nom.toLowerCase())) {
      seenNames.add(nom.toLowerCase());
      extraTmdb.push({ idRef: `tmdb_${t.id}`, tituloOriginal: nom, tituloIngles: '', creador: '', anio: t.first_air_date?.substring(0, 4) || '', totalSeasons: 0, estadoSerie: '', sinopsis: t.overview || sinSinopsis, poster: t.poster_path ? `https://image.tmdb.org/t/p/w185${t.poster_path}` : '', duracionHoras: '6.0', seasonsList: [], avgRuntime: 45 });
    }
  });

  return [...tvMazeMapped, ...extraTmdb].slice(0, 10);
}

if (cat === 'Musica') {
  const isDiscoSub = sub === 'Discos' || sub === 'Disco' || sub === 'To Listen' || sub === 'To Listen: Discos';
  if (isDiscoSub) {
    const [itData, dzData] = await Promise.all([
      raceTimeout(getJson_(`https://itunes.apple.com/search?term=${q}&entity=album&limit=10`), 1800),
      raceTimeout(getJson_(`https://api.deezer.com/search/album?q=${q}&limit=8`), 1800)
    ]);
    const resultados = [], vistos = new Set();
    (itData?.results || []).forEach(al => {
      const tit = al.collectionName || '', art = al.artistName || tLang('Artista', 'Artist'), k = `${tit.toLowerCase()}_${art.toLowerCase()}`;
      if (tit && !vistos.has(k)) {
        vistos.add(k);
        resultados.push({
          tituloOriginal: tit,
          tituloIngles: '',
          creador: art,
          anio: al.releaseDate ? al.releaseDate.substring(0, 4) : '',
          sinopsis: tLang(`Álbum discográfico. Canciones: ${al.trackCount || 'N/D'}. Género: ${al.primaryGenreName || 'Música'}.`, `Studio album. Tracks: ${al.trackCount || 'N/A'}. Genre: ${al.primaryGenreName || 'Music'}.`),
          poster: (al.artworkUrl100 || '').replace('100x100bb', '600x600bb')
        });
      }
    });
    (dzData?.data || []).forEach(it => {
      const tit = it.title || '', art = it.artist?.name || tLang('Artista', 'Artist'), k = `${tit.toLowerCase()}_${art.toLowerCase()}`;
      if (tit && !vistos.has(k)) {
        vistos.add(k);
        resultados.push({
          tituloOriginal: tit,
          tituloIngles: '',
          creador: art,
          anio: '',
          sinopsis: tLang('Álbum discográfico (Deezer)', 'Music album (Deezer)'),
          poster: it.cover_xl || it.cover_big || it.cover_medium || ''
        });
      }
    });
    return resultados.slice(0, 10);
  }

  const isArtSub = sub.includes('Artista') || sub.includes('Concierto') || sub === 'To Listen: Artistas';
  const end = isArtSub ? 'artist' : 'album';
  const [dzData, itArtData] = await Promise.all([
    raceTimeout(getJson_(`https://api.deezer.com/search/${end}?q=${q}&limit=8`), 1800),
    isArtSub ? raceTimeout(getJson_(`https://itunes.apple.com/search?term=${q}&entity=musicArtist&limit=6`), 1500) : Promise.resolve(null)
  ]);
  const resultadosArt = [], vistosArt = new Set();
  const dzSorted = [...(dzData?.data || [])].sort((a, b) => (b.nb_fan || 0) - (a.nb_fan || 0));
  dzSorted.forEach(it => {
    const nom = (end === 'artist' ? it.name : it.title) || '';
    if (!nom) return;
    const k = nom.toLowerCase();
    if (!vistosArt.has(k)) {
      vistosArt.add(k);
      const followers = it.nb_fan ? ` · ${tLang('Seguidores', 'Followers')}: ${Number(it.nb_fan).toLocaleString()}` : '';
      const albums = it.nb_album ? ` · ${tLang('Álbumes', 'Albums')}: ${it.nb_album}` : '';
      resultadosArt.push({
        tituloOriginal: nom,
        tituloIngles: '',
        creador: end === 'artist' ? nom : (it.artist?.name || tLang('Artista', 'Artist')),
        anio: '',
        sinopsis: end === 'artist' ? `${tLang('Artista / Grupo musical', 'Music Artist / Group')}${followers}${albums}` : tLang('Álbum discográfico', 'Music album'),
        poster: end === 'artist' ? (it.picture_big || it.picture_medium || it.picture_xl || '') : (it.cover_big || it.cover_medium || '')
      });
    }
  });
  (itArtData?.results || []).forEach(a => {
    const nom = a.artistName || '';
    if (!nom) return;
    const k = nom.toLowerCase();
    if (!vistosArt.has(k)) {
      vistosArt.add(k);
      resultadosArt.push({
        tituloOriginal: nom,
        tituloIngles: '',
        creador: nom,
        anio: '',
        sinopsis: a.primaryGenreName ? `${tLang('Artista musical', 'Music artist')} · ${a.primaryGenreName}` : tLang('Artista musical', 'Music artist'),
        poster: ''
      });
    }
  });
  return resultadosArt.slice(0, 10);
}

if (cat === 'Juegos') {
  const isDlcSearch = (typeof esSubDlcJuegos === 'function') && esSubDlcJuegos(sub);

  if (isDlcSearch) {
    // === BÚSQUEDA EXCLUSIVA DE DLCs Y EXPANSIONES ===
    const [rawgRes, steamRes, igdbDlcRes, wdByNameRes] = await Promise.all([
      raceTimeout(getJson_(`https://api.rawg.io/api/games?key=${RAWG_K}&search=${q}&page_size=8`), 3000),
      raceTimeout(getSteamJson_(`https://store.steampowered.com/api/storesearch/?term=${q}&l=${steamLang}&cc=US`), 2400),
      raceTimeout(getIgdbGames_(qTrim, 10, { mode: 'dlc' }), 2200),
      (typeof searchWikidataDlcsByName_ === 'function')
        ? raceTimeout(searchWikidataDlcsByName_(qTrim), 3600)
        : Promise.resolve([])
    ]);

    const isEditionReissue = (nm) => (typeof esReedicionOColeccionDlc === 'function')
      ? esReedicionOColeccionDlc(nm)
      : /\b(complete edition|game of the year|goty|definitive edition|enhanced edition|deluxe edition|ultimate edition|digital deluxe|collector'?s edition|collection|trilogy|anthology|compilation|bundle|hd|remaster(?:ed)?|remake|soundtrack|artbook|wallpaper)\b/i.test(String(nm || ''));
    const dlcResults = [], vistosDlc = new Set();
    const pushDlc = (obj) => {
      const rawTit = String(obj?.tituloOriginal || '').trim();
      if (!rawTit || isEditionReissue(rawTit)) return;
      const parentName = String(obj?.juegoBase || obj?.subtitulo || '').trim();
      const tit = (typeof formatearTituloDlcConJuego === 'function')
        ? formatearTituloDlcConJuego(rawTit, parentName)
        : rawTit;
      const k = tit.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w\s]/g, '').trim();
      if (!k) return;
      if (vistosDlc.has(k)) {
        const ex = dlcResults.find(x => x._k === k);
        if (ex) {
          if (!ex.poster && obj.poster) ex.poster = obj.poster;
          if (!ex.anio && obj.anio) ex.anio = obj.anio;
          if (!ex.subtitulo && parentName) { ex.subtitulo = parentName; ex.juegoBase = parentName; }
          if (!ex.creador && obj.creador) ex.creador = obj.creador;
        }
        return;
      }
      vistosDlc.add(k);
      dlcResults.push({ ...obj, tituloOriginal: tit, subtitulo: parentName || obj.subtitulo || '', juegoBase: parentName || obj.juegoBase || '', _k: k });
    };

    // 1. IGDB (si el usuario tiene credenciales configuradas)
    if (Array.isArray(igdbDlcRes) && igdbDlcRes.length) {
      igdbDlcRes.forEach(g => {
        const tit = g?.name || '';
        if (!tit) return;
        const parentName = g.parent_game?.name || '';
        const devs = (g.involved_companies || []).filter(c => c.developer).map(c => c.company?.name).filter(Boolean);
        let yr = '';
        if (g.first_release_date) {
          try { yr = String(new Date(g.first_release_date * 1000).getFullYear()); } catch (_) {}
        }
        const cov = g.cover?.url ? ('https:' + g.cover.url).replace('/t_thumb/', '/t_cover_big/') : '';
        const tipoLbl = g.category === 2 ? tLang('Expansión', 'Expansion') : (g.category === 4 ? tLang('Expansión independiente', 'Standalone expansion') : 'DLC');
        pushDlc({
          idRef: `igdb_${g.id}`,
          tituloOriginal: tit,
          tituloIngles: '',
          subtitulo: parentName,
          juegoBase: parentName,
          creador: devs.slice(0, 2).join(', '),
          anio: yr,
          esDlc: true,
          sinopsis: parentName ? `${tipoLbl} · ${parentName}` : `${tipoLbl} (IGDB)`,
          poster: cov
        });
      });
    }

    // 2. RAWG: consultar /parent-games (cuando el usuario escribe el nombre del DLC)
    //    Y /additions (cuando escribe el nombre del juego base) en paralelo.
    const rawgCandidates = (rawgRes?.results || []).filter(g => g && g.id).slice(0, 5);
    if (rawgCandidates.length) {
      await Promise.all(
        rawgCandidates.map(async (rg) => {
          const [parentsRes, additionsRes] = await Promise.all([
            raceTimeout(getJson_(`https://api.rawg.io/api/games/${rg.id}/parent-games?key=${RAWG_K}&page_size=2`), 2200),
            raceTimeout(getJson_(`https://api.rawg.io/api/games/${rg.id}/additions?key=${RAWG_K}&page_size=12`), 2200)
          ]);

          // A. El propio resultado ES un DLC/expansión (tiene juego padre en RAWG)
          const parentGame = parentsRes?.results?.[0];
          if (parentGame && parentGame.name) {
            pushDlc({
              idRef: rg.id,
              tituloOriginal: rg.name || '',
              tituloIngles: '',
              subtitulo: parentGame.name,
              juegoBase: parentGame.name,
              creador: '',
              anio: rg.released ? rg.released.substring(0, 4) : '',
              esDlc: true,
              sinopsis: `${tLang('DLC / Expansión', 'DLC / Expansion')} · ${parentGame.name}`,
              poster: optimizarUrlPoster(rg.background_image, 'thumb') || ''
            });
          }

          // B. El resultado es un juego base y devuelve sus DLCs en /additions
          (additionsRes?.results || []).forEach(ad => {
            const tit = ad?.name || '';
            if (!tit) return;
            pushDlc({
              idRef: ad.id,
              tituloOriginal: tit,
              tituloIngles: '',
              subtitulo: rg.name || '',
              juegoBase: rg.name || '',
              creador: '',
              anio: ad.released ? ad.released.substring(0, 4) : '',
              esDlc: true,
              sinopsis: rg.name ? `${tLang('DLC / Expansión', 'DLC / Expansion')} · ${rg.name}` : tLang('DLC / Expansión (RAWG)', 'DLC / Expansion (RAWG)'),
              poster: optimizarUrlPoster(ad.background_image, 'thumb') || ''
            });
          });
        })
      );

      // C. Wikidata (P8646 "expansion of") para los 2 primeros juegos base de RAWG:
      //    captura DLCs/actualizaciones gratuitas que ni RAWG ni Steam listan (ej. Hollow Knight, Silksong)
      if (typeof getWikidataGameDlcs_ === 'function') {
        const wdTargets = rawgCandidates.slice(0, 2).filter(rg => rg && rg.name);
        await Promise.all(
          wdTargets.map(async (rg) => {
            const wdDlcs = await raceTimeout(getWikidataGameDlcs_(rg.name), 3400);
            if (!Array.isArray(wdDlcs) || !wdDlcs.length) return;
            const fallbackCover = optimizarUrlPoster(rg.background_image, 'thumb') || '';
            wdDlcs.forEach(wd => {
              if (!wd?.name) return;
              pushDlc({
                idRef: `wd_${wd.id}`,
                tituloOriginal: wd.name,
                tituloIngles: '',
                subtitulo: rg.name,
                juegoBase: rg.name,
                creador: '',
                anio: wd.released ? wd.released.slice(0, 4) : '',
                esDlc: true,
                sinopsis: `${tLang('DLC / Expansión', 'DLC / Expansion')} · ${rg.name}`,
                poster: wd.poster || fallbackCover
              });
            });
          })
        );
      }
    }

    // 3. Steam: filtrar solo items cuyo appdetails tenga type === 'dlc'
    const steamCandidates = (steamRes?.items || []).slice(0, 6);
    if (steamCandidates.length) {
      const steamDetails = await Promise.all(
        steamCandidates.map(it =>
          raceTimeout(getSteamJson_(`https://store.steampowered.com/api/appdetails?appids=${it.id}&l=${steamLang}`), 2000)
            .then(res => (res && res[it.id]?.success ? { item: it, data: res[it.id].data } : null))
            .catch(() => null)
        )
      );
      steamDetails.forEach(entry => {
        if (!entry || entry.data?.type !== 'dlc') return;
        const d = entry.data;
        const relDateStr = d.release_date?.date || '';
        const yrMatch = String(relDateStr).match(/\b(19|20)\d{2}\b/);
        const parentName = d.fullgame?.name || '';
        pushDlc({
          idRef: `steam_${entry.item.id}`,
          tituloOriginal: d.name || entry.item.name || '',
          tituloIngles: '',
          subtitulo: parentName,
          juegoBase: parentName,
          creador: (d.developers || []).slice(0, 2).join(', '),
          anio: yrMatch ? yrMatch[0] : '',
          esDlc: true,
          sinopsis: parentName ? `DLC · ${parentName}` : tLang('DLC (Steam)', 'DLC (Steam)'),
          poster: d.header_image || `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${entry.item.id}/header.jpg`
        });
      });
    }

    // 4. Wikidata búsqueda directa por nombre de expansión (encuentra DLCs gratuitos/no listados aunque no se busque el juego base)
    if (Array.isArray(wdByNameRes) && wdByNameRes.length) {
      wdByNameRes.forEach(wd => {
        if (!wd?.name || !wd?.parentName) return;
        pushDlc({
          idRef: `wd_${wd.id}`,
          tituloOriginal: wd.name,
          tituloIngles: '',
          subtitulo: wd.parentName,
          juegoBase: wd.parentName,
          creador: '',
          anio: wd.released ? wd.released.slice(0, 4) : '',
          esDlc: true,
          sinopsis: `${tLang('DLC / Expansión', 'DLC / Expansion')} · ${wd.parentName}`,
          poster: wd.poster || ''
        });
      });
    }

    // Ordenar dando prioridad a los DLCs cuyo título (completo o sin prefijo del juego) o juego base coincida mejor
    const normSort = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w\s]/g, '').trim();
    dlcResults.sort((a, b) => {
      const score = (x) => {
        const t = x._k;
        const rawFull = String(x.tituloOriginal || '');
        const lastCol = rawFull.lastIndexOf(':');
        const bare = lastCol >= 0 ? normSort(rawFull.slice(lastCol + 1)) : t;
        const p = normSort(x.subtitulo || '');
        if (t === qLow || bare === qLow) return 0;
        if (bare.startsWith(qLow) || t.startsWith(qLow)) return 1;
        if (bare.includes(qLow) || t.includes(qLow)) return 2;
        if (p.includes(qLow)) return 3;
        return 4;
      };
      return score(a) - score(b);
    });

    return dlcResults.slice(0, 12).map(({ _k, ...rest }) => rest);
  }

  // === BÚSQUEDA EXCLUSIVA DE VIDEOJUEGOS COMPLETOS (EXCLUYE DLCs / EXPANSIONES) ===
  const rawgGenre = RAWG_GENRES[qLow] || null;
  const rawgUrl = rawgGenre
    ? `https://api.rawg.io/api/games?key=${RAWG_K}&genres=${rawgGenre}&ordering=-added&page_size=10`
    : `https://api.rawg.io/api/games?key=${RAWG_K}&search=${q}&page_size=10`;

  const [rawgRes, steamRes, igdbRes, devRes, pubRes] = await Promise.all([
    raceTimeout(getJson_(rawgUrl), 1800),
    raceTimeout(getSteamJson_(`https://store.steampowered.com/api/storesearch/?term=${q}&l=${steamLang}&cc=US`), 900),
    raceTimeout(getIgdbGames_(qTrim, 8, { mode: 'base' }), 950),
    !rawgGenre && qTrim.length >= 3 ? raceTimeout(getJson_(`https://api.rawg.io/api/developers?key=${RAWG_K}&search=${q}&page_size=2`), 1000) : Promise.resolve(null),
    !rawgGenre && qTrim.length >= 3 ? raceTimeout(getJson_(`https://api.rawg.io/api/publishers?key=${RAWG_K}&search=${q}&page_size=2`), 1000) : Promise.resolve(null)
  ]);

  const knownDlcTitles = new Set();
  const isLikelyDlcTitle = (name) => /\b(dlc|expansion pass|season pass|soundtrack|artbook|bonus content|cosmetic pack|starter pack|skin pack|costume pack)\b/i.test(String(name || ''));

  let companyGames = [];
  const topDev = devRes?.results?.[0];
  const topPub = pubRes?.results?.[0];
  const devMatch = topDev && (topDev.name || '').toLowerCase().includes(qLow);
  const pubMatch = topPub && (topPub.name || '').toLowerCase().includes(qLow);
  if (devMatch || pubMatch) {
    const cUrl = devMatch
      ? `https://api.rawg.io/api/games?key=${RAWG_K}&developers=${topDev.id}&ordering=-added&page_size=6`
      : `https://api.rawg.io/api/games?key=${RAWG_K}&publishers=${topPub.id}&ordering=-added&page_size=6`;
    const cRes = await raceTimeout(getJson_(cUrl), 900);
    companyGames = cRes?.results || [];
  }

  // Registrar títulos conocidos de DLCs desde IGDB (dlcs/expansions) para excluirlos de Videojuegos
  if (Array.isArray(igdbRes)) {
    igdbRes.forEach(g => {
      (Array.isArray(g.dlcs) ? g.dlcs : []).forEach(d => { if (d?.name) knownDlcTitles.add(d.name.toLowerCase().trim()); });
      (Array.isArray(g.expansions) ? g.expansions : []).forEach(e => { if (e?.name) knownDlcTitles.add(e.name.toLowerCase().trim()); });
    });
  }

  const resultadosJuegos = [], vistos = new Set();
  const pushRawg = (g, companyHint = '') => {
    const tit = g?.name || '';
    if (!tit) return;
    const k = tit.toLowerCase().trim();
    if (vistos.has(k) || knownDlcTitles.has(k) || g.parent_game || isLikelyDlcTitle(tit)) return;
    vistos.add(k);
    const plats = (g.platforms || []).map(p => p.platform?.name).filter(Boolean).slice(0, 3).join(', ');
    const genres = (g.genres || []).map(x => x.name).filter(Boolean).slice(0, 2).join(' / ');
    const sin = plats ? `${tLang('Plataformas', 'Platforms')}: ${plats}${g.rating ? ` | ${tLang('Calificación', 'Rating')}: ${g.rating}/5` : ''}` : (genres || videojuegoLbl);
    resultadosJuegos.push({
      idRef: g.id,
      tituloOriginal: tit,
      tituloIngles: '',
      creador: companyHint,
      anio: g.released?.substring(0, 4) || '',
      sinopsis: sin,
      poster: optimizarUrlPoster(g.background_image, "thumb") || ''
    });
  };

  [...(rawgRes?.results || [])].sort((a, b) => ((b.added || b.ratings_count || 0) - (a.added || a.ratings_count || 0))).slice(0, 8).forEach(g => pushRawg(g));
  [...companyGames].sort((a, b) => ((b.added || b.ratings_count || 0) - (a.added || a.ratings_count || 0))).forEach(g => pushRawg(g, devMatch ? topDev.name : topPub.name));

  if (steamRes?.items?.length) {
    steamRes.items.forEach(it => {
      const tit = it.name || '';
      if (!tit) return;
      const k = tit.toLowerCase().trim();
      if (knownDlcTitles.has(k) || isLikelyDlcTitle(tit)) return;
      const poster = `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${it.id}/header.jpg`;
      const meta = it.metacritic ? ` | Metacritic: ${it.metacritic}` : '';
      if (!vistos.has(k)) {
        vistos.add(k);
        resultadosJuegos.push({
          idRef: `steam_${it.id}`,
          tituloOriginal: tit,
          tituloIngles: '',
          creador: '',
          anio: '',
          sinopsis: `${tLang('Disponible en Steam Store', 'Available on Steam Store')}${meta}`,
          poster: poster
        });
      } else {
        const exist = resultadosJuegos.find(x => x.tituloOriginal.toLowerCase().trim() === k);
        if (exist && !exist.poster && poster) exist.poster = poster;
      }
    });
  }

  if (Array.isArray(igdbRes) && igdbRes.length) {
    [...igdbRes]
      .filter(g => g && g.category !== 1 && g.category !== 2 && g.category !== 4 && !g.parent_game)
      .sort((a, b) => ((b.total_rating_count || b.follows || b.hypes || 0) - (a.total_rating_count || a.follows || a.hypes || 0)))
      .forEach(g => {
        const tit = g.name || '';
        if (!tit) return;
        const k = tit.toLowerCase().trim();
        const devs = (g.involved_companies || []).filter(c => c.developer).map(c => c.company?.name).filter(Boolean);
        const cr = devs.length ? devs.slice(0, 2).join(', ') : '';
        let yr = '';
        if (g.first_release_date) {
          try { yr = String(new Date(g.first_release_date * 1000).getFullYear()); } catch(e){}
        }
        const cov = g.cover?.url ? ('https:' + g.cover.url).replace('/t_thumb/', '/t_cover_big/') : '';
        const plats = (g.platforms || []).map(p => p.name).slice(0, 3).join(', ');
        const sin = g.summary ? g.summary.substring(0, 180) + '...' : (plats ? `${tLang('Plataformas', 'Platforms')}: ${plats}` : tLang('Videojuego (IGDB)', 'Video Game (IGDB)'));
        if (!vistos.has(k)) {
          vistos.add(k);
          resultadosJuegos.push({ idRef: `igdb_${g.id}`, tituloOriginal: tit, tituloIngles: '', creador: cr, anio: yr, sinopsis: sin, poster: cov });
        } else {
          const exist = resultadosJuegos.find(x => x.tituloOriginal.toLowerCase().trim() === k);
          if (exist) {
            if (!exist.creador && cr) exist.creador = cr;
            if (!exist.anio && yr) exist.anio = yr;
            if (!exist.poster && cov) exist.poster = cov;
          }
        }
      });
  }

  const rawgItems = resultadosJuegos.filter(x => typeof x.idRef === 'number' && !x.creador).slice(0, 4);
  if (rawgItems.length) {
    await Promise.all(rawgItems.map(async r => {
      const det = await raceTimeout(getJson_(`https://api.rawg.io/api/games/${r.idRef}?key=${RAWG_K}`), 500);
      const devs = (det?.developers || []).map(d => d.name).filter(Boolean);
      if (devs.length) r.creador = devs.slice(0, 2).join(', ');
    }));
  }

  return resultadosJuegos.slice(0, 10);
}

if (cat === 'Lecturas') {
  if (sub === 'Mangas' || sub === 'Manga' || sub === 'To Read: Mangas') {
    const mangaCatSlug = ['shonen', 'seinen', 'shojo', 'romance', 'fantasy', 'action', 'horror', 'comedy', 'drama', 'sci-fi', 'isekai', 'sports', 'mystery'].includes(qLow) ? qLow : '';
    const [kData, kCatData] = await Promise.all([
      raceTimeout(getJson_(`https://kitsu.io/api/edge/manga?filter[text]=${q}&sort=-user_count&include=staff.person&page[limit]=8`), 1800),
      mangaCatSlug ? raceTimeout(getJson_(`https://kitsu.io/api/edge/manga?filter[categories]=${mangaCatSlug}&sort=-user_count&include=staff.person&page[limit]=6`), 1500) : Promise.resolve(null)
    ]);
    const mapKitsu = data => {
      if (!data?.data?.length) return [];
      const peopleMap = new Map(), mediaStaffMap = new Map();
      (data.included || []).forEach(inc => {
        if (inc.type === 'people' && inc.attributes?.name) peopleMap.set(inc.id, inc.attributes.name);
        else if (inc.type === 'mediaStaff') {
          const pId = inc.relationships?.person?.data?.id;
          if (pId) mediaStaffMap.set(inc.id, pId);
        }
      });
      return data.data.map(it => {
        const a = it.attributes || {}, titles = a.titles || {}, tRom = titles.en_jp || a.canonicalTitle || a.titles?.ja_jp || '', tEng = titles.en || '';
        const staffRefs = it.relationships?.staff?.data || [];
        const mangakas = [];
        staffRefs.forEach(ref => {
          const pId = mediaStaffMap.get(ref.id);
          if (pId && peopleMap.has(pId)) {
            const nom = peopleMap.get(pId);
            if (!mangakas.includes(nom)) mangakas.push(nom);
          }
        });
        return {
          _pop: Number(a.userCount || 0),
          tituloOriginal: tRom || 'Manga',
          tituloIngles: (tEng && tEng.toLowerCase() !== tRom.toLowerCase()) ? tEng : '',
          creador: mangakas.slice(0, 2).join(', '),
          anio: a.startDate?.substring(0, 4) || '',
          sinopsis: a.synopsis ? a.synopsis.substring(0, 160) + '...' : tLang('Manga japonés.', 'Japanese manga.'),
          poster: a.posterImage?.medium || a.posterImage?.small || ''
        };
      });
    };
    const mergedM = [...mapKitsu(kData), ...mapKitsu(kCatData)].sort((a, b) => (b._pop || 0) - (a._pop || 0));
    const seenM = new Set();
    return mergedM.filter(m => {
      const k = m.tituloOriginal.toLowerCase();
      if (seenM.has(k)) return false;
      seenM.add(k);
      return true;
    }).slice(0, 8);
  }

  const isC = sub === 'Cómics' || sub === 'Cómic' || sub === 'To Read: Cómics';
  if (isC) {
    const rawQ = String(decodeURIComponent(q || '')).trim();
    const qLower = rawQ.toLowerCase();
    const normAscii_ = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const normalizarClaveComic_ = (tit) => {
      let s = normAscii_(tit);
      // Quitar bloques entre paréntesis/corchetes (ej: (X-Men, New Avengers), (2006), (Hardcover), [Español])
      s = s.replace(/\s*[\(\[][^\)\]]*[\)\]]/g, ' ');
      // Quitar etiquetas de formato/edición/editorial que duplican la misma historia
      s = s.replace(/\b(omnibus|hardcover|softcover|trade\s+paperback|tpb|hc|sc|premiere\s+edition|deluxe\s+edition|deluxe|absolute\s+edition|collector'?s?\s+edition|anniversary\s+edition|director'?s?\s+cut|special\s+edition|complete\s+collection|complete\s+series|epic\s+collection|marvel\s+essentials?|marvel\s+select|marvel\s+saga|marvel\s+deluxe|marvel\s+knights|marvel\s+masterworks?|marvel\s+now!?|panini(\s+comics|\s+espa[nñ]a)?|ecc(\s+ediciones)?|planeta(\s+deagostini|\s+c[oó]mic)?|edici[oó]n\s+integral|integral|edici[oó]n\s+especial|edici[oó]n\s+de\s+lujo|compendium|box\s+set|boxed\s+set|tapa\s+dura|r[uú]stica|remastered|new\s+printing|second\s+printing|reprint|edition|edici[oó]n)\b/gi, ' ');
      // Quitar años al final (ej: "Civil War 2007")
      s = s.replace(/\b(19|20)\d{2}\b\s*$/g, ' ');
      // Normalizar puntuación
      s = s.replace(/['’"`´]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
      return s;
    };
    const limpiarTituloComic_ = (tit) => {
      let s = String(tit || '').trim();
      // Limpiar sufijos obvios de edición/formato o año entre paréntesis
      s = s.replace(/\s*\(\s*(comics|comic|marvel\s+comics|dc\s+comics|hardcover|softcover|tpb|hc|omnibus|premiere\s+edition|deluxe\s+edition|paperback|espa[nñ]ol|spanish|english|(19|20)\d{2})\s*\)\s*$/i, '');
      s = s.replace(/\s*\[\s*[^\]]*(espa[nñ]ol|spanish|panini|tpb|hc|cbr|cbz)[^\]]*\]\s*$/i, '');
      s = s.replace(/\s*[-–—:]\s*(hardcover|softcover|trade\s+paperback|tpb|premiere\s+edition|deluxe\s+edition|panini\s+comics)\s*$/i, '');
      return s.replace(/\s+/g, ' ').trim() || String(tit || '').trim();
    };
    const esEditorialComic_ = (txt) => /marvel|dc\s*comics|dc\b|image\s*comics|dark\s*horse|vertigo|boom!\s*studios|idw\b|dynamite|valiant|panini|ecc\s*ediciones|planeta\s*c[oó]mic|norma\s*editorial|salvat|viz\b|oni\s*press|aftershock|titan\s*comics|top\s*cow|wildstorm|max\s*comics|icon\s*comics|epic\s*comics|graphic\s*novel|comic/i.test(String(txt || ''));
    const esPaginaNoHistoriaWp_ = (tit) => /^list of\b|^publication history|^bibliography|^index of|\(film\)|\(tv\s*series\)|\(television|\(video\s*game\)|\(disambiguation\)|\(character\)|\(soundtrack\)|\(novel\)|\(toy|\(animation|\(animated/i.test(String(tit || ''));
    const esSinopsisGenerica_ = (sin) => !sin || /^(editorial|publisher):\s*[^.]{1,50}$|^(cómic|comic)\s*\/\s*(novela\s*gráfica|graphic\s*novel)$/i.test(String(sin).trim());
    const olFields = 'key,title,author_name,first_publish_year,cover_i,publisher,edition_count,readinglog_count,subject';

    const [cvRes, mvSeriesRes, mvEventsRes, mvComicsRes, olComicsRes, olGnRes, olBroadRes, gbRes, wpSearchRes] = await Promise.all([
      COMICVINE_K ? raceTimeout(getJson_(`https://comicvine.gamespot.com/api/search/?api_key=${COMICVINE_K}&resources=volume&query=${q}&limit=20`), 2600) : Promise.resolve(null),
      MARVEL_K ? raceTimeout(getJson_(`https://gateway.marvel.com/v1/public/series?titleStartsWith=${q}&apikey=${MARVEL_K}&limit=20`), 2600) : Promise.resolve(null),
      MARVEL_K ? raceTimeout(getJson_(`https://gateway.marvel.com/v1/public/events?nameStartsWith=${q}&apikey=${MARVEL_K}&limit=15`), 2600) : Promise.resolve(null),
      MARVEL_K ? raceTimeout(getJson_(`https://gateway.marvel.com/v1/public/comics?titleStartsWith=${q}&format=trade+paperback&apikey=${MARVEL_K}&limit=15`), 2600) : Promise.resolve(null),
      raceTimeout(getJson_(`https://openlibrary.org/search.json?title=${q}&subject=comics&fields=${olFields}&limit=25`), 2800),
      raceTimeout(getJson_(`https://openlibrary.org/search.json?title=${q}&subject=graphic+novels&fields=${olFields}&limit=15`), 2600),
      raceTimeout(getJson_(`https://openlibrary.org/search.json?title=${q}&fields=${olFields}&limit=20`), 2600),
      raceTimeout(getJson_(`https://www.googleapis.com/books/v1/volumes?q=intitle:${q}+comic&maxResults=15`), 2400),
      raceTimeout(getJson_(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(rawQ + ' Marvel comics')}&srlimit=10&format=json&origin=*`), 2600)
    ]);

    const mapaComics = new Map();
    const agregarOUnificar_ = (cand) => {
      const titLimpio = limpiarTituloComic_(cand.tituloOriginal);
      const clave = normalizarClaveComic_(titLimpio) || normAscii_(titLimpio);
      if (!clave || clave.length < 2) return;
      const anioNum = parseInt(String(cand.anio || '').match(/\d{4}/)?.[0] || '0', 10) || 0;
      const pop = Number(cand._pop || 0);
      const prio = Number(cand._prio || 0);
      const esMarvelDc = /marvel|dc\b/i.test(`${cand.creador || ''} ${cand.sinopsis || ''} ${cand._pub || ''}`);

      if (!mapaComics.has(clave)) {
        mapaComics.set(clave, {
          idRef: cand.idRef || '',
          tituloOriginal: titLimpio,
          tituloIngles: cand.tituloIngles || '',
          creador: String(cand.creador || '').trim(),
          anio: anioNum > 0 ? String(anioNum) : '',
          sinopsis: String(cand.sinopsis || '').trim(),
          poster: String(cand.poster || '').replace(/^http:\/\//i, 'https://'),
          _pop: pop,
          _prio: prio,
          _ediciones: Number(cand._ediciones || 1),
          _esMarvelDc: esMarvelDc
        });
        return;
      }

      const prev = mapaComics.get(clave);
      prev._ediciones += Number(cand._ediciones || 1);
      prev._pop = Math.max(prev._pop, pop);
      prev._esMarvelDc = prev._esMarvelDc || esMarvelDc;
      if (prio > prev._prio) {
        prev._prio = prio;
        if (cand.idRef) prev.idRef = cand.idRef;
      }
      // Conservar el año original más antiguo válido (>= 1930)
      const prevAnio = parseInt(prev.anio || '0', 10) || 0;
      if (anioNum >= 1930 && (!prevAnio || anioNum < prevAnio)) {
        prev.anio = String(anioNum);
      }
      // Mejorar póster si faltaba o si viene de fuente más confiable
      if (cand.poster && (!prev.poster || prio >= prev._prio)) {
        prev.poster = String(cand.poster).replace(/^http:\/\//i, 'https://');
      }
      // Preferir lista de creadores real antes que solo nombre de editorial
      const prevCreadorGenerico = !prev.creador || /^(marvel|dc|panini|image|dark horse|vertigo|ecc|planeta)/i.test(prev.creador);
      const candCreadorBueno = cand.creador && !/^(marvel|dc|panini|image|dark horse|vertigo|ecc|planeta)/i.test(cand.creador);
      if (candCreadorBueno && (prevCreadorGenerico || cand.creador.length > prev.creador.length)) {
        prev.creador = String(cand.creador).trim();
      } else if (!prev.creador && cand.creador) {
        prev.creador = String(cand.creador).trim();
      }
      // Mejorar sinopsis si la anterior era genérica o más corta
      if (cand.sinopsis && (esSinopsisGenerica_(prev.sinopsis) || (!esSinopsisGenerica_(cand.sinopsis) && cand.sinopsis.length > prev.sinopsis.length))) {
        prev.sinopsis = String(cand.sinopsis).trim();
      }
      // Preferir el título más limpio (más corto sin perder significado)
      if (titLimpio.length < prev.tituloOriginal.length && titLimpio.length >= 3 && !/^\d+$/.test(titLimpio)) {
        prev.tituloOriginal = titLimpio;
      }
    };

    // 1. Comic Vine (volúmenes/series completas)
    (cvRes?.results || []).forEach(it => {
      const tit = it.name || it.volume?.name || '';
      if (!tit) return;
      const pub = it.publisher?.name || '';
      const anio = it.start_year || (it.cover_date ? it.cover_date.substring(0, 4) : '');
      const poster = it.image?.medium_url || it.image?.small_url || it.image?.original_url || '';
      const sin = it.deck || (it.description ? it.description.replace(/<[^>]*>?/gm, '').substring(0, 220) : (pub ? `${tLang('Editorial', 'Publisher')}: ${pub}` : tLang('Cómic / Novela gráfica', 'Comic / Graphic novel')));
      agregarOUnificar_({ idRef: it.id, tituloOriginal: tit, creador: pub, anio, sinopsis: sin, poster, _pub: pub, _pop: Number(it.count_of_issues || 1) * 10, _prio: 5 });
    });

    // 2. Marvel Official API (events + series + trade paperbacks)
    (mvEventsRes?.data?.results || []).forEach(it => {
      const tit = it.title || '';
      if (!tit) return;
      const creators = (it.creators?.items || []).filter(c => ['writer', 'penciler', 'penciller', 'artist'].includes(c.role)).map(c => c.name);
      const startY = it.start ? String(it.start).substring(0, 4) : '';
      const poster = (it.thumbnail?.path && it.thumbnail?.extension && !/image_not_available/i.test(it.thumbnail.path)) ? `${it.thumbnail.path}/portrait_incredible.${it.thumbnail.extension}` : '';
      const sin = it.description ? it.description.replace(/<[^>]*>?/gm, '').substring(0, 220) : `${tLang('Editorial', 'Publisher')}: Marvel Comics`;
      agregarOUnificar_({ idRef: it.id, tituloOriginal: tit, creador: creators.join(', ') || 'Marvel Comics', anio: startY, sinopsis: sin, poster, _pub: 'Marvel Comics', _pop: 500, _prio: 6 });
    });
    (mvSeriesRes?.data?.results || []).forEach(it => {
      const tit = it.title || '';
      if (!tit) return;
      const creators = (it.creators?.items || []).filter(c => ['writer', 'penciler', 'penciller', 'artist'].includes(c.role)).map(c => c.name);
      const poster = (it.thumbnail?.path && it.thumbnail?.extension && !/image_not_available/i.test(it.thumbnail.path)) ? `${it.thumbnail.path}/portrait_incredible.${it.thumbnail.extension}` : '';
      const sin = it.description ? it.description.replace(/<[^>]*>?/gm, '').substring(0, 220) : `${tLang('Editorial', 'Publisher')}: Marvel Comics`;
      agregarOUnificar_({ idRef: it.id, tituloOriginal: tit, creador: creators.join(', ') || 'Marvel Comics', anio: it.startYear ? String(it.startYear) : '', sinopsis: sin, poster, _pub: 'Marvel Comics', _pop: 320, _prio: 5 });
    });
    (mvComicsRes?.data?.results || []).forEach(it => {
      const tit = it.title || '';
      if (!tit) return;
      const creators = (it.creators?.items || []).filter(c => ['writer', 'penciler', 'penciller', 'artist'].includes(c.role)).map(c => c.name);
      const onSale = (it.dates || []).find(d => d.type === 'onsaleDate')?.date;
      const poster = (it.thumbnail?.path && it.thumbnail?.extension && !/image_not_available/i.test(it.thumbnail.path)) ? `${it.thumbnail.path}/portrait_incredible.${it.thumbnail.extension}` : '';
      const sin = it.description ? it.description.replace(/<[^>]*>?/gm, '').substring(0, 220) : `${tLang('Editorial', 'Publisher')}: Marvel Comics`;
      agregarOUnificar_({ idRef: it.id, tituloOriginal: tit, creador: creators.join(', ') || 'Marvel Comics', anio: onSale ? onSale.substring(0, 4) : '', sinopsis: sin, poster, _pub: 'Marvel Comics', _pop: 200, _prio: 4 });
    });

    // 3. OpenLibrary (comics + graphic novels + broad title filtrado por editorial/subject cómic)
    const procesarOlDoc_ = (d, estricto = false) => {
      const tit = d?.title || '';
      if (!tit) return;
      const pubs = Array.isArray(d.publisher) ? d.publisher.join(', ') : String(d.publisher || '');
      const subjs = Array.isArray(d.subject) ? d.subject.join(', ') : '';
      if (estricto && !esEditorialComic_(`${pubs} ${subjs}`)) return;
      const creador = d.author_name?.length ? d.author_name.slice(0, 4).join(', ') : '';
      const pubPrim = d.publisher?.[0] || '';
      const sin = pubPrim ? `${tLang('Editorial', 'Publisher')}: ${pubPrim}` : tLang('Cómic / Novela gráfica', 'Comic / Graphic novel');
      const pop = Number(d.readinglog_count || 0) * 5 + Number(d.edition_count || 1) * 10;
      agregarOUnificar_({
        tituloOriginal: tit,
        creador,
        anio: d.first_publish_year ? String(d.first_publish_year) : '',
        sinopsis: sin,
        poster: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg` : '',
        _pub: pubs,
        _pop: pop,
        _ediciones: Number(d.edition_count || 1),
        _prio: estricto ? 2 : 3
      });
    };
    (olComicsRes?.docs || []).forEach(d => procesarOlDoc_(d, false));
    (olGnRes?.docs || []).forEach(d => procesarOlDoc_(d, false));
    (olBroadRes?.docs || []).forEach(d => procesarOlDoc_(d, true));

    // 4. Google Books (respaldo si no hay rate-limit)
    (gbRes?.items || []).forEach(b => {
      const inf = b.volumeInfo || {};
      const tit = inf.title || '';
      if (!tit) return;
      const pub = inf.publisher || '';
      const cats = Array.isArray(inf.categories) ? inf.categories.join(', ') : '';
      if (!esEditorialComic_(`${pub} ${cats} ${inf.description || ''}`)) return;
      agregarOUnificar_({
        tituloOriginal: tit,
        creador: inf.authors?.length ? inf.authors.slice(0, 4).join(', ') : pub,
        anio: inf.publishedDate ? inf.publishedDate.substring(0, 4) : '',
        sinopsis: inf.description ? inf.description.replace(/<[^>]*>?/gm, '').substring(0, 220) : (pub ? `${tLang('Editorial', 'Publisher')}: ${pub}` : tLang('Cómic / Novela gráfica', 'Comic / Graphic novel')),
        poster: (inf.imageLinks?.thumbnail || inf.imageLinks?.smallThumbnail || '').replace(/^http:\/\//i, 'https://'),
        _pub: pub,
        _pop: Number(inf.ratingsCount || 0) * 15,
        _prio: 2
      });
    });

    // 5. Wikipedia EN (cobertura total de historias/eventos Marvel que falten en otras fuentes)
    const wpCandidates = (wpSearchRes?.query?.search || []).filter(s => {
      if (!s?.title || esPaginaNoHistoriaWp_(s.title)) return false;
      const k = normalizarClaveComic_(s.title);
      if (!k || k.length < 2) return false;
      // Solo consultar detalle para historias que aún no estén en mapaComics o para enriquecer
      return !mapaComics.has(k);
    }).slice(0, 5);

    if (wpCandidates.length > 0) {
      const pageIds = wpCandidates.map(s => s.pageid).filter(Boolean).join('|');
      const wpInfo = pageIds ? await raceTimeout(getJson_(`https://en.wikipedia.org/w/api.php?action=query&pageids=${pageIds}&prop=pageimages|extracts&pithumbsize=400&exintro=1&explaintext=1&exchars=240&format=json&origin=*`), 2000) : null;
      const pages = wpInfo?.query?.pages || {};
      wpCandidates.forEach(s => {
        const pg = pages[s.pageid];
        const ext = String(pg?.extract || s.snippet?.replace(/<[^>]*>?/gm, '') || '').trim();
        // Asegurar que la página realmente trate de un cómic/historia/miniserie/evento
        if (!/comic|storyline|story arc|crossover|limited series|miniseries|graphic novel|one-shot|marvel/i.test(`${s.title} ${ext}`)) return;
        const anioM = ext.match(/\b(19[3-9]\d|20[0-2]\d)\b/);
        agregarOUnificar_({
          tituloOriginal: s.title,
          creador: /marvel/i.test(`${s.title} ${ext}`) ? 'Marvel Comics' : (/dc\b/i.test(`${s.title} ${ext}`) ? 'DC Comics' : ''),
          anio: anioM ? anioM[1] : '',
          sinopsis: ext.substring(0, 220),
          poster: pg?.thumbnail?.source || '',
          _pub: /marvel/i.test(ext) ? 'Marvel Comics' : '',
          _pop: 80,
          _prio: 1
        });
      });
    }

    // Ordenar por relevancia + cobertura (portada, popularidad, ediciones unificadas, exact/prefix match)
    const qNorm = normalizarClaveComic_(rawQ) || normAscii_(qLower);
    const qTokens = qNorm.split(' ').filter(t => t.length >= 2);
    const scoreComic_ = (it) => {
      const k = normalizarClaveComic_(it.tituloOriginal);
      let score = 0;
      if (k === qNorm) score += 1000;
      else if (k.startsWith(qNorm)) score += 600;
      else if (k.includes(qNorm)) score += 350;
      else {
        const hits = qTokens.filter(tk => k.includes(tk)).length;
        score += hits * 110;
      }
      if (it.poster) score += 140;
      if (it._esMarvelDc) score += 45;
      score += Math.min(240, Math.log10((it._pop || 0) + 1) * 65);
      score += Math.min(120, (it._ediciones || 1) * 18);
      score += (it._prio || 0) * 18;
      return score;
    };

    return Array.from(mapaComics.values())
      .sort((a, b) => scoreComic_(b) - scoreComic_(a))
      .slice(0, 18)
      .map(({ idRef, tituloOriginal, tituloIngles, creador, anio, sinopsis, poster }) => ({
        idRef, tituloOriginal, tituloIngles, creador, anio, sinopsis, poster
      }));
  }

  // Libros: OpenLibrary (title + general sin sort=editions) + Google Books en paralelo con deduplicación y ranking por relevancia
  const rawQLib = String(decodeURIComponent(q || '')).trim();
  const normLib_ = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const claveLibro_ = (tit, auth) => {
    let t = normLib_(tit)
      .replace(/\s*[\(\[][^\)\]]*[\)\]]/g, ' ')
      .replace(/\s+de\s+.*$/g, '')
      .replace(/\b(edition|edicion|edición|hardcover|paperback|pocket|bolsillo|illustrated|ilustrada|annotated|anotada|complete|completa|unabridged|abridged|reprint|box\s*set|volume|vol)\b/gi, ' ')
      .replace(/['’"`´]/g, '')
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const a = normLib_(String(auth || '').split(',')[0] || '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
    return t ? `${t}__${a}` : '';
  };
  const olFieldsLib = 'key,title,author_name,first_publish_year,cover_i,publisher,edition_count,readinglog_count';

  const [olTitleRes, olGenRes, gbRes] = await Promise.all([
    raceTimeout(getJson_(`https://openlibrary.org/search.json?title=${q}&fields=${olFieldsLib}&limit=20`), 2600),
    raceTimeout(getJson_(`https://openlibrary.org/search.json?q=${q}&fields=${olFieldsLib}&limit=15`), 2600),
    raceTimeout(getJson_(`https://www.googleapis.com/books/v1/volumes?q=${q}&maxResults=12`), 2200)
  ]);

  const mapaLibros = new Map();
  const agregarLibro_ = (cand) => {
    const tit = String(cand.tituloOriginal || '').replace(/\s+/g, ' ').trim();
    if (!tit) return;
    const auth = String(cand.creador || '').replace(/\s+/g, ' ').trim();
    const k = claveLibro_(tit, auth) || normLib_(tit);
    if (!k) return;
    const anioNum = parseInt(String(cand.anio || '').match(/\d{4}/)?.[0] || '0', 10) || 0;
    const pop = Number(cand._pop || 0);
    const prio = Number(cand._prio || 0);

    if (!mapaLibros.has(k)) {
      mapaLibros.set(k, {
        tituloOriginal: tit,
        tituloIngles: '',
        creador: auth,
        anio: anioNum > 0 ? String(anioNum) : '',
        sinopsis: String(cand.sinopsis || '').trim(),
        poster: String(cand.poster || '').replace(/^http:\/\//i, 'https://'),
        _pop: pop,
        _prio: prio,
        _ediciones: Number(cand._ediciones || 1)
      });
      return;
    }

    const prev = mapaLibros.get(k);
    prev._pop = Math.max(prev._pop, pop);
    prev._ediciones = Math.max(prev._ediciones, Number(cand._ediciones || 1));
    if (anioNum >= 1000 && (!prev.anio || anioNum < parseInt(prev.anio, 10))) {
      prev.anio = String(anioNum);
    }
    if (cand.poster && (!prev.poster || prio > prev._prio)) {
      prev.poster = String(cand.poster).replace(/^http:\/\//i, 'https://');
    }
    if (auth && (!prev.creador || auth.length > prev.creador.length)) {
      prev.creador = auth;
    }
    const prevGenerica = !prev.sinopsis || /^(editorial|publisher):|^libro literario$|^literary book$|^sin sinopsis/i.test(prev.sinopsis);
    const candGenerica = !cand.sinopsis || /^(editorial|publisher):|^libro literario$|^literary book$|^sin sinopsis/i.test(String(cand.sinopsis).trim());
    if (cand.sinopsis && (prevGenerica || (!candGenerica && cand.sinopsis.length > prev.sinopsis.length))) {
      prev.sinopsis = String(cand.sinopsis).trim();
    }
    if (tit.length < prev.tituloOriginal.length && tit.length >= 2) {
      prev.tituloOriginal = tit;
    }
    prev._prio = Math.max(prev._prio, prio);
  };

  // 1. OpenLibrary por título (alta relevancia)
  (olTitleRes?.docs || []).forEach(d => {
    const tit = d?.title || '';
    if (!tit) return;
    const auth = d.author_name?.slice(0, 3).join(', ') || '';
    const pub = d.publisher?.[0] || '';
    agregarLibro_({
      tituloOriginal: tit,
      creador: auth,
      anio: d.first_publish_year ? String(d.first_publish_year) : '',
      sinopsis: pub ? `${tLang('Editorial', 'Publisher')}: ${pub}` : tLang('Libro literario', 'Literary book'),
      poster: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg` : '',
      _pop: Number(d.readinglog_count || 0) * 6 + Number(d.edition_count || 1) * 10,
      _ediciones: Number(d.edition_count || 1),
      _prio: 3
    });
  });

  // 2. OpenLibrary búsqueda general sin sort=editions (cubre traducciones y autor+título)
  (olGenRes?.docs || []).forEach(d => {
    const tit = d?.title || '';
    if (!tit) return;
    const auth = d.author_name?.slice(0, 3).join(', ') || '';
    const pub = d.publisher?.[0] || '';
    agregarLibro_({
      tituloOriginal: tit,
      creador: auth,
      anio: d.first_publish_year ? String(d.first_publish_year) : '',
      sinopsis: pub ? `${tLang('Editorial', 'Publisher')}: ${pub}` : tLang('Libro literario', 'Literary book'),
      poster: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg` : '',
      _pop: Number(d.readinglog_count || 0) * 6 + Number(d.edition_count || 1) * 10,
      _ediciones: Number(d.edition_count || 1),
      _prio: 2
    });
  });

  // 3. Google Books (respaldo si no hay HTTP 429)
  (gbRes?.items || []).forEach(b => {
    const inf = b.volumeInfo || {};
    const tit = inf.title || '';
    if (!tit) return;
    const auth = inf.authors?.slice(0, 3).join(', ') || '';
    agregarLibro_({
      tituloOriginal: tit,
      creador: auth,
      anio: inf.publishedDate ? inf.publishedDate.substring(0, 4) : '',
      sinopsis: inf.description ? inf.description.replace(/<[^>]*>?/gm, '').substring(0, 260) : sinSinopsis,
      poster: (inf.imageLinks?.thumbnail || inf.imageLinks?.smallThumbnail || '').replace(/^http:\/\//i, 'https://'),
      _pop: Number(inf.ratingsCount || 0) * 15,
      _prio: 3
    });
  });

  const qNormLib = normLib_(rawQLib).replace(/['’"`´]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const qTokensLib = qNormLib.split(' ').filter(tk => tk.length >= 2);
  const scoreLibro_ = (it) => {
    const tNorm = normLib_(it.tituloOriginal).replace(/['’"`´]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
    const aNorm = normLib_(it.creador).replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
    let score = 0;
    if (tNorm === qNormLib) score += 1000;
    else if (tNorm.startsWith(qNormLib)) score += 620;
    else if (tNorm.includes(qNormLib)) score += 380;
    else {
      const hits = qTokensLib.filter(tk => tNorm.includes(tk) || aNorm.includes(tk)).length;
      score += hits * 95;
    }
    if (it.poster) score += 130;
    if (it.creador) score += 35;
    score += Math.min(260, Math.log10((it._pop || 0) + 1) * 70);
    score += Math.min(100, Math.log10((it._ediciones || 1) + 1) * 45);
    score += (it._prio || 0) * 20;
    return score;
  };

  return Array.from(mapaLibros.values())
    .sort((a, b) => scoreLibro_(b) - scoreLibro_(a))
    .slice(0, 14)
    .map(({ tituloOriginal, tituloIngles, creador, anio, sinopsis, poster }) => ({
      tituloOriginal, tituloIngles, creador, anio, sinopsis, poster
    }));
}
return []; };
const inFlightPromise = _exec().then(searchRes => {
  SERVER_API._searchInFlight.delete(cacheKey);
  if (searchRes && searchRes.length && SERVER_API._searchMemCache.size < 350) SERVER_API._searchMemCache.set(cacheKey, searchRes);
  return searchRes || [];
}).catch(() => {
  SERVER_API._searchInFlight.delete(cacheKey);
  return [];
});
SERVER_API._searchInFlight.set(cacheKey, inFlightPromise);
return inFlightPromise; }, async migrarDatosSheetsASupabase() { return { exito: false, error: tLang('Para migrar desde Google Sheets por única vez, haz clic en este botón desde tu enlace de Google Apps Script o usa "Importar (.txt)" en Configuración.', 'To perform a one-time migration from Google Sheets, click this button from your Google Apps Script link or use "Import (.txt)" in Settings.') }; }
, async guardarPrivacidadUsuario(userEmail, priv) {
  try {
    const em = normEm_(userEmail);
    if (!em) return { exito: false, error: tLang('Sin sesión', 'Not signed in') };
    const rows = await sbFetch_('perfiles?user_email=eq.' + encodeURIComponent(em) + '&select=*', 'GET');
    if (!rows || !rows.length) return { exito: false, error: tLang('Perfil no encontrado', 'Profile not found') };
    const p = rows[0];
    const prefs = p.preferencias || {};
    prefs.privacidad = priv;
    await sbFetch_('perfiles?user_email=eq.' + encodeURIComponent(em), 'PATCH', { preferencias: prefs, updated_at: new Date().toISOString() });
    return { exito: true };
  } catch (e) {
    return { exito: false, error: e.toString() };
  }
},
async obtenerRegistrosDeAmigo(emailAmigo, categoria) {
  try {
    const em = normEm_(emailAmigo);
    if (!em) return { exito: false, error: tLang('Email inválido', 'Invalid email') };
    const pRows = await sbFetch_('perfiles?user_email=eq.' + encodeURIComponent(em) + '&select=*', 'GET');
    if (!pRows || !pRows.length) return { exito: false, error: tLang('Amigo no encontrado', 'Friend not found') };
    const p = pRows[0];
    const priv = p.preferencias?.privacidad || {};
    if (priv.ocultarRegistros) {
      const fName = p.nickname || tLang('Este amigo', 'This friend');
      return { exito: false, privado: true, error: tLang(fName + ' ha configurado sus registros como privados.', fName + ' has set their records to private.') };
    }
    const catFiltro = (categoria && categoria !== 'todas' && categoria !== 'todas_watchlists') ? '&categoria=eq.' + encodeURIComponent(categoria) : '';
    const rows = await sbFetch_('registros?user_email=eq.' + encodeURIComponent(em) + catFiltro + '&select=*&order=created_at.asc', 'GET') || [];
    const lista = rows.map(r => ({
      id: String(r.id || ''),
      categoria: String(r.categoria || ''),
      subcategoria: String(r.subcategoria || ''),
      titulo: String(r.titulo || ''),
      subtitulo: String(r.subtitulo || ''),
      creador: String(r.creador || ''),
      anio: String(r.anio || ''),
      fechaInicio: fmtFecha_(r.fecha_inicio),
      fechaFin: fmtFecha_(r.fecha_fin),
      calificacion: priv.ocultarCalificaciones ? 0 : (Number(r.calificacion) || 0),
      comentario: priv.ocultarComentarios ? '' : String(r.comentario || ''),
      poster: String(r.poster || ''),
      horas: String(r.horas || ''),
      esRewatch: !!r.es_rewatch
    }));
    return { exito: true, registros: lista, amigoNombre: p.nickname || em.split('@')[0], avatar: p.avatar };
  } catch (e) {
    return { exito: false, error: e.toString() };
  }
},
async obtenerActividadAmigos(userEmail) {
  try {
    const email = normEm_(userEmail);
    if (!email) return { exito: false, actividad: {} };
    const myP = await SERVER_API.obtenerPerfilUsuario(email);
    const amigosEmails = myP.preferencias?.amigos || [];
    const mapa = {};
    const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
    const cleanTit = t => String(t || '').replace(/\s*\(\d{4}\)$/, '').trim();

    await Promise.all(amigosEmails.map(async aEmail => {
      try {
        const pRows = await sbFetch_('perfiles?user_email=eq.' + encodeURIComponent(aEmail) + '&select=*', 'GET').catch(() => []);
        if (!pRows || !pRows.length) return;
        const p = pRows[0];
        const priv = p.preferencias?.privacidad || {};
        const nick = p.nickname || p.user_email.split('@')[0];
        const avatar = p.avatar || '🦊';
        const tasks = [];
        if (!priv.ocultarRegistros) {
          tasks.push(sbFetch_('registros?user_email=eq.' + encodeURIComponent(aEmail) + '&select=id,titulo,subtitulo,creador,anio,categoria,subcategoria,calificacion,comentario,horas,poster,fecha_inicio,fecha_fin,created_at', 'GET').then(regs => {
            (regs || []).forEach(r => {
              const k1 = norm(r.titulo);
              const k2 = norm(cleanTit(r.titulo));
              const k3 = r.subtitulo ? norm(cleanTit(r.subtitulo)) : null;
              const itemData = {
                amigo: nick,
                amigoEmail: aEmail,
                amigoAvatar: avatar,
                amigoUserId: p.preferencias?.userId || aEmail,
                tipo: 'visto',
                cat: r.categoria,
                sub: r.subcategoria,
                titulo: r.titulo,
                subtitulo: r.subtitulo || '',
                creador: r.creador || '',
                anio: r.anio || '',
                poster: r.poster || '',
                calificacion: (!priv.ocultarCalificaciones && Number(r.calificacion) > 0) ? Number(r.calificacion) : null,
                comentario: (!priv.ocultarComentarios && r.comentario) ? r.comentario : '',
                horas: r.horas || '',
                fechaInicio: sanitizarFechaFrontend(r.fecha_inicio || r.fechaInicio),
                fechaFin: sanitizarFechaFrontend(r.fecha_fin || r.fechaFin),
                createdAt: r.created_at || '',
                recordId: r.id
              };
              [k1, k2, k3].filter(Boolean).forEach(k => {
                if (!mapa[k]) mapa[k] = [];
                if (!mapa[k].some(x => x.recordId && itemData.recordId && x.recordId === itemData.recordId)) {
                  mapa[k].push(itemData);
                }
              });
            });
          }).catch(() => {}));
        }
        if (!priv.ocultarWatchlist) {
          tasks.push(sbFetch_('watchlists?user_email=eq.' + encodeURIComponent(aEmail) + '&select=id,titulo,categoria,subcategoria,creador,anio,poster', 'GET').then(wls => {
            (wls || []).forEach(w => {
              const k1 = norm(w.titulo);
              const k2 = norm(cleanTit(w.titulo));
              const itemWlData = {
                amigo: nick,
                amigoEmail: aEmail,
                amigoAvatar: avatar,
                amigoUserId: p.preferencias?.userId || aEmail,
                tipo: 'pendiente',
                cat: w.categoria,
                sub: w.subcategoria,
                titulo: w.titulo,
                creador: w.creador || '',
                anio: w.anio || '',
                poster: w.poster || '',
                watchlistId: w.id
              };
              [k1, k2].filter(Boolean).forEach(k => {
                if (!mapa[k]) mapa[k] = [];
                if (!mapa[k].some(x => x.amigoEmail === aEmail && x.tipo === 'pendiente')) {
                  mapa[k].push(itemWlData);
                }
              });
            });
          }).catch(() => {}));
        }
        await Promise.all(tasks);
      } catch (err) {}
    }));
    return { exito: true, actividad: mapa };
  } catch (e) {
    return { exito: false, actividad: {} };
  }
},
async obtenerFeedAmigos(userEmail, limite = 100) {
  try {
    const email = normEm_(userEmail);
    if (!email) return { exito: false, feed: [] };
    const myP = await SERVER_API.obtenerPerfilUsuario(email);
    let prefs = myP.preferencias || {};
    if (typeof prefs === 'string') {
      try { prefs = JSON.parse(prefs); } catch(e) { prefs = {}; }
    }
    const amigosEmails = prefs.amigos || [];
    if (!amigosEmails.length) return { exito: true, feed: [] };

    const pRowsList = await Promise.all(
      amigosEmails.map(aEmail => sbFetch_('perfiles?user_email=eq.' + encodeURIComponent(normEm_(aEmail)) + '&select=*', 'GET').catch(() => []))
    );

    const amigosMap = {};
    const misRegIdsSet = new Set((typeof estado !== 'undefined' && Array.isArray(estado.registros) ? estado.registros : []).map(r => String(r.id)));
    const likesRecSync = (typeof perfilUsuario !== 'undefined' && perfilUsuario?.preferencias?.likes_recibidos)
      ? Object.assign({}, perfilUsuario.preferencias.likes_recibidos)
      : {};
    let huboCambioLikesRec = false;
    pRowsList.forEach((rows, idx) => {
      const aEmail = amigosEmails[idx];
      const aEmailNorm = normEm_(aEmail);
      if (rows && rows.length > 0) {
        amigosMap[aEmail] = rows[0];
        let aPrefs = rows[0].preferencias || {};
        if (typeof aPrefs === 'string') {
          try { aPrefs = JSON.parse(aPrefs); } catch (e) { aPrefs = {}; }
        }
        if (misRegIdsSet.size > 0 && Array.isArray(aPrefs.likes_dados)) {
          const dados = new Set(aPrefs.likes_dados.map(String));
          misRegIdsSet.forEach(regId => {
            const cur = Array.isArray(likesRecSync[regId]) ? likesRecSync[regId].map(e => String(e).toLowerCase()) : [];
            if (dados.has(regId) && !cur.includes(aEmailNorm)) {
              cur.push(aEmailNorm);
              likesRecSync[regId] = cur;
              huboCambioLikesRec = true;
            } else if (!dados.has(regId) && cur.includes(aEmailNorm)) {
              const next = cur.filter(e => e !== aEmailNorm);
              if (next.length) likesRecSync[regId] = next;
              else delete likesRecSync[regId];
              huboCambioLikesRec = true;
            }
          });
        }
      }
    });
    if (huboCambioLikesRec && typeof perfilUsuario !== 'undefined' && perfilUsuario) {
      if (!perfilUsuario.preferencias) perfilUsuario.preferencias = {};
      perfilUsuario.preferencias.likes_recibidos = likesRecSync;
      if (typeof guardarPerfilLocal === 'function') guardarPerfilLocal();
    }

    const feedPromises = amigosEmails.map(async aEmail => {
      const p = amigosMap[aEmail];
      if (!p) return [];
      let pPrefs = p.preferencias || {};
      if (typeof pPrefs === 'string') {
        try { pPrefs = JSON.parse(pPrefs); } catch(e) { pPrefs = {}; }
      }
      const priv = pPrefs.privacidad || {};
      if (priv.ocultarRegistros) return [];

      const cleanEmail = normEm_(aEmail);
      // Consultar registros generales y registros de Música para que no queden tapados
      const [dataGeneral, dataMusica] = await Promise.all([
        sbFetch_('registros?user_email=eq.' + encodeURIComponent(cleanEmail) + '&select=*&order=created_at.desc&limit=40', 'GET').catch(() => []) || [],
        sbFetch_('registros?user_email=eq.' + encodeURIComponent(cleanEmail) + '&categoria=eq.Musica&select=*&order=created_at.desc&limit=25', 'GET').catch(() => []) || []
      ]);

      const seenRegIds = new Set();
      const combinedData = [];
      [...(dataGeneral || []), ...(dataMusica || [])].forEach(r => {
        if (r && r.id && !seenRegIds.has(r.id)) {
          seenRegIds.add(r.id);
          combinedData.push(r);
        }
      });

      const itemsAmigo = combinedData.map(r => ({
        id: r.id,
        userEmail: aEmail,
        amigoNickname: p.nickname || aEmail.split('@')[0],
        amigoAvatar: p.avatar || '🦊',
        amigoUserId: pPrefs.userId || aEmail,
        titulo: r.titulo,
        subtitulo: r.subtitulo || '',
        creador: r.creador || '',
        anio: r.anio || '',
        categoria: r.categoria,
        subcategoria: r.subcategoria,
        poster: r.poster || '',
        calificacion: priv.ocultarCalificaciones ? 0 : (Number(r.calificacion) || 0),
        comentario: priv.ocultarComentarios ? '' : (r.comentario || ''),
        horas: r.horas || '',
        esRewatch: !!r.es_rewatch,
        fechaInicio: sanitizarFechaFrontend(r.fecha_inicio || r.fechaInicio),
        fechaFin: sanitizarFechaFrontend(r.fecha_fin || r.fechaFin),
        createdAt: r.created_at || '',
        likes: (pPrefs.likes_recibidos && pPrefs.likes_recibidos[r.id]) ? pPrefs.likes_recibidos[r.id] : []
      }));

      // Las canciones escuchadas no deben figurar en los últimos añadidos del feed de amigos
      return itemsAmigo;
    });

    const allResults = await Promise.all(feedPromises);
    const feed = allResults.flat();
    const getFeedSortTs_ = (x) => {
      const fFin = x.fechaFin;
      const fIni = x.fechaInicio;
      const enProg = fFin && typeof esEnProgresoTexto === 'function' && esEnProgresoTexto(fFin);
      const tFin = (fFin && fFin !== 'Sin fecha' && !enProg) ? timestampDeFecha(fFin) : 0;
      const tIni = (fIni && fIni !== 'Sin fecha') ? timestampDeFecha(fIni) : 0;
      const tReg = tFin || tIni || 0;
      const tCre = x.createdAt ? new Date(x.createdAt).getTime() : 0;
      if (tReg > 0 && tCre > 0) {
        const dReg = new Date(tReg);
        const dCre = new Date(tCre);
        if (dReg.getFullYear() === dCre.getFullYear() && dReg.getMonth() === dCre.getMonth() && dReg.getDate() === dCre.getDate()) {
          return tCre;
        }
      }
      return tReg || tCre || 0;
    };
    feed.sort((a, b) => getFeedSortTs_(b) - getFeedSortTs_(a));

    const liveData = (typeof SERVER_API.extraerActividadEnVivoDePerfiles_ === 'function')
      ? SERVER_API.extraerActividadEnVivoDePerfiles_(amigosEmails, amigosMap)
      : { music: [], recentMusic: [], games: [], recentSongs: [] };

    return { exito: true, feed: feed.slice(0, Math.max(limite || 30, 80)), live: liveData, recentSongs: liveData.recentSongs || [] };
  } catch (e) {
    return { exito: false, error: e.toString(), feed: [], live: { music: [], recentMusic: [], games: [], recentSongs: [] }, recentSongs: [] };
  }
},
extraerActividadEnVivoDePerfiles_(amigosEmails, amigosMap) {
  const liveMusic = [];
  const recentMusic = [];
  const liveGames = [];
  const recentSongs = [];
  if (!Array.isArray(amigosEmails) || !amigosMap) return { music: liveMusic, recentMusic: recentMusic, games: liveGames, recentSongs: recentSongs };

  amigosEmails.forEach(aEmail => {
    const p = amigosMap[aEmail];
    if (!p) return;
    let pPrefs = p.preferencias || {};
    if (typeof pPrefs === 'string') {
      try { pPrefs = JSON.parse(pPrefs); } catch(e) { pPrefs = {}; }
    }
    const priv = pPrefs.privacidad || {};
    if (priv.ocultarRegistros) return;

    const nick = p.nickname || p.nombre || p.display_name || p.username || (aEmail ? aEmail.split('@')[0] : 'Amigo');
    const avatar = p.avatar || p.avatar_url || p.foto_perfil || '🦊';
    const userId = pPrefs.userId || p.user_id || p.id || aEmail;

    const act = pPrefs.actividad || {};
    const cuentas = pPrefs.cuentas_vinculadas || pPrefs.cuentasVinculadas || {};

    // 1. MÚSICA EN VIVO & HISTORIAL DE CANCIONES (Spotify / Last.fm)
    let spNow = act.spotifyNowPlaying || cuentas.spotify?.nowPlaying || pPrefs.spotify?.nowPlaying;
    if (typeof spNow === 'string' && spNow) {
      try { spNow = JSON.parse(spNow); } catch(e) { spNow = null; }
    }
    const spTitle = spNow ? (spNow.name || spNow.track || spNow.title || spNow.titleName || '') : '';
    const spArtist = spNow ? (spNow.artist || (Array.isArray(spNow.artists) ? spNow.artists.join(', ') : '') || '') : '';
    const spAlbum = spNow ? (spNow.album || '') : '';
    const spImage = spNow ? (spNow.image || spNow.albumArt || spNow.cover || '') : '';
    const spUrl = spNow ? (spNow.url || spNow.trackUrl || '') : '';
    const spUpAt = Number(spNow?.updatedAt || spNow?.timestamp) || 0;

    let agregadoLive = false;

    if (spNow && spNow.isPlaying && (spTitle || spNow.trackId)) {
      const diff = Date.now() - spUpAt;
      const fresca = (!spUpAt || diff <= 35 * 60 * 1000);
      if (fresca) {
        const itemLiveMusic = {
          userEmail: aEmail,
          amigoEmail: aEmail,
          amigoNickname: nick,
          amigoAvatar: avatar,
          amigoUserId: userId,
          isPlaying: true,
          isLive: true,
          title: spTitle,
          track: spTitle,
          artist: spArtist,
          album: spAlbum,
          image: spImage,
          url: spUrl,
          source: 'spotify',
          updatedAt: spUpAt || Date.now()
        };
        liveMusic.push(itemLiveMusic);
        agregadoLive = true;
        recentSongs.push({
          ...itemLiveMusic,
          playedAt: spUpAt || Date.now(),
          isNowPlaying: true
        });
      }
    }

    // Historial de canciones de Spotify: si no está en vivo pero tiene una canción previa escuchada
    if (!agregadoLive && spTitle) {
      recentMusic.push({
        userEmail: aEmail,
        amigoEmail: aEmail,
        amigoNickname: nick,
        amigoAvatar: avatar,
        amigoUserId: userId,
        isPlaying: false,
        isLive: false,
        title: spTitle,
        track: spTitle,
        artist: spArtist,
        album: spAlbum,
        image: spImage,
        url: spUrl,
        source: 'spotify',
        updatedAt: spUpAt || 0
      });
    }

    // Extraer lista completa de canciones escuchadas de Spotify (recentTracks)
    let spStats = cuentas.spotify?.stats || pPrefs.spotify?.stats;
    if (typeof spStats === 'string' && spStats) {
      try { spStats = JSON.parse(spStats); } catch(e) { spStats = null; }
    }
    if (spStats && Array.isArray(spStats.recentTracks)) {
      spStats.recentTracks.forEach(tr => {
        const tTitle = tr ? (tr.name || tr.title || tr.track || '') : '';
        if (!tTitle) return;
        const tArtist = tr.artist || (Array.isArray(tr.artists) ? tr.artists.map(x => (typeof x === 'string' ? x : (x.name || ''))).filter(Boolean).join(', ') : '') || '';
        recentSongs.push({
          userEmail: aEmail,
          amigoEmail: aEmail,
          amigoNickname: nick,
          amigoAvatar: avatar,
          amigoUserId: userId,
          title: tTitle,
          track: tTitle,
          artist: tArtist,
          album: tr.album || '',
          albumUrl: tr.album_url || tr.albumUrl || (tr.album?.external_urls?.spotify || ''),
          albumId: tr.album_id || tr.albumId || (tr.album?.id || ''),
          trackId: tr.id || (tr.url && tr.url.includes('/track/') ? tr.url.split('/track/')[1].split('?')[0] : ''),
          image: tr.image || tr.albumArt || tr.cover || '',
          url: tr.url || tr.trackUrl || `https://open.spotify.com/search/${encodeURIComponent((tTitle + ' ' + tArtist).trim())}`,
          playedAt: tr.played_at || tr.playedAt || '',
          source: 'spotify',
          isNowPlaying: false
        });
      });
    } else if (!agregadoLive && spTitle) {
      recentSongs.push({
        userEmail: aEmail,
        amigoEmail: aEmail,
        amigoNickname: nick,
        amigoAvatar: avatar,
        amigoUserId: userId,
        title: spTitle,
        track: spTitle,
        artist: spArtist,
        album: spAlbum,
        image: spImage,
        url: spUrl,
        playedAt: spUpAt || '',
        source: 'spotify',
        isNowPlaying: false
      });
    }

    // Last.fm: soporte para reproducción actual y scrobbles recientes
    const lfm = cuentas.lastfm || pPrefs.lastfm;
    let lfmStats = lfm?.stats;
    if (typeof lfmStats === 'string' && lfmStats) {
      try { lfmStats = JSON.parse(lfmStats); } catch(e) {}
    }
    const rec = lfmStats?.recentTracks?.[0];
    if (rec) {
      const lfmTrack = rec.name || rec.title || '';
      const isLfmNow = !!(rec.isNowPlaying || rec['@attr']?.nowplaying === 'true');
      if (lfmTrack) {
        if (isLfmNow && !agregadoLive) {
          const itemLfmLive = {
            userEmail: aEmail,
            amigoEmail: aEmail,
            amigoNickname: nick,
            amigoAvatar: avatar,
            amigoUserId: userId,
            isPlaying: true,
            isLive: true,
            title: lfmTrack,
            track: lfmTrack,
            artist: rec.artist || '',
            album: rec.album || '',
            image: rec.image || '',
            url: rec.url || '',
            source: 'lastfm',
            updatedAt: Date.now()
          };
          liveMusic.push(itemLfmLive);
          recentSongs.push({
            ...itemLfmLive,
            playedAt: Date.now(),
            isNowPlaying: true
          });
        } else if (!agregadoLive && !spTitle) {
          recentMusic.push({
            userEmail: aEmail,
            amigoEmail: aEmail,
            amigoNickname: nick,
            amigoAvatar: avatar,
            amigoUserId: userId,
            isPlaying: false,
            isLive: false,
            title: lfmTrack,
            track: lfmTrack,
            artist: rec.artist || '',
            album: rec.album || '',
            image: rec.image || '',
            url: rec.url || '',
            source: 'lastfm',
            updatedAt: Date.now()
          });
        }
      }
    }

    // Extraer lista completa de scrobbles escuchados de Last.fm (recentTracks)
    if (lfmStats && Array.isArray(lfmStats.recentTracks)) {
      lfmStats.recentTracks.forEach(tr => {
        const tTitle = tr ? (tr.name || tr.title || '') : '';
        if (!tTitle) return;
        recentSongs.push({
          userEmail: aEmail,
          amigoEmail: aEmail,
          amigoNickname: nick,
          amigoAvatar: avatar,
          amigoUserId: userId,
          title: tTitle,
          track: tTitle,
          artist: tr.artist || '',
          album: tr.album || '',
          image: tr.image || '',
          url: tr.url || `https://www.last.fm/search?q=${encodeURIComponent((tTitle + ' ' + (tr.artist || '')).trim())}`,
          playedAt: tr.date || tr.playedAt || '',
          isNowPlaying: !!tr.isNowPlaying,
          source: 'lastfm'
        });
      });
    }

    // 2. VIDEOJUEGOS EN VIVO (Steam & PlayStation)
    let steamNow = act.steamNowPlaying || cuentas.steam?.nowPlaying || pPrefs.steam?.nowPlaying;
    if (typeof steamNow === 'string' && steamNow) {
      try { steamNow = JSON.parse(steamNow); } catch(e) { steamNow = null; }
    }
    let psnNow = act.playstationNowPlaying || cuentas.playstation?.nowPlaying || pPrefs.playstation?.nowPlaying;
    if (typeof psnNow === 'string' && psnNow) {
      try { psnNow = JSON.parse(psnNow); } catch(e) { psnNow = null; }
    }

    const lastPlat = act.lastActiveGamePlatform || cuentas.lastActiveGamePlatform || pPrefs.lastActiveGamePlatform || '';

    const steamTitle = steamNow ? String(steamNow.titleName || steamNow.name || steamNow.gameTitle || '').trim() : '';
    const psnTitle = psnNow ? String(psnNow.titleName || psnNow.name || psnNow.gameTitle || '').trim() : '';

    const steamActive = !!(steamNow && steamNow.isPlaying && steamTitle);
    const psnActive = !!(psnNow && psnNow.isPlaying && psnTitle);

    const steamUp = steamActive ? (Number(steamNow.updatedAt || steamNow.timestamp) || 0) : 0;
    const psnUp = psnActive ? (Number(psnNow.updatedAt || psnNow.timestamp) || 0) : 0;

    const maxAgeGames = 3.5 * 60 * 60 * 1000;
    const steamFresh = steamActive && (!steamUp || (Date.now() - steamUp <= maxAgeGames));
    const psnFresh = psnActive && (!psnUp || (Date.now() - psnUp <= maxAgeGames));

    if (steamFresh && psnFresh) {
      const preferSteam = (lastPlat === 'steam' || steamUp >= psnUp);
      const chosen = preferSteam ? steamNow : psnNow;
      const isSt = preferSteam;
      const gTitle = isSt ? steamTitle : psnTitle;
      liveGames.push({
        userEmail: aEmail,
        amigoEmail: aEmail,
        amigoNickname: nick,
        amigoAvatar: avatar,
        amigoUserId: userId,
        isPlaying: true,
        isLive: true,
        title: gTitle,
        gameTitle: gTitle,
        platform: isSt ? 'Steam' : (chosen.platform || 'PS5'),
        source: isSt ? 'steam' : 'playstation',
        appid: chosen.appid || chosen.appId || '',
        image: chosen.image || chosen.gameIcon || '',
        url: chosen.gameUrl || chosen.url || '',
        updatedAt: (isSt ? steamUp : psnUp) || Date.now()
      });
    } else if (steamFresh) {
      liveGames.push({
        userEmail: aEmail,
        amigoEmail: aEmail,
        amigoNickname: nick,
        amigoAvatar: avatar,
        amigoUserId: userId,
        isPlaying: true,
        isLive: true,
        title: steamTitle,
        gameTitle: steamTitle,
        platform: 'Steam',
        source: 'steam',
        appid: steamNow.appid || steamNow.appId || '',
        image: steamNow.image || steamNow.gameIcon || '',
        url: steamNow.gameUrl || steamNow.url || '',
        updatedAt: steamUp || Date.now()
      });
    } else if (psnFresh) {
      liveGames.push({
        userEmail: aEmail,
        amigoEmail: aEmail,
        amigoNickname: nick,
        amigoAvatar: avatar,
        amigoUserId: userId,
        isPlaying: true,
        isLive: true,
        title: psnTitle,
        gameTitle: psnTitle,
        platform: psnNow.platform || 'PS5',
        source: 'playstation',
        image: psnNow.image || psnNow.gameIcon || '',
        url: psnNow.gameUrl || psnNow.url || '',
        updatedAt: psnUp || Date.now()
      });
    }
  });

  liveMusic.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  recentMusic.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  liveGames.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  recentSongs.sort((a, b) => {
    const tA = a.playedAt ? (typeof a.playedAt === 'number' ? a.playedAt : new Date(a.playedAt).getTime()) : 0;
    const tB = b.playedAt ? (typeof b.playedAt === 'number' ? b.playedAt : new Date(b.playedAt).getTime()) : 0;
    return (tB || 0) - (tA || 0);
  });
  return { music: liveMusic, recentMusic: recentMusic, games: liveGames, recentSongs: recentSongs };
},
async obtenerActividadEnVivoAmigos(userEmail) {
  try {
    const email = normEm_(userEmail);
    if (!email) return { exito: false, live: { music: [], recentMusic: [], games: [] } };
    const myP = await SERVER_API.obtenerPerfilUsuario(email);
    let prefs = myP.preferencias || {};
    if (typeof prefs === 'string') {
      try { prefs = JSON.parse(prefs); } catch(e) { prefs = {}; }
    }
    const amigosEmails = prefs.amigos || [];
    if (!amigosEmails.length) return { exito: true, live: { music: [], recentMusic: [], games: [] } };

    const pRowsList = await Promise.all(
      amigosEmails.map(aEmail => sbFetch_('perfiles?user_email=eq.' + encodeURIComponent(normEm_(aEmail)) + '&select=*', 'GET').catch(() => []))
    );

    const amigosMap = {};
    pRowsList.forEach((rows, idx) => {
      const aEmail = amigosEmails[idx];
      if (rows && rows.length > 0) {
        amigosMap[aEmail] = rows[0];
      }
    });

    const liveData = (typeof SERVER_API.extraerActividadEnVivoDePerfiles_ === 'function')
      ? SERVER_API.extraerActividadEnVivoDePerfiles_(amigosEmails, amigosMap)
      : { music: [], recentMusic: [], games: [] };
    return { exito: true, live: liveData };
  } catch (e) {
    return { exito: false, error: e.toString(), live: { music: [], recentMusic: [], games: [] } };
  }
},
async guardarCalendariosEstrenosUsuario(userEmail, calendarios) {
  try {
    const email = normEm_(userEmail);
    if (!email) return { exito: false };
    const rows = await sbFetch_('perfiles?user_email=eq.' + encodeURIComponent(email) + '&select=preferencias', 'GET').catch(() => []);
    let prefs = rows?.[0]?.preferencias || {};
    if (typeof prefs === 'string') { try { prefs = JSON.parse(prefs); } catch { prefs = {}; } }
    prefs.calendariosEstrenos = Array.isArray(calendarios) ? calendarios : [];
    await sbFetch_('perfiles?user_email=eq.' + encodeURIComponent(email), 'PATCH', { preferencias: prefs, updated_at: new Date().toISOString() });
    return { exito: true };
  } catch (e) {
    return { exito: false, error: e.toString() };
  }
},
async obtenerCalendariosEstrenosPropiosYCompartidos(userEmail) {
  try {
    const email = normEm_(userEmail);
    if (!email) return { exito: false, propios: [], compartidos: [], invitaciones: [] };
    const myRows = await sbFetch_('perfiles?user_email=eq.' + encodeURIComponent(email) + '&select=preferencias,nickname', 'GET').catch(() => []);
    let myPrefs = myRows?.[0]?.preferencias || {};
    if (typeof myPrefs === 'string') { try { myPrefs = JSON.parse(myPrefs); } catch { myPrefs = {}; } }
    const propios = Array.isArray(myPrefs.calendariosEstrenos) ? myPrefs.calendariosEstrenos : [];
    const nombreCalendarioPersonal = typeof myPrefs.nombreCalendarioPersonal === 'string' ? myPrefs.nombreCalendarioPersonal : '';
    const amigosEmails = Array.isArray(myPrefs.amigos) ? myPrefs.amigos.map(normEm_).filter(Boolean) : [];
    const compartidos = [];
    const invitaciones = [];
    if (amigosEmails.length) {
      const friendRowsList = await Promise.all(
        amigosEmails.map(aEm => sbFetch_('perfiles?user_email=eq.' + encodeURIComponent(aEm) + '&select=user_email,nickname,avatar,preferencias', 'GET').catch(() => []))
      );
      friendRowsList.forEach((rows, idx) => {
        const p = rows?.[0];
        if (!p) return;
        let fPrefs = p.preferencias || {};
        if (typeof fPrefs === 'string') { try { fPrefs = JSON.parse(fPrefs); } catch { fPrefs = {}; } }
        const fCals = Array.isArray(fPrefs.calendariosEstrenos) ? fPrefs.calendariosEstrenos : [];
        const ownerEmail = normEm_(p.user_email || amigosEmails[idx]);
        const ownerNombre = p.nickname || ownerEmail.split('@')[0];
        const ownerAvatar = p.avatar || '';
        fCals.forEach(c => {
          const sharedList = Array.isArray(c.compartidoCon) ? c.compartidoCon.map(normEm_) : [];
          const pendingList = Array.isArray(c.invitacionesPendientes) ? c.invitacionesPendientes.map(normEm_) : [];
          if (sharedList.includes(email)) {
            compartidos.push({
              ...c,
              propietarioEmail: ownerEmail,
              propietarioNombre: ownerNombre,
              propietarioAvatar: ownerAvatar,
              esCompartido: true
            });
          } else if (pendingList.includes(email)) {
            invitaciones.push({
              ...c,
              propietarioEmail: ownerEmail,
              propietarioNombre: ownerNombre,
              propietarioAvatar: ownerAvatar,
              esInvitacion: true
            });
          }
        });
      });
    }
    return { exito: true, propios, compartidos, invitaciones, nombreCalendarioPersonal };
  } catch (e) {
    return { exito: false, propios: [], compartidos: [], invitaciones: [], error: e.toString() };
  }
},
async responderInvitacionCalendario(ownerEmail, calId, aceptar, userEmail) {
  try {
    const owner = normEm_(ownerEmail);
    const me = normEm_(userEmail);
    if (!owner || !me || !calId) return { exito: false, error: 'Missing data' };
    const rows = await sbFetch_('perfiles?user_email=eq.' + encodeURIComponent(owner) + '&select=preferencias', 'GET').catch(() => []);
    let prefs = rows?.[0]?.preferencias || {};
    if (typeof prefs === 'string') { try { prefs = JSON.parse(prefs); } catch { prefs = {}; } }
    const cals = Array.isArray(prefs.calendariosEstrenos) ? prefs.calendariosEstrenos : [];
    const target = cals.find(c => String(c.id) === String(calId));
    if (!target) return { exito: false, error: 'Calendar not found' };
    target.invitacionesPendientes = (Array.isArray(target.invitacionesPendientes) ? target.invitacionesPendientes : [])
      .map(normEm_)
      .filter(e => e && e !== me);
    if (!Array.isArray(target.compartidoCon)) target.compartidoCon = [];
    if (aceptar) {
      const normShared = target.compartidoCon.map(normEm_);
      if (!normShared.includes(me)) target.compartidoCon.push(me);
    } else {
      target.compartidoCon = target.compartidoCon.map(normEm_).filter(e => e && e !== me);
    }
    target.updatedAt = new Date().toISOString();
    prefs.calendariosEstrenos = cals;
    await sbFetch_('perfiles?user_email=eq.' + encodeURIComponent(owner), 'PATCH', { preferencias: prefs, updated_at: new Date().toISOString() });
    return { exito: true, calendar: target };
  } catch (e) {
    return { exito: false, error: e.toString() };
  }
},
async guardarNombreCalendarioPersonal(userEmail, nombre) {
  try {
    const email = normEm_(userEmail);
    if (!email) return { exito: false };
    const rows = await sbFetch_('perfiles?user_email=eq.' + encodeURIComponent(email) + '&select=preferencias', 'GET').catch(() => []);
    let prefs = rows?.[0]?.preferencias || {};
    if (typeof prefs === 'string') { try { prefs = JSON.parse(prefs); } catch { prefs = {}; } }
    prefs.nombreCalendarioPersonal = String(nombre || '').trim();
    await sbFetch_('perfiles?user_email=eq.' + encodeURIComponent(email), 'PATCH', { preferencias: prefs, updated_at: new Date().toISOString() });
    return { exito: true };
  } catch (e) {
    return { exito: false, error: e.toString() };
  }
},
async actualizarCalendarioCompartido(ownerEmail, calId, action, itemPayload) {
  try {
    const owner = normEm_(ownerEmail);
    if (!owner || !calId) return { exito: false };
    const rows = await sbFetch_('perfiles?user_email=eq.' + encodeURIComponent(owner) + '&select=preferencias', 'GET').catch(() => []);
    let prefs = rows?.[0]?.preferencias || {};
    if (typeof prefs === 'string') { try { prefs = JSON.parse(prefs); } catch { prefs = {}; } }
    const cals = Array.isArray(prefs.calendariosEstrenos) ? prefs.calendariosEstrenos : [];
    const target = cals.find(c => String(c.id) === String(calId));
    if (!target) return { exito: false, error: 'Calendar not found' };
    if (!Array.isArray(target.items)) target.items = [];
    if (action === 'add' && itemPayload) {
      target.items.push(itemPayload);
    } else if (action === 'remove' && itemPayload?.id) {
      target.items = target.items.filter(it => String(it.id) !== String(itemPayload.id));
    } else if (action === 'update' && itemPayload?.id) {
      const idx = target.items.findIndex(it => String(it.id) === String(itemPayload.id));
      if (idx >= 0) target.items[idx] = { ...target.items[idx], ...itemPayload };
    }
    target.updatedAt = new Date().toISOString();
    prefs.calendariosEstrenos = cals;
    await sbFetch_('perfiles?user_email=eq.' + encodeURIComponent(owner), 'PATCH', { preferencias: prefs, updated_at: new Date().toISOString() });
    return { exito: true, calendar: target };
  } catch (e) {
    return { exito: false, error: e.toString() };
  }
}
}; window.SERVER_API = SERVER_API; const makeRunner_ = (onSuccess = null, onFailure = null) => new Proxy({}, { get(_, prop) { if (prop === 'withSuccessHandler') return fn => makeRunner_(fn, onFailure); if (prop === 'withFailureHandler') return fn => makeRunner_(onSuccess, fn); return (...args) => {
Promise.resolve().then(() => {
  const op = String(prop);
  if (window.MediaryOffline && !window.MediaryOffline.isOnline()) {
    const queued = window.MediaryOffline.queueIfOffline(op, args);
    if (queued) return queued;
  }
  return Promise.resolve(SERVER_API[prop](...args)).then(res => {
    if (res && res.exito === false && window.MediaryOffline && window.MediaryOffline.isNetworkError(res.error)) {
      window.MediaryOffline.setOnlineState(false, false);
      const queued = window.MediaryOffline.queueIfOffline(op, args);
      if (queued) return queued;
    }
    return res;
  });
}).then(res => { if (onSuccess) onSuccess(res); }).catch(err => {
  const op = String(prop);
  if (window.MediaryOffline && window.MediaryOffline.isNetworkError(err)) {
    window.MediaryOffline.setOnlineState(false, false);
    const queued = window.MediaryOffline.queueIfOffline(op, args);
    if (queued) { if (onSuccess) onSuccess(queued); return; }
  }
  console.error(`Error en ${op}:`, err);
  if (onFailure) onFailure(err);
}); }; }
}); window.google = { script: { run: makeRunner_() } }; }
// === RECORTADOR INTERACTIVO 1:1 DE AVATAR (PAN, ZOOM, ROTACIÓN Y ENCUADRE) ===
