/* Mediary — js/features/discover-extra.js (Colecciones & Modo Swipe en Discover) */

const SWIPE_PREFS_KEY = 'mediary_swipe_prefs_v1';
const _COLECCION_CACHE = new Map();

const COLECCIONES_DISCOVER_BASE = {
  Peliculas: [
    { id: 'col_hitchcock', titulo: 'Alfred Hitchcock', tipo: 'Creador', query: 'Alfred Hitchcock', desc: 'Maestro del suspenso en orden' },
    { id: 'col_kubrick', titulo: 'Stanley Kubrick', tipo: 'Creador', query: 'Stanley Kubrick', desc: 'Filmografía completa en orden' },
    { id: 'col_scorsese', titulo: 'Martin Scorsese', tipo: 'Creador', query: 'Martin Scorsese', desc: 'Filmografía completa en orden' },
    { id: 'col_spielberg', titulo: 'Steven Spielberg', tipo: 'Creador', query: 'Steven Spielberg', desc: 'Filmografía completa en orden' },
    { id: 'col_tarantino', titulo: 'Quentin Tarantino', tipo: 'Creador', query: 'Quentin Tarantino', desc: 'Filmografía completa en orden' },
    { id: 'col_nolan', titulo: 'Christopher Nolan', tipo: 'Creador', query: 'Christopher Nolan', desc: 'Filmografía completa en orden' },
    { id: 'col_villeneuve', titulo: 'Denis Villeneuve', tipo: 'Creador', query: 'Denis Villeneuve', desc: 'Filmografía completa en orden' },
    { id: 'col_gerwig', titulo: 'Greta Gerwig', tipo: 'Creador', query: 'Greta Gerwig', desc: 'Filmografía completa en orden' },
    { id: 'col_coppola', titulo: 'Sofia Coppola', tipo: 'Creador', query: 'Sofia Coppola', desc: 'Filmografía completa en orden' },
    { id: 'col_sciamma', titulo: 'Céline Sciamma', tipo: 'Creador', query: 'Céline Sciamma', desc: 'Filmografía completa en orden' },
    { id: 'col_varda', titulo: 'Agnès Varda', tipo: 'Creador', query: 'Agnès Varda', desc: 'Filmografía completa en orden' },
    { id: 'col_bigelow', titulo: 'Kathryn Bigelow', tipo: 'Creador', query: 'Kathryn Bigelow', desc: 'Filmografía completa en orden' },
    { id: 'col_zhao', titulo: 'Chloé Zhao', tipo: 'Creador', query: 'Chloé Zhao', desc: 'Filmografía completa en orden' },
    { id: 'col_miyazaki', titulo: 'Hayao Miyazaki', tipo: 'Creador', query: 'Hayao Miyazaki', desc: 'Filmografía completa en orden' },
    { id: 'col_kurosawa', titulo: 'Akira Kurosawa', tipo: 'Creador', query: 'Akira Kurosawa', desc: 'Filmografía completa en orden' },
    { id: 'col_bong', titulo: 'Bong Joon-ho', tipo: 'Creador', query: 'Bong Joon-ho', desc: 'Filmografía completa en orden' },
    { id: 'col_park', titulo: 'Park Chan-wook', tipo: 'Creador', query: 'Park Chan-wook', desc: 'Filmografía completa en orden' },
    { id: 'col_deltoro', titulo: 'Guillermo del Toro', tipo: 'Creador', query: 'Guillermo del Toro', desc: 'Filmografía completa en orden' },
    { id: 'col_cuaron', titulo: 'Alfonso Cuarón', tipo: 'Creador', query: 'Alfonso Cuarón', desc: 'Filmografía completa en orden' },
    { id: 'col_fincher', titulo: 'David Fincher', tipo: 'Creador', query: 'David Fincher', desc: 'Filmografía completa en orden' },
    { id: 'col_saga_star_wars', titulo: 'Star Wars', tipo: 'Saga', query: 'Star Wars', desc: 'Saga Skywalker e historias oficiales en orden' },
    { id: 'col_saga_mcu', titulo: 'Marvel Cinematic Universe (MCU)', tipo: 'Saga', query: 'Avengers', desc: 'Universo Cinematográfico de Marvel' },
    { id: 'col_saga_middle_earth', titulo: 'Middle-earth', tipo: 'Saga', query: 'Lord of the Rings', desc: 'The Lord of the Rings & The Hobbit' },
    { id: 'col_saga_wizarding_world', titulo: 'Wizarding World', tipo: 'Saga', query: 'Harry Potter', desc: 'Harry Potter & Fantastic Beasts' },
    { id: 'col_saga_james_bond', titulo: 'James Bond (007)', tipo: 'Saga', query: 'James Bond', desc: 'Saga oficial de 007' },
    { id: 'col_saga_godfather', titulo: 'The Godfather', tipo: 'Saga', query: 'The Godfather', desc: 'Trilogía de Francis Ford Coppola' },
    { id: 'col_saga_dark_knight', titulo: 'The Dark Knight Trilogy', tipo: 'Saga', query: 'The Dark Knight', desc: 'Trilogía de Christopher Nolan' },
    { id: 'col_saga_spiderman', titulo: 'Spider-Man', tipo: 'Saga', query: 'Spider-Man', desc: 'Raimi, Amazing, MCU & Spider-Verse' },
    { id: 'col_saga_jurassic', titulo: 'Jurassic Park & Jurassic World', tipo: 'Saga', query: 'Jurassic Park', desc: 'Saga jurásica completa' },
    { id: 'col_saga_toy_story', titulo: 'Toy Story', tipo: 'Saga', query: 'Toy Story', desc: 'Saga de Pixar' },
    { id: 'col_saga_bttf', titulo: 'Back to the Future', tipo: 'Saga', query: 'Back to the Future', desc: 'Trilogía clásica' },
    { id: 'col_saga_indiana_jones', titulo: 'Indiana Jones', tipo: 'Saga', query: 'Indiana Jones', desc: 'Aventuras completas' },
    { id: 'col_saga_mission_impossible', titulo: 'Mission: Impossible', tipo: 'Saga', query: 'Mission Impossible', desc: 'Saga completa' },
    { id: 'col_saga_matrix', titulo: 'The Matrix', tipo: 'Saga', query: 'The Matrix', desc: 'Tetralogía de ciencia ficción' },
    { id: 'col_saga_alien', titulo: 'Alien', tipo: 'Saga', query: 'Alien', desc: 'Saga principal y precuelas' },
    { id: 'col_saga_terminator', titulo: 'Terminator', tipo: 'Saga', query: 'Terminator', desc: 'Saga completa' },
    { id: 'col_saga_mad_max', titulo: 'Mad Max', tipo: 'Saga', query: 'Mad Max', desc: 'Saga de George Miller' },
    { id: 'col_saga_planet_apes', titulo: 'Planet of the Apes', tipo: 'Saga', query: 'Planet of the Apes', desc: 'Saga clásica y reboot' },
    { id: 'col_saga_john_wick', titulo: 'John Wick', tipo: 'Saga', query: 'John Wick', desc: 'Saga completa' },
    { id: 'col_saga_fast_furious', titulo: 'Fast & Furious', tipo: 'Saga', query: 'Fast Furious', desc: 'Saga principal y Hobbs & Shaw' },
    { id: 'col_saga_rocky_creed', titulo: 'Rocky & Creed', tipo: 'Saga', query: 'Rocky', desc: 'Saga completa de Rocky y Creed' },
    { id: 'col_saga_xmen', titulo: 'X-Men', tipo: 'Saga', query: 'X-Men', desc: 'X-Men, Wolverine y Deadpool' },
    { id: 'col_saga_dune', titulo: 'Dune', tipo: 'Saga', query: 'Dune', desc: 'Saga de Denis Villeneuve' },
    { id: 'col_saga_avatar', titulo: 'Avatar', tipo: 'Saga', query: 'Avatar', desc: 'Saga de James Cameron' },
    { id: 'col_saga_shrek', titulo: 'Shrek', tipo: 'Saga', query: 'Shrek', desc: 'Saga animada' }
  ],
  Series: [
    { id: 'col_gilligan', titulo: 'Vince Gilligan', tipo: 'Creador', query: 'Breaking Bad', desc: 'Breaking Bad & Better Call Saul' },
    { id: 'col_flanagan', titulo: 'Mike Flanagan', tipo: 'Creador', query: 'Haunting of Hill House', desc: 'Terror psicológico' },
    { id: 'col_fincher', titulo: 'David Fincher', tipo: 'Creador', query: 'Mindhunter', desc: 'Suspenso y crimen' },
    { id: 'col_sw_tv', titulo: 'Star Wars (Series)', tipo: 'Saga', query: 'Mandalorian', desc: 'Andor, Ahsoka y más' },
    { id: 'col_got', titulo: 'Juego de Tronos', tipo: 'Saga', query: 'Game of Thrones', desc: 'Westeros y House of the Dragon' },
    { id: 'col_stranger', titulo: 'Misterio & Sci-Fi', tipo: 'Saga', query: 'Stranger Things', desc: 'Fenómenos y suspenso' }
  ],
  Musica: [
    { id: 'col_radiohead', titulo: 'Radiohead', tipo: 'Creador', query: 'Radiohead', desc: 'Rock alternativo esencial' },
    { id: 'col_pinkfloyd', titulo: 'Pink Floyd', tipo: 'Creador', query: 'Pink Floyd', desc: 'Rock progresivo clásico' },
    { id: 'col_kendrick', titulo: 'Kendrick Lamar', tipo: 'Creador', query: 'Kendrick Lamar', desc: 'Hip-hop contemporáneo' },
    { id: 'col_daftpunk', titulo: 'Daft Punk', tipo: 'Creador', query: 'Daft Punk', desc: 'Electrónica icónica' },
    { id: 'col_taylor', titulo: 'Taylor Swift', tipo: 'Creador', query: 'Taylor Swift', desc: 'Discografía pop y folk' },
    { id: 'col_beatles', titulo: 'The Beatles', tipo: 'Creador', query: 'The Beatles', desc: 'Clásicos atemporales' }
  ],
  Juegos: [
    { id: 'col_fromsoft', titulo: 'FromSoftware', tipo: 'Creador', query: 'FromSoftware', desc: 'Dark Souls, Bloodborne, Elden Ring' },
    { id: 'col_kojima', titulo: 'Hideo Kojima', tipo: 'Creador', query: 'Metal Gear', desc: 'Metal Gear & Death Stranding' },
    { id: 'col_nintendo', titulo: 'Nintendo', tipo: 'Creador', query: 'Nintendo', desc: 'Clásicos y aventuras' },
    { id: 'col_rockstar', titulo: 'Rockstar Games', tipo: 'Creador', query: 'Rockstar', desc: 'GTA & Red Dead' },
    { id: 'col_zelda', titulo: 'The Legend of Zelda', tipo: 'Saga', query: 'Zelda', desc: 'Hyrule a través de las eras' },
    { id: 'col_re', titulo: 'Resident Evil', tipo: 'Saga', query: 'Resident Evil', desc: 'Survival horror clásico' },
    { id: 'col_ff', titulo: 'Final Fantasy', tipo: 'Saga', query: 'Final Fantasy', desc: 'RPG legendario' }
  ],
  Libros: [
    { id: 'col_sanderson', titulo: 'Brandon Sanderson', tipo: 'Creador', query: 'Brandon Sanderson', desc: 'Cosmere y fantasía épica' },
    { id: 'col_king', titulo: 'Stephen King', tipo: 'Creador', query: 'Stephen King', desc: 'Terror y suspenso' },
    { id: 'col_marquez', titulo: 'Gabriel García Márquez', tipo: 'Creador', query: 'Gabriel Garcia Marquez', desc: 'Realismo mágico' },
    { id: 'col_murakami', titulo: 'Haruki Murakami', tipo: 'Creador', query: 'Haruki Murakami', desc: 'Ficción contemporánea' },
    { id: 'col_christie', titulo: 'Agatha Christie', tipo: 'Creador', query: 'Agatha Christie', desc: 'Misterio clásico' },
    { id: 'col_dune_bk', titulo: 'Saga Dune', tipo: 'Saga', query: 'Dune Frank Herbert', desc: 'Universo de Arrakis' }
  ],
  Comics: [
    { id: 'col_moore', titulo: 'Alan Moore', tipo: 'Creador', query: 'Alan Moore', desc: 'Watchmen, V de Vendetta' },
    { id: 'col_miller', titulo: 'Frank Miller', tipo: 'Creador', query: 'Frank Miller', desc: 'Batman, Sin City, Daredevil' },
    { id: 'col_batman', titulo: 'Batman', tipo: 'Saga', query: 'Batman', desc: 'Caballero Oscuro' },
    { id: 'col_spiderman', titulo: 'Spider-Man', tipo: 'Saga', query: 'Spider-Man', desc: 'Clásicos y modernos' },
    { id: 'col_xmen', titulo: 'X-Men', tipo: 'Saga', query: 'X-Men', desc: 'Mutantes Marvel' }
  ],
  Mangas: [
    { id: 'col_urasawa', titulo: 'Naoki Urasawa', tipo: 'Creador', query: 'Naoki Urasawa', desc: 'Monster, 20th Century Boys' },
    { id: 'col_miura', titulo: 'Kentaro Miura', tipo: 'Creador', query: 'Berserk', desc: 'Berserk y fantasía oscura' },
    { id: 'col_oda', titulo: 'Eiichiro Oda', tipo: 'Creador', query: 'One Piece', desc: 'One Piece' },
    { id: 'col_inoue', titulo: 'Takehiko Inoue', tipo: 'Creador', query: 'Vagabond', desc: 'Vagabond & Slam Dunk' },
    { id: 'col_fujimoto', titulo: 'Tatsuki Fujimoto', tipo: 'Creador', query: 'Chainsaw Man', desc: 'Chainsaw Man & Look Back' },
    { id: 'col_seinen', titulo: 'Seinen Esenciales', tipo: 'Saga', query: 'seinen', desc: 'Historias maduras' }
  ]
};

