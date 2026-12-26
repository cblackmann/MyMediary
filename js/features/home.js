/* Mediary — js/features/home.js */
const cerrarModalPerfil = () => {}; function parsearFechaAObjeto(str) { if (!str || str === 'Sin fecha') return null; const s = String(str).trim(); const m = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])); const ts = timestampDeFecha(s); return ts > 0 ? new Date(ts) : null; }
function normalizarNombreParaDesglose(cat, sub) {
  const c = cat || '', s = sub || '';
  if (c === 'Peliculas') { if (s.toLowerCase().includes('cortometraje')) return tLang('cortometraje', 'short film'); return tLang('película', 'movie'); }
  if (c === 'Documentales') { if (s.toLowerCase().includes('docuserie') || s.toLowerCase().includes('serie')) return tLang('docuserie', 'docuseries'); return tLang('documental', 'documentary'); }
  if (c === 'Series') { if (s.toLowerCase().includes('completa')) return tLang('serie completa', 'full series'); return tLang('temporada', 'season'); }
  if (c === 'Musica') { if (s.toLowerCase().includes('disco')) return tLang('disco', 'album'); if (s.toLowerCase().includes('concierto')) return tLang('concierto', 'concert'); return tLang('artista', 'artist'); }
  if (c === 'Juegos') return tLang('videojuego', 'game');
  if (c === 'Lecturas') { if (s.toLowerCase().includes('cómic') || s.toLowerCase().includes('comic')) return tLang('cómic', 'comic'); if (s.toLowerCase().includes('manga')) return 'manga'; return tLang('libro', 'book'); }
  return tLang('registro', 'entry');
}
function formatearDesgloseItems(items) {
  if (!items || !items.length) return tLang('0 registros', '0 entries');
  const conteo = {};
  items.forEach(it => { const nom = normalizarNombreParaDesglose(it.categoria, it.subcategoria); conteo[nom] = (conteo[nom] || 0) + 1; });
  const partes = Object.entries(conteo).map(([nom, cant]) => `${cant} ${nom}`);
  return `${items.length} ${tLang('registros', 'entries')} (${partes.join(', ')})`;
}
function extraerHorasRegistro(r) {
  if (!r) return 0;
  if (r.horas) {
    const h = parseFloat(String(r.horas).replace('hrs', '').replace(',', '.').trim());
    if (!isNaN(h) && h > 0) return h;
  }
  try {
    const key = `mediary_dur_${r.id || (r.categoria + '_' + r.titulo)}`;
    const cached = localStorage.getItem(key);
    if (cached) {
      const h = parseFloat(cached);
      if (!isNaN(h) && h > 0) return h;
    }
  } catch (e) {}
  return 0;
}
let _resolviendoHorasVistas = false;
async function resolverHorasVistasFaltantes(regs) {
  if (_resolviendoHorasVistas || !regs || !regs.length) return;
  const faltantes = regs.filter(r => (r.categoria === 'Peliculas' || r.categoria === 'Documentales' || r.categoria === 'Series') && extraerHorasRegistro(r) === 0);
  if (!faltantes.length) return;
  _resolviendoHorasVistas = true;
  let cambio = false;
  for (const r of faltantes.slice(0, 5)) {
    try {
      const dur = await resolverDuracionObraApi_(r.categoria, r.subcategoria, r.titulo, r.creador, r.anio);
      if (dur && dur > 0) {
        r.horas = `${dur} hrs`;
        cambio = true;
        try {
          localStorage.setItem(`mediary_dur_${r.id || (r.categoria + '_' + r.titulo)}`, String(dur));
        } catch(e) {}
        if (r.id && estado.userEmail) {
          google.script.run.actualizarRegistro(r.id, { horas: `${dur} hrs` }, estado.userEmail);
        }
      }
    } catch(err) {
      console.warn('Error resolviendo duracion para:', r.titulo, err);
    }
  }
  _resolviendoHorasVistas = false;
  if (cambio) {
    calcularYMostrarEstadisticasPerfil();
  }
}
async function resolverDuracionObraApi_(cat, sub, titulo, creador, anio) {
  try {
    const titLimpio = (titulo || '').replace(/\s*\[S\d+\].*$/, '').trim();
    const subLow = String(sub || '').toLowerCase();
    if (cat === 'Peliculas' || (cat === 'Documentales' && !subLow.includes('serie') && !subLow.includes('docuserie'))) {
      const q = encodeURIComponent(titLimpio);
      const m = (await getJson_(`https://api.themoviedb.org/3/search/movie?api_key=${TMDB_K}&query=${q}&language=es-ES`))?.results?.[0];
      if (m?.id) {
        const det = await getJson_(`https://api.themoviedb.org/3/movie/${m.id}?api_key=${TMDB_K}&language=es-ES`);
        if (det?.runtime) return parseFloat((det.runtime / 60).toFixed(1));
      }
    } else if (cat === 'Series' || (cat === 'Documentales' && (subLow.includes('serie') || subLow.includes('docuserie')))) {
      const q = encodeURIComponent(titLimpio);
      const matchS = (titulo || '').match(/\[S(\d+)\]/i);
      const seasonNum = matchS ? parseInt(matchS[1], 10) : 1;
      const sh = (await getJson_(`https://api.tvmaze.com/singlesearch/shows?q=${q}&embed=episodes`));
      if (sh?._embedded?.episodes?.length) {
        const eps = sh._embedded.episodes.filter(e => e.season === seasonNum);
        if (eps.length) {
          const totMin = eps.reduce((acc, e) => acc + (e.runtime || sh.averageRuntime || sh.runtime || 45), 0);
          return parseFloat((totMin / 60).toFixed(1));
        }
      }
      const tmdbTv = (await getJson_(`https://api.themoviedb.org/3/search/tv?api_key=${TMDB_K}&query=${q}&language=es-ES`))?.results?.[0];
      if (tmdbTv?.id) {
        const sDet = await getJson_(`https://api.themoviedb.org/3/tv/${tmdbTv.id}/season/${seasonNum}?api_key=${TMDB_K}&language=es-ES`).catch(() => null);
        if (sDet?.episodes?.length) {
          const avg = tmdbTv.episode_run_time?.[0] || 45;
          const totMin = sDet.episodes.reduce((acc, ep) => acc + (ep.runtime || avg), 0);
          return parseFloat((totMin / 60).toFixed(1));
        }
      }
    }
  } catch(e) {}
  return 0;
}

// --- SISTEMA DE RACHAS (STREAKS) MULTI-CATEGORÍA Y PERFIL ---
function extraerDayIndicesDeRegistro(r) {
  const indices = new Set();
  if (!r) return indices;
  const fI = sanitizarFechaFrontend(r.fechaInicio);
  const fF = sanitizarFechaFrontend(r.fechaFin);
  const enProg = esEnProgresoTexto(fF);
  if (enProg && (!fI || fI === 'Sin fecha')) return indices;

  const dI = parsearFechaAObjeto(fI);
  const dF = (!enProg && fF && fF !== 'Sin fecha') ? parsearFechaAObjeto(fF) : null;

  if (dI && dF && dF >= dI) {
    const dMidI = new Date(dI.getFullYear(), dI.getMonth(), dI.getDate());
    const dMidF = new Date(dF.getFullYear(), dF.getMonth(), dF.getDate());
    const diffDays = Math.round((dMidF.getTime() - dMidI.getTime()) / 86400000);
    if (diffDays <= 31) {
      const cur = new Date(dMidI);
      while (cur <= dMidF) {
        indices.add(Math.round(cur.getTime() / 86400000));
        cur.setDate(cur.getDate() + 1);
      }
    } else {
      indices.add(Math.round(dMidF.getTime() / 86400000));
    }
  } else if (dF) {
    const dMidF = new Date(dF.getFullYear(), dF.getMonth(), dF.getDate());
    indices.add(Math.round(dMidF.getTime() / 86400000));
  } else if (dI) {
    const dMidI = new Date(dI.getFullYear(), dI.getMonth(), dI.getDate());
    indices.add(Math.round(dMidI.getTime() / 86400000));
  }
  return indices;
}

function obtenerTextoAccionSubcategoria(cat, sub) {
  const l = userPrefs.lang || 'es';
  const subNorm = (sub || '').toLowerCase().trim();

  if (l === 'en') {
    if (subNorm.includes('disco')) return 'listening to albums';
    if (subNorm.includes('concierto')) return 'watching concerts';
    if (subNorm.includes('película') || subNorm.includes('pelicula')) return 'watching movies';
    if (subNorm.includes('documental')) return 'watching documentaries';
    if (subNorm.includes('temporada')) return 'watching series seasons';
    if (subNorm.includes('serie') && subNorm.includes('complet')) return 'completing series';
    if (subNorm.includes('docuserie') || (subNorm.includes('serie') && subNorm.includes('doc'))) return 'watching docuseries';
    if (subNorm.includes('videojuego') || cat === 'Juegos') return 'playing video games';
    if (subNorm.includes('libro')) return 'reading books';
    if (subNorm.includes('cómic') || subNorm.includes('comic')) return 'reading comics';
    if (subNorm.includes('manga')) return 'reading manga';
    return `logging ${sub.toLowerCase()}`;
  }

  // Español
  if (subNorm.includes('disco')) return 'escuchando discos';
  if (subNorm.includes('concierto')) return 'viendo conciertos';
  if (subNorm.includes('película') || subNorm.includes('pelicula')) return 'viendo películas';
  if (subNorm.includes('documental')) return 'viendo documentales';
  if (subNorm.includes('temporada')) return 'viendo temporadas de series';
  if (subNorm.includes('serie') && subNorm.includes('complet')) return 'completando series';
  if (subNorm.includes('docuserie') || (subNorm.includes('serie') && subNorm.includes('doc'))) return 'viendo docuseries';
  if (subNorm.includes('videojuego') || cat === 'Juegos') return 'jugando videojuegos';
  if (subNorm.includes('libro')) return 'leyendo libros';
  if (subNorm.includes('cómic') || subNorm.includes('comic')) return 'leyendo cómics';
  if (subNorm.includes('manga')) return 'leyendo mangas';
  return `registrando ${sub.toLowerCase()}`;
}

// ==========================================
// SISTEMA DE RACHAS: Películas, Discos y Lecturas
// (Series y Juegos NO se cuentan para rachas)
// ==========================================
function esCategoriaValidaParaRachas(cat) {
  if (!cat) return false;
  const c = String(cat).toLowerCase().trim();
  return c === 'peliculas' || c === 'musica' || c === 'lecturas';
}

function fechaStrToDayIndex(str) {
  if (!str || typeof str !== 'string') return null;
  if (str.includes('/')) {
    const parts = str.split('/').map(Number);
    if (parts.length >= 3 && !isNaN(parts[0]) && !isNaN(parts[1]) && !isNaN(parts[2])) {
      const dt = new Date(parts[2], parts[1] - 1, parts[0]);
      return Math.round(dt.getTime() / 86400000);
    }
  }
  const parts = str.split('-').map(Number);
  if (parts.length < 3 || isNaN(parts[0]) || isNaN(parts[1]) || isNaN(parts[2])) return null;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  return Math.round(dt.getTime() / 86400000);
}

function obtenerListaDiasLectura() {
  const setDias = new Set();
  const claveActual = 'mediary_dias_lectura_' + (estado.userEmail || 'default');

  // 1. Clave actual de usuario
  try {
    const raw = localStorage.getItem(claveActual);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) arr.forEach(d => { if (d) setDias.add(d); });
    }
  } catch (e) {}

  // 2. Clave default siempre (por si se marcaron días offline o antes de iniciar sesión)
  try {
    const raw = localStorage.getItem('mediary_dias_lectura_default');
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) arr.forEach(d => { if (d) setDias.add(d); });
    }
  } catch (e) {}

  // 3. Clave base sin sufijo
  try {
    const raw = localStorage.getItem('mediary_dias_lectura');
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) arr.forEach(d => { if (d) setDias.add(d); });
    }
  } catch (e) {}

  // 4. Escaneo exhaustivo de todas las claves en localStorage que comiencen con mediary_dias_lectura
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('mediary_dias_lectura')) {
        try {
          const arr = JSON.parse(localStorage.getItem(k));
          if (Array.isArray(arr)) arr.forEach(d => { if (d) setDias.add(d); });
        } catch(e) {}
      }
    }
  } catch (e) {}

  // 5. Perfil de usuario en memoria
  if (Array.isArray(perfilUsuario?.diasLectura)) {
    perfilUsuario.diasLectura.forEach(d => { if (d) setDias.add(d); });
  }
  if (Array.isArray(perfilUsuario?.preferencias?.rachas?.diasLectura)) {
    perfilUsuario.preferencias.rachas.diasLectura.forEach(d => { if (d) setDias.add(d); });
  }

  // 6. Perfiles guardados en localStorage
  ['Mediary_perfil_v1', 'MyMediary_perfil_v1'].forEach(k => {
    try {
      const raw = localStorage.getItem(k);
      if (raw) {
        const obj = JSON.parse(raw);
        if (Array.isArray(obj?.diasLectura)) obj.diasLectura.forEach(d => { if (d) setDias.add(d); });
        if (Array.isArray(obj?.preferencias?.rachas?.diasLectura)) obj.preferencias.rachas.diasLectura.forEach(d => { if (d) setDias.add(d); });
      }
    } catch(e) {}
  });

  const combinado = Array.from(setDias).filter(Boolean).sort();
  if (perfilUsuario) perfilUsuario.diasLectura = combinado;

  // Persistir en ambas claves para que nunca se desvinculen
  try {
    localStorage.setItem(claveActual, JSON.stringify(combinado));
    if (claveActual !== 'mediary_dias_lectura_default') {
      localStorage.setItem('mediary_dias_lectura_default', JSON.stringify(combinado));
    }
  } catch (e) {}

  return combinado;
}

function haLeidoHoy() {
  const hoyStr = (typeof obtenerFechaHoyStr === 'function') ? obtenerFechaHoyStr() : '';
  const lista = (typeof obtenerListaDiasLectura === 'function') ? obtenerListaDiasLectura() : [];
  if (lista.includes(hoyStr)) return true;
  if (!hoyStr) return false;
  const hoyIdx = fechaStrToDayIndex(hoyStr);
  if (hoyIdx === null) return false;
  return lista.some(f => fechaStrToDayIndex(f) === hoyIdx);
}

function obtenerDayIndicesDeLecturaDiaria() {
  const set = new Set();
  const lista = (typeof obtenerListaDiasLectura === 'function') ? obtenerListaDiasLectura() : [];
  lista.forEach(fStr => {
    const idx = fechaStrToDayIndex(fStr);
    if (idx !== null) set.add(idx);
  });
  return set;
}

const LISTA_TIEMPOS_LECTURA = [
  '10 minutos',
  '15 minutos',
  '20 minutos',
  '30 minutos',
  '45 minutos',
  '1 hora',
  '1 hora y 30 minutos',
  '2 horas'
];

let tiempoLecturaSeleccionadoActual = '30 minutos';

function normalizarTiempoLectura(t) {
  if (!t) return '30 minutos';
  const str = String(t).trim();
  if (str === '10m' || str === '10 min' || str.startsWith('10 min')) return '10 minutos';
  if (str === '15m' || str === '15 min' || str.startsWith('15 min')) return '15 minutos';
  if (str === '20m' || str === '20 min' || str.startsWith('20 min')) return '20 minutos';
  if (str === '30m' || str === '30 min' || str.startsWith('30 min')) return '30 minutos';
  if (str === '45m' || str === '45 min' || str.startsWith('45 min')) return '45 minutos';
  if (str === '1h' || str === '1 hora' || str === '1 hour' || (str.startsWith('1 h') && !str.includes('30'))) return '1 hora';
  if (str === '1h 30m' || str === '1 hora 30 minutos' || (str.includes('1') && str.includes('30'))) return '1 hora y 30 minutos';
  if (str === '2h' || str === '2 horas' || str === '2 hours' || (str.startsWith('2') && (str.includes('h') || str.includes('hora')))) return '2 horas';
  if (str === '3h' || str === '3 horas' || str === '3 hours' || str.startsWith('3')) return '3 horas';
  if (str === '4h' || str === '4 horas' || str === '4 hours' || str.startsWith('4')) return '4 horas';
  return str;
}

function formatTiempoPill(txt) {
  if (!txt) return '';
  if (typeof formatearDuracionHm === 'function') {
    const fmt = formatearDuracionHm(txt);
    if (fmt) return fmt;
  }
  return String(txt)
    .replace(' minutos', 'm')
    .replace(' minuto', 'm')
    .replace(' minutes', 'm')
    .replace(' minute', 'm')
    .replace(' y ', ' ')
    .replace(' and ', ' ')
    .replace(' horas', 'h')
    .replace(' hora', 'h')
    .replace(' hours', 'h')
    .replace(' hour', 'h');
}

function obtenerMapaTiemposLectura() {
  const mapa = {};
  const incorporar = obj => {
    if (obj && typeof obj === 'object') {
      Object.keys(obj).forEach(f => {
        const val = obj[f];
        if (typeof val === 'string') {
          if (!mapa[f]) {
            mapa[f] = { texto: val, ts: Date.now() };
          }
        } else if (val && typeof val === 'object' && val.texto) {
          if (!mapa[f] || (val.ts && (!mapa[f].ts || val.ts > mapa[f].ts))) {
            mapa[f] = val;
          }
        }
      });
    }
  };

  const claveActual = 'mediary_tiempos_lectura_' + (estado.userEmail || 'default');
  try {
    const raw = localStorage.getItem(claveActual);
    if (raw) incorporar(JSON.parse(raw));
  } catch (e) {}

  try {
    const raw = localStorage.getItem('mediary_tiempos_lectura_default');
    if (raw) incorporar(JSON.parse(raw));
  } catch (e) {}

  try {
    const raw = localStorage.getItem('mediary_tiempos_lectura');
    if (raw) incorporar(JSON.parse(raw));
  } catch (e) {}

  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('mediary_tiempos_lectura')) {
        try { incorporar(JSON.parse(localStorage.getItem(k))); } catch(e) {}
      }
    }
  } catch (e) {}

  if (perfilUsuario?.tiemposLectura) incorporar(perfilUsuario.tiemposLectura);
  if (perfilUsuario?.preferencias?.rachas?.tiemposLectura) incorporar(perfilUsuario.preferencias.rachas.tiemposLectura);

  ['Mediary_perfil_v1', 'MyMediary_perfil_v1'].forEach(k => {
    try {
      const raw = localStorage.getItem(k);
      if (raw) {
        const obj = JSON.parse(raw);
        if (obj?.tiemposLectura) incorporar(obj.tiemposLectura);
        if (obj?.preferencias?.rachas?.tiemposLectura) incorporar(obj.preferencias.rachas.tiemposLectura);
      }
    } catch(e) {}
  });

  if (perfilUsuario) perfilUsuario.tiemposLectura = mapa;

  try {
    localStorage.setItem(claveActual, JSON.stringify(mapa));
    if (claveActual !== 'mediary_tiempos_lectura_default') {
      localStorage.setItem('mediary_tiempos_lectura_default', JSON.stringify(mapa));
    }
  } catch(e) {}

  return mapa;
}

function guardarTiempoLecturaFecha(fechaStr, tiempoTexto, lecturaInfo = undefined) {
  const mapa = obtenerMapaTiemposLectura();
  if (tiempoTexto) {
    const prevObra = (mapa[fechaStr] && typeof mapa[fechaStr] === 'object') ? mapa[fechaStr].obra : undefined;
    const entry = { texto: tiempoTexto, ts: Date.now() };
    if (lecturaInfo !== undefined) {
      if (lecturaInfo) entry.obra = lecturaInfo;
    } else if (prevObra) {
      entry.obra = prevObra;
    }
    mapa[fechaStr] = entry;
  } else {
    delete mapa[fechaStr];
  }

  const uEmail = (typeof estado !== 'undefined' && estado?.userEmail) ? estado.userEmail : 'default';
  const clave = 'mediary_tiempos_lectura_' + uEmail;
  try {
    localStorage.setItem(clave, JSON.stringify(mapa));
    localStorage.setItem('mediary_tiempos_lectura_default', JSON.stringify(mapa));
    localStorage.setItem('mediary_tiempos_lectura', JSON.stringify(mapa));
    if (!tiempoTexto) {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('mediary_tiempos_lectura')) {
          try {
            const m = JSON.parse(localStorage.getItem(k));
            if (m && typeof m === 'object' && m[fechaStr]) {
              delete m[fechaStr];
              localStorage.setItem(k, JSON.stringify(m));
            }
          } catch(e) {}
        }
      }
    }
  } catch (e) {}

  if (perfilUsuario) {
    perfilUsuario.tiemposLectura = mapa;
    if (!perfilUsuario.preferencias) perfilUsuario.preferencias = {};
    if (!perfilUsuario.preferencias.rachas) perfilUsuario.preferencias.rachas = {};
    perfilUsuario.preferencias.rachas.tiemposLectura = mapa;
    guardarPerfilLocal();
    if (typeof SERVER_API !== 'undefined' && SERVER_API?.guardarPerfilUsuario && estado?.userEmail) {
      SERVER_API.guardarPerfilUsuario(perfilUsuario, estado.userEmail);
    }
    if (typeof google !== 'undefined' && google.script?.run?.guardarPerfilUsuario && estado?.userEmail) {
      google.script.run.guardarPerfilUsuario(perfilUsuario, estado.userEmail);
    }
  }

  if (typeof sincronizarPreferenciasYAppsHaciaNube === 'function') {
    sincronizarPreferenciasYAppsHaciaNube(true);
  }
}