function obtenerClaveColeccionesCat() {
  const cat = estado.discoverIndiceCat || 'Peliculas';
  const sub = estado.discoverIndiceSub || '';
  if (cat === 'Lecturas') {
    if (sub === 'Cómics') return 'Comics';
    if (sub === 'Mangas') return 'Mangas';
    return 'Libros';
  }
  return COLECCIONES_DISCOVER_BASE[cat] ? cat : 'Peliculas';
}

const BOT_COLECCIONES_KEY = 'mediary_bot_colecciones_v313';
let _EXT_COLECCIONES_DATA = null;
let _EXT_COLECCIONES_PROMISE = null;

function cargarColeccionesExternasBot() {
  if (_EXT_COLECCIONES_DATA) return Promise.resolve(_EXT_COLECCIONES_DATA);
  if (_EXT_COLECCIONES_PROMISE) return _EXT_COLECCIONES_PROMISE;
  _EXT_COLECCIONES_PROMISE = fetch('./data/colecciones.json?v=313')
    .then(r => (r.ok ? r.json() : null))
    .then(data => {
      if (data && data.categorias) {
        _EXT_COLECCIONES_DATA = data;
        if (typeof actualizarPortadasBotonesDiscover === 'function') actualizarPortadasBotonesDiscover();
        const vCols = document.getElementById('vista-discover-colecciones');
        if (vCols && vCols.style.display !== 'none' && typeof abrirIndiceColeccionesDiscover === 'function') {
          abrirIndiceColeccionesDiscover(false);
        }
      }
      return _EXT_COLECCIONES_DATA;
    })
    .catch(() => null);
  return _EXT_COLECCIONES_PROMISE;
}
cargarColeccionesExternasBot();

function leerBotColeccionesCache() {
  try {
    const raw = localStorage.getItem(BOT_COLECCIONES_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    return {};
  }
}

function guardarBotColeccionesCache(cache) {
  try {
    localStorage.setItem(BOT_COLECCIONES_KEY, JSON.stringify(cache));
  } catch (e) {}
}

function ejecutarBotColecciones(catOverride = null, subOverride = null, shuffleTieBreak = false) {
  const cat = catOverride || estado.discoverIndiceCat || 'Peliculas';
  const sub = subOverride || estado.discoverIndiceSub || '';
  const key = (() => {
    if (cat === 'Lecturas') {
      if (sub === 'Cómics') return 'Comics';
      if (sub === 'Mangas') return 'Mangas';
      return 'Libros';
    }
    return COLECCIONES_DISCOVER_BASE[cat] ? cat : 'Peliculas';
  })();

  const extCols = (_EXT_COLECCIONES_DATA?.categorias?.[key]) || [];
  const base = extCols.length ? [...extCols, ...(COLECCIONES_DISCOVER_BASE[key] || [])] : [...(COLECCIONES_DISCOVER_BASE[key] || [])];
  const candidates = new Map();
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');

  const upsertCol = (col, bonusScore = 0) => {
    const k = norm(col.titulo);
    if (!k) return;
    if (candidates.has(k)) {
      const prev = candidates.get(k);
      if ((!prev.items || !prev.items.length) && Array.isArray(col.items) && col.items.length) {
        prev.items = col.items;
      }
      prev._score = Math.max(prev._score || 0, bonusScore);
      return;
    }
    candidates.set(k, { ...col, _score: bonusScore });
  };

  base.forEach((col, idx) => upsertCol(col, 20 - idx * 0.2));

  // 1. Analizar registros del usuario (creadores favoritos y sagas recurrentes)
  const regs = (estado.registros || []).filter(r => r.categoria === cat);
  const creatorScores = new Map();
  regs.forEach(r => {
    const c = String(r.creador || '').split(',')[0].trim();
    if (!c || ['desconocido', 'unknown', 'no especificado', 'not specified'].includes(c.toLowerCase())) return;
    const cal = Number(r.calificacion) || 3;
    const pts = cal >= 4 ? 4 : (cal >= 3 ? 2 : 1);
    creatorScores.set(c, (creatorScores.get(c) || 0) + pts);
  });

  Array.from(creatorScores.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .forEach(([creador, pts]) => {
      upsertCol({
        id: `bot_user_${norm(creador)}`,
        titulo: creador,
        tipo: tLang('Para ti · Creador', 'For you · Creator'),
        query: creador,
        desc: tLang('Basado en tus favoritos', 'Based on your favorites')
      }, 60 + pts);
    });

  // 2. Analizar algoritmo de Swipe (creadores que gustaron / no gustaron)
  const swipePrefs = leerSwipePrefs();
  Object.entries(swipePrefs.likedCreators || {}).forEach(([cNorm, score]) => {
    for (const [, col] of candidates.entries()) {
      if (norm(col.titulo) === cNorm || norm(col.query) === cNorm) {
        col._score += score * 8;
      }
    }
    if (score >= 2 && !candidates.has(cNorm)) {
      upsertCol({
        id: `bot_swipe_${cNorm}`,
        titulo: cNorm.replace(/([a-z])([A-Z])/g, '$1 $2'),
        tipo: tLang('Bot · Swipe', 'Bot · Swipe'),
        query: cNorm,
        desc: tLang('Detectado por tus swipes', 'Detected from your swipes')
      }, 50 + score * 6);
    }
  });

  // 3. Analizar tendencias actuales de Discover (extraer creadores con múltiples apariciones o mejor valorados)
  const d = estado.discoverData || {};
  let discPool = [];
  if (cat === 'Peliculas') discPool = [...(d.peliculas || []), ...(d.documentales || [])];
  else if (cat === 'Series') discPool = [...(d.series || []), ...(d.docuseries || [])];
  else if (cat === 'Musica') discPool = [...(d.musica || [])];
  else if (cat === 'Juegos') discPool = [...(d.juegos || [])];
  else if (cat === 'Lecturas') {
    if (key === 'Comics') discPool = [...(d.comics || [])];
    else if (key === 'Mangas') discPool = [...(d.mangas || [])];
    else discPool = [...(d.libros || [])];
  }

  const trendCreators = new Map();
  discPool.forEach(it => {
    const c = String(it.creador || '').split(',')[0].trim();
    if (!c || c.length < 3 || ['desconocido', 'unknown'].includes(c.toLowerCase())) return;
    trendCreators.set(c, (trendCreators.get(c) || 0) + 1);
  });
  Array.from(trendCreators.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .forEach(([creador, count]) => {
      upsertCol({
        id: `bot_trend_${norm(creador)}`,
        titulo: creador,
        tipo: tLang('Bot · Tendencia', 'Bot · Trending'),
        query: creador,
        desc: tLang('En tendencia ahora', 'Trending right now')
      }, 30 + count * 4);
    });

  const sorted = Array.from(candidates.values()).sort((a, b) => {
    const jitter = shuffleTieBreak ? (Math.random() - 0.5) * 18 : 0;
    return (b._score - a._score) + jitter;
  });

  const cache = leerBotColeccionesCache();
  cache[key] = {
    updatedAt: Date.now(),
    extUpdatedAt: _EXT_COLECCIONES_DATA?.updatedAt || '',
    items: sorted.map(({ _score, ...rest }) => rest)
  };
  guardarBotColeccionesCache(cache);
  return cache[key].items;
}

function obtenerColeccionesParaCategoria() {
  const key = obtenerClaveColeccionesCat();
  const cache = leerBotColeccionesCache();
  const entry = cache[key];
  const SIX_HOURS = 6 * 60 * 60 * 1000;
  const currentExtUpdatedAt = _EXT_COLECCIONES_DATA?.updatedAt || '';
  const extMatches = !currentExtUpdatedAt || entry?.extUpdatedAt === currentExtUpdatedAt;
  if (entry && Array.isArray(entry.items) && entry.items.length && extMatches && (Date.now() - (entry.updatedAt || 0) < SIX_HOURS)) {
    return entry.items;
  }
  return ejecutarBotColecciones();
}

function ejecutarBotColeccionesManual() {
  ejecutarBotColecciones(null, null, true);
  abrirIndiceColeccionesDiscover(false);
  if (typeof mostrarToastPersonalizado === 'function') {
    mostrarToastPersonalizado(tLang('Colecciones actualizadas y ordenadas por el Bot', 'Collections updated and sorted by Bot'));
  }
}

function obtenerCoverDeCategoriaDiscover() {
  const cat = estado.discoverIndiceCat || 'Peliculas';
  const sub = estado.discoverIndiceSub || '';
  const d = estado.discoverData || {};
  let pool = [];
  if (cat === 'Peliculas') pool = [...(d.peliculas || []), ...(d.documentales || [])];
  else if (cat === 'Series') pool = [...(d.series || []), ...(d.docuseries || [])];
  else if (cat === 'Musica') pool = [...(d.musica || [])];
  else if (cat === 'Juegos') pool = [...(d.juegos || [])];
  else if (cat === 'Lecturas') {
    if (sub === 'Cómics') pool = [...(d.comics || [])];
    else if (sub === 'Mangas') pool = [...(d.mangas || [])];
    else pool = [...(d.libros || [])];
  }
  const key = obtenerClaveColeccionesCat();
  const extCols = (_EXT_COLECCIONES_DATA?.categorias?.[key]) || [];
  const colPoster = extCols.find(c => c.coverPoster)?.coverPoster || extCols.find(c => c.items?.[0]?.poster)?.items?.[0]?.poster || '';
  const swipePoster = pool.find(x => x && x.poster)?.poster || extCols[1]?.coverPoster || colPoster || '';
  return { colPoster: colPoster || swipePoster, swipePoster: swipePoster || colPoster };
}

function actualizarPortadasBotonesDiscover() {
  const { colPoster, swipePoster } = obtenerCoverDeCategoriaDiscover();
  const imgCol = document.getElementById('btn-discover-colecciones-img');
  const imgSwp = document.getElementById('btn-discover-swipe-img');
  if (imgCol) {
    if (colPoster) {
      imgCol.src = colPoster;
      imgCol.style.display = 'block';
    } else {
      imgCol.style.display = 'none';
    }
  }
  if (imgSwp) {
    if (swipePoster) {
      imgSwp.src = swipePoster;
      imgSwp.style.display = 'block';
    } else {
      imgSwp.style.display = 'none';
    }
  }
}

function renderizarColeccionesDiscover() {
  actualizarPortadasBotonesDiscover();
}

function cerrarIndiceColeccionesDiscover() {
  const vCols = document.getElementById('vista-discover-colecciones');
  if (vCols) vCols.style.display = 'none';
  if (window.history && window.history.length > 1 && typeof appNavHistory !== 'undefined' && appNavHistory[appNavHistory.length - 1] === 'discover-colecciones') {
    history.back();
    return;
  }
  if (typeof abrirVistaDiscover === 'function') abrirVistaDiscover(false);
}

function abrirIndiceColeccionesDiscover(pushNav = true) {
  const vCols = document.getElementById('vista-discover-colecciones');
  if (!vCols) return;
  estado.categoria = 'discover-colecciones';
  estado.subcategoria = '';
  if (pushNav && typeof registrarNavegacionApp === 'function') {
    registrarNavegacionApp('discover-colecciones');
  }
  if (typeof actualizarVisibilidadMenuInferior === 'function') {
    actualizarVisibilidadMenuInferior(false);
  }
  ['vista-inicio', 'vista-categoria', 'vista-discover', 'vista-discover-coleccion', 'vista-discover-swipe', 'vista-detalle-producto', 'vista-listas-extendida', 'vista-perfil', 'vista-amigos', 'vista-watchlists', 'vista-calendario', 'vista-perfil-amigo', 'vista-registros-amigo'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });

  const cat = estado.discoverIndiceCat || 'Peliculas';
  const sub = estado.discoverIndiceSub || 'Películas';
  const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const lblCreadores = cat === 'Peliculas'
    ? tLang('Directores', 'Directors')
    : (cat === 'Musica'
      ? tLang('Artistas', 'Artists')
      : (cat === 'Juegos'
        ? tLang('Estudios y Directores', 'Studios & Directors')
        : (cat === 'Lecturas' ? tLang('Autores', 'Authors') : tLang('Creadores', 'Creators'))));

  const renderColsContent = () => {
    const key = obtenerClaveColeccionesCat();
    const extCols = (_EXT_COLECCIONES_DATA?.categorias?.[key]) || [];
    let cols = obtenerColeccionesParaCategoria();
    if (extCols.length) {
      const extMap = new Map(extCols.map(c => [c.titulo.toLowerCase(), c]));
      cols = cols.map(c => {
        const match = extMap.get(String(c.titulo || '').toLowerCase());
        if (match) {
          return {
            ...c,
            coverPoster: c.coverPoster || match.coverPoster || match.items?.[0]?.poster || '',
            items: (c.items && c.items.length) ? c.items : (match.items || [])
          };
        }
        return c;
      });
    }

    const sagas = cols.filter(c => String(c.tipo || '').toLowerCase().includes('saga'));
    const directores = cols.filter(c => !String(c.tipo || '').toLowerCase().includes('saga'));

    const bodyEl = document.getElementById('discover-collections-sections');
    if (!bodyEl) return;
    bodyEl.innerHTML = '';

    const buildGrid = (tituloSec, lista) => {
      if (!lista.length) return;
      const h = document.createElement('div');
      h.className = 'discover-collections-section-title';
      h.textContent = tituloSec;
      bodyEl.appendChild(h);

      const grid = document.createElement('div');
      grid.className = 'discover-collections-grid';
      lista.forEach(col => {
        const posterUrl = col.coverPoster || col.items?.[0]?.poster || '';
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'discover-col-card';
        card.innerHTML = `
          ${posterUrl ? `<img class="discover-col-poster-img" loading="lazy" src="${esc(posterUrl)}" alt="${esc(col.titulo)}">` : ''}
          <div class="discover-col-poster-overlay">
            <span class="discover-col-title">${esc(col.titulo)}</span>
            <span class="discover-col-desc">${esc(col.desc)}</span>
          </div>
        `;
        card.onclick = () => abrirColeccionDiscover(col);
        grid.appendChild(card);
      });
      bodyEl.appendChild(grid);
    };

    buildGrid(lblCreadores, directores);
    buildGrid(tLang('Sagas', 'Sagas'), sagas);
  };

  vCols.innerHTML = `
    <div style="display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom:14px;">
      <div style="display:flex; align-items:center; gap:12px; min-width:0; flex:1;">
        <button type="button" class="btn-cal-volver btn-mediary-back" id="btn-cols-volver" title="${tLang('Volver', 'Back')}">
          <svg class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18"/></svg>
        </button>
        <div style="min-width:0; flex:1;">
          <div style="font-size:0.75rem; font-weight:700; color:var(--accent); text-transform:uppercase; letter-spacing:0.04em;">${esc(sub || cat)}</div>
          <h2 style="margin:2px 0 0; font-size:1.22rem; font-weight:800; color:var(--text);">${tLang('Colecciones', 'Collections')}</h2>
        </div>
      </div>
      <button type="button" class="btn-toggle-filter" id="btn-cols-bot-run" style="font-size:0.76rem; padding:6px 10px; display:inline-flex; align-items:center; gap:5px;" title="${tLang('Crear y reordenar colecciones', 'Create & sort collections')}">
        <svg style="width:14px;height:14px;" class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09Z"/></svg>
        <span>${tLang('Bot Curador', 'Curator Bot')}</span>
      </button>
    </div>
    <div id="discover-collections-sections"></div>
  `;

  renderColsContent();
  if (!_EXT_COLECCIONES_DATA) {
    cargarColeccionesExternasBot().then(() => {
      if (vCols.style.display === 'block') renderColsContent();
    });
  }

  vCols.style.display = 'block';
  if (typeof animarEntradaSubtab === 'function') animarEntradaSubtab(vCols);
  window.scrollTo({ top: 0, behavior: 'smooth' });

  const btnBack = document.getElementById('btn-cols-volver');
  if (btnBack) btnBack.onclick = () => cerrarIndiceColeccionesDiscover();
  const btnBot = document.getElementById('btn-cols-bot-run');
  if (btnBot) btnBot.onclick = () => ejecutarBotColeccionesManual();
}

function cerrarColeccionDiscover() {
  const vCol = document.getElementById('vista-discover-coleccion');
  if (vCol) vCol.style.display = 'none';
  if (window.history && window.history.length > 1 && typeof appNavHistory !== 'undefined' && appNavHistory[appNavHistory.length - 1] === 'discover-coleccion') {
    history.back();
    return;
  }
  abrirIndiceColeccionesDiscover(false);
}

function abrirColeccionDiscover(col, pushNav = true) {
  if (!col) return;
  const vCol = document.getElementById('vista-discover-coleccion');
  if (!vCol) return;
  window._coleccionDiscoverActual = col;
  estado.categoria = 'discover-coleccion';
  estado.subcategoria = '';
  if (pushNav && typeof registrarNavegacionApp === 'function') {
    registrarNavegacionApp('discover-coleccion');
  }
  if (typeof actualizarVisibilidadMenuInferior === 'function') {
    actualizarVisibilidadMenuInferior(false);
  }
  ['vista-inicio', 'vista-categoria', 'vista-discover', 'vista-discover-colecciones', 'vista-discover-swipe', 'vista-detalle-producto', 'vista-listas-extendida', 'vista-perfil', 'vista-amigos', 'vista-watchlists', 'vista-calendario', 'vista-perfil-amigo', 'vista-registros-amigo'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });

  const cat = estado.discoverIndiceCat || 'Peliculas';
  const sub = estado.discoverIndiceSub || 'Películas';
  const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  vCol.innerHTML = `
    <div style="display:flex; align-items:center; gap:12px; margin-bottom:16px;">
      <button type="button" class="btn-cal-volver btn-mediary-back" id="btn-col-volver" title="${tLang('Volver', 'Back')}">
        <svg class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18"/></svg>
      </button>
      <div style="min-width:0; flex:1;">
        <div style="font-size:0.75rem; font-weight:700; color:var(--accent); text-transform:uppercase; letter-spacing:0.04em;">${esc(col.tipo)} · ${esc(sub || cat)}</div>
        <h2 style="margin:2px 0 0; font-size:1.25rem; font-weight:800; color:var(--text);">${esc(col.titulo)}</h2>
      </div>
    </div>
    <div id="discover-coleccion-items" class="discover-col-grid">
      <div style="grid-column:1/-1; text-align:center; padding:36px; color:var(--muted);">${tLang('Cargando colección...', 'Loading collection...')}</div>
    </div>
  `;
  vCol.style.display = 'block';
  if (typeof animarEntradaSubtab === 'function') animarEntradaSubtab(vCol);
  window.scrollTo({ top: 0, behavior: 'smooth' });

  const btnBack = document.getElementById('btn-col-volver');
  if (btnBack) btnBack.onclick = () => cerrarColeccionDiscover();

  const renderItems = items => {
    const grid = document.getElementById('discover-coleccion-items');
    if (!grid) return;
    grid.innerHTML = '';
    if (!items || !items.length) {
      grid.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:36px; color:var(--muted);">${tLang('No se encontraron títulos para esta colección.', 'No titles found for this collection.')}</div>`;
      return;
    }
    const fallbackSvg = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='140' height='210' fill='%23334155'><rect width='100%' height='100%'/></svg>";
    items.forEach(it => {
      const itemConCat = { ...it, categoria: cat, subcategoria: sub };
      const yaEnLista = typeof estaEnWatchlist === 'function' ? estaEnWatchlist(itemConCat) : false;
      const card = document.createElement('div');
      card.className = 'discover-card';
      card.style.cursor = 'pointer';
      card.innerHTML = `
        <img class="discover-poster" loading="lazy" src="${esc(it.poster || fallbackSvg)}" onerror="this.onerror=null;this.src='${fallbackSvg}';" alt="${esc(it.tituloOriginal || '')}">
        <div class="discover-body">
          <div class="discover-title">${esc(it.tituloOriginal || '')}</div>
          <div class="discover-meta">${esc(it.creador || '')}${it.anio ? ` (${esc(it.anio)})` : ''}</div>
          <div class="discover-actions">
            <button type="button" class="btn-add-discover ${yaEnLista ? 'added' : ''}">${yaEnLista ? tLang('En Lista', 'In List') : tLang('+ Lista', '+ List')}</button>
          </div>
        </div>
      `;
      const btnAdd = card.querySelector('.btn-add-discover');
      if (btnAdd) {
        btnAdd.onclick = e => {
          e.stopPropagation();
          if (btnAdd.classList.contains('added')) return;
          btnAdd.classList.add('added');
          btnAdd.textContent = tLang('Agregado', 'Added');
          if (typeof agregarAWatchlistDirecto === 'function') agregarAWatchlistDirecto(itemConCat, btnAdd);
        };
      }
      card.onclick = e => {
        if (e.target.closest('.btn-add-discover')) return;
        if (typeof abrirDetalleProductoDiscover === 'function') abrirDetalleProductoDiscover(itemConCat);
      };
      grid.appendChild(card);
    });
  };

  const cacheKey = `${cat}_${sub}_${col.id}`;
  if (Array.isArray(col.items) && col.items.length) {
    renderItems(col.items);
    return;
  }
  if (_COLECCION_CACHE.has(cacheKey)) {
    renderItems(_COLECCION_CACHE.get(cacheKey));
    return;
  }
  if (typeof SERVER_API !== 'undefined' && typeof SERVER_API.buscarEnServidor === 'function') {
    SERVER_API.buscarEnServidor(col.query, cat, sub).then(items => {
      if (items && items.length) _COLECCION_CACHE.set(cacheKey, items);
      renderItems(items);
    }).catch(() => renderItems([]));
  }
}

/* ================================================================
   MODO SWIPE (EXPLORACIÓN TIPO TINDER POR CATEGORÍA)
   ================================================================ */
let _swipeState = {
  cat: 'Peliculas',
  sub: 'Películas',
  deck: [],
  skippedKeys: new Set(),
  loadingMore: false
};

function leerSwipePrefs() {
  try {
    const raw = localStorage.getItem(SWIPE_PREFS_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        dislikedTitles: Array.isArray(p.dislikedTitles) ? p.dislikedTitles : [],
        likedCreators: (p.likedCreators && typeof p.likedCreators === 'object') ? p.likedCreators : {}
      };
    }
  } catch (e) {}
  return { dislikedTitles: [], likedCreators: {} };
}