function obtenerTiempoAcumuladoHoyMinutos() {
  const hoyStr = (typeof obtenerFechaHoyStr === 'function') ? obtenerFechaHoyStr() : `${String(new Date().getDate()).padStart(2, '0')}/${String(new Date().getMonth() + 1).padStart(2, '0')}/${new Date().getFullYear()}`;
  const mapa = (typeof obtenerMapaTiemposLectura === 'function') ? obtenerMapaTiemposLectura() : {};
  let infoHoy = mapa[hoyStr];
  if (!infoHoy && hoyStr) {
    const hoyIdx = (typeof fechaStrToDayIndex === 'function') ? fechaStrToDayIndex(hoyStr) : null;
    if (hoyIdx !== null) {
      for (const k of Object.keys(mapa)) {
        if (fechaStrToDayIndex(k) === hoyIdx) {
          infoHoy = mapa[k];
          break;
        }
      }
    }
  }
  const val = (typeof infoHoy === 'string') ? infoHoy : (infoHoy?.texto || '');
  return parsearTiempoLecturaAMinutos(val);
}

function formatearMinutosCompactoLectura(totalMin) {
  const mins = Math.max(0, Math.round(Number(totalMin) || 0));
  if (mins <= 0) return '';
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h${m}m` : `${h}h`;
}

const COLORES_TIEMPO_LECTURA = [
  '#38bdf8', // 10m
  '#22d3ee', // 15m
  '#2dd4bf', // 20m
  '#10b981', // 30m
  '#84cc16', // 45m
  '#eab308', // 1h
  '#f59e0b', // 1h30
  '#f97316'  // 2h
];

const MINUTOS_TIEMPOS_LECTURA = [10, 15, 20, 30, 45, 60, 90, 120];

let _arrastreLineaTiempoActivo = false;
let _cronometroSegundosDetenido = 0;
let _ultimoTiempoAgregadoMinutos = 0;

function actualizarTiempoPorPosicionX(clientX, wrapEl) {
  const wrap = wrapEl || document.getElementById('reading-time-track-wrap');
  if (!wrap) return;
  const rect = wrap.getBoundingClientRect();
  if (!rect.width) return;
  const rel = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  const idx = Math.round(rel * (LISTA_TIEMPOS_LECTURA.length - 1));
  const target = LISTA_TIEMPOS_LECTURA[idx] || '30 minutos';
  if (target !== tiempoLecturaSeleccionadoActual) {
    seleccionarTiempoLectura(target);
  }
}

function conectarArrastreLineaTiempoLectura() {
  const wrap = document.getElementById('reading-time-track-wrap');
  if (!wrap || wrap.dataset.dragBound === '1') return;
  wrap.dataset.dragBound = '1';

  wrap.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    _arrastreLineaTiempoActivo = true;
    try { wrap.setPointerCapture(e.pointerId); } catch (_) {}
    actualizarTiempoPorPosicionX(e.clientX, wrap);
  });

  wrap.addEventListener('pointermove', (e) => {
    if (!_arrastreLineaTiempoActivo) return;
    e.stopPropagation();
    actualizarTiempoPorPosicionX(e.clientX, wrap);
  });

  const endDrag = (e) => {
    if (!_arrastreLineaTiempoActivo) return;
    _arrastreLineaTiempoActivo = false;
    try { wrap.releasePointerCapture(e.pointerId); } catch (_) {}
  };
  wrap.addEventListener('pointerup', endDrag);
  wrap.addEventListener('pointercancel', endDrag);

  wrap.addEventListener('touchstart', (e) => { e.stopPropagation(); }, { passive: true });
  wrap.addEventListener('touchmove', (e) => {
    e.stopPropagation();
    if (e.touches && e.touches[0]) {
      actualizarTiempoPorPosicionX(e.touches[0].clientX, wrap);
    }
  }, { passive: true });
}

function abrirModalTiempoLectura() {
  try {
    const timerActivo = !!obtenerInicioCronometroLectura();
    if (timerActivo || _cronometroSegundosDetenido > 0) {
      tiempoLecturaSeleccionadoActual = null;
    } else {
      tiempoLecturaSeleccionadoActual = '30 minutos';
    }

    const trackWrap = document.getElementById('reading-time-track-wrap');
    const labelsWrap = document.getElementById('reading-time-line-labels');
    const shortLabelTiempo = (t) => {
      if (t === '1 hora') return '1h';
      if (t === '1 hora y 30 minutos') return '1h30';
      if (t === '2 horas') return '2h';
      return t.replace(' minutos', 'm').replace(' minuto', 'm');
    };
    if (trackWrap) {
      const nodesHtml = LISTA_TIEMPOS_LECTURA.map((t, idx) =>
        `<div class="size-line-node" data-tiempo="${t}" data-idx="${idx}"></div>`
      ).join('');
      trackWrap.innerHTML = `<div class="size-line-track-bg"></div><div class="size-line-track-fill" id="reading-time-line-fill"></div>${nodesHtml}`;
      conectarArrastreLineaTiempoLectura();
    }
    if (labelsWrap) {
      labelsWrap.innerHTML = LISTA_TIEMPOS_LECTURA.map(t =>
        `<button type="button" class="size-line-lbl-btn" data-tiempo="${t}" onclick="seleccionarTiempoLectura('${t}')"><span>${shortLabelTiempo(t)}</span></button>`
      ).join('');
    }

    actualizarLineaTiempoLecturaUI(tiempoLecturaSeleccionadoActual);
    if (timerActivo) {
      actualizarBotonCronometroLecturaUI();
      iniciarIntervaloCronometroLectura();
    } else if (_cronometroSegundosDetenido > 0) {
      actualizarDisplayCronometroLectura(_cronometroSegundosDetenido, false);
      actualizarProgresoLineaCronometro(_cronometroSegundosDetenido);
      actualizarBotonCronometroLecturaUI();
    } else {
      actualizarDisplayTiempoLectura(tiempoLecturaSeleccionadoActual);
      actualizarBotonCronometroLecturaUI();
    }

    const btnUnmark = document.getElementById('btn-desmarcar-lectura');
    if (btnUnmark) {
      btnUnmark.style.display = 'inline-flex';
    }

    const modal = document.getElementById('modal-tiempo-lectura');
    if (modal) {
      modal.style.display = 'flex';
      modal.style.opacity = '1';
      modal.style.visibility = 'visible';
      modal.style.pointerEvents = 'auto';
      const box = modal.querySelector('.modal-box');
      if (box) {
        box.style.transform = '';
        box.style.transition = '';
        box.style.opacity = '1';
        box.classList.remove('swiping-down');
      }
    }
  } catch (err) {
    console.error('Error al abrir modal de tiempo de lectura:', err);
  }
}
window.abrirModalTiempoLectura = abrirModalTiempoLectura;

function actualizarProgresoLineaCronometro(elapsedSec) {
  const modalBox = document.querySelector('#modal-tiempo-lectura .reading-time-modal-box');
  const fillEl = document.getElementById('reading-time-line-fill');
  const elapsedMin = Math.max(0, Number(elapsedSec || 0) / 60);
  const steps = MINUTOS_TIEMPOS_LECTURA;
  const maxIdx = steps.length - 1;

  let pct = 0;
  let reachedIdx = -1;
  if (elapsedMin >= steps[0]) {
    if (elapsedMin >= steps[maxIdx]) {
      pct = 100;
      reachedIdx = maxIdx;
    } else {
      for (let i = 0; i < maxIdx; i++) {
        if (elapsedMin >= steps[i] && elapsedMin <= steps[i + 1]) {
          const frac = (elapsedMin - steps[i]) / (steps[i + 1] - steps[i]);
          pct = ((i + frac) / maxIdx) * 100;
          reachedIdx = i;
          break;
        }
      }
    }
  }

  const colorActual = reachedIdx >= 0 ? (COLORES_TIEMPO_LECTURA[reachedIdx] || '#10b981') : '#38bdf8';
  if (modalBox) modalBox.style.setProperty('--rt-color', colorActual);
  if (fillEl) fillEl.style.setProperty('--rt-pct', `${pct.toFixed(2)}%`);

  document.querySelectorAll('#reading-time-track-wrap .size-line-node').forEach(node => {
    const nIdx = Number(node.dataset.idx);
    node.style.setProperty('--node-color', COLORES_TIEMPO_LECTURA[nIdx] || '#10b981');
    node.classList.remove('active');
    node.classList.toggle('reached', nIdx <= reachedIdx);
  });
  document.querySelectorAll('#reading-time-line-labels .size-line-lbl-btn').forEach(lbl => {
    lbl.classList.remove('active');
  });
}

function actualizarLineaTiempoLecturaUI(tiempo) {
  const modalBox = document.querySelector('#modal-tiempo-lectura .reading-time-modal-box');
  const fillEl = document.getElementById('reading-time-line-fill');

  if (!tiempo) {
    if (modalBox) modalBox.style.setProperty('--rt-color', '#38bdf8');
    if (fillEl) fillEl.style.setProperty('--rt-pct', '0%');
    document.querySelectorAll('#reading-time-track-wrap .size-line-node').forEach(node => {
      const nIdx = Number(node.dataset.idx);
      node.style.setProperty('--node-color', COLORES_TIEMPO_LECTURA[nIdx] || '#38bdf8');
      node.classList.remove('active', 'reached');
    });
    document.querySelectorAll('#reading-time-line-labels .size-line-lbl-btn').forEach(lbl => {
      lbl.classList.remove('active');
    });
    return;
  }

  const idx = Math.max(0, LISTA_TIEMPOS_LECTURA.indexOf(tiempo));
  const colorActual = COLORES_TIEMPO_LECTURA[idx] || '#10b981';
  if (modalBox) {
    modalBox.style.setProperty('--rt-color', colorActual);
  }
  if (fillEl) {
    const pct = LISTA_TIEMPOS_LECTURA.length > 1 ? (idx / (LISTA_TIEMPOS_LECTURA.length - 1)) * 100 : 0;
    fillEl.style.setProperty('--rt-pct', `${pct}%`);
  }
  document.querySelectorAll('#reading-time-track-wrap .size-line-node').forEach(node => {
    const nIdx = Number(node.dataset.idx);
    node.style.setProperty('--node-color', COLORES_TIEMPO_LECTURA[nIdx] || colorActual);
    node.classList.toggle('active', nIdx === idx);
    node.classList.toggle('reached', nIdx <= idx);
  });
  document.querySelectorAll('#reading-time-line-labels .size-line-lbl-btn').forEach(lbl => {
    lbl.classList.toggle('active', lbl.dataset.tiempo === tiempo);
  });
}

function clickEnLineaTiempoLectura(e) {
  actualizarTiempoPorPosicionX(e.clientX, e.currentTarget);
}
window.clickEnLineaTiempoLectura = clickEnLineaTiempoLectura;

function parsearTiempoLecturaAMinutos(tiempo) {
  const s = String(tiempo || '').toLowerCase().trim();
  if (!s) return 0;
  let total = 0;
  const hMatch = s.match(/(\d+)\s*(h|hora|horas|hour|hours)/);
  if (hMatch) total += parseInt(hMatch[1], 10) * 60;
  const mMatch = s.match(/(\d+)\s*(m|min|minuto|minutos|minute|minutes)/);
  if (mMatch) total += parseInt(mMatch[1], 10);
  if (total === 0) {
    const numOnly = s.match(/^(\d+)$/);
    if (numOnly) total = parseInt(numOnly[1], 10);
  }
  return total;
}
window.parsearTiempoLecturaAMinutos = parsearTiempoLecturaAMinutos;

function formatearMinutosLecturaTotal(totalMin) {
  if (typeof formatearDuracionMinutosHm === 'function') {
    return formatearDuracionMinutosHm(totalMin);
  }
  const mins = Math.max(0, Math.round(Number(totalMin) || 0));
  if (mins <= 0) return '';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h${String(m).padStart(2, '0')}m`;
}
window.formatearMinutosLecturaTotal = formatearMinutosLecturaTotal;

function obtenerMapaTiempoPorObra() {
  let mapa = {};
  const uEmail = (typeof estado !== 'undefined' && estado?.userEmail) ? estado.userEmail : 'default';
  const clave = 'mediary_lectura_tiempo_por_obra_' + uEmail;
  const incorporar = (src) => {
    if (!src || typeof src !== 'object') return;
    Object.keys(src).forEach(id => {
      const item = src[id];
      if (!item || typeof item !== 'object') return;
      const idStr = String(id);
      const prev = mapa[idStr] || { totalMinutos: 0, sesionesPorDia: {} };
      const mergedSesiones = Object.assign({}, prev.sesionesPorDia || {});
      if (item.sesionesPorDia && typeof item.sesionesPorDia === 'object') {
        Object.keys(item.sesionesPorDia).forEach(fecha => {
          const v = Number(item.sesionesPorDia[fecha]) || 0;
          if (v > (Number(mergedSesiones[fecha]) || 0)) {
            mergedSesiones[fecha] = v;
          }
        });
      }
      const sumaSesiones = Object.values(mergedSesiones).reduce((acc, v) => acc + (Number(v) || 0), 0);
      mapa[idStr] = {
        sesionesPorDia: mergedSesiones,
        totalMinutos: Math.max(Number(prev.totalMinutos) || 0, Number(item.totalMinutos) || 0, sumaSesiones)
      };
    });
  };
  try {
    const raw = localStorage.getItem(clave);
    if (raw) incorporar(JSON.parse(raw));
  } catch (e) {}
  if (typeof perfilUsuario !== 'undefined' && perfilUsuario?.preferencias?.rachas?.tiempoPorObra) {
    incorporar(perfilUsuario.preferencias.rachas.tiempoPorObra);
  }
  // Reconciliar con tiemposLectura diarios que tengan obra.id asociada (recupera sesiones perdidas)
  try {
    if (typeof obtenerMapaTiemposLectura === 'function') {
      const tDiarios = obtenerMapaTiemposLectura();
      if (tDiarios && typeof tDiarios === 'object') {
        Object.keys(tDiarios).forEach(fecha => {
          const entry = tDiarios[fecha];
          if (!entry || typeof entry !== 'object') return;
          const obraId = entry.obra && entry.obra.id ? String(entry.obra.id) : '';
          if (!obraId) return;
          const mins = parsearTiempoLecturaAMinutos(entry.texto || entry.tiempo || '');
          if (mins <= 0) return;
          const prev = mapa[obraId] || { totalMinutos: 0, sesionesPorDia: {} };
          if (!prev.sesionesPorDia) prev.sesionesPorDia = {};
          if (mins > (Number(prev.sesionesPorDia[fecha]) || 0)) {
            prev.sesionesPorDia[fecha] = mins;
          }
          const sumaSesiones = Object.values(prev.sesionesPorDia).reduce((acc, v) => acc + (Number(v) || 0), 0);
          prev.totalMinutos = Math.max(Number(prev.totalMinutos) || 0, sumaSesiones);
          mapa[obraId] = prev;
        });
      }
    }
  } catch (e) {}
  return mapa;
}

function guardarMapaTiempoPorObra(mapa) {
  const uEmail = (typeof estado !== 'undefined' && estado?.userEmail) ? estado.userEmail : 'default';
  const clave = 'mediary_lectura_tiempo_por_obra_' + uEmail;
  try {
    localStorage.setItem(clave, JSON.stringify(mapa));
  } catch (e) {}
  if (typeof perfilUsuario !== 'undefined' && perfilUsuario) {
    if (!perfilUsuario.preferencias) perfilUsuario.preferencias = {};
    if (!perfilUsuario.preferencias.rachas) perfilUsuario.preferencias.rachas = {};
    perfilUsuario.preferencias.rachas.tiempoPorObra = mapa;
    if (typeof guardarPerfilLocal === 'function') guardarPerfilLocal();
    if (typeof SERVER_API !== 'undefined' && SERVER_API?.guardarPerfilUsuario && estado?.userEmail) {
      SERVER_API.guardarPerfilUsuario(perfilUsuario, estado.userEmail);
    }
    if (typeof google !== 'undefined' && google.script?.run?.guardarPerfilUsuario && estado?.userEmail) {
      google.script.run.guardarPerfilUsuario(perfilUsuario, estado.userEmail);
    }
  }
}

function registrarTiempoLecturaParaObra(regId, tiempoTextoOMin, fechaStr = null, sumar = true) {
  if (!regId) return 0;
  const hoyStr = fechaStr || ((typeof obtenerFechaHoyStr === 'function') ? obtenerFechaHoyStr() : `${String(new Date().getDate()).padStart(2, '0')}/${String(new Date().getMonth() + 1).padStart(2, '0')}/${new Date().getFullYear()}`);
  const mins = (typeof tiempoTextoOMin === 'number')
    ? Math.round(tiempoTextoOMin)
    : parsearTiempoLecturaAMinutos(tiempoTextoOMin);
  if (mins <= 0) return obtenerTiempoAcumuladoObra(regId);

  const mapa = obtenerMapaTiempoPorObra();
  const idStr = String(regId);

  if (!mapa[idStr]) mapa[idStr] = { totalMinutos: 0, sesionesPorDia: {} };
  if (!mapa[idStr].sesionesPorDia) mapa[idStr].sesionesPorDia = {};
  const prevDia = Number(mapa[idStr].sesionesPorDia[hoyStr]) || 0;
  mapa[idStr].sesionesPorDia[hoyStr] = sumar ? (prevDia + mins) : mins;
  mapa[idStr].totalMinutos = Object.values(mapa[idStr].sesionesPorDia).reduce((a, b) => a + (Number(b) || 0), 0);

  guardarMapaTiempoPorObra(mapa);
  return mapa[idStr].totalMinutos;
}
window.registrarTiempoLecturaParaObra = registrarTiempoLecturaParaObra;

function obtenerTiempoAcumuladoObra(regId) {
  if (!regId) return 0;
  const mapa = obtenerMapaTiempoPorObra();
  const item = mapa[String(regId)];
  return item ? (Number(item.totalMinutos) || 0) : 0;
}
window.obtenerTiempoAcumuladoObra = obtenerTiempoAcumuladoObra;

function establecerTiempoAcumuladoObra(regId, nuevoTotalMin) {
  if (!regId) return 0;
  const mins = Math.max(0, Math.round(Number(nuevoTotalMin) || 0));
  const hoyStr = (typeof obtenerFechaHoyStr === 'function') ? obtenerFechaHoyStr() : `${String(new Date().getDate()).padStart(2, '0')}/${String(new Date().getMonth() + 1).padStart(2, '0')}/${new Date().getFullYear()}`;
  const mapa = obtenerMapaTiempoPorObra();
  const idStr = String(regId);

  if (mins <= 0) {
    mapa[idStr] = { totalMinutos: 0, sesionesPorDia: {} };
  } else {
    const prevSesiones = (mapa[idStr] && mapa[idStr].sesionesPorDia) ? Object.assign({}, mapa[idStr].sesionesPorDia) : {};
    let sumOtros = 0;
    Object.keys(prevSesiones).forEach(k => {
      if (k !== hoyStr) sumOtros += (Number(prevSesiones[k]) || 0);
    });
    if (mins >= sumOtros) {
      const diff = mins - sumOtros;
      if (diff > 0) prevSesiones[hoyStr] = diff;
      else delete prevSesiones[hoyStr];
      mapa[idStr] = { totalMinutos: mins, sesionesPorDia: prevSesiones };
    } else {
      mapa[idStr] = { totalMinutos: mins, sesionesPorDia: { [hoyStr]: mins } };
    }
  }

  guardarMapaTiempoPorObra(mapa);
  return mapa[idStr].totalMinutos;
}
window.establecerTiempoAcumuladoObra = establecerTiempoAcumuladoObra;

function seleccionarTiempoLectura(tiempo) {
  _cronometroSegundosDetenido = 0;
  if (typeof obtenerInicioCronometroLectura === 'function' && obtenerInicioCronometroLectura()) {
    limpiarCronometroLectura();
  }
  tiempoLecturaSeleccionadoActual = tiempo;
  actualizarLineaTiempoLecturaUI(tiempo);
  actualizarDisplayTiempoLectura(tiempo);
}
window.seleccionarTiempoLectura = seleccionarTiempoLectura;

function formatearTiempoLecturaIdioma_(tiempo) {
  const isEn = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en');
  if (!isEn || !tiempo) return tiempo;
  return String(tiempo)
    .replace(/minutos/g, 'minutes')
    .replace(/minuto/g, 'minute')
    .replace(/horas/g, 'hours')
    .replace(/hora/g, 'hour')
    .replace(/ y /g, ' and ');
}

function actualizarDisplayTiempoLectura(tiempo) {
  const isEn = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en');
  const tiempoDisp = formatearTiempoLecturaIdioma_(tiempo);
  const disp = document.getElementById('reading-time-val-display');
  if (disp) disp.textContent = `+ ${tiempoDisp}`;

  const sub = document.getElementById('reading-time-sub-display');
  if (sub) {
    let msg = isEn ? 'Great reading pace today!' : '¡Buen ritmo de lectura hoy!';
    if (tiempo === '10 minutos' || tiempo === '15 minutos' || tiempo === '20 minutos') {
      msg = isEn ? 'Every minute counts to strengthen your habit!' : '¡Cada minuto cuenta para fortalecer tu hábito!';
    } else if (tiempo === '30 minutos' || tiempo === '45 minutos') {
      msg = isEn ? 'Great progress and focus in your reading!' : '¡Gran progreso y concentración en tu lectura!';
    } else {
      msg = isEn ? 'Excellent reading time and immersion!' : '¡Excelente tiempo de lectura e inmersión!';
    }
    sub.textContent = msg;
  }

  const btnConfirmTxt = document.getElementById('btn-confirmar-tiempo-txt');
  if (btnConfirmTxt) {
    btnConfirmTxt.textContent = isEn ? 'Add' : 'Agregar';
  }
}
window.actualizarDisplayTiempoLectura = actualizarDisplayTiempoLectura;