function guardarSwipePrefs(prefs) {
  try {
    localStorage.setItem(SWIPE_PREFS_KEY, JSON.stringify({
      dislikedTitles: (prefs.dislikedTitles || []).slice(-300),
      likedCreators: prefs.likedCreators || {}
    }));
  } catch (e) {}
}

function _normSwipeKey(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
}

function construirMazoSwipe(cat, sub) {
  const prefs = leerSwipePrefs();
  const dislikedSet = new Set(prefs.dislikedTitles || []);
  const regsSet = new Set((estado.registros || []).map(r => _normSwipeKey(r.titulo)));
  const wlSet = new Set((estado.watchlist || []).map(w => _normSwipeKey(w.titulo)));

  const d = estado.discoverData || {};
  let pool = [];
  if (cat === 'Peliculas') pool = [...(d.peliculas || []), ...(d.documentales || [])];
  else if (cat === 'Series') pool = [...(d.series || []), ...(d.docuseries || [])];
  else if (cat === 'Musica') pool = [...(d.musica || [])];
  else if (cat === 'Juegos') pool = [...(d.juegos || [])];
  else if (cat === 'Lecturas') {
    if (sub === 'Cómics') pool = [...(d.comics || [])];
    else if (sub === 'Mangas') pool = [...(d.mangas || [])];
    else pool = [...(d.libros || [])];
  }

  const userCreatorScore = {};
  (estado.registros || []).filter(r => r.categoria === cat && r.creador).forEach(r => {
    const c = _normSwipeKey(String(r.creador).split(',')[0]);
    if (c) userCreatorScore[c] = (userCreatorScore[c] || 0) + (Number(r.calificacion) >= 4 ? 2 : 1);
  });

  const seen = new Set();
  const filtered = [];
  pool.forEach(it => {
    const tit = it.tituloOriginal || it.titulo || '';
    const k = _normSwipeKey(tit);
    if (!k || seen.has(k) || dislikedSet.has(k) || regsSet.has(k) || wlSet.has(k) || _swipeState.skippedKeys.has(k)) return;
    seen.add(k);
    const cKey = _normSwipeKey(String(it.creador || '').split(',')[0]);
    const algoScore = (prefs.likedCreators[cKey] || 0) * 3 + (userCreatorScore[cKey] || 0);
    filtered.push({ ...it, categoria: cat, subcategoria: sub, _algoScore: algoScore + Math.random() * 0.5 });
  });

  filtered.sort((a, b) => b._algoScore - a._algoScore);
  return filtered;
}