function cerrarModalTiempoLectura() {
  const modal = document.getElementById('modal-tiempo-lectura');
  if (modal) {
    modal.style.display = 'none';
    modal.style.opacity = '';
    const box = modal.querySelector('.modal-box');
    if (box) {
      box.style.transform = '';
      box.style.transition = '';
      box.style.opacity = '';
      box.classList.remove('swiping-down');
    }
  }
}
window.cerrarModalTiempoLectura = cerrarModalTiempoLectura;

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const modal = document.getElementById('modal-tiempo-lectura');
    if (modal && modal.style.display !== 'none') {
      cerrarModalTiempoLectura();
    }
    const modalRuletaMenu = document.getElementById('modal-menu-ruleta-wl');
    if (modalRuletaMenu && modalRuletaMenu.style.display !== 'none') {
      if (typeof cerrarMenuRuletaWl === 'function') cerrarMenuRuletaWl();
      else modalRuletaMenu.style.display = 'none';
    }
  }
});

function marcarLecturaHoy(tiempoDeseado, mostrarToast = false) {
  try {
    const tiempo = tiempoDeseado || tiempoLecturaSeleccionadoActual || '30 minutos';
    const hoyStr = (typeof obtenerFechaHoyStr === 'function') ? obtenerFechaHoyStr() : `${String(new Date().getDate()).padStart(2, '0')}/${String(new Date().getMonth() + 1).padStart(2, '0')}/${new Date().getFullYear()}`;
    let lista = (typeof obtenerListaDiasLectura === 'function') ? obtenerListaDiasLectura() : [];
    if (!lista.includes(hoyStr)) {
      lista.push(hoyStr);
    }

    const uEmail = (typeof estado !== 'undefined' && estado?.userEmail) ? estado.userEmail : 'default';
    const claveDias = 'mediary_dias_lectura_' + uEmail;
    try {
      localStorage.setItem(claveDias, JSON.stringify(lista));
      localStorage.setItem('mediary_dias_lectura_default', JSON.stringify(lista));
      localStorage.setItem('mediary_dias_lectura', JSON.stringify(lista));
    } catch (e) {}

    if (typeof perfilUsuario !== 'undefined' && perfilUsuario) {
      perfilUsuario.diasLectura = lista;
      if (!perfilUsuario.preferencias) perfilUsuario.preferencias = {};
      if (!perfilUsuario.preferencias.rachas) perfilUsuario.preferencias.rachas = {};
      perfilUsuario.preferencias.rachas.diasLectura = lista;
      if (typeof guardarPerfilLocal === 'function') guardarPerfilLocal();
      if (typeof SERVER_API !== 'undefined' && SERVER_API?.guardarPerfilUsuario && estado?.userEmail) {
        SERVER_API.guardarPerfilUsuario(perfilUsuario, estado.userEmail);
      }
      if (typeof google !== 'undefined' && google.script?.run?.guardarPerfilUsuario && estado?.userEmail) {
        google.script.run.guardarPerfilUsuario(perfilUsuario, estado.userEmail);
      }
    }

    guardarTiempoLecturaFecha(hoyStr, tiempo);

    if (mostrarToast) {
      const l = (typeof userPrefs !== 'undefined' && userPrefs?.lang) || 'es';
      const dispTiempo = (typeof formatearTiempoLecturaIdioma_ === 'function') ? formatearTiempoLecturaIdioma_(tiempo) : tiempo;
      if (typeof mostrarToastPersonalizado === 'function') {
        mostrarToastPersonalizado(l === 'en' ? `Reading session logged: ${dispTiempo}! Streak on fire 🔥` : `¡Lectura registrada (${dispTiempo})! Tu racha sigue encendida 🔥`);
      }
    }

    if (typeof actualizarBotonLecturaHoyInicio === 'function') actualizarBotonLecturaHoyInicio();
    if (typeof actualizarBotonLecturaHoyLibros === 'function') actualizarBotonLecturaHoyLibros();
    if (typeof renderizarRachasActualesInicio === 'function') renderizarRachasActualesInicio();
    if (typeof estado !== 'undefined' && estado.categoria === 'Lecturas' && typeof renderizarBannerRachaSubcategoria === 'function') {
      renderizarBannerRachaSubcategoria(estado.categoria, estado.subcategoria || 'Libros');
    }
    if (typeof renderizarStats === 'function') {
      renderizarStats();
    }
    if (typeof sincronizarPreferenciasYAppsHaciaNube === 'function') {
      sincronizarPreferenciasYAppsHaciaNube(true);
    }
  } catch (err) {
    console.error('Error al marcar tiempo de lectura:', err);
  }
}
window.marcarLecturaHoy = marcarLecturaHoy;

function agregarTiempoLecturaAHoy(minutosAgregar) {
  const minsAdd = Math.max(1, Math.round(Number(minutosAgregar) || 0));
  const yaLeyo = (typeof haLeidoHoy === 'function') ? haLeidoHoy() : false;
  const prevMin = yaLeyo ? obtenerTiempoAcumuladoHoyMinutos() : 0;
  const nuevoTotalMin = prevMin + minsAdd;
  const nuevoTotalTxt = formatearMinutosCompactoLectura(nuevoTotalMin);

  marcarLecturaHoy(nuevoTotalTxt, false);
  return { nuevoTotalMin, nuevoTotalTxt };
}

let _cronometroLecturaInterval = null;
let _cronometroPausado = false;
let _cronometroAcumuladoSeg = 0;
let _readingWakeLock = null;

function _claveCronometroLectura() {
  const uEmail = (typeof estado !== 'undefined' && estado?.userEmail) ? estado.userEmail : 'default';
  return 'mediary_lectura_cronometro_start_' + uEmail;
}

function obtenerColorAcentoDarkTemaActual() {
  const darkAccents = {
    emerald: '#68B392',
    dracula: '#C982A3',
    slate: '#6BA3C7',
    espresso: '#D48C46'
  };
  let family = '';
  try {
    if (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.themeFamily) {
      family = String(userPrefs.themeFamily).toLowerCase();
    } else {
      const t = (document.documentElement.getAttribute('data-theme') || '').toLowerCase();
      family = t.replace(/-(dark|light)$/, '');
    }
  } catch (_) {}
  return darkAccents[family] || darkAccents.slate;
}

async function solicitarWakeLockLectura() {
  try {
    if ('wakeLock' in navigator && !_readingWakeLock) {
      _readingWakeLock = await navigator.wakeLock.request('screen');
      _readingWakeLock.addEventListener('release', () => { _readingWakeLock = null; });
    }
  } catch (_) {}
}

function liberarWakeLockLectura() {
  try {
    if (_readingWakeLock && typeof _readingWakeLock.release === 'function') {
      _readingWakeLock.release().catch(() => {});
      _readingWakeLock = null;
    }
  } catch (_) {}
}

function obtenerInicioCronometroLectura() {
  try {
    const val = localStorage.getItem(_claveCronometroLectura()) || localStorage.getItem('mediary_lectura_cronometro_start_default');
    const ts = Number(val);
    return (Number.isFinite(ts) && ts > 0) ? ts : null;
  } catch (e) {
    return null;
  }
}

function obtenerSegundosTranscurridosCronometro() {
  const startTs = obtenerInicioCronometroLectura();
  if (startTs && !_cronometroPausado) {
    return _cronometroAcumuladoSeg + Math.max(0, Math.floor((Date.now() - startTs) / 1000));
  }
  return _cronometroAcumuladoSeg;
}

function formatearCronometroHMS(elapsedSec) {
  const s = Math.max(0, Math.floor(elapsedSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

function actualizarOverlayEnfoqueLecturaUI(elapsedSec) {
  const overlay = document.getElementById('reading-focus-overlay');
  if (!overlay) return;
  const valEl = document.getElementById('reading-focus-timer-val');
  const pauseTxt = document.getElementById('txt-reading-focus-pause');
  const pauseIcon = document.getElementById('icon-reading-focus-pause');
  const stopTxt = document.getElementById('txt-reading-focus-stop');
  const isEn = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en');

  overlay.style.setProperty('--focus-accent', obtenerColorAcentoDarkTemaActual());
  overlay.classList.toggle('is-paused', !!_cronometroPausado);

  if (valEl) {
    valEl.textContent = formatearCronometroHMS(elapsedSec);
  }
  if (pauseTxt) {
    pauseTxt.textContent = _cronometroPausado
      ? (isEn ? 'Resume' : 'Reanudar')
      : (isEn ? 'Pause' : 'Pausar');
  }
  if (pauseIcon) {
    if (_cronometroPausado) {
      pauseIcon.innerHTML = '<path d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z" fill="currentColor" stroke="none"/>';
    } else {
      pauseIcon.innerHTML = '<path d="M15.75 5.25v13.5m-7.5-13.5v13.5"/>';
    }
  }
  if (stopTxt) {
    stopTxt.textContent = isEn ? 'Stop' : 'Detener';
  }
}

let _readingFocusAnimTimer = null;

function _calcularTransformFlipTimer(srcEl, dstEl) {
  if (!srcEl || !dstEl) return null;
  const srcRect = srcEl.getBoundingClientRect();
  const dstRect = dstEl.getBoundingClientRect();
  if (!srcRect.width || !srcRect.height || !dstRect.width || !dstRect.height) return null;
  const srcCx = srcRect.left + srcRect.width / 2;
  const srcCy = srcRect.top + srcRect.height / 2;
  const dstCx = dstRect.left + dstRect.width / 2;
  const dstCy = dstRect.top + dstRect.height / 2;
  const dx = srcCx - dstCx;
  const dy = srcCy - dstCy;
  const scale = Math.max(0.18, Math.min(1, srcRect.height / dstRect.height));
  return `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
}

function abrirOverlayEnfoqueLectura() {
  const overlay = document.getElementById('reading-focus-overlay');
  if (!overlay) return;
  const valEl = document.getElementById('reading-focus-timer-val');
  const srcEl = document.getElementById('reading-time-val-display');
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (_readingFocusAnimTimer) {
    clearTimeout(_readingFocusAnimTimer);
    _readingFocusAnimTimer = null;
  }

  overlay.style.display = 'flex';
  overlay.classList.remove('is-visible');
  actualizarOverlayEnfoqueLecturaUI(obtenerSegundosTranscurridosCronometro());

  if (valEl) {
    valEl.style.transition = 'none';
    const fromTransform = (!reducedMotion) ? _calcularTransformFlipTimer(srcEl, valEl) : null;
    if (fromTransform) {
      valEl.style.transform = fromTransform;
      void valEl.offsetWidth;
      requestAnimationFrame(() => {
        valEl.style.transition = 'transform 0.38s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease';
        valEl.style.transform = 'translate3d(0, 0, 0) scale(1)';
        overlay.classList.add('is-visible');
      });
    } else {
      valEl.style.transform = 'translate3d(0, 0, 0) scale(1)';
      requestAnimationFrame(() => overlay.classList.add('is-visible'));
    }
  } else {
    requestAnimationFrame(() => overlay.classList.add('is-visible'));
  }

  if (window.MediaryNative && typeof window.MediaryNative.syncStatusBar === 'function') {
    window.MediaryNative.syncStatusBar(false, '#000000');
  }
  if (!_cronometroPausado) solicitarWakeLockLectura();
}
window.abrirOverlayEnfoqueLectura = abrirOverlayEnfoqueLectura;

function cerrarOverlayEnfoqueLectura(animate = false) {
  const overlay = document.getElementById('reading-focus-overlay');
  const valEl = document.getElementById('reading-focus-timer-val');
  const srcEl = document.getElementById('reading-time-val-display');
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  liberarWakeLockLectura();
  if (typeof actualizarMetaThemeColor === 'function') {
    actualizarMetaThemeColor();
  }

  if (!overlay) return;
  if (_readingFocusAnimTimer) {
    clearTimeout(_readingFocusAnimTimer);
    _readingFocusAnimTimer = null;
  }

  const finishClose = () => {
    overlay.style.display = 'none';
    overlay.classList.remove('is-paused', 'is-visible');
    if (valEl) {
      valEl.style.transition = '';
      valEl.style.transform = '';
    }
    _readingFocusAnimTimer = null;
  };

  if (animate && !reducedMotion && overlay.style.display !== 'none') {
    const toTransform = _calcularTransformFlipTimer(srcEl, valEl);
    if (valEl && toTransform) {
      valEl.style.transition = 'transform 0.3s cubic-bezier(0.32, 0, 0.24, 1), opacity 0.2s ease';
      valEl.style.transform = toTransform;
    }
    overlay.classList.remove('is-visible');
    _readingFocusAnimTimer = setTimeout(finishClose, 320);
  } else {
    finishClose();
  }
}
window.cerrarOverlayEnfoqueLectura = cerrarOverlayEnfoqueLectura;

function actualizarDisplayCronometroLectura(elapsedSec, isRunning) {
  const isEn = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en');
  const disp = document.getElementById('reading-time-val-display');
  const sub = document.getElementById('reading-time-sub-display');
  if (disp) {
    disp.textContent = formatearCronometroHMS(elapsedSec);
  }
  if (sub) {
    sub.textContent = isRunning
      ? (isEn ? 'Reading timer running...' : 'Cronómetro en marcha...')
      : (isEn ? 'Timed session ready to add' : 'Tiempo cronometrado listo para agregar');
  }
}

function actualizarBotonCronometroLecturaUI() {
  const btn = document.getElementById('btn-cronometro-lectura');
  const txt = document.getElementById('btn-cronometro-lectura-txt');
  const icon = document.getElementById('icon-cronometro-lectura');
  if (!btn || !txt) return;

  const isEn = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en');
  const startTs = obtenerInicioCronometroLectura();

  if (startTs || _cronometroPausado) {
    const elapsedSec = obtenerSegundosTranscurridosCronometro();
    btn.classList.add('running');
    txt.textContent = isEn ? 'Stop timer' : 'Detener';
    if (icon) {
      icon.innerHTML = '<rect x="6" y="6" width="12" height="12" rx="2"/>';
      icon.setAttribute('fill', 'currentColor');
    }
    actualizarDisplayCronometroLectura(elapsedSec, !_cronometroPausado);
    actualizarProgresoLineaCronometro(elapsedSec);
    actualizarOverlayEnfoqueLecturaUI(elapsedSec);
  } else {
    btn.classList.remove('running');
    txt.textContent = isEn ? 'Start Reading' : 'Comienza a Leer';
    if (icon) {
      icon.innerHTML = '<path d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/>';
      icon.setAttribute('fill', 'none');
    }
  }
}

function iniciarIntervaloCronometroLectura() {
  if (_cronometroLecturaInterval) clearInterval(_cronometroLecturaInterval);
  _cronometroLecturaInterval = setInterval(() => {
    if (_cronometroPausado || !obtenerInicioCronometroLectura()) {
      clearInterval(_cronometroLecturaInterval);
      _cronometroLecturaInterval = null;
      return;
    }
    actualizarBotonCronometroLecturaUI();
  }, 1000);
}

function limpiarCronometroLectura(animateOverlay = false) {
  if (_cronometroLecturaInterval) {
    clearInterval(_cronometroLecturaInterval);
    _cronometroLecturaInterval = null;
  }
  _cronometroPausado = false;
  _cronometroAcumuladoSeg = 0;
  try {
    localStorage.removeItem(_claveCronometroLectura());
    localStorage.removeItem('mediary_lectura_cronometro_start_default');
  } catch (e) {}
  cerrarOverlayEnfoqueLectura(animateOverlay);
  actualizarBotonCronometroLecturaUI();
}

function togglePausaCronometroLectura() {
  if (!_cronometroPausado) {
    const startTs = obtenerInicioCronometroLectura();
    if (startTs) {
      _cronometroAcumuladoSeg += Math.max(0, Math.floor((Date.now() - startTs) / 1000));
    }
    if (_cronometroLecturaInterval) {
      clearInterval(_cronometroLecturaInterval);
      _cronometroLecturaInterval = null;
    }
    try {
      localStorage.removeItem(_claveCronometroLectura());
      localStorage.removeItem('mediary_lectura_cronometro_start_default');
    } catch (e) {}
    _cronometroPausado = true;
    liberarWakeLockLectura();
    actualizarOverlayEnfoqueLecturaUI(_cronometroAcumuladoSeg);
    actualizarDisplayCronometroLectura(_cronometroAcumuladoSeg, false);
  } else {
    const now = Date.now();
    _cronometroPausado = false;
    try {
      localStorage.setItem(_claveCronometroLectura(), String(now));
      localStorage.setItem('mediary_lectura_cronometro_start_default', String(now));
    } catch (e) {}
    actualizarOverlayEnfoqueLecturaUI(_cronometroAcumuladoSeg);
    actualizarBotonCronometroLecturaUI();
    iniciarIntervaloCronometroLectura();
    solicitarWakeLockLectura();
  }
}
window.togglePausaCronometroLectura = togglePausaCronometroLectura;

function detenerCronometroLecturaEnfoque() {
  const elapsedSec = Math.max(1, obtenerSegundosTranscurridosCronometro());
  _cronometroSegundosDetenido = elapsedSec;
  actualizarDisplayCronometroLectura(elapsedSec, false);
  actualizarProgresoLineaCronometro(elapsedSec);
  limpiarCronometroLectura(true);
}
window.detenerCronometroLecturaEnfoque = detenerCronometroLecturaEnfoque;

function toggleCronometroLectura() {
  const startTs = obtenerInicioCronometroLectura();

  if (!startTs && !_cronometroPausado) {
    _cronometroSegundosDetenido = 0;
    _cronometroAcumuladoSeg = 0;
    _cronometroPausado = false;
    tiempoLecturaSeleccionadoActual = null;
    actualizarLineaTiempoLecturaUI(null);
    const now = Date.now();
    try {
      localStorage.setItem(_claveCronometroLectura(), String(now));
      localStorage.setItem('mediary_lectura_cronometro_start_default', String(now));
    } catch (e) {}
    actualizarBotonCronometroLecturaUI();
    iniciarIntervaloCronometroLectura();
    abrirOverlayEnfoqueLectura();
  } else {
    detenerCronometroLecturaEnfoque();
  }
}
window.toggleCronometroLectura = toggleCronometroLectura;

function confirmarTiempoLectura() {
  const startTs = obtenerInicioCronometroLectura();
  let minsAdd = 0;
  if (startTs) {
    const elapsedSec = Math.max(1, Math.floor((Date.now() - startTs) / 1000));
    minsAdd = Math.max(1, Math.round(elapsedSec / 60));
    _cronometroSegundosDetenido = 0;
    limpiarCronometroLectura();
  } else if (_cronometroSegundosDetenido > 0) {
    minsAdd = Math.max(1, Math.round(_cronometroSegundosDetenido / 60));
    _cronometroSegundosDetenido = 0;
  } else {
    const tiempo = tiempoLecturaSeleccionadoActual || '30 minutos';
    minsAdd = Math.max(1, parsearTiempoLecturaAMinutos(tiempo));
  }
  _ultimoTiempoAgregadoMinutos = minsAdd;
  const { nuevoTotalTxt } = agregarTiempoLecturaAHoy(minsAdd);
  cerrarModalTiempoLectura();
  abrirModalQueLeisteHoy(nuevoTotalTxt);
}
window.confirmarTiempoLectura = confirmarTiempoLectura;

function obtenerLecturasEnProcesoUsuario() {
  const regs = (typeof estado !== 'undefined' && Array.isArray(estado.registros)) ? estado.registros : [];
  return regs.filter(r => {
    if (!r) return false;
    const cat = String(r.categoria || '').toLowerCase();
    const sub = String(r.subcategoria || '').toLowerCase();
    const esLectura = cat === 'lecturas' || sub.includes('libro') || sub.includes('comic') || sub.includes('cómic') || sub.includes('manga');
    if (!esLectura) return false;
    if (sub.includes('to read') || sub.includes('watchlist')) return false;

    const fFin = r.fechaFin || r.fecha_fin || '';
    const fIni = r.fechaInicio || r.fecha_inicio || '';
    const fFinLower = String(fFin).trim().toLowerCase();
    const fIniLower = String(fIni).trim().toLowerCase();
    const esEnProg = (typeof esEnProgresoTexto === 'function' && esEnProgresoTexto(fFin));
    const esSinFechaFin = (!fFin || fFinLower === 'sin fecha');
    const fIniValida = (fIni && fIniLower !== 'sin fecha');
    return esEnProg || (esSinFechaFin && fIniValida);
  });
}

function obtenerUltimaActividadLectura(reg, mapaObras, mapaTiempos) {
  let maxDay = -1;
  let maxTs = 0;
  const idStr = String(reg.id);

  const obraEntry = mapaObras?.[idStr];
  if (obraEntry?.sesionesPorDia) {
    Object.keys(obraEntry.sesionesPorDia).forEach(fechaStr => {
      if (typeof fechaStrToDayIndex === 'function') {
        const idx = fechaStrToDayIndex(fechaStr);
        if (idx !== null && idx > maxDay) maxDay = idx;
      }
    });
  }
  if (mapaTiempos) {
    Object.entries(mapaTiempos).forEach(([fechaStr, entry]) => {
      if (entry && typeof entry === 'object' && entry.obra && String(entry.obra.id) === idStr) {
        if (typeof fechaStrToDayIndex === 'function') {
          const idx = fechaStrToDayIndex(fechaStr);
          if (idx !== null && idx > maxDay) maxDay = idx;
        }
        if (Number(entry.ts) > maxTs) maxTs = Number(entry.ts);
      }
    });
  }
  if (maxDay < 0 && reg.fechaInicio && typeof fechaStrToDayIndex === 'function') {
    const idxIni = fechaStrToDayIndex(reg.fechaInicio);
    if (idxIni !== null) maxDay = idxIni;
  }
  return { maxDay, maxTs: maxTs || Number(reg.timestamp) || 0 };
}

function abrirModalQueLeisteHoy(tiempo = null) {
  const isEn = (typeof userPrefs !== 'undefined' && userPrefs?.lang === 'en');
  const listEl = document.getElementById('lista-lecturas-en-progreso-hoy');
  if (listEl) {
    const enProceso = obtenerLecturasEnProcesoUsuario();
    const mapaObras = (typeof obtenerMapaTiempoPorObra === 'function') ? obtenerMapaTiempoPorObra() : {};
    const mapaTiempos = (typeof obtenerMapaTiemposLectura === 'function') ? obtenerMapaTiemposLectura() : {};

    enProceso.sort((a, b) => {
      const actA = obtenerUltimaActividadLectura(a, mapaObras, mapaTiempos);
      const actB = obtenerUltimaActividadLectura(b, mapaObras, mapaTiempos);
      if (actB.maxDay !== actA.maxDay) return actB.maxDay - actA.maxDay;
      return actB.maxTs - actA.maxTs;
    });

    const cardsHtml = enProceso.map(r => {
      const safeTit = String(r.titulo || '').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      const posterHtml = r.poster
        ? `<img class="reading-pick-card-poster" src="${String(r.poster).replace(/"/g, '&quot;')}" alt="${safeTit}" loading="lazy" onerror="this.style.display='none'">`
        : `<div class="reading-pick-card-ph">📖</div>`;
      return `
        <button type="button" class="reading-pick-card" onclick="seleccionarLecturaLeidaHoy('${String(r.id).replace(/'/g, "\\'")}')">
          <div class="reading-pick-card-poster-wrap">
            ${posterHtml}
          </div>
          <div class="reading-pick-card-title" title="${safeTit}">${safeTit}</div>
        </button>
      `;
    }).join('');

    const addCardHtml = `
      <button type="button" class="reading-pick-card reading-pick-add-card" onclick="abrirModalNuevaLecturaRapida()">
        <div class="reading-pick-card-poster-wrap">
          <svg style="width:28px;height:28px;" class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4.5v15m7.5-7.5h-15"/></svg>
        </div>
        <div class="reading-pick-card-title">${isEn ? 'Add new reading' : 'Agregar nueva lectura'}</div>
      </button>
    `;

    listEl.innerHTML = cardsHtml + addCardHtml;
    listEl.scrollLeft = 0;
  }

  const modal = document.getElementById('modal-que-leiste-hoy');
  if (modal) modal.style.display = 'flex';
}
window.abrirModalQueLeisteHoy = abrirModalQueLeisteHoy;

function cerrarModalQueLeisteHoy(mostrarToast = false) {
  const modal = document.getElementById('modal-que-leiste-hoy');
  if (modal) modal.style.display = 'none';
  if (mostrarToast && typeof mostrarToastPersonalizado === 'function') {
    const l = (typeof userPrefs !== 'undefined' && userPrefs?.lang) || 'es';
    const tiempo = tiempoLecturaSeleccionadoActual || '30 minutos';
    const dispTiempo = (typeof formatearTiempoLecturaIdioma_ === 'function') ? formatearTiempoLecturaIdioma_(tiempo) : tiempo;
    mostrarToastPersonalizado(l === 'en' ? `Reading session logged: ${dispTiempo}! Streak on fire 🔥` : `¡Lectura registrada (${dispTiempo})! Tu racha sigue encendida 🔥`);
  }
}
window.cerrarModalQueLeisteHoy = cerrarModalQueLeisteHoy;

function seleccionarLecturaLeidaHoy(regId) {
  const regs = (typeof estado !== 'undefined' && Array.isArray(estado.registros)) ? estado.registros : [];
  const reg = regs.find(r => String(r.id) === String(regId));
  const minsAdd = _ultimoTiempoAgregadoMinutos > 0
    ? _ultimoTiempoAgregadoMinutos
    : Math.max(1, parsearTiempoLecturaAMinutos(tiempoLecturaSeleccionadoActual || '30 minutos'));
  _ultimoTiempoAgregadoMinutos = 0;
  const addedTxt = formatearMinutosCompactoLectura(minsAdd);
  const totalHoyMin = obtenerTiempoAcumuladoHoyMinutos();
  const totalHoyTxt = totalHoyMin > 0 ? formatearMinutosCompactoLectura(totalHoyMin) : addedTxt;
  const hoyStr = (typeof obtenerFechaHoyStr === 'function') ? obtenerFechaHoyStr() : `${String(new Date().getDate()).padStart(2, '0')}/${String(new Date().getMonth() + 1).padStart(2, '0')}/${new Date().getFullYear()}`;

  let totalObraMin = minsAdd;
  if (reg) {
    guardarTiempoLecturaFecha(hoyStr, totalHoyTxt, {
      id: reg.id,
      titulo: reg.titulo,
      subcategoria: reg.subcategoria || 'Libros',
      poster: reg.poster || ''
    });
    totalObraMin = registrarTiempoLecturaParaObra(reg.id, minsAdd, hoyStr, true);
  }

  cerrarModalQueLeisteHoy(false);
  if (typeof filtrarYMostrarHistorial === 'function' && estado?.categoria === 'Lecturas') {
    filtrarYMostrarHistorial();
  }
  if (typeof mostrarToastPersonalizado === 'function') {
    const l = (typeof userPrefs !== 'undefined' && userPrefs?.lang) || 'es';
    const tit = reg ? reg.titulo : '';
    const totalObraTxt = formatearMinutosCompactoLectura(totalObraMin);
    mostrarToastPersonalizado(l === 'en'
      ? `+${addedTxt} added to "${tit}" (${totalObraTxt} total) 🔥`
      : `+${addedTxt} agregados a "${tit}" (Total: ${totalObraTxt}) 🔥`);
  }
}
window.seleccionarLecturaLeidaHoy = seleccionarLecturaLeidaHoy;

let _nuevaLecturaSearchTimer = null;
let _nuevaLecturaSearchReqId = 0;
let _nuevaLecturaResultadosCache = [];

function abrirModalNuevaLecturaRapida() {
  seleccionarCatNuevaLecturaRapida('Libros');

  const inpSearch = document.getElementById('nueva-lectura-search-input');
  if (inpSearch) inpSearch.value = '';
  const resBox = document.getElementById('nueva-lectura-search-results');
  if (resBox) {
    resBox.innerHTML = '';
    resBox.style.display = 'none';
  }
  _nuevaLecturaResultadosCache = [];

  const hoyStr = (typeof obtenerFechaHoyStr === 'function') ? obtenerFechaHoyStr() : `${String(new Date().getDate()).padStart(2, '0')}/${String(new Date().getMonth() + 1).padStart(2, '0')}/${new Date().getFullYear()}`;
  const inpFecha = document.getElementById('input-fecha-nueva-lectura');
  const txtFecha = document.getElementById('txt-fecha-nueva-lectura');
  if (inpFecha) inpFecha.value = hoyStr;
  if (txtFecha) {
    txtFecha.textContent = hoyStr;
    txtFecha.classList.remove('is-placeholder');
  }

  const modal = document.getElementById('modal-nueva-lectura-rapida');
  if (modal) {
    const box = modal.querySelector('.modal-box');
    if (box) box.style.overflow = 'visible';
    modal.style.display = 'flex';
  }
  if (inpSearch) setTimeout(() => inpSearch.focus(), 60);
}
window.abrirModalNuevaLecturaRapida = abrirModalNuevaLecturaRapida;

function cerrarModalNuevaLecturaRapida() {
  clearTimeout(_nuevaLecturaSearchTimer);
  const resBox = document.getElementById('nueva-lectura-search-results');
  if (resBox) resBox.style.display = 'none';
  const modal = document.getElementById('modal-nueva-lectura-rapida');
  if (modal) modal.style.display = 'none';
}
window.cerrarModalNuevaLecturaRapida = cerrarModalNuevaLecturaRapida;

function seleccionarCatNuevaLecturaRapida(sub) {
  const hidden = document.getElementById('nueva-lectura-subcat');
  if (hidden) hidden.value = sub;
  document.querySelectorAll('#nueva-lectura-cat-pills .reading-cat-pill').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.sub === sub);
  });

  const isEn = (typeof userPrefs !== 'undefined' && userPrefs?.lang === 'en');
  const lbl = document.getElementById('lbl-nueva-lectura-search');
  const inp = document.getElementById('nueva-lectura-search-input');
  const mapEs = { 'Libros': 'Buscar libro', 'Cómics': 'Buscar cómic', 'Mangas': 'Buscar manga' };
  const mapEn = { 'Libros': 'Search book', 'Cómics': 'Search comic', 'Mangas': 'Search manga' };
  const texto = (isEn ? mapEn[sub] : mapEs[sub]) || (isEn ? 'Search reading' : 'Buscar lectura');
  if (lbl) lbl.textContent = texto + ':';
  if (inp) {
    inp.placeholder = isEn ? 'Search title to add...' : 'Buscar título para agregar...';
    if (inp.value.trim().length >= 2) {
      buscarNuevaLecturaRapida(inp.value);
    }
  }
}
window.seleccionarCatNuevaLecturaRapida = seleccionarCatNuevaLecturaRapida;

function buscarNuevaLecturaRapida(q) {
  clearTimeout(_nuevaLecturaSearchTimer);
  const resBox = document.getElementById('nueva-lectura-search-results');
  if (!resBox) return;
  const query = String(q || '').trim();
  if (query.length < 2) {
    resBox.innerHTML = '';
    resBox.style.display = 'none';
    _nuevaLecturaResultadosCache = [];
    return;
  }

  const isEn = (typeof userPrefs !== 'undefined' && userPrefs?.lang === 'en');
  const subEl = document.getElementById('nueva-lectura-subcat');
  const subcategoria = subEl ? subEl.value : 'Libros';
  const qClean = query.toLowerCase();
  const cacheKey = `Lecturas_${subcategoria}_${qClean}`;

  if (typeof _CLIENT_SEARCH_CACHE !== 'undefined' && _CLIENT_SEARCH_CACHE.has(cacheKey)) {
    renderizarResultadosNuevaLecturaRapida(_CLIENT_SEARCH_CACHE.get(cacheKey), subcategoria, query);
    return;
  }

  if (resBox.style.display !== 'block') {
    resBox.innerHTML = `<div style="padding:14px; color:var(--muted); font-size:.9rem;">${isEn ? 'Searching...' : 'Buscando...'}</div>`;
    resBox.style.display = 'block';
  }

  const reqId = ++_nuevaLecturaSearchReqId;
  _nuevaLecturaSearchTimer = setTimeout(() => {
    const handleItems = (items) => {
      if (reqId !== _nuevaLecturaSearchReqId) return;
      const list = Array.isArray(items) ? items : [];
      if (list.length && typeof _CLIENT_SEARCH_CACHE !== 'undefined' && _CLIENT_SEARCH_CACHE.size < 400) {
        _CLIENT_SEARCH_CACHE.set(cacheKey, list);
      }
      renderizarResultadosNuevaLecturaRapida(list, subcategoria, query);
    };

    if (typeof google !== 'undefined' && google.script?.run?.buscarEnServidor) {
      google.script.run.withSuccessHandler(handleItems).buscarEnServidor(query, 'Lecturas', subcategoria);
    } else if (typeof SERVER_API !== 'undefined' && typeof SERVER_API.buscarEnServidor === 'function') {
      SERVER_API.buscarEnServidor(query, 'Lecturas', subcategoria).then(handleItems).catch(() => handleItems([]));
    } else {
      handleItems([]);
    }
  }, 90);
}
window.buscarNuevaLecturaRapida = buscarNuevaLecturaRapida;

function abrirRegistroManualDesdeNuevaLectura(query) {
  const subEl = document.getElementById('nueva-lectura-subcat');
  const subcategoria = subEl ? subEl.value : 'Libros';
  cerrarModalNuevaLecturaRapida();
  cerrarModalQueLeisteHoy(false);
  if (typeof cambiarCat === 'function') {
    cambiarCat('Lecturas', subcategoria);
  }
  setTimeout(() => {
    if (typeof abrirModalIngresoManual === 'function') {
      abrirModalIngresoManual(query || '');
    }
  }, 150);
}
window.abrirRegistroManualDesdeNuevaLectura = abrirRegistroManualDesdeNuevaLectura;

function renderizarResultadosNuevaLecturaRapida(items, subcategoria, query = '') {
  const resBox = document.getElementById('nueva-lectura-search-results');
  if (!resBox) return;
  const isEn = (typeof userPrefs !== 'undefined' && userPrefs?.lang === 'en');
  _nuevaLecturaResultadosCache = items || [];
  resBox.innerHTML = '';

  if (!items || items.length === 0) {
    const safeQ = String(query || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');
    const lblManual = (typeof t === 'function') ? t('btn_manual') : (isEn ? 'Manual entry' : 'Ingreso manual');
    const icoManual = (typeof getHeroIcon === 'function') ? getHeroIcon('pencil-square', '', 14) : '✏️';
    resBox.innerHTML = `<div style="padding:14px; color:var(--muted); font-size:.9rem; text-align:center;">${isEn ? 'No matches found.' : 'No se encontraron coincidencias.'}<br><button type="button" class="btn-action-manual" style="margin-top:8px;" onclick="abrirRegistroManualDesdeNuevaLectura('${safeQ}')">${icoManual} ${lblManual}</button></div>`;
    resBox.style.display = 'block';
    return;
  }

  const frag = document.createDocumentFragment();
  items.forEach((it, idx) => {
    const d = document.createElement('div');
    d.className = 'result-item';
    const crVal = (typeof esCreadorValido === 'function' ? esCreadorValido(it.creador, 'Lecturas', subcategoria) : it.creador) ? String(it.creador).trim() : '';
    const metaCr = [crVal, it.anio ? '(' + it.anio + ')' : ''].filter(Boolean).join(' ');
    const posterSrc = it.poster || "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='45' height='65' fill='%23334155'><rect width='100%' height='100%'/></svg>";
    const badgeAmigo = (typeof obtenerBadgeAmigoActividad === 'function') ? obtenerBadgeAmigoActividad(it.tituloOriginal || it.titulo, 'Lecturas') : '';
    d.innerHTML = `<img class="result-thumb" loading="lazy" src="${posterSrc}" onerror="this.onerror=null;this.src='data:image/svg+xml,<svg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'45\\' height=\\'65\\' fill=\\'%23334155\\'><rect width=\\'100%\\' height=\\'100%\\'/></svg>'"><div style="flex:1;"><div style="font-weight:600;">${it.tituloOriginal || it.titulo || ''}</div>${it.tituloIngles ? `<div style="font-size:.78rem; color:var(--muted); font-style:italic;">(${it.tituloIngles})</div>` : ''}<div style="font-size:.8rem; color:var(--muted);">${metaCr}</div>${badgeAmigo}</div>`;
    d.onclick = e => {
      e.stopPropagation();
      seleccionarNuevaLecturaDeBuscador(idx);
    };
    frag.appendChild(d);
  });
  resBox.appendChild(frag);
  resBox.style.display = 'block';
}

function seleccionarNuevaLecturaDeBuscador(idx) {
  const it = _nuevaLecturaResultadosCache[idx];
  if (!it) return;

  const subEl = document.getElementById('nueva-lectura-subcat');
  const fecEl = document.getElementById('input-fecha-nueva-lectura');
  const subcategoria = subEl ? subEl.value : 'Libros';
  const hoyStr = (typeof obtenerFechaHoyStr === 'function') ? obtenerFechaHoyStr() : `${String(new Date().getDate()).padStart(2, '0')}/${String(new Date().getMonth() + 1).padStart(2, '0')}/${new Date().getFullYear()}`;
  const fechaInicio = (fecEl && fecEl.value.trim()) ? fecEl.value.trim() : hoyStr;

  const titulo = it.tituloOriginal || it.titulo || 'Sin título';
  const subtitulo = (it.tituloIngles && it.tituloIngles !== titulo) ? it.tituloIngles : (it.subtitulo || '');
  const nuevoId = 'reg_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);

  const textoProg = (typeof obtenerTextoEnProgreso === 'function' ? obtenerTextoEnProgreso('Lecturas', subcategoria) : '') || 'Aún leyendo';
  const payload = {
    id: nuevoId,
    categoria: 'Lecturas',
    subcategoria,
    titulo,
    subtitulo,
    creador: it.creador || '',
    anio: String(it.anio || ''),
    fechaInicio,
    fechaFin: textoProg,
    calificacion: 0,
    comentario: '',
    poster: it.poster || '',
    horas: '',
    esRewatch: false
  };

  if (typeof estado !== 'undefined' && Array.isArray(estado.registros)) {
    estado.registros.unshift(payload);
    if (estado.userEmail) {
      try { localStorage.setItem('mediary_cache_regs_' + estado.userEmail.toLowerCase(), JSON.stringify(estado.registros)); } catch (e) {}
    }
  }

  if (typeof google !== 'undefined' && google.script?.run?.guardarRegistro && estado?.userEmail) {
    google.script.run.guardarRegistro(payload, estado.userEmail);
  } else if (typeof SERVER_API !== 'undefined' && SERVER_API?.guardarRegistro && estado?.userEmail) {
    SERVER_API.guardarRegistro(payload, estado.userEmail);
  }

  const minsAdd = _ultimoTiempoAgregadoMinutos > 0
    ? _ultimoTiempoAgregadoMinutos
    : Math.max(1, parsearTiempoLecturaAMinutos(tiempoLecturaSeleccionadoActual || '30 minutos'));
  _ultimoTiempoAgregadoMinutos = 0;
  const addedTxt = formatearMinutosCompactoLectura(minsAdd);
  const totalHoyMin = obtenerTiempoAcumuladoHoyMinutos();
  const totalHoyTxt = totalHoyMin > 0 ? formatearMinutosCompactoLectura(totalHoyMin) : addedTxt;

  guardarTiempoLecturaFecha(hoyStr, totalHoyTxt, {
    id: nuevoId,
    titulo,
    subcategoria,
    poster: it.poster || ''
  });
  registrarTiempoLecturaParaObra(nuevoId, minsAdd, hoyStr, true);

  cerrarModalNuevaLecturaRapida();
  cerrarModalQueLeisteHoy(false);

  if (typeof renderizarObrasEnProgresoInicio === 'function') renderizarObrasEnProgresoInicio();
  if (typeof filtrarYMostrarHistorial === 'function' && estado?.categoria === 'Lecturas') filtrarYMostrarHistorial();
  if (typeof renderizarRachasActualesInicio === 'function') renderizarRachasActualesInicio();

  const isEn = (typeof userPrefs !== 'undefined' && userPrefs?.lang === 'en');
  if (typeof mostrarToastPersonalizado === 'function') {
    mostrarToastPersonalizado(isEn
      ? `Added "${titulo}" (+${addedTxt})! 🔥`
      : `¡Lectura "${titulo}" agregada (+${addedTxt})! 🔥`);
  }
}
window.seleccionarNuevaLecturaDeBuscador = seleccionarNuevaLecturaDeBuscador;

function desmarcarLecturaHoy() {
  try {
    const hoyStr = (typeof obtenerFechaHoyStr === 'function') ? obtenerFechaHoyStr() : `${String(new Date().getDate()).padStart(2, '0')}/${String(new Date().getMonth() + 1).padStart(2, '0')}/${new Date().getFullYear()}`;
    let lista = (typeof obtenerListaDiasLectura === 'function') ? obtenerListaDiasLectura() : [];
    lista = lista.filter(f => f !== hoyStr);

    const uEmail = (typeof estado !== 'undefined' && estado?.userEmail) ? estado.userEmail : 'default';
    const claveDias = 'mediary_dias_lectura_' + uEmail;
    try {
      localStorage.setItem(claveDias, JSON.stringify(lista));
      localStorage.setItem('mediary_dias_lectura_default', JSON.stringify(lista));
      localStorage.setItem('mediary_dias_lectura', JSON.stringify(lista));
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('mediary_dias_lectura')) {
          try {
            const arr = JSON.parse(localStorage.getItem(k));
            if (Array.isArray(arr) && arr.includes(hoyStr)) {
              localStorage.setItem(k, JSON.stringify(arr.filter(f => f !== hoyStr)));
            }
          } catch(e) {}
        }
      }
      ['Mediary_perfil_v1', 'MyMediary_perfil_v1'].forEach(k => {
        try {
          const raw = localStorage.getItem(k);
          if (raw) {
            const obj = JSON.parse(raw);
            let mod = false;
            if (Array.isArray(obj?.diasLectura) && obj.diasLectura.includes(hoyStr)) {
              obj.diasLectura = obj.diasLectura.filter(f => f !== hoyStr);
              mod = true;
            }
            if (Array.isArray(obj?.preferencias?.rachas?.diasLectura) && obj.preferencias.rachas.diasLectura.includes(hoyStr)) {
              obj.preferencias.rachas.diasLectura = obj.preferencias.rachas.diasLectura.filter(f => f !== hoyStr);
              mod = true;
            }
            if (mod) localStorage.setItem(k, JSON.stringify(obj));
          }
        } catch(e) {}
      });
    } catch (e) {}

    if (typeof perfilUsuario !== 'undefined' && perfilUsuario) {
      perfilUsuario.diasLectura = lista;
      if (!perfilUsuario.preferencias) perfilUsuario.preferencias = {};
      if (!perfilUsuario.preferencias.rachas) perfilUsuario.preferencias.rachas = {};
      perfilUsuario.preferencias.rachas.diasLectura = lista;
      if (typeof guardarPerfilLocal === 'function') guardarPerfilLocal();
      if (typeof SERVER_API !== 'undefined' && SERVER_API?.guardarPerfilUsuario && estado?.userEmail) {
        SERVER_API.guardarPerfilUsuario(perfilUsuario, estado.userEmail);
      }
      if (typeof google !== 'undefined' && google.script?.run?.guardarPerfilUsuario && estado?.userEmail) {
        google.script.run.guardarPerfilUsuario(perfilUsuario, estado.userEmail);
      }
    }

    guardarTiempoLecturaFecha(hoyStr, null);
    if (typeof obtenerMapaTiempoPorObra === 'function' && typeof guardarMapaTiempoPorObra === 'function') {
      const mapaObras = obtenerMapaTiempoPorObra();
      const hoyIdx = (typeof fechaStrToDayIndex === 'function') ? fechaStrToDayIndex(hoyStr) : null;
      let huboCambioObra = false;
      Object.keys(mapaObras).forEach(idObra => {
        const ses = mapaObras[idObra]?.sesionesPorDia;
        if (!ses || typeof ses !== 'object') return;
        let modObra = false;
        Object.keys(ses).forEach(fKey => {
          const coincide = (fKey === hoyStr) || (hoyIdx !== null && typeof fechaStrToDayIndex === 'function' && fechaStrToDayIndex(fKey) === hoyIdx);
          if (coincide) {
            delete ses[fKey];
            modObra = true;
          }
        });
        if (modObra) {
          mapaObras[idObra].totalMinutos = Object.values(ses).reduce((a, b) => a + (Number(b) || 0), 0);
          huboCambioObra = true;
        }
      });
      if (huboCambioObra) {
        guardarMapaTiempoPorObra(mapaObras);
      }
    }
    if (typeof limpiarCronometroLectura === 'function') limpiarCronometroLectura();

    cerrarModalTiempoLectura();

    const l = (typeof userPrefs !== 'undefined' && userPrefs?.lang) || 'es';
    if (typeof mostrarToastPersonalizado === 'function') {
      mostrarToastPersonalizado(l === 'en' ? 'Reading session for today unmarked.' : 'Lectura de hoy desmarcada.');
    }

    if (typeof actualizarBotonLecturaHoyInicio === 'function') actualizarBotonLecturaHoyInicio();
    if (typeof actualizarBotonLecturaHoyLibros === 'function') actualizarBotonLecturaHoyLibros();
    if (typeof renderizarRachasActualesInicio === 'function') renderizarRachasActualesInicio();
    if (typeof filtrarYMostrarHistorial === 'function' && typeof estado !== 'undefined' && estado?.categoria === 'Lecturas') {
      filtrarYMostrarHistorial();
    }
    if (typeof estado !== 'undefined' && estado.categoria === 'Lecturas' && typeof renderizarBannerRachaSubcategoria === 'function') {
      renderizarBannerRachaSubcategoria(estado.categoria, estado.subcategoria || 'Libros');
    }
    if (typeof renderizarStats === 'function') {
      renderizarStats();
    }
    if (typeof sincronizarPreferenciasYAppsHaciaNube === 'function') {
      sincronizarPreferenciasYAppsHaciaNube(true);
    }
  } catch (err) {
    console.error('Error al desmarcar lectura:', err);
    cerrarModalTiempoLectura();
  }
}
window.desmarcarLecturaHoy = desmarcarLecturaHoy;