function recargarMasParaSwipe() {
  if (_swipeState.loadingMore || typeof SERVER_API === 'undefined') return;
  _swipeState.loadingMore = true;
  const cols = obtenerColeccionesParaCategoria();
  const prefs = leerSwipePrefs();
  const topLikedCreator = Object.entries(prefs.likedCreators || {}).sort((a, b) => b[1] - a[1])[0];
  const randomCol = cols[Math.floor(Math.random() * cols.length)];
  const query = (topLikedCreator && topLikedCreator[1] > 0) ? topLikedCreator[0] : (randomCol ? randomCol.query : '2024');
  SERVER_API.buscarEnServidor(query, _swipeState.cat, _swipeState.sub).then(items => {
    _swipeState.loadingMore = false;
    const prefsNow = leerSwipePrefs();
    const dislikedSet = new Set(prefsNow.dislikedTitles || []);
    const regsSet = new Set((estado.registros || []).map(r => _normSwipeKey(r.titulo)));
    const wlSet = new Set((estado.watchlist || []).map(w => _normSwipeKey(w.titulo)));
    const existingKeys = new Set(_swipeState.deck.map(x => _normSwipeKey(x.tituloOriginal || x.titulo)));
    (items || []).forEach(it => {
      const k = _normSwipeKey(it.tituloOriginal || it.titulo);
      if (!k || dislikedSet.has(k) || regsSet.has(k) || wlSet.has(k) || existingKeys.has(k)) return;
      existingKeys.add(k);
      _swipeState.deck.push({ ...it, categoria: _swipeState.cat, subcategoria: _swipeState.sub });
    });
    renderizarTarjetaSwipeActual();
  }).catch(() => {
    _swipeState.loadingMore = false;
    renderizarTarjetaSwipeActual();
  });
}