function toggleLecturaHoy(e) {
  if (e) {
    if (typeof e.stopPropagation === 'function') e.stopPropagation();
    if (typeof e.preventDefault === 'function') e.preventDefault();
  }
  abrirModalTiempoLectura();
}
window.toggleLecturaHoy = toggleLecturaHoy;

function actualizarBotonLecturaHoyInicio() {
  const box = document.getElementById('home-reading-quick-box');
  if (box) {
    box.style.display = 'none';
    box.innerHTML = '';
  }
}
window.actualizarBotonLecturaHoyInicio = actualizarBotonLecturaHoyInicio;

function actualizarBotonLecturaHoyLibros() {
  const box = document.getElementById('box-lectura-hoy-libros');
  if (!box) return;
  const c = (typeof estado !== 'undefined' && estado?.categoria) ? estado.categoria : '';
  const esLectura = (c === 'Lecturas');

  if (!esLectura) {
    box.style.display = 'none';
    box.innerHTML = '';
    return;
  }

  box.style.display = 'block';
  const l = (typeof userPrefs !== 'undefined' && userPrefs?.lang) || 'es';
  const ya = (typeof haLeidoHoy === 'function') ? haLeidoHoy() : false;
  const mapaTiempos = (typeof obtenerMapaTiemposLectura === 'function') ? obtenerMapaTiemposLectura() : {};
  const hoyStr = (typeof obtenerFechaHoyStr === 'function') ? obtenerFechaHoyStr() : '';
  const tiempoHoyObj = mapaTiempos[hoyStr];
  const tiempoHoyTxt = (typeof tiempoHoyObj === 'string') ? tiempoHoyObj : (tiempoHoyObj?.texto || '');

  if (ya) {
    box.innerHTML = `
      <div class="books-reading-strip active-read" onclick="toggleLecturaHoy(event)" style="cursor:pointer;" title="${l === 'en' ? 'Click to adjust time or unmark' : 'Toca para ver o ajustar tiempo'}">
        <div style="display:flex; align-items:center; gap:10px; min-width:0; flex:1;">
          <span class="emoji-dyn" style="color:#10b981; display:flex; align-items:center;">${getHeroIcon('check-circle', '', 20)}</span>
          <strong style="font-size:0.88rem; font-weight:700; color:var(--text); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${l === 'en' ? 'You read today!' : '¡Ya leíste hoy!'}</strong>
        </div>
        <button type="button" class="btn-read-today done" onclick="event.stopPropagation(); toggleLecturaHoy(event)" style="padding:6px 14px; font-size:0.82rem;" title="${l === 'en' ? 'Click to adjust time or unmark' : 'Toca para ver o ajustar tiempo'}">
          <span>${getHeroIcon("check", "", 14)}</span> <span>${tiempoHoyTxt ? (typeof formatTiempoPill === 'function' ? formatTiempoPill(tiempoHoyTxt) : tiempoHoyTxt) : (l === 'en' ? 'Read today' : 'Ya leí hoy')}</span>
        </button>
      </div>
    `;
  } else {
    box.innerHTML = `
      <div class="books-reading-strip" onclick="toggleLecturaHoy(event)" style="cursor:pointer;" title="${l === 'en' ? 'Mark reading for today' : 'Registrar lectura de hoy'}">
        <div style="display:flex; align-items:center; gap:10px; min-width:0; flex:1;">
          <span class="emoji-dyn" style="color:var(--cat-color-lecturas); display:flex; align-items:center;">${getHeroIcon('book-open', '', 20)}</span>
          <strong style="font-size:0.88rem; font-weight:700; color:var(--text); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${l === 'en' ? 'Did you read today?' : '¿Ya leíste hoy?'}</strong>
        </div>
        <button type="button" class="btn-read-today" onclick="event.stopPropagation(); toggleLecturaHoy(event)" style="padding:6px 14px; font-size:0.82rem;">
          <span>${getHeroIcon('plus', '', 14)}</span> <span>${l === 'en' ? 'I read today' : 'Ya leí hoy'}</span>
        </button>
      </div>
    `;
  }
}
window.actualizarBotonLecturaHoyLibros = actualizarBotonLecturaHoyLibros;

function calcularRachaDesdeDayIndices(setDayIndices) {
  if (!setDayIndices || !setDayIndices.size) {
    return {
      rachaActual: 0,
      rachaMasAlta: 0,
      esActivaHoy: false,
      totalDias: 0
    };
  }

  const sortedDays = Array.from(setDayIndices).sort((a, b) => a - b);
  let bestStreak = 0;
  let curStreak = 0;
  let lastDayIdx = null;

  for (let i = 0; i < sortedDays.length; i++) {
    const dayIdx = sortedDays[i];
    if (lastDayIdx === null || dayIdx === lastDayIdx + 1) {
      curStreak++;
    } else {
      curStreak = 1;
    }
    lastDayIdx = dayIdx;
    if (curStreak > bestStreak) {
      bestStreak = curStreak;
    }
  }

  const now = new Date();
  const hoyMid = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const hoyIdx = Math.round(hoyMid.getTime() / 86400000);
  const ayerIdx = hoyIdx - 1;

  let rachaActual = 0;
  let esActivaHoy = false;

  if (setDayIndices.has(hoyIdx)) {
    esActivaHoy = true;
    let check = hoyIdx;
    while (setDayIndices.has(check)) {
      rachaActual++;
      check--;
    }
  } else if (setDayIndices.has(ayerIdx)) {
    esActivaHoy = false;
    let check = ayerIdx;
    while (setDayIndices.has(check)) {
      rachaActual++;
      check--;
    }
  }

  return {
    rachaActual,
    rachaMasAlta: bestStreak,
    esActivaHoy,
    totalDias: setDayIndices.size
  };
}

// 1. Racha de Películas (automática según días registrados de películas)
function calcularRachaPeliculas(regs) {
  const allRegs = regs || estado.registros || [];
  const setDayIndices = new Set();
  allRegs.forEach(r => {
    if (r && perteneceASub(r, 'Peliculas', 'Películas')) {
      const setR = extraerDayIndicesDeRegistro(r);
      setR.forEach(idx => setDayIndices.add(idx));
    }
  });
  return calcularRachaDesdeDayIndices(setDayIndices);
}

// 2. Racha de Discos (automática según días registrados de discos)
function calcularRachaDiscos(regs) {
  const allRegs = regs || estado.registros || [];
  const setDayIndices = new Set();
  allRegs.forEach(r => {
    if (r && perteneceASub(r, 'Musica', 'Discos')) {
      const setR = extraerDayIndicesDeRegistro(r);
      setR.forEach(idx => setDayIndices.add(idx));
    }
  });
  return calcularRachaDesdeDayIndices(setDayIndices);
}

// 3. Racha de Lecturas (manual exclusivamente con botón "Ya leí hoy")
function calcularRachaLectura() {
  const setDayIndices = obtenerDayIndicesDeLecturaDiaria();
  return calcularRachaDesdeDayIndices(setDayIndices);
}

function calcularRachaSubcategoria(cat, sub) {
  const cNorm = String(cat || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const sNorm = String(sub || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

  if (cNorm.includes('pelicula')) {
    if (sNorm.includes('pelicula') || sNorm.includes('nueva') || sNorm.includes('rewatch')) {
      const info = calcularRachaPeliculas();
      return { ...info, textoAccion: obtenerTextoAccionSubcategoria('Peliculas', 'Películas') };
    }
    return { rachaActual: 0, rachaMasAlta: 0, esActivaHoy: false, totalDias: 0, textoAccion: '' };
  }

  if (cNorm.includes('musica')) {
    if (sNorm.includes('disco')) {
      const info = calcularRachaDiscos();
      return { ...info, textoAccion: obtenerTextoAccionSubcategoria('Musica', 'Discos') };
    }
    return { rachaActual: 0, rachaMasAlta: 0, esActivaHoy: false, totalDias: 0, textoAccion: '' };
  }

  if (cNorm.includes('lectura')) {
    const info = calcularRachaLectura();
    return { ...info, textoAccion: obtenerTextoAccionSubcategoria('Lecturas', 'Libros') };
  }

  return { rachaActual: 0, rachaMasAlta: 0, esActivaHoy: false, totalDias: 0, textoAccion: '' };
}

function calcularRachaGlobalActual(regs) {
  const allRegs = regs || estado.registros || [];
  const setDayIndices = new Set();

  allRegs.forEach(r => {
    if (r && (perteneceASub(r, 'Peliculas', 'Películas') || perteneceASub(r, 'Musica', 'Discos'))) {
      const setR = extraerDayIndicesDeRegistro(r);
      setR.forEach(idx => setDayIndices.add(idx));
    }
  });

  const diasLectura = obtenerDayIndicesDeLecturaDiaria();
  diasLectura.forEach(idx => setDayIndices.add(idx));

  return calcularRachaDesdeDayIndices(setDayIndices);
}

function actualizarSaludoInicio() {
  const nickEl = document.getElementById('home-greeting-nickname');
  if (!nickEl) return;
  let nick = '';
  if (typeof perfilUsuario !== 'undefined' && perfilUsuario && perfilUsuario.nickname) {
    nick = perfilUsuario.nickname;
  } else if (typeof estado !== 'undefined' && estado.userEmail) {
    nick = estado.userEmail.split('@')[0];
  }
  const isEn = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en');
  if (!nick || !nick.trim() || nick.trim() === 'Cinéfilo') {
    nick = isEn ? 'Cinephile' : 'Cinéfilo';
  } else if (nick.trim() === 'Cinéfilo & Lector') {
    nick = isEn ? 'Cinephile & Reader' : 'Cinéfilo & Lector';
  }
  nickEl.textContent = nick;
}
window.actualizarSaludoInicio = actualizarSaludoInicio;



function renderizarResumenInicio() {
  actualizarSaludoInicio();
  renderizarObrasEnProgresoInicio();
  renderizarRachasActualesInicio();
  renderizarSubcategoriasResumenInicio();
  renderizarEscuchandoAhoraInicio();
  if (typeof renderizarPlayStationNowPlayingInicio === 'function') {
    renderizarPlayStationNowPlayingInicio();
  }
}

function clasificarSubcatOnGoing(r) {
  if (!r) return null;
  const c = String(r.categoria || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const s = String(r.subcategoria || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const tit = String(r.titulo || '').trim();
  const isEn = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en');

  // Excluir watchlists
  if (s.includes('watchlist') || s.includes('to play') || s.includes('to read') || s.includes('to listen')) return null;

  // Música: incluir Artistas/Grupos en proceso (excluir Discos y Conciertos)
  if (c.includes('musica') || c.includes('music')) {
    if (s.includes('artista') || s.includes('grupo')) {
      return { orden: 4, grupo: 'artistas', label: isEn ? 'Artist' : 'Artista', emoji: getHeroIcon('microphone'), catKey: 'musica' };
    }
    return null;
  }

  // Excluir explícitamente películas
  if (c.includes('pelicula') || c.includes('movie') || c.includes('film')) return null;

  // Excluir explícitamente series completas y documentales
  if (s.includes('completa') || s.includes('documental')) return null;

  // 1. Temporadas de series: SOLO temporadas individuales, jamás series completas ni series sin temporada
  if (c.includes('serie')) {
    const tieneSeasonEnTitulo = /\[s\d+\]$/i.test(tit) || /\b(temporada|season)\s*\d+/i.test(tit) || /#\d+$/.test(tit);
    const tieneTemporadaEnSub = s.includes('temporada') || s.includes('season');
    if (!tieneTemporadaEnSub && !tieneSeasonEnTitulo) return null;
    return { orden: 1, grupo: 'temporadas', label: isEn ? 'Season' : 'Temporada', emoji: getHeroIcon('tv'), catKey: 'series' };
  }

  // 2. Juegos (y DLCs con ícono propio)
  if (c.includes('juego') || c.includes('game')) {
    const isDlc = ((typeof esSubDlcJuegos === 'function') && esSubDlcJuegos(r.subcategoria)) || s.includes('dlc') || s.includes('expansion');
    if (isDlc) {
      return { orden: 2, grupo: 'juegos', label: isEn ? 'DLC / Expansion' : 'DLC / Expansión', emoji: getHeroIcon('puzzle'), catKey: 'juegos' };
    }
    return { orden: 2, grupo: 'juegos', label: isEn ? 'Game' : 'Juego', emoji: getHeroIcon('gamepad'), catKey: 'juegos' };
  }

  // 3. Lecturas
  if (c.includes('lectura') || c.includes('libro') || c.includes('comic') || c.includes('manga') || c.includes('book') || c.includes('read')) {
    const isComic = s.includes('comic');
    const isManga = s.includes('manga');
    const lbl = isComic ? (isEn ? 'Comic' : 'Cómic') : (isManga ? 'Manga' : (isEn ? 'Book' : 'Libro'));
    const catKey = isComic ? 'comics' : (isManga ? 'mangas' : 'libros');
    const iconName = isComic ? 'comic-boom' : (isManga ? 'manga' : 'book');
    return { orden: 3, grupo: 'lecturas', label: lbl, emoji: getHeroIcon(iconName), catKey };
  }

  return null;
}

function renderizarObrasEnProgresoInicio() {
  const listEl = document.getElementById('home-en-progreso-list');
  const countEl = document.getElementById('home-en-progreso-count');
  if (!listEl) return;

  const l = userPrefs.lang || 'es';
  // Filtrar y clasificar obras On Going: temporadas, juegos y lecturas (sin series completas ni artistas)
  const candidatosCrudos = (estado.registros || []).filter(r => {
    if (!r) return false;
    const info = clasificarSubcatOnGoing(r);
    if (!info) return false;
    const fFin = r.fechaFin || r.fecha_fin;
    const fIni = r.fechaInicio || r.fecha_inicio;
    const fFinLower = String(fFin || '').trim().toLowerCase();
    const fIniLower = String(fIni || '').trim().toLowerCase();
    const esSinFechaFin = (!fFin || fFinLower === 'sin fecha' || fFinLower === '');
    const fIniValida = (fIni && fIniLower !== 'sin fecha');
    return (typeof esEnProgresoTexto === 'function' && esEnProgresoTexto(fFin)) || (esSinFechaFin && fIniValida);
  });

  // Identificar qué series tienen una temporada específica con formato [S1] o Temporada X
  const seriesConTemporadaEspecifica = new Set();
  for (const r of candidatosCrudos) {
    const c = String(r.categoria || '').toLowerCase();
    if (c.includes('serie')) {
      const tit = String(r.titulo || '').trim();
      if (/\[s\d+\]$/i.test(tit) || /\b(temporada|season)\s*\d+/i.test(tit) || /#\d+$/.test(tit)) {
        const baseTit = tit.replace(/\s*\[s\d+\]$/i, '').replace(/\s*-\s*(temporada|season)\s*\d+$/i, '').trim().toLowerCase();
        seriesConTemporadaEspecifica.add(baseTit);
      }
    }
  }

  // Deduplicar: ID único, y descartar títulos base de series si ya existe su temporada específica
  const seenIds = new Set();
  const candidatos = [];
  for (const r of candidatosCrudos) {
    if (!r || !r.id || seenIds.has(r.id)) continue;
    const c = String(r.categoria || '').toLowerCase();
    if (c.includes('serie')) {
      const tit = String(r.titulo || '').trim();
      const tieneSeason = /\[s\d+\]$/i.test(tit) || /\b(temporada|season)\s*\d+/i.test(tit) || /#\d+$/.test(tit);
      const baseTit = tit.replace(/\s*\[s\d+\]$/i, '').replace(/\s*-\s*(temporada|season)\s*\d+$/i, '').trim().toLowerCase();
      if (!tieneSeason && seriesConTemporadaEspecifica.has(baseTit)) {
        continue;
      }
    }
    seenIds.add(r.id);
    candidatos.push(r);
  }

  // Ordenar de más nuevo a más antiguo (el último comenzado a la izquierda, el comenzado antes a la derecha)
  candidatos.sort((a, b) => {
    const fA = a.fechaInicio || a.fecha_inicio;
    const fB = b.fechaInicio || b.fecha_inicio;
    return (timestampDeFecha(fB) || 0) - (timestampDeFecha(fA) || 0);
  });

  if (countEl) countEl.textContent = String(candidatos.length);

  if (!candidatos.length) {
    listEl.innerHTML = `
      <div style="text-align:center; padding:18px 12px; color:var(--muted); font-size:0.82rem; background:var(--bg); border:1px dashed var(--border); border-radius:4px; width:100%; box-sizing:border-box;">
        <span class="emoji-dyn" style="font-size:1.35rem; display:block; margin-bottom:4px;">${getHeroIcon('sparkles', '', 24)}</span>
        <span data-i18n="home_en_progreso_empty">${l === 'en' ? 'You have no titles in progress right now.' : 'No tienes obras en curso en este momento.'}</span>
      </div>
    `;
    return;
  }

  const esTodosLosTiempos = (typeof estado !== 'undefined' && estado.anioActivo === 'todos');

  listEl.innerHTML = candidatos.map(r => {
    const metaCol = (typeof obtenerMetaColorCategoria === 'function') ? obtenerMetaColorCategoria(r.categoria, r.subcategoria) : null;
    const info = clasificarSubcatOnGoing(r) || { emoji: getHeroIcon('film'), label: r.subcategoria || r.categoria, catKey: metaCol ? metaCol.key : 'peliculas' };
    const posterSrc = r.poster || 'data:image/svg+xml,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'100\' height=\'140\' fill=\'%23334155\'><rect width=\'100%\' height=\'100%\'/></svg>';
    const fechaIniRaw = (r.fechaInicio && r.fechaInicio !== 'Sin fecha') ? r.fechaInicio : (r.fecha_inicio && r.fecha_inicio !== 'Sin fecha' ? r.fecha_inicio : '');
    const creadorStr = r.creador ? `${r.creador} ${r.anio ? `(${r.anio})` : ''}` : (r.anio ? `(${r.anio})` : '');
    let fechaIniDisplay = '';
    if (fechaIniRaw) {
      const prefix = l === 'en' ? 'Since: ' : 'Desde: ';
      let d = '', m = '', y = '';
      const str = String(fechaIniRaw).trim();
      if (str.includes('/')) {
        const parts = str.split('/');
        if (parts.length === 3) {
          d = parts[0].padStart(2, '0');
          m = parts[1].padStart(2, '0');
          y = parts[2];
        }
      } else if (str.includes('-')) {
        const parts = str.split('-');
        if (parts.length === 3) {
          if (parts[0].length === 4) {
            y = parts[0];
            m = parts[1].padStart(2, '0');
            d = parts[2].padStart(2, '0');
          } else {
            d = parts[0].padStart(2, '0');
            m = parts[1].padStart(2, '0');
            y = parts[2];
          }
        }
      }
      if (d && m) {
        fechaIniDisplay = (esTodosLosTiempos && y) ? `${prefix}${d}/${m}/${y}` : `${prefix}${d}/${m}`;
      } else {
        fechaIniDisplay = `${prefix}${str}`;
      }
    }

    const esDlcCard = ((typeof esSubDlcJuegos === 'function') && esSubDlcJuegos(r.subcategoria)) || /\b(dlc|expansi[oó]n)\b/i.test(String(r.subcategoria || ''));
    const parentGameName = r.juegoBase || r.subtitulo || '';
    const displayTitulo = (esDlcCard && parentGameName && typeof formatearTituloDlcConJuego === 'function')
      ? formatearTituloDlcConJuego(r.titulo, parentGameName)
      : r.titulo;
    const catColorVar = metaCol ? metaCol.colorVar : 'var(--accent)';
    return `
      <div class="home-en-progreso-item-wrap" id="home-prog-wrap-${r.id}">
        <div class="home-en-progreso-item-date">${fechaIniDisplay || '&nbsp;'}</div>
        <div class="home-en-progreso-card" id="home-prog-${r.id}">
          <div class="home-en-progreso-poster-wrap" onclick="abrirFichaTecnica('${r.id}')" title="${l === 'en' ? 'View details' : 'Ver ficha técnica'}">
            <div class="poster-loading-placeholder">${displayTitulo}</div>
            <span class="home-en-progreso-subcat-icon-overlay" title="${info.label}">${info.emoji}</span>
            <button type="button" class="btn-eliminar-progreso-overlay" onclick="event.stopPropagation(); confirmarEliminarEnProgreso('${r.id}')" title="${l === 'en' ? 'Remove' : 'Eliminar'}" aria-label="${l === 'en' ? 'Remove' : 'Eliminar'}">
              ${getHeroIcon('x-mark', '', 17)}
            </button>
            ${r.poster ? `<img src="${optimizarUrlPoster(posterSrc, 'thumb')}" class="home-en-progreso-card-poster" alt="${displayTitulo}" loading="lazy" decoding="async" onload="this.classList.add('is-loaded')" onerror="this.style.display='none'">` : ''}
            <button type="button" class="btn-terminar-poster-overlay" onclick="event.stopPropagation(); abrirModalTerminarObra('${r.id}')" title="${l === 'en' ? 'Mark as finished & review' : 'Completar y calificar obra'}" aria-label="${l === 'en' ? 'Finish' : 'Terminar'}">
              ${getHeroIcon('check-circle', '', 22)}
            </button>
          </div>
          <div class="home-en-progreso-card-title" onclick="abrirFichaTecnica('${r.id}')" title="${displayTitulo}">${displayTitulo}</div>
          <div class="home-en-progreso-card-sub" title="${creadorStr}">${creadorStr || '—'}</div>
        </div>
      </div>
    `;
  }).join('');
}
window.renderizarObrasEnProgresoInicio = renderizarObrasEnProgresoInicio;

function confirmarEliminarEnProgreso(id) {
  const reg = (Array.isArray(estado.registros) ? estado.registros : []).find(r => String(r.id) === String(id));
  if (typeof confirmarEliminar === 'function') {
    confirmarEliminar(id, reg ? reg.titulo : '');
    const msgEl = document.getElementById('confirm-eliminar-mensaje');
    if (msgEl && reg && reg.titulo) {
      msgEl.innerHTML = `<strong>"${String(reg.titulo).replace(/</g, '&lt;').replace(/>/g, '&gt;')}"</strong>`;
    }
  }
}
window.confirmarEliminarEnProgreso = confirmarEliminarEnProgreso;


const CATS_DEFECTO = ['Peliculas', 'Documentales', 'Series', 'Musica', 'Juegos', 'Lecturas'];

function obtenerCategoriasOrdenadas(incluirOcultas = false) {
  let orden = (typeof userPrefs !== 'undefined' && userPrefs && Array.isArray(userPrefs.categoriasOrden)) ? [...userPrefs.categoriasOrden] : [...CATS_DEFECTO];
  CATS_DEFECTO.forEach(c => {
    if (!orden.includes(c)) orden.push(c);
  });
  orden = orden.filter(c => (typeof CONFIG !== 'undefined' && CONFIG[c]));
  if (!orden.length) orden = [...CATS_DEFECTO];

  const ocultas = (typeof userPrefs !== 'undefined' && userPrefs && Array.isArray(userPrefs.categoriasOcultas)) ? userPrefs.categoriasOcultas : [];
  if (incluirOcultas) {
    return orden;
  }
  return orden.filter(c => !ocultas.includes(c));
}
window.obtenerCategoriasOrdenadas = obtenerCategoriasOrdenadas;

const SUBS_LECTURAS_DEFECTO = ['Libros', 'Cómics', 'Mangas'];

function obtenerSubcategoriasLecturasOrdenadas(incluirOcultas = false) {
  let orden = (typeof userPrefs !== 'undefined' && userPrefs && Array.isArray(userPrefs.lecturasSubsOrden))
    ? [...userPrefs.lecturasSubsOrden]
    : [...SUBS_LECTURAS_DEFECTO];
  SUBS_LECTURAS_DEFECTO.forEach(s => {
    if (!orden.includes(s)) orden.push(s);
  });
  orden = orden.filter(s => SUBS_LECTURAS_DEFECTO.includes(s));
  if (!orden.length) orden = [...SUBS_LECTURAS_DEFECTO];

  const ocultas = (typeof userPrefs !== 'undefined' && userPrefs && Array.isArray(userPrefs.lecturasSubsOcultas))
    ? userPrefs.lecturasSubsOcultas
    : [];
  if (incluirOcultas) {
    return orden;
  }
  const filtradas = orden.filter(s => !ocultas.includes(s));
  return filtradas.length > 0 ? filtradas : orden;
}
window.obtenerSubcategoriasLecturasOrdenadas = obtenerSubcategoriasLecturasOrdenadas;

const ACCESO_RAPIDO_DEFECTO = [
  'Peliculas::Películas',
  'Peliculas::Cortometrajes',
  'Documentales::Documentales',
  'Documentales::Series Documentales',
  'Series::Temporadas',
  'Musica::Discos',
  'Juegos::Videojuegos',
  'Lecturas::Libros',
  'Lecturas::Cómics',
  'Lecturas::Mangas'
];

function obtenerOrdenAccesoRapido() {
  const saved = (typeof userPrefs !== 'undefined' && userPrefs && Array.isArray(userPrefs.accesoRapidoOrden))
    ? userPrefs.accesoRapidoOrden
    : [];
  if (saved.length) {
    const valid = saved.filter(k => ACCESO_RAPIDO_DEFECTO.includes(k));
    ACCESO_RAPIDO_DEFECTO.forEach(k => {
      if (!valid.includes(k)) valid.push(k);
    });
    return valid;
  }
  const cats = obtenerCategoriasOrdenadas(true);
  const subsLect = obtenerSubcategoriasLecturasOrdenadas(true);
  return [...ACCESO_RAPIDO_DEFECTO].sort((a, b) => {
    const [catA, subA] = a.split('::');
    const [catB, subB] = b.split('::');
    const cDiff = cats.indexOf(catA) - cats.indexOf(catB);
    if (cDiff !== 0) return cDiff;
    if (catA === 'Lecturas' && catB === 'Lecturas') {
      return subsLect.indexOf(subA) - subsLect.indexOf(subB);
    }
    return ACCESO_RAPIDO_DEFECTO.indexOf(a) - ACCESO_RAPIDO_DEFECTO.indexOf(b);
  });
}
window.obtenerOrdenAccesoRapido = obtenerOrdenAccesoRapido;

function sincronizarOrdenDesdeAccesoRapido(nuevoOrdenKeys) {
  if (!Array.isArray(nuevoOrdenKeys) || !nuevoOrdenKeys.length) return;
  if (typeof userPrefs === 'undefined' || !userPrefs) userPrefs = {};
  const valid = nuevoOrdenKeys.filter(k => ACCESO_RAPIDO_DEFECTO.includes(k));
  ACCESO_RAPIDO_DEFECTO.forEach(k => {
    if (!valid.includes(k)) valid.push(k);
  });
  userPrefs.accesoRapidoOrden = valid;

  const catsPrev = obtenerCategoriasOrdenadas(true);
  const catsNew = [];
  valid.forEach(k => {
    const cat = k.split('::')[0];
    if (cat && !catsNew.includes(cat)) catsNew.push(cat);
  });
  catsPrev.forEach(c => {
    if (!catsNew.includes(c)) catsNew.push(c);
  });
  userPrefs.categoriasOrden = catsNew;

  const lectPrev = obtenerSubcategoriasLecturasOrdenadas(true);
  const lectNew = [];
  valid.forEach(k => {
    const [cat, sub] = k.split('::');
    if (cat === 'Lecturas' && sub && !lectNew.includes(sub)) lectNew.push(sub);
  });
  lectPrev.forEach(s => {
    if (!lectNew.includes(s)) lectNew.push(s);
  });
  userPrefs.lecturasSubsOrden = lectNew;

  if (typeof guardarPreferenciasLocales === 'function') {
    guardarPreferenciasLocales();
  }
}
window.sincronizarOrdenDesdeAccesoRapido = sincronizarOrdenDesdeAccesoRapido;

function sincronizarAccesoRapidoDesdeCategorias() {
  if (typeof userPrefs === 'undefined' || !userPrefs) userPrefs = {};
  const cats = obtenerCategoriasOrdenadas(true);
  const subsLect = obtenerSubcategoriasLecturasOrdenadas(true);
  const prevAcc = obtenerOrdenAccesoRapido();
  userPrefs.accesoRapidoOrden = [...prevAcc].sort((a, b) => {
    const [catA, subA] = a.split('::');
    const [catB, subB] = b.split('::');
    const cDiff = cats.indexOf(catA) - cats.indexOf(catB);
    if (cDiff !== 0) return cDiff;
    if (catA === 'Lecturas' && catB === 'Lecturas') {
      return subsLect.indexOf(subA) - subsLect.indexOf(subB);
    }
    return prevAcc.indexOf(a) - prevAcc.indexOf(b);
  });
}

function esObraTerminada(r) {
  if (!r) return false;
  const fFin = r.fechaFin || r.fecha_fin;
  const fFinStr = String(fFin || '').trim();
  const fFinLower = fFinStr.toLowerCase();
  if (typeof esEnProgresoTexto === 'function' && esEnProgresoTexto(fFin)) return false;
  if (fFinLower.startsWith('aún') || fFinLower.startsWith('aun') || fFinLower.startsWith('still') || fFinLower.includes('progreso') || fFinLower.includes('progress')) return false;
  
  const admiteRango = (typeof subTieneRango === 'function') ? subTieneRango(r.categoria, r.subcategoria) : Boolean(r.fechaFin && r.fechaInicio);
  if (admiteRango) {
    if (!fFin || fFinLower === 'sin fecha' || fFinStr === '') return false;
    return true;
  }
  const fIni = r.fechaInicio || r.fecha_inicio;
  const fIniLower = String(fIni || '').trim().toLowerCase();
  if (typeof esEnProgresoTexto === 'function' && esEnProgresoTexto(fIni)) return false;
  if (fIniLower.startsWith('aún') || fIniLower.startsWith('aun') || fIniLower.startsWith('still')) return false;
  return Boolean((fFin && fFinLower !== 'sin fecha' && fFinStr !== '') || (fIni && fIniLower !== 'sin fecha' && String(fIni).trim() !== ''));
}
window.esObraTerminada = esObraTerminada;

let modoReordenarListasActivo = false;

function toggleModoReordenarListas() {
  modoReordenarListasActivo = !modoReordenarListasActivo;
  const btn = document.getElementById('btn-toggle-reordenar-listas');
  const panel = document.getElementById('contenedor-modo-reordenar-listas');
  const grid = document.getElementById('grid-stats');
  const iconIdle = document.getElementById('icon-reordenar-listas-idle');
  const iconActive = document.getElementById('icon-reordenar-listas-active');

  if (modoReordenarListasActivo) {
    if (btn) {
      btn.classList.add('active');
      btn.style.display = 'none';
    }
    if (iconIdle) iconIdle.style.display = 'none';
    if (iconActive) iconActive.style.display = 'block';
    if (panel) {
      panel.style.display = 'block';
      renderizarPanelReordenarListas();
    }
    if (grid) grid.style.display = 'none';
  } else {
    if (btn) {
      btn.classList.remove('active');
      btn.style.display = 'inline-flex';
    }
    if (iconIdle) iconIdle.style.display = 'block';
    if (iconActive) iconActive.style.display = 'none';
    if (panel) panel.style.display = 'none';
    if (grid) grid.style.display = 'grid';
    guardarPreferenciasLocales();
    renderizarStats();
    renderizarSubcategoriasResumenInicio();
    renderizarOpcionesAgregadoRapido();
    if (typeof estado !== 'undefined' && estado && estado.categoria === 'Lecturas' && typeof renderizarSubtabs === 'function') {
      renderizarSubtabs();
    }
  }
}
window.toggleModoReordenarListas = toggleModoReordenarListas;

function renderizarPanelReordenarListas() {
  const panel = document.getElementById('contenedor-modo-reordenar-listas');
  if (!panel) return;
  const l = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang) || 'es';
  const todasCats = obtenerCategoriasOrdenadas(true);
  const ocultas = new Set((typeof userPrefs !== 'undefined' && userPrefs && userPrefs.categoriasOcultas) || []);
  const subsLecturas = (typeof obtenerSubcategoriasLecturasOrdenadas === 'function')
    ? obtenerSubcategoriasLecturasOrdenadas(true)
    : ['Libros', 'Cómics', 'Mangas'];
  const subsLecturasOcultas = new Set((typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lecturasSubsOcultas) || []);

  panel.innerHTML = `
    <div class="reorder-panel-box">
      <div class="reorder-panel-header">
        <div class="reorder-panel-title">
          <span>${l === 'en' ? 'Reorder Categories' : 'Ordenar Categorías'}</span>
        </div>
      </div>
      <div class="reorder-items-list" id="lista-reordenar-items">
        ${todasCats.map((cat, idx) => {
          const cfg = CONFIG[cat] || { emoji: getHeroIcon('folder'), nombre: cat };
          const catNombre = (typeof I18N !== 'undefined' && I18N[l] && I18N[l].cats && I18N[l].cats[cat]) || cfg.nombre;
          const esOculta = ocultas.has(cat);
          return `
            <div class="reorder-item-row ${esOculta ? 'is-hidden' : ''}" draggable="true" data-cat="${cat}" data-idx="${idx}">
              <div class="reorder-handle" title="${l === 'en' ? 'Drag to move' : 'Arrastra para mover'}">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="9" cy="6" r="1.5"></circle>
                  <circle cx="15" cy="6" r="1.5"></circle>
                  <circle cx="9" cy="12" r="1.5"></circle>
                  <circle cx="15" cy="12" r="1.5"></circle>
                  <circle cx="9" cy="18" r="1.5"></circle>
                  <circle cx="15" cy="18" r="1.5"></circle>
                </svg>
              </div>
              <div class="reorder-cat-info">
                <span class="reorder-cat-emoji emoji-dyn">${cfg.emoji}</span>
                <span class="reorder-cat-name">${catNombre}</span>
                ${esOculta ? `<span class="reorder-badge-hidden">${l === 'en' ? 'Hidden' : 'Oculta'}</span>` : ''}
              </div>
              <div class="reorder-item-actions">
                <button type="button" class="btn-reorder-move" onclick="moverCategoriaPaso('${cat}', -1)" title="${l === 'en' ? 'Move up' : 'Subir'}" ${idx === 0 ? 'disabled' : ''}>
                  ${getHeroIcon('chevron-up', '', 14)}
                </button>
                <button type="button" class="btn-reorder-eye ${esOculta ? 'hidden-state' : ''}" onclick="toggleVisibilidadCategoria('${cat}')" title="${esOculta ? (l === 'en' ? 'Show category' : 'Mostrar categoría') : (l === 'en' ? 'Hide category' : 'Ocultar categoría')}">
                  ${esOculta ? `
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                      <line x1="1" y1="1" x2="23" y2="23"></line>
                    </svg>
                  ` : `
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                      <circle cx="12" cy="12" r="3"></circle>
                    </svg>
                  `}
                </button>
                <button type="button" class="btn-reorder-move" onclick="moverCategoriaPaso('${cat}', 1)" title="${l === 'en' ? 'Move down' : 'Bajar'}" ${idx === todasCats.length - 1 ? 'disabled' : ''}>
                  ${getHeroIcon('chevron-down', '', 14)}
                </button>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <!-- SECCIÓN REORDENAR SUBCATEGORÍAS DE LECTURAS -->
      <div class="reorder-subcat-section">
        <div class="reorder-subcat-title">
          <span>${l === 'en' ? 'Reading Subcategories' : 'Subcategorías de Lecturas'}</span>
        </div>
        <div class="reorder-items-list" id="lista-reordenar-subitems-lecturas">
          ${subsLecturas.map((subId, sIdx) => {
            const subMeta = (typeof obtenerMetaColorCategoria === 'function') ? obtenerMetaColorCategoria('Lecturas', subId) : null;
            const subObj = CONFIG.Lecturas?.subs?.find(s => s.id === subId);
            const subNombre = (typeof I18N !== 'undefined' && I18N[l]?.subs?.[subId]) || subObj?.nombre || subId;
            const esOcultaSub = subsLecturasOcultas.has(subId);
            return `
              <div class="reorder-item-row ${esOcultaSub ? 'is-hidden' : ''}" draggable="true" data-sub="${subId}" data-idx="${sIdx}">
                <div class="reorder-handle" title="${l === 'en' ? 'Drag to move' : 'Arrastra para mover'}">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="9" cy="6" r="1.5"></circle>
                    <circle cx="15" cy="6" r="1.5"></circle>
                    <circle cx="9" cy="12" r="1.5"></circle>
                    <circle cx="15" cy="12" r="1.5"></circle>
                    <circle cx="9" cy="18" r="1.5"></circle>
                    <circle cx="15" cy="18" r="1.5"></circle>
                  </svg>
                </div>
                <div class="reorder-cat-info">
                  <span class="reorder-cat-emoji emoji-dyn" style="color:${subMeta ? subMeta.colorVar : 'currentColor'};">${subObj?.emoji || getHeroIcon('book-open')}</span>
                  <span class="reorder-cat-name">${subNombre}</span>
                  ${esOcultaSub ? `<span class="reorder-badge-hidden">${l === 'en' ? 'Hidden' : 'Oculta'}</span>` : ''}
                </div>
                <div class="reorder-item-actions">
                  <button type="button" class="btn-reorder-move" onclick="moverSubcategoriaLecturasPaso('${subId}', -1)" title="${l === 'en' ? 'Move up' : 'Subir'}" ${sIdx === 0 ? 'disabled' : ''}>
                    ${getHeroIcon('chevron-up', '', 14)}
                  </button>
                  <button type="button" class="btn-reorder-eye ${esOcultaSub ? 'hidden-state' : ''}" onclick="toggleVisibilidadSubcategoriaLecturas('${subId}')" title="${esOcultaSub ? (l === 'en' ? 'Show subcategory' : 'Mostrar subcategoría') : (l === 'en' ? 'Hide subcategory' : 'Ocultar subcategoría')}">
                    ${esOcultaSub ? `
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                        <line x1="1" y1="1" x2="23" y2="23"></line>
                      </svg>
                    ` : `
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                        <circle cx="12" cy="12" r="3"></circle>
                      </svg>
                    `}
                  </button>
                  <button type="button" class="btn-reorder-move" onclick="moverSubcategoriaLecturasPaso('${subId}', 1)" title="${l === 'en' ? 'Move down' : 'Bajar'}" ${sIdx === subsLecturas.length - 1 ? 'disabled' : ''}>
                    ${getHeroIcon('chevron-down', '', 14)}
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <div class="reorder-panel-footer">
        <button type="button" class="btn-reorder-done" onclick="toggleModoReordenarListas()">
          <span class="emoji-dyn">${getHeroIcon('check', '', 14)}</span>
          <span>${l === 'en' ? 'Done' : 'Listo'}</span>
        </button>
      </div>
    </div>
  `;

  iniciarEventosDragDropReordenar();
}
window.renderizarPanelReordenarListas = renderizarPanelReordenarListas;

function configurarDragDropContainerReordenar(containerId, dataAttr, onGuardar) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const items = container.querySelectorAll('.reorder-item-row');
  let draggedItem = null;

  items.forEach(item => {
    item.addEventListener('dragstart', e => {
      draggedItem = item;
      item.classList.add('is-dragging');
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', item.dataset[dataAttr] || '');
      }
    });

    item.addEventListener('dragend', () => {
      item.classList.remove('is-dragging');
      items.forEach(it => it.classList.remove('drag-over-top', 'drag-over-bottom'));
      onGuardar();
    });

    item.addEventListener('dragover', e => {
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
      if (!draggedItem || draggedItem === item) return;
      const rect = item.getBoundingClientRect();
      const mid = rect.top + rect.height / 2;
      if (e.clientY < mid) {
        item.classList.add('drag-over-top');
        item.classList.remove('drag-over-bottom');
      } else {
        item.classList.add('drag-over-bottom');
        item.classList.remove('drag-over-top');
      }
    });

    item.addEventListener('dragleave', () => {
      item.classList.remove('drag-over-top', 'drag-over-bottom');
    });

    item.addEventListener('drop', e => {
      e.preventDefault();
      if (!draggedItem || draggedItem === item) return;
      const rect = item.getBoundingClientRect();
      const mid = rect.top + rect.height / 2;
      if (e.clientY < mid) {
        container.insertBefore(draggedItem, item);
      } else {
        container.insertBefore(draggedItem, item.nextSibling);
      }
      onGuardar();
      renderizarPanelReordenarListas();
    });
  });

  // Touch drag support para móviles
  let touchDraggedItem = null;
  items.forEach(item => {
    const handle = item.querySelector('.reorder-handle');
    if (!handle) return;
    handle.addEventListener('touchstart', () => {
      touchDraggedItem = item;
      item.classList.add('is-dragging');
    }, { passive: true });

    handle.addEventListener('touchmove', e => {
      if (!touchDraggedItem) return;
      const touch = e.touches[0];
      const targetElem = document.elementFromPoint(touch.clientX, touch.clientY);
      const row = targetElem?.closest('.reorder-item-row');
      if (row && row !== touchDraggedItem && row.parentNode === container) {
        const rect = row.getBoundingClientRect();
        const mid = rect.top + rect.height / 2;
        if (touch.clientY < mid) {
          container.insertBefore(touchDraggedItem, row);
        } else {
          container.insertBefore(touchDraggedItem, row.nextSibling);
        }
      }
    }, { passive: true });

    handle.addEventListener('touchend', () => {
      if (touchDraggedItem) {
        touchDraggedItem.classList.remove('is-dragging');
        touchDraggedItem = null;
        onGuardar();
        renderizarPanelReordenarListas();
      }
    });
  });
}

function iniciarEventosDragDropReordenar() {
  configurarDragDropContainerReordenar('lista-reordenar-items', 'cat', guardarNuevoOrdenDesdeDOM);
  configurarDragDropContainerReordenar('lista-reordenar-subitems-lecturas', 'sub', guardarNuevoOrdenSubcategoriasLecturasDesdeDOM);
}

function guardarNuevoOrdenDesdeDOM() {
  const container = document.getElementById('lista-reordenar-items');
  if (!container) return;
  const rows = container.querySelectorAll('.reorder-item-row');
  const nuevoOrden = Array.from(rows).map(r => r.dataset.cat).filter(Boolean);
  if (nuevoOrden.length) {
    if (typeof userPrefs === 'undefined' || !userPrefs) userPrefs = {};
    userPrefs.categoriasOrden = nuevoOrden;
    sincronizarAccesoRapidoDesdeCategorias();
    guardarPreferenciasLocales();
  }
}

function guardarNuevoOrdenSubcategoriasLecturasDesdeDOM() {
  const container = document.getElementById('lista-reordenar-subitems-lecturas');
  if (!container) return;
  const rows = container.querySelectorAll('.reorder-item-row');
  const nuevoOrden = Array.from(rows).map(r => r.dataset.sub).filter(Boolean);
  if (nuevoOrden.length) {
    if (typeof userPrefs === 'undefined' || !userPrefs) userPrefs = {};
    userPrefs.lecturasSubsOrden = nuevoOrden;
    sincronizarAccesoRapidoDesdeCategorias();
    guardarPreferenciasLocales();
  }
}

function moverCategoriaPaso(cat, paso) {
  const todas = obtenerCategoriasOrdenadas(true);
  const idx = todas.indexOf(cat);
  if (idx === -1) return;
  const nuevoIdx = idx + paso;
  if (nuevoIdx < 0 || nuevoIdx >= todas.length) return;
  todas.splice(idx, 1);
  todas.splice(nuevoIdx, 0, cat);
  if (typeof userPrefs === 'undefined' || !userPrefs) userPrefs = {};
  userPrefs.categoriasOrden = todas;
  sincronizarAccesoRapidoDesdeCategorias();
  guardarPreferenciasLocales();
  renderizarPanelReordenarListas();
}
window.moverCategoriaPaso = moverCategoriaPaso;

function toggleVisibilidadCategoria(cat) {
  if (typeof userPrefs === 'undefined' || !userPrefs) userPrefs = {};
  if (!Array.isArray(userPrefs.categoriasOcultas)) userPrefs.categoriasOcultas = [];
  const idx = userPrefs.categoriasOcultas.indexOf(cat);
  if (idx !== -1) {
    userPrefs.categoriasOcultas.splice(idx, 1);
  } else {
    const todas = obtenerCategoriasOrdenadas(true);
    if (userPrefs.categoriasOcultas.length >= todas.length - 1) {
      if (typeof mostrarToastPersonalizado === 'function') {
        mostrarToastPersonalizado(userPrefs.lang === 'en' ? 'At least one category must remain visible' : 'Al menos una categoría debe permanecer visible');
      }
      return;
    }
    userPrefs.categoriasOcultas.push(cat);
  }
  guardarPreferenciasLocales();
  renderizarPanelReordenarListas();
}
window.toggleVisibilidadCategoria = toggleVisibilidadCategoria;

function moverSubcategoriaLecturasPaso(subId, paso) {
  const todas = (typeof obtenerSubcategoriasLecturasOrdenadas === 'function')
    ? obtenerSubcategoriasLecturasOrdenadas(true)
    : ['Libros', 'Cómics', 'Mangas'];
  const idx = todas.indexOf(subId);
  if (idx === -1) return;
  const nuevoIdx = idx + paso;
  if (nuevoIdx < 0 || nuevoIdx >= todas.length) return;
  todas.splice(idx, 1);
  todas.splice(nuevoIdx, 0, subId);
  if (typeof userPrefs === 'undefined' || !userPrefs) userPrefs = {};
  userPrefs.lecturasSubsOrden = todas;
  sincronizarAccesoRapidoDesdeCategorias();
  guardarPreferenciasLocales();
  renderizarPanelReordenarListas();
}
window.moverSubcategoriaLecturasPaso = moverSubcategoriaLecturasPaso;

function toggleVisibilidadSubcategoriaLecturas(subId) {
  if (typeof userPrefs === 'undefined' || !userPrefs) userPrefs = {};
  if (!Array.isArray(userPrefs.lecturasSubsOcultas)) userPrefs.lecturasSubsOcultas = [];
  const idx = userPrefs.lecturasSubsOcultas.indexOf(subId);
  if (idx !== -1) {
    userPrefs.lecturasSubsOcultas.splice(idx, 1);
  } else {
    const todas = (typeof obtenerSubcategoriasLecturasOrdenadas === 'function')
      ? obtenerSubcategoriasLecturasOrdenadas(true)
      : ['Libros', 'Cómics', 'Mangas'];
    if (userPrefs.lecturasSubsOcultas.length >= todas.length - 1) {
      if (typeof mostrarToastPersonalizado === 'function') {
        mostrarToastPersonalizado(userPrefs.lang === 'en' ? 'At least one reading subcategory must remain visible' : 'Al menos una subcategoría de lectura debe permanecer visible');
      }
      return;
    }
    userPrefs.lecturasSubsOcultas.push(subId);
  }
  guardarPreferenciasLocales();
  renderizarPanelReordenarListas();
}
window.toggleVisibilidadSubcategoriaLecturas = toggleVisibilidadSubcategoriaLecturas;

function renderizarOpcionesAgregadoRapido() {
  const grid = document.getElementById('modal-quick-add-grid');
  if (!grid) return;
  const l = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang) || 'es';
  const catsVisibles = obtenerCategoriasOrdenadas(false);
  const subsLecturasVisibles = (typeof obtenerSubcategoriasLecturasOrdenadas === 'function')
    ? obtenerSubcategoriasLecturasOrdenadas(false)
    : ['Libros', 'Cómics', 'Mangas'];

  const opciones = [
    { cat: 'Peliculas', sub: 'Películas', emoji: getHeroIcon('clapperboard'), label: (l === 'en' ? 'Movie' : 'Película') },
    { cat: 'Peliculas', sub: 'Cortometrajes', emoji: getHeroIcon('short-film'), label: (l === 'en' ? 'Short Film' : 'Cortometraje') },
    { cat: 'Documentales', sub: 'Documentales', emoji: getHeroIcon('video-camera'), label: (l === 'en' ? 'Documentary' : 'Documental') },
    { cat: 'Documentales', sub: 'Series Documentales', emoji: getHeroIcon('docuseries'), label: (l === 'en' ? 'Docuseries' : 'Docuserie') },
    { cat: 'Series', sub: 'Temporadas', emoji: getHeroIcon('rectangle-stack'), label: (l === 'en' ? 'Series / Season' : 'Serie / Temp.') },
    { cat: 'Musica', sub: 'Discos', emoji: getHeroIcon('disc'), label: (l === 'en' ? 'Album' : 'Disco') },
    { cat: 'Musica', sub: 'Artistas/Grupos', emoji: getHeroIcon('microphone'), label: (l === 'en' ? 'Artist' : 'Artista') },
    { cat: 'Juegos', sub: 'Videojuegos', emoji: getHeroIcon('gamepad'), label: (l === 'en' ? 'Video Game' : 'Videojuego') },
    { cat: 'Lecturas', sub: 'Libros', emoji: getHeroIcon('book'), label: (l === 'en' ? 'Book' : 'Libro') },
    { cat: 'Lecturas', sub: 'Cómics', emoji: getHeroIcon('comic-boom'), label: (l === 'en' ? 'Comic' : 'Cómic') },
    { cat: 'Lecturas', sub: 'Mangas', emoji: getHeroIcon('manga'), label: (l === 'en' ? 'Manga' : 'Manga') }
  ];

  const opsFiltradas = opciones.filter(op => {
    if (!catsVisibles.includes(op.cat)) return false;
    if (op.cat === 'Lecturas' && !subsLecturasVisibles.includes(op.sub)) return false;
    return true;
  });

  const ordenAcceso = obtenerOrdenAccesoRapido();
  opsFiltradas.sort((a, b) => {
    const ia = ordenAcceso.indexOf(`${a.cat}::${a.sub}`);
    const ib = ordenAcceso.indexOf(`${b.cat}::${b.sub}`);
    return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
  });

  grid.innerHTML = opsFiltradas.map(op => {
    const metaCol = (typeof obtenerMetaColorCategoria === 'function') ? obtenerMetaColorCategoria(op.cat, op.sub) : null;
    const catClass = metaCol ? `btn-quick-${metaCol.key}` : '';
    return `<button type="button" class="btn-quick-sub ${catClass}" onclick="ejecutarAgregadoRapido('${op.cat}', '${op.sub}')"><span class="emoji-dyn">${op.emoji}</span> <span>${op.label}</span></button>`;
  }).join('');
}
window.renderizarOpcionesAgregadoRapido = renderizarOpcionesAgregadoRapido;

function iniciarLongPressDragAccesoRapido(cont) {
  if (!cont || cont.dataset.dragInit === '1') return;
  cont.dataset.dragInit = '1';

  let activePointerId = null;
  let pressBtn = null;
  let startX = 0;
  let startY = 0;
  let longPressTimer = null;
  let dragging = false;
  let ghost = null;
  let offsetX = 0;
  let offsetY = 0;
  let justDraggedUntil = 0;

  const removeListeners = () => {
    window.removeEventListener('pointermove', onPointerMove, { passive: false });
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
  };

  const cleanupPress = () => {
    if (longPressTimer) {
      clearTimeout(longPressTimer);
      longPressTimer = null;
    }
    if (ghost && ghost.parentNode) ghost.parentNode.removeChild(ghost);
    ghost = null;
    if (pressBtn) pressBtn.classList.remove('is-drag-placeholder');
    cont.classList.remove('is-reordering');
    window._accesoRapidoDragging = false;
    activePointerId = null;
    pressBtn = null;
    dragging = false;
    removeListeners();
  };

  const activarDrag = () => {
    if (!pressBtn) return;
    dragging = true;
    window._accesoRapidoDragging = true;
    cont.classList.add('is-reordering');
    const rect = pressBtn.getBoundingClientRect();
    offsetX = startX - rect.left;
    offsetY = startY - rect.top;

    ghost = pressBtn.cloneNode(true);
    ghost.classList.add('home-indice-drag-ghost');
    ghost.style.width = `${rect.width}px`;
    ghost.style.height = `${rect.height}px`;
    ghost.style.left = `${rect.left}px`;
    ghost.style.top = `${rect.top}px`;
    document.body.appendChild(ghost);

    pressBtn.classList.add('is-drag-placeholder');
    if (navigator.vibrate) {
      try { navigator.vibrate(18); } catch (_) {}
    }
  };

  const onPointerMove = (e) => {
    if (e.pointerId !== activePointerId) return;
    if (!dragging) {
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 8) {
        cleanupPress();
      }
      return;
    }
    e.preventDefault();
    if (ghost) {
      ghost.style.left = `${e.clientX - offsetX}px`;
      ghost.style.top = `${e.clientY - offsetY}px`;
    }
    const btns = Array.from(cont.querySelectorAll('.home-indice-btn'));
    let targetBtn = btns.find(b => {
      const r = b.getBoundingClientRect();
      return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    });
    if (!targetBtn) {
      let bestDist = 56;
      btns.forEach(b => {
        const r = b.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const d = Math.hypot(e.clientX - cx, e.clientY - cy);
        if (d < bestDist) {
          bestDist = d;
          targetBtn = b;
        }
      });
    }
    if (targetBtn && targetBtn !== pressBtn) {
      const idxTarget = btns.indexOf(targetBtn);
      const idxDrag = btns.indexOf(pressBtn);
      if (idxTarget < idxDrag) {
        cont.insertBefore(pressBtn, targetBtn);
      } else {
        cont.insertBefore(pressBtn, targetBtn.nextSibling);
      }
    }
  };

  const onPointerUp = (e) => {
    if (e.pointerId !== activePointerId) return;
    if (dragging) {
      justDraggedUntil = Date.now() + 350;
      const nuevoOrdenKeys = Array.from(cont.querySelectorAll('.home-indice-btn'))
        .map(b => b.dataset.key)
        .filter(Boolean);
      cleanupPress();
      if (nuevoOrdenKeys.length) {
        sincronizarOrdenDesdeAccesoRapido(nuevoOrdenKeys);
        renderizarSubcategoriasResumenInicio();
        if (typeof renderizarStats === 'function') renderizarStats();
        if (typeof renderizarBotonesCategoriasStatsPerfil === 'function') renderizarBotonesCategoriasStatsPerfil();
        if (typeof renderizarOpcionesAgregadoRapido === 'function') renderizarOpcionesAgregadoRapido();
      }
    } else {
      cleanupPress();
    }
  };

  cont.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const btn = e.target.closest('.home-indice-btn');
    if (!btn || !cont.contains(btn)) return;
    cleanupPress();
    activePointerId = e.pointerId;
    pressBtn = btn;
    startX = e.clientX;
    startY = e.clientY;
    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    longPressTimer = setTimeout(activarDrag, 350);
  });

  cont.addEventListener('contextmenu', (e) => {
    if (dragging || Date.now() < justDraggedUntil) {
      e.preventDefault();
    }
  });

  cont.addEventListener('click', (e) => {
    if (Date.now() < justDraggedUntil) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
}

function renderizarSubcategoriasResumenInicio() {
  const cont = document.getElementById('home-subcats-summary-pills');
  if (!cont) return;
  const l = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang) || 'es';
  const catsVisibles = obtenerCategoriasOrdenadas(false);
  const subsLecturasVisibles = (typeof obtenerSubcategoriasLecturasOrdenadas === 'function')
    ? obtenerSubcategoriasLecturasOrdenadas(false)
    : ['Libros', 'Cómics', 'Mangas'];
  const ordenAcceso = obtenerOrdenAccesoRapido();

  const listaSubcats = [
    { cat: 'Peliculas', sub: 'Películas', emoji: getHeroIcon('clapperboard'), label: (l === 'en' ? 'Movies' : 'Películas') },
    { cat: 'Documentales', sub: 'Documentales', emoji: getHeroIcon('video-camera'), label: (l === 'en' ? 'Documentaries' : 'Documentales') },
    { cat: 'Series', sub: 'Temporadas', emoji: getHeroIcon('tv'), label: (l === 'en' ? 'Series' : 'Series') },
    { cat: 'Musica', sub: 'Discos', emoji: getHeroIcon('musical-note'), label: (l === 'en' ? 'Music' : 'Música') },
    { cat: 'Juegos', sub: 'Videojuegos', emoji: getHeroIcon('gamepad'), label: (l === 'en' ? 'Games' : 'Juegos') },
    { cat: 'Lecturas', sub: 'Libros', emoji: getHeroIcon('book'), label: (l === 'en' ? 'Books' : 'Libros') },
    { cat: 'Lecturas', sub: 'Cómics', emoji: getHeroIcon('comic-boom'), label: (l === 'en' ? 'Comics' : 'Cómics') },
    { cat: 'Lecturas', sub: 'Mangas', emoji: getHeroIcon('manga'), label: (l === 'en' ? 'Manga' : 'Mangas') }
  ];

  const listaAccesoRapido = [
    { cat: 'Peliculas', sub: 'Películas', emoji: getHeroIcon('clapperboard'), label: (l === 'en' ? 'Movies' : 'Películas') },
    { cat: 'Peliculas', sub: 'Cortometrajes', emoji: getHeroIcon('short-film'), label: (l === 'en' ? 'Shorts' : 'Cortos') },
    { cat: 'Documentales', sub: 'Documentales', emoji: getHeroIcon('video-camera'), label: (l === 'en' ? 'Docs' : 'Documentales') },
    { cat: 'Documentales', sub: 'Series Documentales', emoji: getHeroIcon('docuseries'), label: 'Docuseries' },
    { cat: 'Series', sub: 'Temporadas', emoji: getHeroIcon('tv'), label: 'Series' },
    { cat: 'Musica', sub: 'Discos', emoji: getHeroIcon('musical-note'), label: (l === 'en' ? 'Music' : 'Música') },
    { cat: 'Juegos', sub: 'Videojuegos', emoji: getHeroIcon('gamepad'), label: (l === 'en' ? 'Games' : 'Juegos') },
    { cat: 'Lecturas', sub: 'Libros', emoji: getHeroIcon('book'), label: (l === 'en' ? 'Books' : 'Libros') },
    { cat: 'Lecturas', sub: 'Cómics', emoji: getHeroIcon('comic-boom'), label: (l === 'en' ? 'Comics' : 'Cómics') },
    { cat: 'Lecturas', sub: 'Mangas', emoji: getHeroIcon('manga'), label: (l === 'en' ? 'Manga' : 'Mangas') }
  ];

  const ocultasAcceso = (typeof userPrefs !== 'undefined' && userPrefs && Array.isArray(userPrefs.accesoRapidoOcultas))
    ? userPrefs.accesoRapidoOcultas
    : [];

  const filtrarYOrdenar = (arr, aplicarOcultas = false) => arr.filter(s => {
    if (!catsVisibles.includes(s.cat)) return false;
    if (s.cat === 'Lecturas' && !subsLecturasVisibles.includes(s.sub)) return false;
    if (aplicarOcultas && ocultasAcceso.includes(`${s.cat}::${s.sub}`)) return false;
    return true;
  }).sort((a, b) => {
    const ia = ordenAcceso.indexOf(`${a.cat}::${a.sub}`);
    const ib = ordenAcceso.indexOf(`${b.cat}::${b.sub}`);
    return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
  });

  const accesoFiltrado = filtrarYOrdenar(listaAccesoRapido, true);
  const subcatsFiltradas = filtrarYOrdenar(listaSubcats, false);

  const htmlPills = accesoFiltrado.map(s => {
    const metaCol = (typeof obtenerMetaColorCategoria === 'function') ? obtenerMetaColorCategoria(s.cat, s.sub) : null;
    const catClass = metaCol ? `home-indice-${metaCol.key}` : '';
    const key = `${s.cat}::${s.sub}`;
    return `
      <button type="button" class="home-indice-btn ${catClass}" data-cat="${s.cat}" data-sub="${s.sub}" data-key="${key}" onclick="ejecutarAgregadoRapido('${s.cat}', '${s.sub}')" title="${s.label}">
        <span class="home-indice-icon emoji-dyn">${s.emoji}</span>
        <span class="home-indice-name">${s.label}</span>
      </button>
    `;
  }).join('');
  cont.innerHTML = htmlPills;
  iniciarLongPressDragAccesoRapido(cont);

  const contDisc = document.getElementById('discover-subcats-summary-pills');
  if (contDisc) {
    if (!estado.discoverIndiceCat && subcatsFiltradas.length) {
      estado.discoverIndiceCat = subcatsFiltradas[0].cat;
      estado.discoverIndiceSub = subcatsFiltradas[0].sub;
    }
    contDisc.innerHTML = subcatsFiltradas.map(s => {
      const metaCol = (typeof obtenerMetaColorCategoria === 'function') ? obtenerMetaColorCategoria(s.cat, s.sub) : null;
      const catClass = metaCol ? `home-indice-${metaCol.key}` : '';
      const isAct = (estado.discoverIndiceCat === s.cat && estado.discoverIndiceSub === s.sub);
      return `
        <button type="button" class="home-indice-btn ${catClass} ${isAct ? 'active' : ''}" data-dcat="${s.cat}" data-dsub="${s.sub}" onclick="seleccionarIndiceDiscover('${s.cat}', '${s.sub}')" title="${s.label}">
          <span class="home-indice-icon emoji-dyn">${s.emoji}</span>
          <span class="home-indice-name">${s.label}</span>
        </button>
      `;
    }).join('');
  }
}

let _accesoRapidoEditDraftOcultas = [];

function obtenerListaAccesoRapidoEditable_() {
  const l = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang) || 'es';
  const catsVisibles = obtenerCategoriasOrdenadas(false);
  const subsLecturasVisibles = (typeof obtenerSubcategoriasLecturasOrdenadas === 'function')
    ? obtenerSubcategoriasLecturasOrdenadas(false)
    : ['Libros', 'Cómics', 'Mangas'];
  const ordenAcceso = obtenerOrdenAccesoRapido();

  const lista = [
    { cat: 'Peliculas', sub: 'Películas', emoji: getHeroIcon('clapperboard'), label: (l === 'en' ? 'Movies' : 'Películas') },
    { cat: 'Peliculas', sub: 'Cortometrajes', emoji: getHeroIcon('short-film'), label: (l === 'en' ? 'Shorts' : 'Cortos') },
    { cat: 'Documentales', sub: 'Documentales', emoji: getHeroIcon('video-camera'), label: (l === 'en' ? 'Docs' : 'Documentales') },
    { cat: 'Documentales', sub: 'Series Documentales', emoji: getHeroIcon('docuseries'), label: 'Docuseries' },
    { cat: 'Series', sub: 'Temporadas', emoji: getHeroIcon('tv'), label: 'Series' },
    { cat: 'Musica', sub: 'Discos', emoji: getHeroIcon('musical-note'), label: (l === 'en' ? 'Music' : 'Música') },
    { cat: 'Juegos', sub: 'Videojuegos', emoji: getHeroIcon('gamepad'), label: (l === 'en' ? 'Games' : 'Juegos') },
    { cat: 'Lecturas', sub: 'Libros', emoji: getHeroIcon('book'), label: (l === 'en' ? 'Books' : 'Libros') },
    { cat: 'Lecturas', sub: 'Cómics', emoji: getHeroIcon('comic-boom'), label: (l === 'en' ? 'Comics' : 'Cómics') },
    { cat: 'Lecturas', sub: 'Mangas', emoji: getHeroIcon('manga'), label: (l === 'en' ? 'Manga' : 'Mangas') }
  ];

  return lista.filter(s => {
    if (!catsVisibles.includes(s.cat)) return false;
    if (s.cat === 'Lecturas' && !subsLecturasVisibles.includes(s.sub)) return false;
    return true;
  }).sort((a, b) => {
    const ia = ordenAcceso.indexOf(`${a.cat}::${a.sub}`);
    const ib = ordenAcceso.indexOf(`${b.cat}::${b.sub}`);
    return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
  });
}