function cerrarModoSwipeDiscover() {
  const vSwp = document.getElementById('vista-discover-swipe');
  if (vSwp) vSwp.style.display = 'none';
  if (window.history && window.history.length > 1 && typeof appNavHistory !== 'undefined' && appNavHistory[appNavHistory.length - 1] === 'discover-swipe') {
    history.back();
    return;
  }
  if (typeof abrirVistaDiscover === 'function') abrirVistaDiscover(false);
}

function abrirModoSwipeDiscover(pushNav = true) {
  const vSwp = document.getElementById('vista-discover-swipe');
  if (!vSwp) return;
  const cat = estado.discoverIndiceCat || 'Peliculas';
  const sub = estado.discoverIndiceSub || 'Películas';
  _swipeState.cat = cat;
  _swipeState.sub = sub;
  _swipeState.skippedKeys = new Set();
  _swipeState.deck = construirMazoSwipe(cat, sub);

  estado.categoria = 'discover-swipe';
  estado.subcategoria = '';
  if (pushNav && typeof registrarNavegacionApp === 'function') {
    registrarNavegacionApp('discover-swipe');
  }
  if (typeof actualizarVisibilidadMenuInferior === 'function') {
    actualizarVisibilidadMenuInferior(false);
  }
  ['vista-inicio', 'vista-categoria', 'vista-discover', 'vista-discover-colecciones', 'vista-discover-coleccion', 'vista-detalle-producto', 'vista-listas-extendida', 'vista-perfil', 'vista-amigos', 'vista-watchlists', 'vista-calendario', 'vista-perfil-amigo', 'vista-registros-amigo'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });

  vSwp.style.display = 'block';
  renderizarTarjetaSwipeActual();
  if (_swipeState.deck.length < 4) recargarMasParaSwipe();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function swipeAccionDislike() {
  const item = _swipeState.deck.shift();
  if (item) {
    const prefs = leerSwipePrefs();
    const k = _normSwipeKey(item.tituloOriginal || item.titulo);
    if (k && !prefs.dislikedTitles.includes(k)) prefs.dislikedTitles.push(k);
    const cKey = _normSwipeKey(String(item.creador || '').split(',')[0]);
    if (cKey) prefs.likedCreators[cKey] = (prefs.likedCreators[cKey] || 0) - 2;
    guardarSwipePrefs(prefs);
  }
  if (_swipeState.deck.length < 3) recargarMasParaSwipe();
  renderizarTarjetaSwipeActual();
}