function renderizarListaEditarAccesoRapido_() {
  const listEl = document.getElementById('quick-access-edit-list');
  const countEl = document.getElementById('quick-access-edit-count');
  if (!listEl) return;

  const items = obtenerListaAccesoRapidoEditable_();
  const activosCount = items.filter(s => !_accesoRapidoEditDraftOcultas.includes(`${s.cat}::${s.sub}`)).length;
  if (countEl) countEl.textContent = `${activosCount}/${items.length}`;

  listEl.innerHTML = items.map(s => {
    const key = `${s.cat}::${s.sub}`;
    const isOn = !_accesoRapidoEditDraftOcultas.includes(key);
    const metaCol = (typeof obtenerMetaColorCategoria === 'function') ? obtenerMetaColorCategoria(s.cat, s.sub) : null;
    const iconColor = metaCol ? `var(${metaCol.colorVar})` : 'var(--accent)';
    return `
      <div class="quick-access-edit-row ${isOn ? 'is-on' : 'is-off'}" onclick="toggleSubcatAccesoRapido_('${key}')">
        <div class="quick-access-edit-left">
          <span class="quick-access-edit-icon" style="color:${iconColor};">${s.emoji}</span>
          <span class="quick-access-edit-label">${s.label}</span>
        </div>
        <span class="quick-access-edit-check" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px;"><path d="m4.5 12.75 6 6 9-13.5"/></svg>
        </span>
      </div>
    `;
  }).join('');
}