function swipeAccionSkip() {
  const item = _swipeState.deck.shift();
  if (item) {
    _swipeState.skippedKeys.add(_normSwipeKey(item.tituloOriginal || item.titulo));
  }
  if (_swipeState.deck.length < 3) recargarMasParaSwipe();
  renderizarTarjetaSwipeActual();
}

function swipeAccionLike() {
  const item = _swipeState.deck.shift();
  if (item) {
    const prefs = leerSwipePrefs();
    const cKey = _normSwipeKey(String(item.creador || '').split(',')[0]);
    if (cKey) prefs.likedCreators[cKey] = (prefs.likedCreators[cKey] || 0) + 2;
    guardarSwipePrefs(prefs);
    if (typeof agregarAWatchlistDirecto === 'function') {
      agregarAWatchlistDirecto(item, null);
    }
  }
  if (_swipeState.deck.length < 3) recargarMasParaSwipe();
  renderizarTarjetaSwipeActual();
}

function renderizarTarjetaSwipeActual() {
  const vSwp = document.getElementById('vista-discover-swipe');
  if (!vSwp) return;
  const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const current = _swipeState.deck[0] || null;
  const fallbackSvg = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='450' fill='%23334155'><rect width='100%' height='100%'/></svg>";

  vSwp.innerHTML = `
    <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:14px;">
      <button type="button" class="btn-cal-volver btn-mediary-back" id="btn-swipe-volver" title="${tLang('Volver', 'Back')}">
        <svg class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18"/></svg>
      </button>
      <div style="font-size:0.86rem; font-weight:800; color:var(--muted); text-transform:uppercase; letter-spacing:0.05em;">
        ${esc(_swipeState.sub || _swipeState.cat)} · Swipe
      </div>
      <div style="width:36px;"></div>
    </div>

    <div class="swipe-stage">
      ${current ? `
        <div class="swipe-card" id="swipe-active-card">
          <div class="swipe-stamp swipe-stamp-no" id="swipe-stamp-no">${tLang('NO ME INTERESA', 'NOT INTERESTED')}</div>
          <div class="swipe-stamp swipe-stamp-yes" id="swipe-stamp-yes">${tLang('WATCHLIST', 'WATCHLIST')}</div>
          <img class="swipe-card-poster" src="${esc(current.poster || fallbackSvg)}" onerror="this.onerror=null;this.src='${fallbackSvg}';" alt="${esc(current.tituloOriginal || '')}" draggable="false">
          <div class="swipe-card-overlay">
            <h3 class="swipe-card-title">${esc(current.tituloOriginal || current.titulo || '')}</h3>
            <div class="swipe-card-meta">${esc(current.creador || tLang('Creador desconocido', 'Unknown creator'))}${current.anio ? ` · ${esc(current.anio)}` : ''}</div>
          </div>
        </div>
      ` : `
        <div class="swipe-empty-box">
          <p style="margin:0 0 14px; color:var(--muted);">${_swipeState.loadingMore ? tLang('Buscando más títulos para ti...', 'Finding more titles for you...') : tLang('Ya exploraste los títulos disponibles.', 'You explored all available titles.')}</p>
          ${_swipeState.loadingMore ? '' : `<button type="button" class="btn-save" id="btn-swipe-reload">${tLang('Explorar más', 'Explore more')}</button>`}
        </div>
      `}
    </div>

    ${current ? `
      <div class="swipe-controls-bar">
        <button type="button" class="swipe-btn swipe-btn-no" id="btn-swipe-no" title="${tLang('No me interesa', 'Not interested')}">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18 18 6M6 6l12 12"/></svg>
        </button>
        <button type="button" class="swipe-btn swipe-btn-skip" id="btn-swipe-skip" title="${tLang('Saltar', 'Skip')}">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m15 14 5-5-5-5"/><path d="M4 20v-7a4 4 0 0 1 4-4h12"/></svg>
        </button>
        <button type="button" class="swipe-btn swipe-btn-yes" id="btn-swipe-yes" title="${tLang('Agregar a Watchlist', 'Add to Watchlist')}">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4.5v15m7.5-7.5h-15"/></svg>
        </button>
      </div>
    ` : ''}
  `;

  const btnBack = document.getElementById('btn-swipe-volver');
  if (btnBack) btnBack.onclick = () => cerrarModoSwipeDiscover();

  const btnReload = document.getElementById('btn-swipe-reload');
  if (btnReload) btnReload.onclick = () => { _swipeState.skippedKeys.clear(); recargarMasParaSwipe(); };

  if (!current) return;

  const btnNo = document.getElementById('btn-swipe-no');
  const btnSkip = document.getElementById('btn-swipe-skip');
  const btnYes = document.getElementById('btn-swipe-yes');
  if (btnNo) btnNo.onclick = () => swipeAccionDislike();
  if (btnSkip) btnSkip.onclick = () => swipeAccionSkip();
  if (btnYes) btnYes.onclick = () => swipeAccionLike();

  const card = document.getElementById('swipe-active-card');
  const stampNo = document.getElementById('swipe-stamp-no');
  const stampYes = document.getElementById('swipe-stamp-yes');
  if (card) {
    let startX = 0, startY = 0, dx = 0, dragging = false, moved = false;
    const onStart = (x, y) => {
      dragging = true;
      moved = false;
      startX = x;
      startY = y;
      dx = 0;
      card.style.transition = 'none';
    };
    const onMove = (x, y) => {
      if (!dragging) return;
      dx = x - startX;
      const dy = (y - startY) * 0.18;
      if (Math.abs(dx) > 6) moved = true;
      const rot = dx * 0.045;
      card.style.transform = `translate3d(${dx}px, ${dy}px, 0) rotate(${rot}deg)`;
      const ratio = Math.min(1, Math.abs(dx) / 90);
      if (dx < 0) {
        if (stampNo) stampNo.style.opacity = String(ratio);
        if (stampYes) stampYes.style.opacity = '0';
      } else {
        if (stampYes) stampYes.style.opacity = String(ratio);
        if (stampNo) stampNo.style.opacity = '0';
      }
    };
    const onEnd = () => {
      if (!dragging) return;
      dragging = false;
      if (dx < -80) {
        card.style.transition = 'transform 0.22s ease, opacity 0.22s ease';
        card.style.transform = 'translate3d(-120%, 20px, 0) rotate(-14deg)';
        card.style.opacity = '0';
        setTimeout(() => swipeAccionDislike(), 190);
      } else if (dx > 80) {
        card.style.transition = 'transform 0.22s ease, opacity 0.22s ease';
        card.style.transform = 'translate3d(120%, 20px, 0) rotate(14deg)';
        card.style.opacity = '0';
        setTimeout(() => swipeAccionLike(), 190);
      } else {
        card.style.transition = 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)';
        card.style.transform = 'translate3d(0, 0, 0) rotate(0deg)';
        if (stampNo) stampNo.style.opacity = '0';
        if (stampYes) stampYes.style.opacity = '0';
        if (!moved && typeof abrirDetalleProductoDiscover === 'function') {
          abrirDetalleProductoDiscover(current);
        }
      }
    };

    card.addEventListener('touchstart', e => {
      e.stopPropagation();
      if (e.touches && e.touches[0]) onStart(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    card.addEventListener('touchmove', e => {
      e.stopPropagation();
      if (e.touches && e.touches[0]) onMove(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    card.addEventListener('touchend', e => { e.stopPropagation(); onEnd(); }, { passive: true });

    card.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse') onStart(e.clientX, e.clientY);
    });
    window.addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse' && dragging) onMove(e.clientX, e.clientY);
    });
    window.addEventListener('pointerup', e => {
      if (e.pointerType === 'mouse' && dragging) onEnd();
    });
  }
}

window.renderizarColeccionesDiscover = renderizarColeccionesDiscover;
window.abrirIndiceColeccionesDiscover = abrirIndiceColeccionesDiscover;
window.cerrarIndiceColeccionesDiscover = cerrarIndiceColeccionesDiscover;
window.abrirColeccionDiscover = abrirColeccionDiscover;
window.cerrarColeccionDiscover = cerrarColeccionDiscover;
window.abrirModoSwipeDiscover = abrirModoSwipeDiscover;
window.cerrarModoSwipeDiscover = cerrarModoSwipeDiscover;