function toggleSubcatAccesoRapido_(key) {
  const items = obtenerListaAccesoRapidoEditable_();
  const validKeys = items.map(s => `${s.cat}::${s.sub}`);
  const idx = _accesoRapidoEditDraftOcultas.indexOf(key);
  if (idx === -1) {
    const activosCount = validKeys.filter(k => !_accesoRapidoEditDraftOcultas.includes(k)).length;
    if (activosCount <= 1) {
      const l = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang) || 'es';
      if (typeof mostrarToast === 'function') {
        mostrarToast(l === 'en' ? 'Keep at least 1 subcategory selected' : 'Deja al menos 1 subcategoría seleccionada', 'info');
      }
      return;
    }
    _accesoRapidoEditDraftOcultas.push(key);
  } else {
    _accesoRapidoEditDraftOcultas.splice(idx, 1);
  }
  renderizarListaEditarAccesoRapido_();
}
window.toggleSubcatAccesoRapido_ = toggleSubcatAccesoRapido_;

function abrirModalEditarAccesoRapido() {
  const l = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang) || 'es';
  _accesoRapidoEditDraftOcultas = Array.isArray(userPrefs?.accesoRapidoOcultas)
    ? [...userPrefs.accesoRapidoOcultas]
    : [];

  let modal = document.getElementById('modal-editar-acceso-rapido');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'modal-editar-acceso-rapido';
    modal.className = 'modal-overlay';
    modal.style.display = 'none';
    modal.onclick = (e) => { if (e.target === modal) cerrarModalEditarAccesoRapido(); };
    document.body.appendChild(modal);
  }

  modal.innerHTML = `
    <div class="modal-box" style="max-width:380px;">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;">
        <div style="display:flex;align-items:baseline;gap:8px;min-width:0;">
          <h3 style="margin:0;color:var(--text);font-size:1.05rem;">${l === 'en' ? 'Edit Quick Access' : 'Editar Acceso Rápido'}</h3>
          <span id="quick-access-edit-count" style="font-size:0.76rem;color:var(--muted);font-weight:600;"></span>
        </div>
        <button type="button" class="btn-reading-time-close" onclick="cerrarModalEditarAccesoRapido()" aria-label="${l === 'en' ? 'Close' : 'Cerrar'}">
          ${getHeroIcon('x-mark', '', 20)}
        </button>
      </div>
      <div id="quick-access-edit-list" class="quick-access-edit-list"></div>
      <div class="modal-actions" style="margin-top:16px;">
        <button type="button" class="btn-modal-cancel" onclick="cerrarModalEditarAccesoRapido()">${l === 'en' ? 'Cancel' : 'Cancelar'}</button>
        <button type="button" class="btn-modal-save" onclick="guardarModalEditarAccesoRapido_()">${l === 'en' ? 'Save' : 'Guardar'}</button>
      </div>
    </div>
  `;

  renderizarListaEditarAccesoRapido_();
  modal.style.display = 'flex';
}
window.abrirModalEditarAccesoRapido = abrirModalEditarAccesoRapido;

function cerrarModalEditarAccesoRapido() {
  const modal = document.getElementById('modal-editar-acceso-rapido');
  if (modal) modal.style.display = 'none';
}
window.cerrarModalEditarAccesoRapido = cerrarModalEditarAccesoRapido;

function guardarModalEditarAccesoRapido_() {
  if (typeof userPrefs === 'undefined' || !userPrefs) userPrefs = {};
  userPrefs.accesoRapidoOcultas = [..._accesoRapidoEditDraftOcultas];
  if (typeof guardarPreferenciasLocales === 'function') {
    guardarPreferenciasLocales(true);
  }
  renderizarSubcategoriasResumenInicio();
  cerrarModalEditarAccesoRapido();
}
window.guardarModalEditarAccesoRapido_ = guardarModalEditarAccesoRapido_;

function renderizarRachasActualesInicio() {
  const cont = document.getElementById('home-streaks-summary-cards');
  const badgeGlobal = document.getElementById('home-streaks-global-badge');
  if (!cont) return;

  const l = userPrefs.lang || 'es';
  if (badgeGlobal) {
    badgeGlobal.textContent = (l === 'en' ? 'Movies · Music · Reading' : 'Películas · Música · Lectura');
  }

  const rPeliculas = calcularRachaPeliculas(estado.registros);
  const rMusica = calcularRachaDiscos(estado.registros);
  const rLectura = calcularRachaLectura();

  const mapaTiempos = typeof obtenerMapaTiemposLectura === 'function' ? obtenerMapaTiemposLectura() : {};
  const hoyStr = (typeof obtenerFechaHoyStr === 'function') ? obtenerFechaHoyStr() : '';
  let tiempoHoyObj = mapaTiempos[hoyStr];
  if (!tiempoHoyObj && hoyStr) {
    const hoyIdx = (typeof fechaStrToDayIndex === 'function') ? fechaStrToDayIndex(hoyStr) : null;
    if (hoyIdx !== null) {
      for (const k of Object.keys(mapaTiempos)) {
        if (fechaStrToDayIndex(k) === hoyIdx) {
          tiempoHoyObj = mapaTiempos[k];
          break;
        }
      }
    }
  }
  const tiempoHoyTxt = (typeof tiempoHoyObj === 'string') ? tiempoHoyObj : (tiempoHoyObj?.texto || '');

  cont.innerHTML = `
    <div class="home-streaks-strip">
      <!-- 1. Películas -->
      <div class="home-streak-col col-pelis ${rPeliculas.rachaActual > 0 ? 'has-streak' : 'is-zero'} ${rPeliculas.esActivaHoy ? 'active' : ''}" onclick="cambiarCat('Peliculas', 'Películas')" title="${l === 'en' ? 'View movies' : 'Ver películas'}">
        <div class="home-streak-col-header">
          <span class="home-streak-cat-icon icon-pelis">${getHeroIcon("clapperboard", "", 14)}</span>
          <span class="home-streak-cat-name">${l === 'en' ? 'Movies' : 'Películas'}</span>
        </div>
        <div class="home-streak-col-stat">
          <span class="home-streak-flame ${rPeliculas.esActivaHoy ? 'active' : ''}">${getHeroIcon("fire", "", 15)}</span>
          <span class="home-streak-val">${rPeliculas.rachaActual}</span>
          <span class="home-streak-unit">${rPeliculas.rachaActual === 1 ? (l === 'en' ? 'day' : 'día') : (l === 'en' ? 'days' : 'días')}</span>
        </div>
        <div class="home-streak-col-action">
          <button type="button" class="btn-streak-icon-plain ${rPeliculas.esActivaHoy ? 'done' : ''}" onclick="event.stopPropagation(); ejecutarAgregadoRapido('Peliculas', 'Películas')" title="${rPeliculas.esActivaHoy ? (l === 'en' ? 'Movie logged today! Click to log another' : '¡Película vista hoy! Toca para registrar otra') : (l === 'en' ? 'Log movie' : 'Anotar película')}" aria-label="${rPeliculas.esActivaHoy ? (l === 'en' ? 'Logged today' : 'Registrado hoy') : (l === 'en' ? 'Log movie' : 'Anotar película')}">
            ${rPeliculas.esActivaHoy ? getHeroIcon('check', '', 14) : getHeroIcon('plus', '', 14)}
          </button>
        </div>
      </div>

      <!-- 2. Música -->
      <div class="home-streak-col col-musica ${rMusica.rachaActual > 0 ? 'has-streak' : 'is-zero'} ${rMusica.esActivaHoy ? 'active' : ''}" onclick="cambiarCat('Musica', 'Discos')" title="${l === 'en' ? 'View albums' : 'Ver discos'}">
        <div class="home-streak-col-header">
          <span class="home-streak-cat-icon icon-musica">${getHeroIcon("disc", "", 14)}</span>
          <span class="home-streak-cat-name">${l === 'en' ? 'Music' : 'Música'}</span>
        </div>
        <div class="home-streak-col-stat">
          <span class="home-streak-flame ${rMusica.esActivaHoy ? 'active' : ''}">${getHeroIcon("fire", "", 15)}</span>
          <span class="home-streak-val">${rMusica.rachaActual}</span>
          <span class="home-streak-unit">${rMusica.rachaActual === 1 ? (l === 'en' ? 'day' : 'día') : (l === 'en' ? 'days' : 'días')}</span>
        </div>
        <div class="home-streak-col-action">
          <button type="button" class="btn-streak-icon-plain ${rMusica.esActivaHoy ? 'done' : ''}" onclick="event.stopPropagation(); ejecutarAgregadoRapido('Musica', 'Discos')" title="${rMusica.esActivaHoy ? (l === 'en' ? 'Album logged today! Click to log another' : '¡Disco escuchado hoy! Toca para registrar otro') : (l === 'en' ? 'Log album' : 'Anotar disco')}" aria-label="${rMusica.esActivaHoy ? (l === 'en' ? 'Logged today' : 'Registrado hoy') : (l === 'en' ? 'Log album' : 'Anotar disco')}">
            ${rMusica.esActivaHoy ? getHeroIcon('check', '', 14) : getHeroIcon('plus', '', 14)}
          </button>
        </div>
      </div>

      <!-- 3. Lectura -->
      <div class="home-streak-col col-lectura ${rLectura.rachaActual > 0 ? 'has-streak' : 'is-zero'} ${rLectura.esActivaHoy ? 'active' : ''}" onclick="toggleLecturaHoy(event)" style="cursor:pointer;" title="${rLectura.esActivaHoy ? (tiempoHoyTxt ? (l === 'en' ? `Read today: ${tiempoHoyTxt}. Click to adjust or unmark` : `Leído hoy: ${tiempoHoyTxt}. Toca para ajustar tiempo o desmarcar`) : (l === 'en' ? 'Read today! Click to adjust or unmark' : '¡Leído hoy! Toca para ajustar tiempo o desmarcar')) : (l === 'en' ? 'Mark reading today' : 'Registrar lectura de hoy')}">
        <div class="home-streak-col-header">
          <span class="home-streak-cat-icon icon-lectura">${getHeroIcon("book-open", "", 14)}</span>
          <span class="home-streak-cat-name">${l === 'en' ? 'Reading' : 'Lectura'}</span>
        </div>
        <div class="home-streak-col-stat">
          <span class="home-streak-flame ${rLectura.esActivaHoy ? 'active' : ''}">${getHeroIcon("fire", "", 15)}</span>
          <span class="home-streak-val">${rLectura.rachaActual}</span>
          <span class="home-streak-unit">${rLectura.rachaActual === 1 ? (l === 'en' ? 'day' : 'día') : (l === 'en' ? 'days' : 'días')}</span>
        </div>
        <div class="home-streak-col-action" onclick="event.stopPropagation(); toggleLecturaHoy(event)">
          <button type="button" class="btn-streak-icon-plain ${rLectura.esActivaHoy ? 'done' : ''} ${(rLectura.esActivaHoy && tiempoHoyTxt) ? 'has-time' : ''}" onclick="event.stopPropagation(); toggleLecturaHoy(event)" title="${rLectura.esActivaHoy ? (tiempoHoyTxt ? (l === 'en' ? `Read today: ${tiempoHoyTxt}. Click to adjust or unmark` : `Leído hoy: ${tiempoHoyTxt}. Toca para ajustar tiempo o desmarcar`) : (l === 'en' ? 'Read today! Click to adjust or unmark' : '¡Leído hoy! Toca para ajustar tiempo o desmarcar')) : (l === 'en' ? 'Mark reading today' : 'Marcar lectura de hoy')}" aria-label="${rLectura.esActivaHoy ? (l === 'en' ? 'Marked today' : 'Marcado hoy') : (l === 'en' ? 'Mark reading today' : 'Marcar lectura de hoy')}">
            ${rLectura.esActivaHoy ? getHeroIcon('check', '', 14) : getHeroIcon('plus', '', 14)}
            ${(rLectura.esActivaHoy && tiempoHoyTxt) ? `<span>${formatTiempoPill(tiempoHoyTxt)}</span>` : ''}
          </button>
        </div>
      </div>
    </div>
  `;

  actualizarBotonLecturaHoyInicio();
}
window.renderizarRachasActualesInicio = renderizarRachasActualesInicio;

function calcularRachaMasAltaGlobal(regs) {
  const l = userPrefs.lang || 'es';
  const allRegs = regs || estado.registros || [];
  const setDayIndices = new Set();

  allRegs.forEach(r => {
    // Solo Películas y Discos desde registros (Series y Juegos NO cuentan)
    if (r && (perteneceASub(r, 'Peliculas', 'Películas') || perteneceASub(r, 'Musica', 'Discos'))) {
      const setR = extraerDayIndicesDeRegistro(r);
      setR.forEach(idx => setDayIndices.add(idx));
    }
  });

  // Sumar días de lectura diaria
  const diasLectura = obtenerDayIndicesDeLecturaDiaria();
  diasLectura.forEach(idx => setDayIndices.add(idx));

  if (!setDayIndices.size) {
    return {
      maxStreak: 0,
      valTxt: '—',
      subTxt: (l === 'en' ? '0 consecutive days' : '0 días seguidos')
    };
  }

  const sortedDays = Array.from(setDayIndices).sort((a, b) => a - b);
  let bestStreak = 0;
  let bestStreakStartIdx = null;
  let bestStreakEndIdx = null;
  let curStreak = 0;
  let curStreakStartIdx = null;
  let lastDayIdx = null;

  for (let i = 0; i < sortedDays.length; i++) {
    const dayIdx = sortedDays[i];
    if (lastDayIdx === null || dayIdx === lastDayIdx + 1) {
      if (curStreak === 0) curStreakStartIdx = dayIdx;
      curStreak++;
    } else {
      curStreak = 1;
      curStreakStartIdx = dayIdx;
    }
    lastDayIdx = dayIdx;

    if (curStreak > bestStreak) {
      bestStreak = curStreak;
      bestStreakStartIdx = curStreakStartIdx;
      bestStreakEndIdx = dayIdx;
    }
  }

  if (bestStreak <= 0) {
    return {
      maxStreak: 0,
      valTxt: '—',
      subTxt: (l === 'en' ? '0 consecutive days' : '0 días seguidos')
    };
  }

  const dStart = new Date(bestStreakStartIdx * 86400000);
  const dEnd = new Date(bestStreakEndIdx * 86400000);
  const fmtD = d => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;

  const valTxt = `${bestStreak} ${bestStreak === 1 ? (l === 'en' ? 'day' : 'día') : (l === 'en' ? 'days' : 'días')}`;
  let subTxt = '';
  if (bestStreak === 1) {
    subTxt = (l === 'en' ? `Single day (${fmtD(dEnd)})` : `Racha de 1 día (${fmtD(dEnd)})`);
  } else {
    subTxt = `${fmtD(dStart)} → ${fmtD(dEnd)}`;
  }

  return {
    maxStreak: bestStreak,
    valTxt,
    subTxt,
    startDate: dStart,
    endDate: dEnd
  };
}

function renderizarBannerRachaSubcategoria(cat, sub) {
  const container = document.getElementById('banner-racha-subcategoria');
  const badgeHeader = document.getElementById('badge-racha-header');
  if (container) {
    container.style.display = 'none';
    container.innerHTML = '';
  }

  // NO mostrar insignias de racha en Series ni en Juegos, ni en Watchlists
  if (!cat || !sub || !esCategoriaValidaParaRachas(cat) || (typeof esSubcategoriaWatchlist === 'function' && esSubcategoriaWatchlist(sub))) {
    if (badgeHeader) {
      badgeHeader.style.display = 'none';
      badgeHeader.innerHTML = '';
    }
    if (cat === 'Lecturas' && typeof actualizarBotonLecturaHoyLibros === 'function') {
      actualizarBotonLecturaHoyLibros();
    }
    return;
  }

  const { rachaActual, rachaMasAlta, esActivaHoy } = calcularRachaSubcategoria(cat, sub);
  const l = userPrefs.lang || 'es';
  const metaCol = (typeof obtenerMetaColorCategoria === 'function') ? obtenerMetaColorCategoria(cat, sub) : null;

  if (badgeHeader) {
    badgeHeader.style.display = 'inline-flex';
    if (rachaActual >= 1) {
      badgeHeader.className = 'badge-racha-header badge-racha-activa';
      if (metaCol) {
        badgeHeader.style.color = metaCol.colorVar;
        badgeHeader.style.background = metaCol.bgVar;
        badgeHeader.style.borderColor = metaCol.borderVar;
      } else {
        badgeHeader.style.color = '#f59e0b';
        badgeHeader.style.background = 'rgba(245, 158, 11, 0.16)';
        badgeHeader.style.borderColor = 'rgba(245, 158, 11, 0.38)';
      }
      badgeHeader.innerHTML = `${getHeroIcon('fire', '', 13)} <span>${rachaActual}d</span>`;
      const txtRecord = (rachaActual >= rachaMasAlta)
        ? (l === 'en' ? 'New record!' : '¡Nuevo récord!')
        : `${l === 'en' ? 'Record' : 'Récord'}: ${rachaMasAlta}d`;
      badgeHeader.title = (l === 'en' ? `Active streak: ${rachaActual}d · ${txtRecord}` : `Racha activa: ${rachaActual}d · ${txtRecord}`);
    } else {
      badgeHeader.className = 'badge-racha-header badge-racha-cero';
      badgeHeader.style.color = 'var(--muted)';
      badgeHeader.style.background = 'rgba(148, 163, 184, 0.1)';
      badgeHeader.style.borderColor = 'rgba(148, 163, 184, 0.25)';
      badgeHeader.innerHTML = `${getHeroIcon('bolt', '', 13)} <span>0d</span>`;
      const txtRecord = rachaMasAlta > 0 ? ` · ${l === 'en' ? 'Record' : 'Récord'}: ${rachaMasAlta}d` : '';
      badgeHeader.title = (l === 'en' ? `No active streak today${txtRecord}` : `Sin racha activa hoy${txtRecord}`);
    }
  }

  if (cat === 'Lecturas' && typeof actualizarBotonLecturaHoyLibros === 'function') {
    actualizarBotonLecturaHoyLibros();
  }
}
window.renderizarBannerRachaSubcategoria = renderizarBannerRachaSubcategoria;

function calcularYMostrarEstadisticasPerfil() {
  try {
    const regs = estado.registros;
    setTimeout(() => {
      if (typeof resolverHorasVistasFaltantes === "function") resolverHorasVistasFaltantes(regs);
    }, 150);
    if (typeof renderizarEstadisticasPerfil === "function") {
      renderizarEstadisticasPerfil();
    }
    if (typeof aplicarEstilosGlobales === "function") {
      aplicarEstilosGlobales();
    }
  } catch(err) {
    console.error("Error en calcularYMostrarEstadisticasPerfil:", err);
  }
}

