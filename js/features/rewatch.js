/* Mediary Rewatch — js/features/rewatch.js */
(function () {
  'use strict';

  const REWATCH_CATS_CONFIG = [
    {
      id: 'peliculas',
      cat: 'Peliculas',
      sub: 'Películas',
      accesoKey: 'Peliculas::Películas',
      goalKey: 'peliculas',
      icon: 'clapperboard',
      colorVar: '--cat-color-peliculas',
      accent2Var: '--accent',
      labelEs: 'Películas',
      labelEn: 'Movies',
      copyEs: {
        countSingle: '1 película pasó por tu pantalla este año.',
        countPlural: (n) => `Este año viste ${n} películas.`,
        rewatchZero: 'Todas fueron estrenos para ti — ni una repetición.',
        rewatchOne: 'Y volviste a ver 1 que ya tenías en el corazón.',
        rewatchPlural: (r) => `Y te repetiste ${r} que merecían otra vuelta.`,
        goalHit: (g) => `¡Meta cumplida! Te propusiste ${g} películas y lo lograste.`,
        goalMiss: (g, rem) => `Tu meta era de ${g} películas. Te faltan ${rem} — todavía puedes conseguirlo.`,
        topHeadline: 'Las que se robaron la función',
        tiePrompt: '¡Empate en la cima! ¿Cuál fue tu película favorita del año?',
        summaryHeadline: 'Tu año de cine en cifras'
      },
      copyEn: {
        countSingle: '1 movie hit your screen this year.',
        countPlural: (n) => `You watched ${n} movies this year.`,
        rewatchZero: 'Every single one was a first-time watch.',
        rewatchOne: 'And you rewatched 1 favorite.',
        rewatchPlural: (r) => `And you rewatched ${r} classics.`,
        goalHit: (g) => `Goal crushed! You aimed for ${g} movies and made it.`,
        goalMiss: (g, rem) => `Your goal was ${g} movies. ${rem} to go — you can still make it.`,
        topHeadline: 'The ones that stole the show',
        tiePrompt: 'Tie at the top! Which movie was your favorite this year?',
        summaryHeadline: 'Your year in film'
      }
    },
    {
      id: 'cortos',
      cat: 'Peliculas',
      sub: 'Cortometrajes',
      accesoKey: 'Peliculas::Cortometrajes',
      goalKey: null,
      icon: 'short-film',
      colorVar: '--cat-color-peliculas',
      accent2Var: '--cat-color-series',
      labelEs: 'Cortometrajes',
      labelEn: 'Shorts',
      copyEs: {
        countSingle: 'Disfrutaste 1 cortometraje este año.',
        countPlural: (n) => `Sumaste ${n} cortometrajes a tu historial.`,
        rewatchZero: 'Cada uno fue una historia nueva en pocos minutos.',
        rewatchOne: 'Y revisitaste 1 corto especial.',
        rewatchPlural: (r) => `Y repetiste ${r} cortos que te dejaron pensando.`,
        topHeadline: 'Pequeñas grandes joyas',
        tiePrompt: 'Hay un empate. ¿Cuál de estos cortos fue tu favorito?',
        summaryHeadline: 'Resumen de cortometrajes'
      },
      copyEn: {
        countSingle: 'You watched 1 short film this year.',
        countPlural: (n) => `You logged ${n} short films.`,
        rewatchZero: 'Every one was a fresh bite-sized story.',
        rewatchOne: 'And you revisited 1 short.',
        rewatchPlural: (r) => `And you rewatched ${r} shorts.`,
        topHeadline: 'Short but unforgettable',
        tiePrompt: 'It is a tie! Pick your favorite short film.',
        summaryHeadline: 'Shorts snapshot'
      }
    },
    {
      id: 'documentales',
      cat: 'Documentales',
      sub: 'Documentales',
      accesoKey: 'Documentales::Documentales',
      goalKey: null,
      icon: 'video-camera',
      colorVar: '--cat-color-documentales',
      accent2Var: '--accent',
      labelEs: 'Documentales',
      labelEn: 'Documentaries',
      copyEs: {
        countSingle: 'Exploraste 1 documental este año.',
        countPlural: (n) => `Exploraste ${n} documentales este año.`,
        rewatchZero: 'Pura curiosidad y mundo real sin repetir.',
        rewatchOne: 'Y volviste a ver 1 documental.',
        rewatchPlural: (r) => `Y revisitaste ${r} documentales.`,
        topHeadline: 'Las historias reales que más te marcaron',
        tiePrompt: 'Empate entre documentales. ¿Con cuál te quedas?',
        summaryHeadline: 'Tu lado documental'
      },
      copyEn: {
        countSingle: 'You explored 1 documentary this year.',
        countPlural: (n) => `You explored ${n} documentaries this year.`,
        rewatchZero: 'All new real-world stories.',
        rewatchOne: 'And you rewatched 1.',
        rewatchPlural: (r) => `And you revisited ${r}.`,
        topHeadline: 'Real stories that stayed with you',
        tiePrompt: 'Tie at the top! Choose your favorite documentary.',
        summaryHeadline: 'Documentary recap'
      }
    },
    {
      id: 'docuseries',
      cat: 'Documentales',
      sub: 'Series Documentales',
      accesoKey: 'Documentales::Series Documentales',
      goalKey: null,
      icon: 'docuseries',
      colorVar: '--cat-color-documentales',
      accent2Var: '--cat-color-series',
      labelEs: 'Docuseries',
      labelEn: 'Docuseries',
      copyEs: {
        countSingle: 'Te sumergiste en 1 docuserie este año.',
        countPlural: (n) => `Maratoneaste ${n} docuseries.`,
        rewatchZero: 'Todo material nuevo para aprender.',
        rewatchOne: 'Y repetiste 1 docuserie.',
        rewatchPlural: (r) => `Y volviste a ver ${r} docuseries.`,
        topHeadline: 'Tus investigaciones favoritas',
        tiePrompt: '¿Cuál de estas docuseries se lleva el primer puesto?',
        summaryHeadline: 'Balance de docuseries'
      },
      copyEn: {
        countSingle: 'You dove into 1 docuseries this year.',
        countPlural: (n) => `You binged ${n} docuseries.`,
        rewatchZero: 'All brand-new deep dives.',
        rewatchOne: 'And you rewatched 1.',
        rewatchPlural: (r) => `And you rewatched ${r}.`,
        topHeadline: 'Your top deep dives',
        tiePrompt: 'Which docuseries takes #1?',
        summaryHeadline: 'Docuseries recap'
      }
    },
    {
      id: 'temporadas',
      cat: 'Series',
      sub: 'Temporadas',
      accesoKey: 'Series::Temporadas',
      goalKey: 'temporadas',
      icon: 'tv',
      colorVar: '--cat-color-series',
      accent2Var: '--accent',
      labelEs: 'Temporadas',
      labelEn: 'Seasons',
      copyEs: {
        countSingle: 'Terminaste 1 temporada de serie este año.',
        countPlural: (n) => `Completaste ${n} temporadas este año.`,
        rewatchZero: 'Sin volver atrás — solo capítulos inéditos.',
        rewatchOne: 'Y reviviste 1 temporada favorita.',
        rewatchPlural: (r) => `Y te echaste un rewatch de ${r} temporadas.`,
        goalHit: (g) => `¡Lograste tu meta de ${g} temporadas! Buen maratón.`,
        goalMiss: (g, rem) => `Tu meta era de ${g} temporadas. Solo te faltan ${rem}, todavía puedes conseguirlo.`,
        topHeadline: 'Los episodios que no podías soltar',
        tiePrompt: 'Empate de temporadas. ¿Cuál fue tu favorita absoluta?',
        summaryHeadline: 'Tu año frente a las series'
      },
      copyEn: {
        countSingle: 'You finished 1 season this year.',
        countPlural: (n) => `You completed ${n} seasons this year.`,
        rewatchZero: 'All new episodes from start to finish.',
        rewatchOne: 'And you rewatched 1 season.',
        rewatchPlural: (r) => `And you rewatched ${r} seasons.`,
        goalHit: (g) => `Goal achieved! You hit ${g} seasons.`,
        goalMiss: (g, rem) => `Your goal was ${g} seasons. ${rem} left — still within reach.`,
        topHeadline: 'Shows you could not pause',
        tiePrompt: 'Tie at #1! Pick your favorite season.',
        summaryHeadline: 'Your year in series'
      }
    },
    {
      id: 'discos',
      cat: 'Musica',
      sub: 'Discos',
      accesoKey: 'Musica::Discos',
      goalKey: 'discos',
      icon: 'disc',
      colorVar: '--cat-color-musica',
      accent2Var: '--cat-color-peliculas',
      labelEs: 'Discos',
      labelEn: 'Albums',
      copyEs: {
        countSingle: 'Escuchaste 1 disco este año.',
        countPlural: (n) => `Sonaron ${n} discos en tu año.`,
        rewatchZero: 'Un año de puro descubrimiento musical.',
        rewatchOne: 'Y volviste a poner 1 disco en bucle.',
        rewatchPlural: (r) => `Y repetiste ${r} discos que ya conocías.`,
        goalHit: (g) => `¡Objetivo musical cumplido! Superaste la meta de ${g} discos.`,
        goalMiss: (g, rem) => `Tu meta era de ${g} discos. Quedan ${rem} por escuchar, todavía llegas.`,
        topHeadline: 'La banda sonora de tu año',
        tiePrompt: '¡Empate musical! ¿Qué disco corona tu año?',
        summaryHeadline: 'Tu resumen sonoro'
      },
      copyEn: {
        countSingle: 'You spun 1 album this year.',
        countPlural: (n) => `You played ${n} albums this year.`,
        rewatchZero: 'Pure musical discovery all year long.',
        rewatchOne: 'And you spun 1 old favorite again.',
        rewatchPlural: (r) => `And you revisited ${r} albums.`,
        goalHit: (g) => `Music goal reached! ${g} albums done.`,
        goalMiss: (g, rem) => `Your goal was ${g} albums. ${rem} more to go — you still got this.`,
        topHeadline: 'The soundtrack of your year',
        tiePrompt: 'Musical tie! Which album takes the crown?',
        summaryHeadline: 'Soundtrack recap'
      }
    },
    {
      id: 'juegos',
      cat: 'Juegos',
      sub: 'Videojuegos',
      accesoKey: 'Juegos::Videojuegos',
      goalKey: 'juegos',
      icon: 'gamepad',
      colorVar: '--cat-color-juegos',
      accent2Var: '--accent',
      labelEs: 'Juegos',
      labelEn: 'Games',
      copyEs: {
        countSingle: 'Pasaste 1 videojuego este año.',
        countPlural: (n) => `Jugaste y completaste ${n} videojuegos.`,
        rewatchZero: 'Cada partida fue una aventura nueva.',
        rewatchOne: 'Y rejugaste 1 clásico personal.',
        rewatchPlural: (r) => `Y le diste otra partida a ${r} juegos.`,
        goalHit: (g) => `¡Nivel superado! Alcanzaste tu meta de ${g} juegos.`,
        goalMiss: (g, rem) => `Tu meta era de ${g} juegos. Te faltan ${rem}, aún queda tiempo para la partida final.`,
        topHeadline: 'Tus mejores partidas del año',
        tiePrompt: '¡Empate en el podio gamer! ¿Cuál fue tu juego del año?',
        summaryHeadline: 'Resumen de tu año gamer'
      },
      copyEn: {
        countSingle: 'You beat 1 video game this year.',
        countPlural: (n) => `You completed ${n} video games.`,
        rewatchZero: 'Every playthrough was brand new.',
        rewatchOne: 'And you replayed 1 favorite.',
        rewatchPlural: (r) => `And you replayed ${r} games.`,
        goalHit: (g) => `Level cleared! You hit your goal of ${g} games.`,
        goalMiss: (g, rem) => `Your goal was ${g} games. ${rem} left — time for one more run.`,
        topHeadline: 'Your best playthroughs',
        tiePrompt: 'Tie for GOTY! Pick your favorite game.',
        summaryHeadline: 'Gaming recap'
      }
    },
    {
      id: 'libros',
      cat: 'Lecturas',
      sub: 'Libros',
      accesoKey: 'Lecturas::Libros',
      goalKey: 'libros',
      icon: 'book',
      colorVar: '--cat-color-libros',
      accent2Var: '--cat-color-comics',
      labelEs: 'Libros',
      labelEn: 'Books',
      copyEs: {
        countSingle: 'Cerraste 1 libro este año.',
        countPlural: (n) => `Leíste ${n} libros en todo el año.`,
        rewatchZero: 'Solo páginas nuevas por descubrir.',
        rewatchOne: 'E hiciste 1 relectura especial.',
        rewatchPlural: (r) => `Y volviste a abrir ${r} libros en relectura.`,
        goalHit: (g) => `¡Reto lector cumplido! Llegaste a tu meta de ${g} libros.`,
        goalMiss: (g, rem) => `Tu meta era de ${g} libros. Solo faltan ${rem} — todavía puedes conseguirlo.`,
        topHeadline: 'Las lecturas que dejaron huella',
        tiePrompt: 'Empate entre tus mejores libros. ¿Cuál fue tu favorito?',
        summaryHeadline: 'Tu biblioteca del año'
      },
      copyEn: {
        countSingle: 'You finished 1 book this year.',
        countPlural: (n) => `You read ${n} books this year.`,
        rewatchZero: 'Every single page was new.',
        rewatchOne: 'And you reread 1 favorite.',
        rewatchPlural: (r) => `And you reread ${r} books.`,
        goalHit: (g) => `Reading challenge complete! ${g} books read.`,
        goalMiss: (g, rem) => `Your goal was ${g} books. ${rem} left — you can still do it.`,
        topHeadline: 'Reads that stayed with you',
        tiePrompt: 'Tie among your top books! Pick your favorite.',
        summaryHeadline: 'Bookshelf recap'
      }
    },
    {
      id: 'comics',
      cat: 'Lecturas',
      sub: 'Cómics',
      accesoKey: 'Lecturas::Cómics',
      goalKey: 'comics',
      icon: 'comic-boom',
      colorVar: '--cat-color-comics',
      accent2Var: '--cat-color-libros',
      labelEs: 'Cómics',
      labelEn: 'Comics',
      copyEs: {
        countSingle: 'Te leíste 1 cómic este año.',
        countPlural: (n) => `Devoraste ${n} cómics este año.`,
        rewatchZero: 'Cada viñeta fue una sorpresa nueva.',
        rewatchOne: 'Y releíste 1 cómic favorito.',
        rewatchPlural: (r) => `Y volviste a disfrutar ${r} cómics.`,
        goalHit: (g) => `¡Meta de cómics alcanzada! Lograste ${g} lecturas.`,
        goalMiss: (g, rem) => `Tu meta era de ${g} cómics. Faltan ${rem}, todavía puedes conseguirlo.`,
        topHeadline: 'Tus viñetas favoritas del año',
        tiePrompt: 'Empate en cómics. ¿Cuál eliges como tu #1?',
        summaryHeadline: 'Resumen de cómics'
      },
      copyEn: {
        countSingle: 'You read 1 comic this year.',
        countPlural: (n) => `You tore through ${n} comics this year.`,
        rewatchZero: 'Every panel was brand new.',
        rewatchOne: 'And you reread 1 comic.',
        rewatchPlural: (r) => `And you reread ${r} comics.`,
        goalHit: (g) => `Comics goal crushed! ${g} done.`,
        goalMiss: (g, rem) => `Your goal was ${g} comics. ${rem} left — still doable.`,
        topHeadline: 'Your top panels of the year',
        tiePrompt: 'Tie in comics! Pick your #1.',
        summaryHeadline: 'Comics recap'
      }
    },
    {
      id: 'mangas',
      cat: 'Lecturas',
      sub: 'Mangas',
      accesoKey: 'Lecturas::Mangas',
      goalKey: null,
      icon: 'manga',
      colorVar: '--cat-color-mangas',
      accent2Var: '--cat-color-comics',
      labelEs: 'Mangas',
      labelEn: 'Manga',
      copyEs: {
        countSingle: 'Completaste 1 manga este año.',
        countPlural: (n) => `Te sumergiste en ${n} mangas este año.`,
        rewatchZero: 'Todas fueron historias nuevas de principio a fin.',
        rewatchOne: 'Y volviste a leer 1 manga.',
        rewatchPlural: (r) => `Y releíste ${r} mangas.`,
        topHeadline: 'Los mangas que más te atraparon',
        tiePrompt: 'Empate entre mangas. ¿Cuál se lleva el #1?',
        summaryHeadline: 'Balance de mangas'
      },
      copyEn: {
        countSingle: 'You finished 1 manga this year.',
        countPlural: (n) => `You read ${n} manga this year.`,
        rewatchZero: 'All fresh stories this year.',
        rewatchOne: 'And you reread 1 manga.',
        rewatchPlural: (r) => `And you reread ${r} manga.`,
        topHeadline: 'Manga that hooked you',
        tiePrompt: 'Tie in manga! Choose your #1.',
        summaryHeadline: 'Manga recap'
      }
    }
  ];

  const _rwState = {
    open: false,
    year: 2026,
    slides: [],
    index: 0,
    dir: 'next',
    timer: null,
    phaseTimer: null,
    paused: false,
    holdTimer: null,
    touchStartX: 0,
    touchStartY: 0,
    editingTieCatId: null,
    catDataMap: {},
    audio: null,
    audioMuted: false,
    currentAudioUrl: '',
    slideTracks: {},
    trackCache: {},
    topAlbumTrack: null,
    soundtrackSession: 0
  };

  function getLang_() {
    return (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang) || 'es';
  }

  function esc_(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getRewatchAvailability_() {
    const now = new Date();
    const m = now.getMonth();
    const d = now.getDate();
    const y = now.getFullYear();
    if (m === 11 && d >= 20) return { disponible: true, year: y };
    if (m === 0 && d <= 5) return { disponible: true, year: y - 1 };
    return { disponible: false, year: y };
  }

  function actualizarVisibilidadBotonRewatch() {
    const btn = document.getElementById('btn-header-rewatch');
    if (!btn) return;
    const avail = getRewatchAvailability_();
    btn.style.display = (avail.disponible || window._rewatchForceShow === true) ? 'inline-flex' : 'none';
    if (avail.disponible) {
      btn.setAttribute('data-rewatch-year', String(avail.year));
    }
  }
  window.actualizarVisibilidadBotonRewatch = actualizarVisibilidadBotonRewatch;

  function getTiePickId_(rawPick) {
    if (!rawPick) return '';
    if (typeof rawPick === 'object') return rawPick.id ? String(rawPick.id) : '';
    return String(rawPick);
  }

  function loadTiePicks_(year) {
    const yKey = String(year);
    let local = {};
    try {
      const raw = localStorage.getItem(`mediary_rewatch_picks_${yKey}`);
      const parsed = raw ? JSON.parse(raw) : {};
      if (parsed && typeof parsed === 'object') local = parsed;
    } catch (_) {}
    let cloud = {};
    try {
      if (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.rewatchPicks && typeof userPrefs.rewatchPicks[yKey] === 'object') {
        cloud = userPrefs.rewatchPicks[yKey];
      }
    } catch (_) {}
    // Merge cloud + local, preferring structured objects that carry updatedAt/tiedIds
    const merged = { ...cloud };
    Object.keys(local).forEach(k => {
      const lv = local[k];
      const cv = cloud[k];
      if (!cv) {
        merged[k] = lv;
      } else {
        const lt = (lv && typeof lv === 'object' && lv.updatedAt) ? Number(lv.updatedAt) : 0;
        const ct = (cv && typeof cv === 'object' && cv.updatedAt) ? Number(cv.updatedAt) : 0;
        merged[k] = lt >= ct ? lv : cv;
      }
    });
    return merged;
  }

  function saveTiePick_(year, catId, regId, tiedIds, maxRating, syncCloud = true) {
    const yKey = String(year);
    try {
      const picks = loadTiePicks_(year);
      const entry = {
        id: String(regId),
        tiedIds: Array.isArray(tiedIds) ? [...new Set(tiedIds.map(String))].sort() : null,
        maxRating: (maxRating !== undefined && maxRating !== null) ? Number(maxRating) : null,
        updatedAt: Date.now()
      };
      picks[catId] = entry;
      localStorage.setItem(`mediary_rewatch_picks_${yKey}`, JSON.stringify(picks));
      if (typeof userPrefs !== 'undefined' && userPrefs && typeof userPrefs === 'object') {
        if (!userPrefs.rewatchPicks || typeof userPrefs.rewatchPicks !== 'object') {
          userPrefs.rewatchPicks = {};
        }
        userPrefs.rewatchPicks[yKey] = { ...(userPrefs.rewatchPicks[yKey] || {}), [catId]: entry };
        if (syncCloud && typeof guardarPreferenciasLocales === 'function') {
          guardarPreferenciasLocales(true);
        }
      }
    } catch (_) {}
  }

  function loadSavedTracksMap_(year) {
    try {
      const raw = localStorage.getItem(`mediary_rewatch_tracks_${year}`);
      const parsed = raw ? JSON.parse(raw) : {};
      return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function saveTracksMap_(year, map) {
    try {
      localStorage.setItem(`mediary_rewatch_tracks_${year}`, JSON.stringify(map || {}));
    } catch (_) {}
  }

  function clearSavedTrackForCat_(year, catId) {
    try {
      const map = loadSavedTracksMap_(year);
      let changed = false;
      if (map[catId]) { delete map[catId]; changed = true; }
      if (catId === 'discos' && map.__final) { delete map.__final; changed = true; }
      if (changed) saveTracksMap_(year, map);
    } catch (_) {}
  }

  function isRewatchRecord_(r) {
    if (!r) return false;
    if (r.esRewatch === true || r.es_rewatch === true || r.rewatch === true) return true;
    const sub = String(r.subcategoria || '').toLowerCase();
    return sub.includes('rewatch') || sub.includes('relectura') || sub.includes('rejugad');
  }

  function getRecordDate_(r) {
    if (!r) return null;
    if (typeof esEnProgresoTexto === 'function' && esEnProgresoTexto(r.fechaFin)) return null;
    const fStr = (r.fechaFin && r.fechaFin !== 'Sin fecha') ? r.fechaFin : r.fechaInicio;
    if (!fStr || fStr === 'Sin fecha') return null;
    const d = (typeof parsearFechaAObjeto === 'function') ? parsearFechaAObjeto(fStr) : new Date(fStr);
    if (!d || Number.isNaN(d.getTime())) return null;
    return d;
  }

  function getOrderedConfigs_() {
    const ordenAcc = (typeof obtenerOrdenAccesoRapido === 'function') ? obtenerOrdenAccesoRapido() : [];
    const ordenCats = (typeof obtenerCategoriasOrdenadas === 'function') ? obtenerCategoriasOrdenadas(true) : [];
    const ordenLect = (typeof obtenerSubcategoriasLecturasOrdenadas === 'function') ? obtenerSubcategoriasLecturasOrdenadas(true) : [];

    return [...REWATCH_CATS_CONFIG].sort((a, b) => {
      if (ordenAcc.length) {
        const ia = ordenAcc.indexOf(a.accesoKey);
        const ib = ordenAcc.indexOf(b.accesoKey);
        if (ia !== -1 || ib !== -1) {
          return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
        }
      }
      const ca = ordenCats.indexOf(a.cat);
      const cb = ordenCats.indexOf(b.cat);
      if (ca !== cb) return (ca === -1 ? 999 : ca) - (cb === -1 ? 999 : cb);
      if (a.cat === 'Lecturas' && b.cat === 'Lecturas' && ordenLect.length) {
        return ordenLect.indexOf(a.sub) - ordenLect.indexOf(b.sub);
      }
      return 0;
    });
  }

  function normStr_(s) {
    return String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  function getItemHoursMediary_(r) {
    if (!r) return 0;
    if (typeof extraerHorasRegistro === 'function') {
      const h = Number(extraerHorasRegistro(r));
      return Number.isFinite(h) && h > 0 ? h : 0;
    }
    const raw = parseFloat(String(r.horas || '').replace(',', '.'));
    return Number.isFinite(raw) && raw > 0 ? raw : 0;
  }

  function fmtHoursShort_(h) {
    const num = Number(h) || 0;
    if (num <= 0) return '';
    if (typeof formatearDuracionHm === 'function') {
      return formatearDuracionHm(num, true);
    }
    const mins = Math.round(num * 60);
    const hh = Math.floor(mins / 60);
    const mm = mins % 60;
    return mm > 0 ? `${hh}h${String(mm).padStart(2, '0')}m` : `${hh}h`;
  }

  function matchesConfig_(r, cfg) {
    if (!r) return false;
    const catN = normStr_(r.categoria);
    const subN = normStr_(r.subcategoria);
    if (catN !== normStr_(cfg.cat)) return false;

    if (cfg.id === 'peliculas') return !subN.includes('corto');
    if (cfg.id === 'cortos') return subN.includes('corto');
    if (cfg.id === 'documentales') return !subN.includes('serie') && !subN.includes('docuserie');
    if (cfg.id === 'docuseries') return subN.includes('serie') || subN.includes('docuserie');
    if (cfg.id === 'temporadas') {
      if (subN.includes('completa') || subN.includes('watchlist')) return false;
      return subN.includes('temporada') || /\[S\d+\]/i.test(r.titulo || '');
    }
    if (cfg.id === 'discos') {
      return !subN || subN.includes('disco') || subN.includes('album') || subN.includes('rewatch') || subN.includes('ep');
    }
    if (cfg.id === 'juegos') {
      return !subN.includes('to play') && !subN.includes('wishlist');
    }
    if (cfg.id === 'libros') return subN.includes('libro') && !subN.includes('to read');
    if (cfg.id === 'comics') return subN.includes('comic') && !subN.includes('to read');
    if (cfg.id === 'mangas') return subN.includes('manga') && !subN.includes('to read');
    return subN === normStr_(cfg.sub);
  }

  function buildRewatchData_(year) {
    const regs = (typeof estado !== 'undefined' && estado && Array.isArray(estado.registros)) ? estado.registros : [];
    const metasAll = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.metasAnuales && typeof userPrefs.metasAnuales === 'object')
      ? userPrefs.metasAnuales
      : {};
    const metasYear = (metasAll[String(year)] && typeof metasAll[String(year)] === 'object') ? metasAll[String(year)] : {};
    const tiePicks = loadTiePicks_(year);

    const activeCats = [];
    let grandTotal = 0;
    let grandRatedSum = 0;
    let grandRatedCount = 0;

    getOrderedConfigs_().forEach(cfg => {
      const items = regs.filter(r => {
        const d = getRecordDate_(r);
        if (!d || d.getFullYear() !== year) return false;
        return matchesConfig_(r, cfg);
      });

      if (items.length < 2) return;

      grandTotal += items.length;
      const rewatches = items.filter(isRewatchRecord_).length;
      const rated = items.filter(r => Number(r.calificacion) > 0);
      const avgRating = rated.length
        ? (rated.reduce((acc, r) => acc + Number(r.calificacion), 0) / rated.length)
        : 0;
      rated.forEach(r => {
        grandRatedSum += Number(r.calificacion);
        grandRatedCount++;
      });

      const totalHours = cfg.id === 'juegos'
        ? items.reduce((acc, r) => acc + getItemHoursMediary_(r), 0)
        : 0;

      const newItems = items.filter(r => !isRewatchRecord_(r));
      const sorted = [...newItems].sort((a, b) => (Number(b.calificacion) || 0) - (Number(a.calificacion) || 0));

      const maxRating = sorted.length ? (Number(sorted[0]?.calificacion) || 0) : 0;
      const tiedTop = maxRating > 0
        ? sorted.filter(r => (Number(r.calificacion) || 0) === maxRating)
        : [];
      const uniqueTied = tiedTop.filter((r, i, arr) =>
        arr.findIndex(x => String(x.id) === String(r.id)) === i
      );

      const rawPick = tiePicks[cfg.id];
      const pickId = getTiePickId_(rawPick);
      const prevTiedIds = (rawPick && typeof rawPick === 'object' && Array.isArray(rawPick.tiedIds))
        ? rawPick.tiedIds.map(String)
        : null;
      const prevMaxRating = (rawPick && typeof rawPick === 'object' && rawPick.maxRating !== undefined && rawPick.maxRating !== null)
        ? Number(rawPick.maxRating)
        : null;
      const currentTiedIds = uniqueTied.map(r => String(r.id)).sort();

      let chosenPickId = null;
      let needsTiePick = false;

      if (uniqueTied.length >= 2) {
        const stillInTop = Boolean(pickId && currentTiedIds.includes(pickId));
        if (stillInTop) {
          const hasNewTiedItem = prevTiedIds
            ? currentTiedIds.some(id => !prevTiedIds.includes(id))
            : false;
          const ratingChanged = (prevMaxRating !== null && prevMaxRating !== maxRating);
          if (!hasNewTiedItem && !ratingChanged) {
            chosenPickId = pickId;
            // Upgrade legacy string pick silently so future additions are detected
            if (!prevTiedIds) {
              saveTiePick_(year, cfg.id, pickId, currentTiedIds, maxRating, false);
            }
          } else {
            needsTiePick = true;
          }
        } else {
          needsTiePick = true;
        }
      } else if (uniqueTied.length === 1 && pickId === String(uniqueTied[0].id)) {
        chosenPickId = pickId;
      }

      const sortPrefId = chosenPickId || (pickId && currentTiedIds.includes(pickId) ? pickId : null);
      if (sortPrefId) {
        sorted.sort((a, b) => {
          if (String(a.id) === String(sortPrefId)) return -1;
          if (String(b.id) === String(sortPrefId)) return 1;
          return (Number(b.calificacion) || 0) - (Number(a.calificacion) || 0);
        });
      }

      const goalTarget = cfg.goalKey ? (parseInt(metasYear[cfg.goalKey], 10) || 0) : 0;
      const isJuegosCfg = cfg.id === 'juegos';
      const juegosMetrics = isJuegosCfg && typeof calcularMetricasJuegos === 'function'
        ? calcularMetricasJuegos(items)
        : null;
      const goalProgressCount = juegosMetrics ? juegosMetrics.juegosCompletados : items.length;

      const catObj = {
        cfg,
        items,
        newItemsCount: newItems.length,
        total: items.length,
        rewatches,
        totalHours,
        juegosCompletados: juegosMetrics ? juegosMetrics.juegosCompletados : items.length,
        expansionesCompletadas: juegosMetrics ? juegosMetrics.expansionesCompletadas : 0,
        juegosJugados: juegosMetrics ? juegosMetrics.juegosJugados : items.length,
        avgRating,
        hasRatings: rated.length > 0,
        goal: goalTarget > 0 ? goalTarget : 0,
        goalHit: goalTarget > 0 && goalProgressCount >= goalTarget,
        top5: sorted.slice(0, 5),
        favorite: sorted[0] || null,
        hasTie: uniqueTied.length >= 2,
        needsTiePick,
        maxRating,
        tiedIds: currentTiedIds,
        tiedTop: uniqueTied.slice(0, 6),
        chosenPickId
      };

      activeCats.push(catObj);
    });

    const grandAvgRating = grandRatedCount > 0 ? (grandRatedSum / grandRatedCount) : 0;
    return { year, grandTotal, grandAvgRating, hasGrandRatings: grandRatedCount > 0, activeCats };
  }

  function buildSlides_(data) {
    const slides = [];
    _rwState.catDataMap = {};

    slides.push({
      type: 'intro_welcome',
      dur: 7600,
      phaseDelay: 2500,
      accent: '--accent',
      accent2: '--cat-color-musica'
    });

    data.activeCats.forEach(cData => {
      _rwState.catDataMap[cData.cfg.id] = cData;
      slides.push({
        type: 'cat_count_goal',
        catId: cData.cfg.id,
        dur: cData.goal > 0 ? 8400 : 5600,
        phaseDelay: cData.goal > 0 ? 3200 : 0,
        accent: cData.cfg.colorVar,
        accent2: cData.cfg.accent2Var
      });
      slides.push({
        type: 'cat_top5',
        catId: cData.cfg.id,
        dur: 7200,
        accent: cData.cfg.colorVar,
        accent2: cData.cfg.accent2Var
      });
      slides.push({
        type: 'cat_summary',
        catId: cData.cfg.id,
        dur: 6600,
        accent: cData.cfg.colorVar,
        accent2: cData.cfg.accent2Var
      });
    });

    slides.push({
      type: 'final_combo',
      dur: 14000,
      phaseDelay: 2500,
      accent: '--accent',
      accent2: '--cat-color-musica'
    });

    return slides;
  }

  function starIcon_(size = 13) {
    return `<svg viewBox="0 0 24 24" fill="currentColor" style="width:${size}px;height:${size}px;flex-shrink:0;"><path d="M12 2.25 14.9 8.1l6.45.94-4.67 4.55 1.1 6.42L12 16.98 6.22 20.01l1.1-6.42-4.67-4.55 6.45-.94L12 2.25Z"/></svg>`;
  }

  function posterThumb_(item, cls) {
    if (item && item.poster) {
      const src = (typeof optimizarUrlPoster === 'function') ? optimizarUrlPoster(item.poster, 'thumb') : item.poster;
      return `<img class="${cls}" src="${esc_(src)}" alt="${esc_(item.titulo || '')}" loading="lazy" decoding="async" onerror="this.style.visibility='hidden'">`;
    }
    return `<div class="${cls}" style="display:flex;align-items:center;justify-content:center;font-size:0.65rem;color:var(--muted);font-weight:700;">—</div>`;
  }

  function renderSlideHtml_(slide, data) {
    const l = getLang_();
    const y = data.year;

    if (slide.type === 'intro_welcome') {
      const total = data.grandTotal;
      const bodyTxt = total > 0
        ? (l === 'en'
          ? `You logged ${total} ${total === 1 ? 'entry' : 'entries'} across ${data.activeCats.length} ${data.activeCats.length === 1 ? 'category' : 'categories'}.`
          : `Registraste ${total} ${total === 1 ? 'obra' : 'obras'} en ${data.activeCats.length} ${data.activeCats.length === 1 ? 'categoría' : 'categorías'}.`)
        : (l === 'en'
          ? 'No entries logged this year yet — add some to unlock your full recap.'
          : 'Aún no has registrado obras este año. ¡Anímate a sumar tus primeras!');
      return `
        <div class="rw-phase-container">
          <div class="rw-phase rw-phase-1">
            <div class="rw-eyebrow rw-stagger-1">${l === 'en' ? 'Your year in review' : 'Tu año en retrospectiva'}</div>
            <h2 class="rw-hero-title rw-stagger-2">Mediary Rewatch</h2>
            <div class="rw-hero-year rw-stagger-3">${y}</div>
          </div>
          <div class="rw-phase rw-phase-2 is-hidden">
            <div class="rw-eyebrow">${y}</div>
            <h2 class="rw-headline">${l === 'en' ? 'This was a great year for you on Mediary. Ready to look back?' : 'Este fue un gran año para ti en Mediary, ¿repasemos lo que hiciste?'}</h2>
            <p class="rw-body">${bodyTxt}</p>
          </div>
        </div>
      `;
    }

    if (slide.type === 'final_combo') {
      const grandAvgStr = data.hasGrandRatings ? data.grandAvgRating.toFixed(1) : '—';
      const rows = data.activeCats.map(c => {
        const lbl = c.cfg.id === 'temporadas'
          ? 'Series'
          : (l === 'en' ? c.cfg.labelEn : c.cfg.labelEs);
        const favTitle = c.favorite ? (c.favorite.titulo || '—') : '—';
        return `
          <div class="rw-final-row" style="--rw-row-color: var(${c.cfg.colorVar});">
            ${posterThumb_(c.favorite, 'rw-final-poster')}
            <div class="rw-final-info">
              <div class="rw-final-cat">${esc_(lbl)} · ${c.favorite ? 'TOP 1' : (l === 'en' ? 'NO NEW TOP' : 'SIN TOP NUEVO')}</div>
              <div class="rw-final-fav">${esc_(favTitle)}</div>
            </div>
            <div class="rw-final-total-col">
              <div class="rw-final-count">${c.total}</div>
              <div class="rw-final-count-lbl">total</div>
            </div>
          </div>
        `;
      }).join('');

      return `
        <div class="rw-phase-container">
          <div class="rw-phase rw-phase-1">
            <div class="rw-eyebrow rw-stagger-1">${y}</div>
            <h2 class="rw-headline rw-stagger-2">${l === 'en' ? 'What a year, right? Share it with your friends.' : 'Fue un gran año, ¿no? Compártelo con tus amigos.'}</h2>
            <p class="rw-body rw-stagger-3">${l === 'en' ? 'Here is your final snapshot across every category.' : 'Aquí tienes tu resumen final con cada categoría y tu favorito.'}</p>
          </div>
          <div class="rw-phase rw-phase-2 is-hidden">
            <div class="rw-eyebrow">Mediary Rewatch ${y}</div>
            <h2 class="rw-headline" style="font-size:1.35rem;">${l === 'en' ? 'Your year at a glance' : 'Tu año en un vistazo'}</h2>
            ${data.activeCats.length ? `
              <div class="rw-summary-metrics" style="grid-template-columns:repeat(2,1fr); max-width:260px;">
                <div class="rw-metric-item">
                  <div class="rw-metric-val">${data.grandTotal}</div>
                  <div class="rw-metric-lbl">${l === 'en' ? 'Total entries' : 'Total obras'}</div>
                </div>
                <div class="rw-metric-item">
                  <div class="rw-metric-val" style="display:inline-flex;align-items:center;gap:4px;color:var(--star-active,#d99b52);">${starIcon_(15)} ${grandAvgStr}</div>
                  <div class="rw-metric-lbl">${l === 'en' ? 'Avg rating' : 'Nota promedio'}</div>
                </div>
              </div>
            ` : ''}
            <div class="rw-final-grid">
              ${rows || `<p class="rw-body">${l === 'en' ? 'Log at least 2 entries in a category to unlock your recap.' : 'Agrega al menos 2 obras en una categoría para ver tu resumen.'}</p>`}
            </div>
            ${data.activeCats.length ? `
              <button type="button" class="rw-share-icon-btn rw-interactive" onclick="compartirImagenRewatch('final', '', event)" title="${l === 'en' ? 'Share image' : 'Compartir imagen'}" aria-label="${l === 'en' ? 'Share image' : 'Compartir imagen'}">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7.217 10.907a2.25 2.25 0 1 0 0 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186 9.566-5.314m-9.566 7.5 9.566 5.314m0 0a2.25 2.25 0 1 0 3.935 2.186 2.25 2.25 0 0 0-3.935-2.186Zm0-12.814a2.25 2.25 0 1 0 3.933-2.185 2.25 2.25 0 0 0-3.933 2.185Z"/></svg>
              </button>
            ` : ''}
          </div>
        </div>
      `;
    }

    const c = _rwState.catDataMap[slide.catId];
    if (!c) return '';
    const copy = l === 'en' ? c.cfg.copyEn : c.cfg.copyEs;
    const lbl = l === 'en' ? c.cfg.labelEn : c.cfg.labelEs;
    const iconHtml = (typeof getHeroIcon === 'function') ? getHeroIcon(c.cfg.icon, '', 26) : '';

    if (slide.type === 'cat_count_goal') {
      const countTxt = c.total === 1 ? copy.countSingle : copy.countPlural(c.total);
      const rewatchTxt = c.rewatches === 0
        ? copy.rewatchZero
        : (c.rewatches === 1 ? copy.rewatchOne : copy.rewatchPlural(c.rewatches));

      const phase1Html = `
        <div class="rw-cat-icon-badge rw-stagger-1">${iconHtml}</div>
        <div class="rw-eyebrow rw-stagger-1">${esc_(lbl)}</div>
        <div class="rw-big-num rw-stagger-2">${c.total}</div>
        <h2 class="rw-headline rw-stagger-2">${esc_(countTxt)}</h2>
        <div class="rw-rewatch-line rw-stagger-3">${esc_(rewatchTxt)}</div>
      `;

      if (c.goal <= 0) {
        return phase1Html;
      }

      const pct = Math.min(100, Math.round((c.total / c.goal) * 100));
      const rem = Math.max(0, c.goal - c.total);
      const msg = c.goalHit ? copy.goalHit(c.goal) : copy.goalMiss(c.goal, rem);
      return `
        <div class="rw-phase-container">
          <div class="rw-phase rw-phase-1">
            ${phase1Html}
          </div>
          <div class="rw-phase rw-phase-2 is-hidden">
            <div class="rw-cat-icon-badge">${iconHtml}</div>
            <div class="rw-eyebrow">${l === 'en' ? 'Annual goal' : 'Meta anual'} · ${esc_(lbl)}</div>
            <div class="rw-big-num">${pct}%</div>
            <h2 class="rw-headline" style="font-size:1.35rem;">${esc_(msg)}</h2>
            <div class="rw-goal-bar-wrap">
              <div class="rw-goal-bar-track">
                <div class="rw-goal-bar-fill" style="width:${pct}%;"></div>
              </div>
              <div class="rw-goal-bar-labels">
                <span>${c.total} ${l === 'en' ? 'logged' : 'completados'}</span>
                <span>${l === 'en' ? 'Goal' : 'Meta'}: ${c.goal}</span>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    if (slide.type === 'cat_top5') {
      const needsTiePick = (c.hasTie && c.needsTiePick) || _rwState.editingTieCatId === c.cfg.id;
      if (needsTiePick) {
        const cards = c.tiedTop.map(item => `
          <button type="button" class="rw-tie-card" onclick="seleccionarEmpateRewatch('${c.cfg.id}', '${esc_(item.id)}', event)">
            ${posterThumb_(item, '')}
            <span>${esc_(item.titulo || '')}</span>
          </button>
        `).join('');
        return `
          <div class="rw-eyebrow rw-stagger-1">${esc_(lbl)} · ${l === 'en' ? 'Tie-breaker' : 'Desempate'}</div>
          <h2 class="rw-headline rw-stagger-1" style="font-size:1.32rem;">${esc_(copy.tiePrompt)}</h2>
          <div class="rw-rating-inline rw-stagger-2">${starIcon_(14)} <span>${(Number(c.tiedTop[0]?.calificacion) || 0).toFixed(1)}</span></div>
          <div class="rw-tie-grid rw-stagger-2">${cards}</div>
        `;
      }

      if (!c.top5.length) {
        return `
          <div class="rw-eyebrow rw-stagger-1">${esc_(lbl)}</div>
          <h2 class="rw-headline rw-stagger-2">${l === 'en' ? 'Only rewatches here this year' : 'Solo registraste rewatches en esta categoría'}</h2>
          <p class="rw-body rw-stagger-3">${l === 'en' ? 'Top lists only include first-time discoveries.' : 'Los tops solo consideran productos nuevos.'}</p>
        `;
      }

      const isJuegos = c.cfg.id === 'juegos';
      const top1 = c.top5[0];
      const top1Hrs = isJuegos ? fmtHoursShort_(getItemHoursMediary_(top1)) : '';
      const rest = c.top5.slice(1, 5);
      const top1Poster = top1 && top1.poster
        ? `<img src="${esc_(typeof optimizarUrlPoster === 'function' ? optimizarUrlPoster(top1.poster, 'thumb') : top1.poster)}" alt="${esc_(top1.titulo || '')}">`
        : `<div class="rw-top1-poster-fallback">${esc_(top1?.titulo || '—')}</div>`;

      const restHtml = rest.map((it, idx) => {
        const hrsStr = isJuegos ? fmtHoursShort_(getItemHoursMediary_(it)) : '';
        return `
          <div class="rw-top5-row">
            <div class="rw-top5-rank">${idx + 2}</div>
            ${posterThumb_(it, 'rw-top5-thumb')}
            <div class="rw-top5-name">${esc_(it.titulo || '—')}</div>
            ${hrsStr ? `<span class="rw-top5-hrs">${hrsStr}</span>` : ''}
            ${Number(it.calificacion) > 0 ? `<div class="rw-top5-score">${starIcon_(11)} ${Number(it.calificacion).toFixed(1)}</div>` : ''}
          </div>
        `;
      }).join('');

      return `
        <div class="rw-eyebrow rw-stagger-1">${esc_(lbl)} · Top ${c.top5.length}</div>
        <h2 class="rw-headline rw-stagger-1" style="font-size:1.25rem;">${esc_(copy.topHeadline)}</h2>
        ${top1 ? `
          <div class="rw-top1-spotlight rw-stagger-2">
            <div class="rw-top1-poster">${top1Poster}</div>
            <div class="rw-top1-title">#1 ${esc_(top1.titulo || '')}</div>
            <div style="display:inline-flex;align-items:center;gap:10px;">
              ${Number(top1.calificacion) > 0 ? `<div class="rw-rating-inline">${starIcon_(14)} <span>${Number(top1.calificacion).toFixed(1)}</span></div>` : ''}
              ${top1Hrs ? `<span class="rw-top5-hrs" style="font-size:0.82rem;">${top1Hrs}</span>` : ''}
            </div>
            ${c.hasTie ? `<button type="button" class="rw-change-pick-btn rw-interactive" onclick="cambiarDesempateRewatch('${c.cfg.id}', event)">${l === 'en' ? 'Change tie-break pick' : 'Cambiar favorito del empate'}</button>` : ''}
          </div>
        ` : ''}
        ${restHtml ? `<div class="rw-top5-list rw-stagger-3">${restHtml}</div>` : ''}
      `;
    }

    if (slide.type === 'cat_summary') {
      const avgStr = c.hasRatings ? c.avgRating.toFixed(1) : '—';
      const isJuegos = c.cfg.id === 'juegos';
      const goalCountVal = isJuegos ? c.juegosCompletados : c.total;
      const goalStr = c.goal > 0 ? `${goalCountVal}/${c.goal}` : '—';
      const totalHrsStr = isJuegos ? (fmtHoursShort_(c.totalHours) || '0h') : '';
      const gridCols = isJuegos ? 'repeat(4, 1fr)' : 'repeat(3, 1fr)';

      const dlcBreakdownTxt = isJuegos && c.expansionesCompletadas > 0
        ? (l === 'en'
            ? `${c.juegosCompletados} completed · ${c.expansionesCompletadas} ${c.expansionesCompletadas === 1 ? 'expansion' : 'expansions'} · ${c.juegosJugados} played`
            : `${c.juegosCompletados} ${c.juegosCompletados === 1 ? 'completado' : 'completados'} · ${c.expansionesCompletadas} ${c.expansionesCompletadas === 1 ? 'expansión' : 'expansiones'} · ${c.juegosJugados} ${c.juegosJugados === 1 ? 'jugado' : 'jugados'}`)
        : '';

      const topRows = c.top5.map((it, idx) => {
        const hrsStr = isJuegos ? fmtHoursShort_(getItemHoursMediary_(it)) : '';
        return `
          <div class="rw-top5-row">
            <div class="rw-top5-rank">${idx + 1}</div>
            ${posterThumb_(it, 'rw-top5-thumb')}
            <div class="rw-top5-name">${esc_(it.titulo || '—')}</div>
            ${hrsStr ? `<span class="rw-top5-hrs">${hrsStr}</span>` : ''}
            ${Number(it.calificacion) > 0 ? `<div class="rw-top5-score">${starIcon_(11)} ${Number(it.calificacion).toFixed(1)}</div>` : ''}
          </div>
        `;
      }).join('');

      return `
        <div class="rw-eyebrow rw-stagger-1">${esc_(lbl)} · ${l === 'en' ? 'Summary' : 'Resumen'}</div>
        <h2 class="rw-headline rw-stagger-1" style="font-size:1.3rem;">${esc_(copy.summaryHeadline)}</h2>
        ${dlcBreakdownTxt ? `<div class="rw-body rw-stagger-2" style="font-size:0.78rem; margin-top:-6px; opacity:0.86;">${esc_(dlcBreakdownTxt)}</div>` : ''}
        <div class="rw-summary-metrics rw-stagger-2" style="grid-template-columns:${gridCols};">
          <div class="rw-metric-item">
            <div class="rw-metric-val">${isJuegos ? c.juegosJugados : c.total}</div>
            <div class="rw-metric-lbl">${isJuegos ? (l === 'en' ? 'Played' : 'Jugados') : (l === 'en' ? 'Total' : 'Total')}</div>
          </div>
          ${isJuegos ? `
            <div class="rw-metric-item">
              <div class="rw-metric-val" style="font-size:1.18rem;">${totalHrsStr}</div>
              <div class="rw-metric-lbl">${l === 'en' ? 'Hours' : 'Horas'}</div>
            </div>
          ` : ''}
          <div class="rw-metric-item">
            <div class="rw-metric-val">${avgStr}</div>
            <div class="rw-metric-lbl">${l === 'en' ? 'Avg' : 'Promedio'}</div>
          </div>
          <div class="rw-metric-item">
            <div class="rw-metric-val">${goalStr}</div>
            <div class="rw-metric-lbl">${l === 'en' ? 'Goal' : 'Meta'}</div>
          </div>
        </div>
        <div class="rw-top5-list rw-stagger-3">${topRows}</div>
        <button type="button" class="rw-share-icon-btn rw-stagger-4 rw-interactive" onclick="compartirImagenRewatch('cat', '${c.cfg.id}', event)" title="${l === 'en' ? 'Share image' : 'Compartir imagen'}" aria-label="${l === 'en' ? 'Share image' : 'Compartir imagen'}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7.217 10.907a2.25 2.25 0 1 0 0 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186 9.566-5.314m-9.566 7.5 9.566 5.314m0 0a2.25 2.25 0 1 0 3.935 2.186 2.25 2.25 0 0 0-3.935-2.186Zm0-12.814a2.25 2.25 0 1 0 3.933-2.185 2.25 2.25 0 0 0-3.933 2.185Z"/></svg>
        </button>
      `;
    }

    return '';
  }

  function clearTimer_() {
    if (_rwState.timer) {
      clearTimeout(_rwState.timer);
      _rwState.timer = null;
    }
    if (_rwState.phaseTimer) {
      clearTimeout(_rwState.phaseTimer);
      _rwState.phaseTimer = null;
    }
  }

  function isSlideWaitingForPick_(slide) {
    if (!slide || slide.type !== 'cat_top5') return false;
    const c = _rwState.catDataMap[slide.catId];
    if (!c) return false;
    return c.hasTie && (!c.chosenPickId || _rwState.editingTieCatId === c.cfg.id);
  }

  function normTrackKey_(title, artist) {
    return `${String(title || '').toLowerCase().trim()}__${String(artist || '').toLowerCase().trim()}`;
  }

  function obtenerDiscosDelAnio_(year) {
    const regs = (typeof estado !== 'undefined' && estado && Array.isArray(estado.registros)) ? estado.registros : [];
    const discos = regs.filter(r => {
      if (!r || r.categoria !== 'Musica') return false;
      const sub = String(r.subcategoria || '');
      if (sub && sub !== 'Discos' && sub !== 'Álbumes') return false;
      const d = getRecordDate_(r);
      return d && d.getFullYear() === year;
    });

    const tiePicks = loadTiePicks_(year);
    const pickId = getTiePickId_(tiePicks.discos) || null;

    const newDiscos = discos.filter(r => !isRewatchRecord_(r));
    const orderedSource = newDiscos.length ? [...newDiscos] : [...discos];
    orderedSource.sort((a, b) => {
      if (pickId && String(a.id) === String(pickId)) return -1;
      if (pickId && String(b.id) === String(pickId)) return 1;
      return (Number(b.calificacion) || 0) - (Number(a.calificacion) || 0);
    });

    const seen = new Set();
    const result = [];
    orderedSource.concat(discos).forEach(r => {
      const k = `${String(r.titulo || '').toLowerCase().trim()}__${String(r.creador || r.artista || '').toLowerCase().trim()}`;
      if (!r.titulo || seen.has(k)) return;
      seen.add(k);
      result.push(r);
    });
    return result;
  }

  async function fetchAlbumTracksItunes_(albumRec) {
    const title = String(albumRec?.titulo || '').trim();
    const artist = String(albumRec?.creador || albumRec?.artista || '').replace(/\s*\(.*?\)\s*/g, '').trim();
    if (!title) return [];
    const cacheKey = `${title.toLowerCase()}__${artist.toLowerCase()}`;
    if (_rwState.trackCache[cacheKey]) return _rwState.trackCache[cacheKey];

    try {
      const term = artist ? `${title} ${artist}` : title;
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=song&limit=10`;
      const resp = await fetch(url);
      if (!resp.ok) {
        _rwState.trackCache[cacheKey] = [];
        return [];
      }
      const json = await resp.json();
      const raw = Array.isArray(json?.results) ? json.results : [];
      const tLow = title.toLowerCase();
      const aLow = artist.toLowerCase();

      const withPreview = raw.filter(it => it && it.previewUrl && it.trackName);
      const exactAlbum = withPreview.filter(it => {
        const col = String(it.collectionName || '').toLowerCase();
        const art = String(it.artistName || '').toLowerCase();
        return col.includes(tLow) || (aLow && art.includes(aLow) && col.split('(')[0].trim() === tLow.split('(')[0].trim());
      });
      const exactArtist = aLow ? withPreview.filter(it => String(it.artistName || '').toLowerCase().includes(aLow)) : [];
      const chosen = exactAlbum.length ? exactAlbum : (exactArtist.length ? exactArtist : withPreview);

      const mapped = chosen.map(it => ({
        trackName: it.trackName || '',
        artistName: it.artistName || artist || '',
        albumName: it.collectionName || title,
        previewUrl: it.previewUrl || ''
      }));
      _rwState.trackCache[cacheKey] = mapped;
      return mapped;
    } catch (_) {
      _rwState.trackCache[cacheKey] = [];
      return [];
    }
  }

  async function fetchSoundtrackItunes_(itemRec, catType) {
    const rawTitle = String(itemRec?.titulo || '').replace(/\s*\[S\d+\].*$/i, '').replace(/\s*\(\d{4}\)\s*$/g, '').trim();
    if (!rawTitle) return null;
    const cacheKey = `ost__${catType}__${rawTitle.toLowerCase()}`;
    if (_rwState.trackCache[cacheKey]) return _rwState.trackCache[cacheKey][0] || null;

    const queries = [
      `${rawTitle} soundtrack`,
      `${rawTitle} main theme`,
      catType === 'juegos' ? `${rawTitle} video game theme` : `${rawTitle} original score`
    ];

    const tLow = rawTitle.toLowerCase();
    for (const q of queries) {
      try {
        const url = `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=song&limit=10`;
        const resp = await fetch(url);
        if (!resp.ok) continue;
        const json = await resp.json();
        const raw = Array.isArray(json?.results) ? json.results : [];
        const withPreview = raw.filter(it => it && it.previewUrl && it.trackName);
        if (!withPreview.length) continue;

        const ostMatch = withPreview.find(it => {
          const col = String(it.collectionName || '').toLowerCase();
          const trk = String(it.trackName || '').toLowerCase();
          const hasTitle = col.includes(tLow) || trk.includes(tLow);
          const isOst = col.includes('soundtrack') || col.includes('score') || col.includes('ost') || col.includes('theme') || trk.includes('main theme') || trk.includes('theme');
          return hasTitle && isOst;
        });
        const titleMatch = withPreview.find(it => {
          const col = String(it.collectionName || '').toLowerCase();
          const trk = String(it.trackName || '').toLowerCase();
          return col.includes(tLow) || trk.includes(tLow);
        });
        const pick = ostMatch || titleMatch || withPreview[0];
        const mapped = {
          trackName: pick.trackName || '',
          artistName: pick.artistName || '',
          albumName: pick.collectionName || rawTitle,
          previewUrl: pick.previewUrl || ''
        };
        _rwState.trackCache[cacheKey] = [mapped];
        return mapped;
      } catch (_) {}
    }

    _rwState.trackCache[cacheKey] = [];
    return null;
  }

  async function prepararSoundtrackRewatch_(year, slides, sessionId) {
    const data = buildRewatchData_(year);
    const discos = obtenerDiscosDelAnio_(year);
    const usedUrls = new Set();
    const usedKeys = new Set();
    const slideTracks = {};
    const groupTrackMap = {};

    const slideGroupKey = (s) => {
      if (s.type === 'intro_welcome') return '__intro';
      if (s.type === 'final_combo') return '__final';
      return s.catId || s.type;
    };

    const finalIdx = slides.findIndex(s => s.type === 'final_combo');
    const savedTracks = loadSavedTracksMap_(year);
    const nextSavedTracks = { ...savedTracks };
    const topDiscoId = discos.length ? String(discos[0].id || discos[0].titulo || '') : '';
    const favIdByCat = {};
    data.activeCats.forEach(c => {
      if (c.favorite) favIdByCat[c.cfg.id] = String(c.favorite.id || c.favorite.titulo || '');
    });

    const getCachedTrackIfMatch = (gk, expectedFavId) => {
      const entry = savedTracks[gk];
      if (!entry || !entry.track || !entry.track.previewUrl) return null;
      if (expectedFavId && entry.favId !== expectedFavId) return null;
      return entry.track;
    };

    // 1. La canción más popular del disco mejor calificado va en la storie final
    let topTracks = [];
    let finalTrack = getCachedTrackIfMatch('__final', topDiscoId);
    if (finalTrack) {
      usedUrls.add(finalTrack.previewUrl);
      usedKeys.add(normTrackKey_(finalTrack.trackName, finalTrack.artistName));
      _rwState.topAlbumTrack = finalTrack;
      if (finalIdx !== -1) slideTracks[finalIdx] = finalTrack;
    } else if (discos.length) {
      topTracks = await fetchAlbumTracksItunes_(discos[0]);
      if (sessionId !== _rwState.soundtrackSession || !_rwState.open) return;
      if (topTracks.length) {
        finalTrack = topTracks[0];
        usedUrls.add(finalTrack.previewUrl);
        usedKeys.add(normTrackKey_(finalTrack.trackName, finalTrack.artistName));
        _rwState.topAlbumTrack = finalTrack;
        if (finalIdx !== -1) slideTracks[finalIdx] = finalTrack;
        nextSavedTracks.__final = { favId: topDiscoId, track: finalTrack };
      }
    }

    // 2. Para Películas, Cortos, Series y Juegos: usar el soundtrack principal de su Top 1
    const ostCatIds = new Set(['peliculas', 'cortos', 'temporadas', 'juegos']);
    for (const c of data.activeCats) {
      if (ostCatIds.has(c.cfg.id) && c.favorite) {
        const expectedFav = favIdByCat[c.cfg.id] || '';
        const cachedOst = getCachedTrackIfMatch(c.cfg.id, expectedFav);
        if (cachedOst && !usedUrls.has(cachedOst.previewUrl)) {
          groupTrackMap[c.cfg.id] = cachedOst;
          usedUrls.add(cachedOst.previewUrl);
          usedKeys.add(normTrackKey_(cachedOst.trackName, cachedOst.artistName));
          continue;
        }
        const ost = await fetchSoundtrackItunes_(c.favorite, c.cfg.id);
        if (sessionId !== _rwState.soundtrackSession || !_rwState.open) return;
        if (ost && ost.previewUrl && !usedUrls.has(ost.previewUrl)) {
          groupTrackMap[c.cfg.id] = ost;
          usedUrls.add(ost.previewUrl);
          usedKeys.add(normTrackKey_(ost.trackName, ost.artistName));
          nextSavedTracks[c.cfg.id] = { favId: expectedFav, track: ost };
        }
      }
    }

    // 3. Resto de grupos sin soundtrack asignado: reutilizar canción recordada o asignar única de discos del año
    const neededGroups = [];
    const seenGroups = new Set();
    slides.forEach(s => {
      const gk = slideGroupKey(s);
      if (gk !== '__final' && !groupTrackMap[gk] && !seenGroups.has(gk)) {
        seenGroups.add(gk);
        const expectedFav = favIdByCat[gk] || (gk === '__intro' ? topDiscoId : '');
        const cached = getCachedTrackIfMatch(gk, expectedFav);
        if (cached && !usedUrls.has(cached.previewUrl)) {
          groupTrackMap[gk] = cached;
          usedUrls.add(cached.previewUrl);
          usedKeys.add(normTrackKey_(cached.trackName, cached.artistName));
        } else {
          neededGroups.push(gk);
        }
      }
    });

    if (discos.length && neededGroups.length) {
      const pool = [];
      const addUniqueToPool = (tr) => {
        if (!tr || !tr.previewUrl) return;
        const k = normTrackKey_(tr.trackName, tr.artistName);
        if (usedUrls.has(tr.previewUrl) || usedKeys.has(k)) return;
        usedUrls.add(tr.previewUrl);
        usedKeys.add(k);
        pool.push(tr);
      };

      if (!topTracks.length && discos.length) {
        topTracks = await fetchAlbumTracksItunes_(discos[0]);
        if (sessionId !== _rwState.soundtrackSession || !_rwState.open) return;
      }
      topTracks.slice(1).forEach(addUniqueToPool);

      const otherAlbums = discos.slice(1, 20);
      for (let i = 0; i < otherAlbums.length && pool.length < neededGroups.length; i++) {
        const trs = await fetchAlbumTracksItunes_(otherAlbums[i]);
        if (sessionId !== _rwState.soundtrackSession || !_rwState.open) return;
        if (trs.length) addUniqueToPool(trs[0]);
      }

      if (pool.length < neededGroups.length) {
        for (let i = 0; i < otherAlbums.length && pool.length < neededGroups.length; i++) {
          const key = `${String(otherAlbums[i].titulo || '').toLowerCase().trim()}__${String(otherAlbums[i].creador || otherAlbums[i].artista || '').replace(/\s*\(.*?\)\s*/g, '').toLowerCase().trim()}`;
          const trs = _rwState.trackCache[key] || [];
          trs.slice(1).forEach(tr => {
            if (pool.length < neededGroups.length) addUniqueToPool(tr);
          });
        }
      }

      neededGroups.forEach((gk, gIdx) => {
        if (pool[gIdx]) {
          groupTrackMap[gk] = pool[gIdx];
          const expectedFav = favIdByCat[gk] || (gk === '__intro' ? topDiscoId : '');
          nextSavedTracks[gk] = { favId: expectedFav, track: pool[gIdx] };
        }
      });
    }

    saveTracksMap_(year, nextSavedTracks);

    slides.forEach((s, idx) => {
      if (idx === finalIdx && finalTrack) return;
      const gk = slideGroupKey(s);
      if (groupTrackMap[gk]) {
        slideTracks[idx] = groupTrackMap[gk];
      }
    });

    _rwState.slideTracks = slideTracks;
    if (_rwState.open && sessionId === _rwState.soundtrackSession) {
      reproducirAudioSlideActual_();
    }
  }

  function detenerAudioRewatch_() {
    if (_rwState.audio) {
      try { _rwState.audio.pause(); } catch (_) {}
      _rwState.audio = null;
    }
    _rwState.currentAudioUrl = '';
    actualizarBarraAudioUI_(null, false);
  }

  function actualizarBarraAudioUI_(track, playing) {
    const btn = document.getElementById('rewatch-audio-btn');
    if (!btn) return;
    if (!track) {
      btn.style.display = 'none';
      return;
    }
    btn.style.display = 'inline-flex';
    btn.classList.toggle('is-playing', !!playing && !_rwState.audioMuted);
    const lbl = btn.querySelector('.rw-audio-track-label');
    if (lbl) {
      lbl.textContent = `${track.trackName} · ${track.artistName}`;
    }
  }

  function reproducirAudioSlideActual_() {
    if (!_rwState.open) return;
    const track = _rwState.slideTracks[_rwState.index] || null;
    if (!track || !track.previewUrl) {
      detenerAudioRewatch_();
      return;
    }

    if (_rwState.audioMuted || _rwState.paused) {
      if (_rwState.audio) {
        try { _rwState.audio.pause(); } catch (_) {}
      }
      actualizarBarraAudioUI_(track, false);
      return;
    }

    if (_rwState.currentAudioUrl === track.previewUrl && _rwState.audio) {
      _rwState.audio.play().catch(() => {});
      actualizarBarraAudioUI_(track, true);
      return;
    }

    if (_rwState.audio) {
      try { _rwState.audio.pause(); } catch (_) {}
    }

    const audio = new Audio(track.previewUrl);
    audio.volume = 0.72;
    audio.loop = true;
    _rwState.audio = audio;
    _rwState.currentAudioUrl = track.previewUrl;
    actualizarBarraAudioUI_(track, true);
    audio.play().catch(() => {
      actualizarBarraAudioUI_(track, false);
    });
  }

  function toggleAudioRewatch(ev) {
    if (ev) ev.stopPropagation();
    _rwState.audioMuted = !_rwState.audioMuted;
    const track = _rwState.slideTracks[_rwState.index] || null;
    if (_rwState.audioMuted) {
      if (_rwState.audio) {
        try { _rwState.audio.pause(); } catch (_) {}
      }
      actualizarBarraAudioUI_(track, false);
    } else {
      reproducirAudioSlideActual_();
    }
  }
  window.toggleAudioRewatch = toggleAudioRewatch;

  function renderCurrentSlide_() {
    const overlay = document.getElementById('rewatch-overlay');
    if (!overlay || !_rwState.open) return;

    const slide = _rwState.slides[_rwState.index];
    if (!slide) return;

    const stage = overlay.querySelector('.rewatch-stage');
    if (stage) {
      stage.style.setProperty('--rw-accent', `var(${slide.accent || '--accent'})`);
      stage.style.setProperty('--rw-accent-2', `var(${slide.accent2 || '--accent'})`);
      stage.style.setProperty('--rw-dur', `${slide.dur || 6000}ms`);
    }

    const barsEl = overlay.querySelector('.rewatch-progress-bars');
    if (barsEl) {
      barsEl.innerHTML = _rwState.slides.map((s, idx) => {
        const cls = idx < _rwState.index ? 'is-done' : (idx === _rwState.index ? 'is-active' : '');
        return `<div class="rewatch-prog-seg ${cls}"><div class="rewatch-prog-fill"></div></div>`;
      }).join('');
    }

    const data = buildRewatchData_(_rwState.year);
    data.activeCats.forEach(c => { _rwState.catDataMap[c.cfg.id] = c; });

    const wrap = overlay.querySelector('.rewatch-slide-wrap');
    if (wrap) {
      wrap.innerHTML = `<div class="rewatch-slide dir-${_rwState.dir}">${renderSlideHtml_(slide, data)}</div>`;
      wrap.scrollTop = 0;
    }

    reproducirAudioSlideActual_();

    clearTimer_();
    const waitPick = isSlideWaitingForPick_(slide);
    overlay.classList.toggle('is-paused', _rwState.paused || waitPick);

    if (slide.phaseDelay > 0 && !_rwState.paused && !waitPick) {
      const targetIndex = _rwState.index;
      _rwState.phaseTimer = setTimeout(() => {
        if (!_rwState.open || _rwState.index !== targetIndex || _rwState.paused) return;
        const p1 = overlay.querySelector('.rw-phase-1');
        const p2 = overlay.querySelector('.rw-phase-2');
        if (!p1 || !p2) return;
        p1.classList.add('is-exiting');
        setTimeout(() => {
          if (!_rwState.open || _rwState.index !== targetIndex) return;
          p1.classList.add('is-hidden');
          p2.classList.remove('is-hidden');
          p2.classList.add('is-entering');
        }, 420);
      }, slide.phaseDelay);
    }

    if (!waitPick && !_rwState.paused && _rwState.index < _rwState.slides.length - 1) {
      _rwState.timer = setTimeout(() => {
        siguienteSlideRewatch();
      }, slide.dur || 6000);
    }
  }

  function siguienteSlideRewatch() {
    if (!_rwState.open) return;
    const cur = _rwState.slides[_rwState.index];
    if (isSlideWaitingForPick_(cur)) return;
    if (_rwState.index < _rwState.slides.length - 1) {
      _rwState.index++;
      _rwState.dir = 'next';
      _rwState.editingTieCatId = null;
      renderCurrentSlide_();
    } else {
      cerrarMediaryRewatch();
    }
  }

  function anteriorSlideRewatch() {
    if (!_rwState.open) return;
    if (_rwState.index > 0) {
      _rwState.index--;
      _rwState.dir = 'prev';
      _rwState.editingTieCatId = null;
      renderCurrentSlide_();
    } else {
      renderCurrentSlide_();
    }
  }

  function seleccionarEmpateRewatch(catId, regId, ev) {
    if (ev) ev.stopPropagation();
    const curCat = (_rwState.catDataMap && _rwState.catDataMap[catId])
      || buildRewatchData_(_rwState.year).activeCats.find(x => x.cfg.id === catId);
    const tiedIds = curCat && Array.isArray(curCat.tiedIds) ? curCat.tiedIds : [String(regId)];
    const maxRating = curCat ? curCat.maxRating : null;
    saveTiePick_(_rwState.year, catId, regId, tiedIds, maxRating, true);
    clearSavedTrackForCat_(_rwState.year, catId);
    _rwState.editingTieCatId = null;
    if (catId === 'discos' || catId === 'peliculas' || catId === 'cortos' || catId === 'temporadas' || catId === 'juegos') {
      _rwState.soundtrackSession++;
      prepararSoundtrackRewatch_(_rwState.year, _rwState.slides, _rwState.soundtrackSession);
    }
    renderCurrentSlide_();
  }
  window.seleccionarEmpateRewatch = seleccionarEmpateRewatch;

  function cambiarDesempateRewatch(catId, ev) {
    if (ev) ev.stopPropagation();
    _rwState.editingTieCatId = catId;
    renderCurrentSlide_();
  }
  window.cambiarDesempateRewatch = cambiarDesempateRewatch;

  function resolveCssVar_(name, fallback) {
    try {
      const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
      return v || fallback;
    } catch (_) {
      return fallback;
    }
  }

  function loadSingleImgCors_(src, timeoutMs) {
    return new Promise((resolve) => {
      if (!src) { resolve(null); return; }
      const img = new Image();
      img.crossOrigin = 'anonymous';
      let done = false;
      const timer = setTimeout(() => { if (!done) { done = true; resolve(null); } }, timeoutMs);
      img.onload = () => { if (!done) { done = true; clearTimeout(timer); resolve(img); } };
      img.onerror = () => { if (!done) { done = true; clearTimeout(timer); resolve(null); } };
      img.src = src;
    });
  }

  async function loadPosterSafe_(url) {
    if (!url) return null;
    const raw = String(url).trim();
    if (!raw || raw.startsWith('data:')) {
      return loadSingleImgCors_(raw, 2000);
    }
    // 1. Intento directo con CORS
    const direct = await loadSingleImgCors_(raw, 2600);
    if (direct) return direct;
    // 2. Fallback proxy CORS-safe (wsrv.nl) para asegurar portadas en el PNG
    const clean = raw.replace(/^https?:\/\//i, '');
    const proxyUrl = `https://wsrv.nl/?url=${encodeURIComponent(clean)}&w=260&output=png`;
    return loadSingleImgCors_(proxyUrl, 3800);
  }

  function drawRoundRect_(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function truncateCanvasText_(ctx, text, maxW) {
    const str = String(text || '');
    if (ctx.measureText(str).width <= maxW) return str;
    let out = str;
    while (out.length > 1 && ctx.measureText(out + '…').width > maxW) {
      out = out.slice(0, -1);
    }
    return out + '…';
  }

  const SHARE_THEMES_ = [
    { id: 'slate-light',    labelEs: 'Pizarra · Claro',     labelEn: 'Slate · Light',     isLight: true,  bg: '#F7F9FA', card: '#F0F3F6', border: '#DCE3EA', text: '#17212B', muted: '#57636E', accent: '#1E4363', star: '#B87A2B' },
    { id: 'slate-dark',     labelEs: 'Pizarra · Oscuro',    labelEn: 'Slate · Dark',      isLight: false, bg: '#090C0F', card: '#10151A', border: '#212B36', text: '#DCE2E6', muted: '#88939C', accent: '#6BA3C7', star: '#D99B52' },
    { id: 'emerald-light',  labelEs: 'Esmeralda · Claro',   labelEn: 'Emerald · Light',   isLight: true,  bg: '#F7FAF8', card: '#EFF4F1', border: '#D8E3DD', text: '#1C2420', muted: '#5C635E', accent: '#1B4D3E', star: '#B87A2B' },
    { id: 'emerald-dark',   labelEs: 'Esmeralda · Oscuro',  labelEn: 'Emerald · Dark',    isLight: false, bg: '#080C0A', card: '#0E1512', border: '#1F2D26', text: '#D8D5CC', muted: '#8E9490', accent: '#68B392', star: '#D99B52' },
    { id: 'espresso-light', labelEs: 'Café · Claro',        labelEn: 'Espresso · Light',  isLight: true,  bg: '#FAF8F6', card: '#F4F0EC', border: '#E0D8D0', text: '#261F1A', muted: '#6E6257', accent: '#B8532A', star: '#B87A2B' },
    { id: 'espresso-dark',  labelEs: 'Café · Oscuro',       labelEn: 'Espresso · Dark',   isLight: false, bg: '#0C0A09', card: '#14110F', border: '#2B2420', text: '#E6E0D6', muted: '#998F84', accent: '#D48C46', star: '#D99B52' },
    { id: 'dracula-light',  labelEs: 'Drácula · Claro',     labelEn: 'Dracula · Light',   isLight: true,  bg: '#FAF8FA', card: '#F3EFF3', border: '#DFD7DF', text: '#221A20', muted: '#665A62', accent: '#5E2B50', star: '#B87A2B' },
    { id: 'dracula-dark',   labelEs: 'Drácula · Oscuro',    labelEn: 'Dracula · Dark',    isLight: false, bg: '#0C090C', card: '#140F14', border: '#2B212B', text: '#E3DCE0', muted: '#968A91', accent: '#C982A3', star: '#D99B52' }
  ];

  const SHARE_CAT_COLORS_DARK_ = {
    '--cat-color-peliculas': '#b8869b',
    '--cat-color-cortos': '#d8afc0',
    '--cat-color-documentales': '#6fa882',
    '--cat-color-docuseries': '#9bc9aa',
    '--cat-color-series': '#6ba3a8',
    '--cat-color-musica': '#c97b84',
    '--cat-color-juegos': '#5b89b8',
    '--cat-color-lecturas': '#a89f91',
    '--cat-color-libros': '#c7a26b',
    '--cat-color-comics': '#c87d55',
    '--cat-color-mangas': '#b85d65'
  };

  const SHARE_CAT_COLORS_LIGHT_ = {
    '--cat-color-peliculas': '#945d73',
    '--cat-color-cortos': '#b8869b',
    '--cat-color-documentales': '#477d59',
    '--cat-color-docuseries': '#6fa882',
    '--cat-color-series': '#4a7e83',
    '--cat-color-musica': '#a8525c',
    '--cat-color-juegos': '#3b6a99',
    '--cat-color-lecturas': '#7c7263',
    '--cat-color-libros': '#96723c',
    '--cat-color-comics': '#a3552a',
    '--cat-color-mangas': '#963f47'
  };

  function getActiveShareThemeId_() {
    const cur = document.documentElement.getAttribute('data-theme') || 'slate-dark';
    return SHARE_THEMES_.some(t => t.id === cur) ? cur : 'slate-dark';
  }

  function resolveShareThemeColor_(varName, themeObj, fallback) {
    const map = themeObj.isLight ? SHARE_CAT_COLORS_LIGHT_ : SHARE_CAT_COLORS_DARK_;
    if (varName && map[varName]) return map[varName];
    return fallback || themeObj.accent;
  }

  async function generarImagenRewatchCanvas_(mode, catId, themeId, preloadedPosters, cachedData) {
    const l = getLang_();
    const data = cachedData || buildRewatchData_(_rwState.year);
    const catData = mode === 'cat' ? data.activeCats.find(c => c.cfg.id === catId) : null;
    const themeObj = SHARE_THEMES_.find(t => t.id === themeId) || SHARE_THEMES_.find(t => t.id === getActiveShareThemeId_()) || SHARE_THEMES_[1];

    const W = 1080;
    const H = 1920;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const bg = themeObj.bg;
    const card = themeObj.card;
    const border = themeObj.border;
    const text = themeObj.text;
    const muted = themeObj.muted;
    const accent = catData
      ? resolveShareThemeColor_(catData.cfg.colorVar, themeObj, themeObj.accent)
      : themeObj.accent;
    const accent2 = catData
      ? resolveShareThemeColor_(catData.cfg.accent2Var, themeObj, themeObj.accent)
      : resolveShareThemeColor_('--cat-color-musica', themeObj, themeObj.accent);
    const starCol = themeObj.star;

    // Fondo editorial con resplandor sutil del tema
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const g1 = ctx.createRadialGradient(200, 300, 40, 200, 300, 680);
    g1.addColorStop(0, accent + (themeObj.isLight ? '26' : '40'));
    g1.addColorStop(1, 'transparent');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    const g2 = ctx.createRadialGradient(880, 1620, 40, 880, 1620, 680);
    g2.addColorStop(0, accent2 + (themeObj.isLight ? '20' : '33'));
    g2.addColorStop(1, 'transparent');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);

    // Logo superior: Mediary Rewatch {year}
    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = '700 28px "Instrument Sans", sans-serif';
    ctx.fillText(l === 'en' ? 'YEAR IN REVIEW' : 'TU AÑO EN RETROSPECTIVA', W / 2, 168);

    ctx.fillStyle = text;
    ctx.font = 'italic 700 84px "Newsreader", Georgia, serif';
    ctx.fillText('Mediary Rewatch', W / 2, 265);

    ctx.fillStyle = accent;
    ctx.font = '700 72px "Newsreader", Georgia, serif';
    ctx.fillText(String(data.year), W / 2, 345);

    // Línea divisoria sutil
    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(140, 405);
    ctx.lineTo(W - 140, 405);
    ctx.stroke();

    if (mode === 'cat' && catData) {
      const lbl = l === 'en' ? catData.cfg.labelEn : catData.cfg.labelEs;
      const isJuegos = catData.cfg.id === 'juegos';

      ctx.fillStyle = text;
      ctx.font = '700 56px "Newsreader", Georgia, serif';
      ctx.fillText(lbl, W / 2, 495);

      // Métricas en fila limpia (sin tarjetas)
      const metrics = [
        { val: String(catData.total), lbl: l === 'en' ? 'TOTAL' : 'TOTAL' }
      ];
      if (isJuegos) {
        metrics.push({ val: fmtHoursShort_(catData.totalHours) || '0h', lbl: l === 'en' ? 'HOURS' : 'HORAS' });
      }
      metrics.push({ val: catData.hasRatings ? catData.avgRating.toFixed(1) : '—', lbl: l === 'en' ? 'AVG' : 'PROMEDIO' });
      metrics.push({ val: catData.goal > 0 ? `${catData.total}/${catData.goal}` : '—', lbl: l === 'en' ? 'GOAL' : 'META' });

      const mStart = 120;
      const mW = (W - 240) / metrics.length;
      metrics.forEach((m, i) => {
        const cx = mStart + mW * i + mW / 2;
        ctx.fillStyle = i === 0 ? accent : text;
        ctx.font = '700 60px "Newsreader", Georgia, serif';
        ctx.fillText(m.val, cx, 610);
        ctx.fillStyle = muted;
        ctx.font = '700 22px "Instrument Sans", sans-serif';
        ctx.fillText(m.lbl, cx, 650);
      });

      // Divisor
      ctx.strokeStyle = border;
      ctx.beginPath();
      ctx.moveTo(110, 705);
      ctx.lineTo(W - 110, 705);
      ctx.stroke();

      // Top 5
      ctx.textAlign = 'left';
      ctx.fillStyle = accent;
      ctx.font = '700 26px "Instrument Sans", sans-serif';
      ctx.fillText(`TOP ${catData.top5.length}`, 110, 775);

      const catPosters = preloadedPosters || await Promise.all(
        catData.top5.map(it => loadPosterSafe_(it.poster || ''))
      );
      let y = 820;
      const rowH = 152;
      for (let i = 0; i < catData.top5.length; i++) {
        const it = catData.top5[i];
        const posterImg = catPosters[i];

        // Rank
        ctx.textAlign = 'center';
        ctx.fillStyle = accent;
        ctx.font = '700 44px "Newsreader", Georgia, serif';
        ctx.fillText(String(i + 1), 135, y + 72);

        // Poster thumbnail
        const px = 178, py = y + 8, pw = 80, ph = 116;
        ctx.save();
        drawRoundRect_(ctx, px, py, pw, ph, 6);
        ctx.clip();
        if (posterImg) {
          ctx.drawImage(posterImg, px, py, pw, ph);
        } else {
          ctx.fillStyle = card;
          ctx.fillRect(px, py, pw, ph);
        }
        ctx.restore();

        // Title
        const hrsStr = isJuegos ? fmtHoursShort_(getItemHoursMediary_(it)) : '';
        const rightReserve = (hrsStr ? 140 : 0) + (Number(it.calificacion) > 0 ? 110 : 0);
        ctx.textAlign = 'left';
        ctx.fillStyle = text;
        ctx.font = '600 34px "Instrument Sans", sans-serif';
        ctx.fillText(truncateCanvasText_(ctx, it.titulo || '—', W - 285 - 110 - rightReserve), 285, y + 74);

        // Hours & rating
        let rx = W - 110;
        ctx.textAlign = 'right';
        if (Number(it.calificacion) > 0) {
          ctx.fillStyle = starCol;
          ctx.font = '700 32px "Instrument Sans", sans-serif';
          ctx.fillText(`★ ${Number(it.calificacion).toFixed(1)}`, rx, y + 74);
          rx -= 125;
        }
        if (hrsStr) {
          ctx.fillStyle = muted;
          ctx.font = '600 28px "Instrument Sans", sans-serif';
          ctx.fillText(hrsStr, rx, y + 74);
        }

        if (i < catData.top5.length - 1) {
          ctx.strokeStyle = border;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(110, y + rowH - 8);
          ctx.lineTo(W - 110, y + rowH - 8);
          ctx.stroke();
        }
        y += rowH;
      }
    } else {
      // Resumen final
      ctx.fillStyle = text;
      ctx.font = '700 46px "Newsreader", Georgia, serif';
      ctx.fillText(l === 'en' ? 'Your year at a glance' : 'Tu año en un vistazo', W / 2, 480);

      // Totales globales
      ctx.fillStyle = accent;
      ctx.font = '700 72px "Newsreader", Georgia, serif';
      ctx.fillText(String(data.grandTotal), W / 2 - 190, 588);
      ctx.fillStyle = muted;
      ctx.font = '700 22px "Instrument Sans", sans-serif';
      ctx.fillText(l === 'en' ? 'TOTAL ENTRIES' : 'TOTAL OBRAS', W / 2 - 190, 626);

      ctx.fillStyle = starCol;
      ctx.font = '700 66px "Newsreader", Georgia, serif';
      ctx.fillText(data.hasGrandRatings ? `★ ${data.grandAvgRating.toFixed(1)}` : '—', W / 2 + 190, 588);
      ctx.fillStyle = muted;
      ctx.font = '700 22px "Instrument Sans", sans-serif';
      ctx.fillText(l === 'en' ? 'AVG RATING' : 'NOTA PROMEDIO', W / 2 + 190, 626);

      ctx.strokeStyle = border;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(110, 675);
      ctx.lineTo(W - 110, 675);
      ctx.stroke();

      const cats = data.activeCats.slice(0, 9);
      const finalPosters = preloadedPosters || await Promise.all(
        cats.map(c => loadPosterSafe_(c.favorite && c.favorite.poster ? c.favorite.poster : ''))
      );
      const rowH = Math.min(130, Math.floor(1040 / Math.max(1, cats.length)));
      let y = 710;
      for (let i = 0; i < cats.length; i++) {
        const c = cats[i];
        const rowCol = resolveShareThemeColor_(c.cfg.colorVar, themeObj, accent);
        const lbl = c.cfg.id === 'temporadas'
          ? 'Series'
          : (l === 'en' ? c.cfg.labelEn : c.cfg.labelEs);
        const favTitle = c.favorite ? (c.favorite.titulo || '—') : '—';
        const posterImg = finalPosters[i];

        const pw = Math.round(rowH * 0.56);
        const ph = Math.round(rowH * 0.8);
        const px = 110;
        const py = y + Math.round((rowH - ph) / 2);

        ctx.save();
        drawRoundRect_(ctx, px, py, pw, ph, 5);
        ctx.clip();
        if (posterImg) {
          ctx.drawImage(posterImg, px, py, pw, ph);
        } else {
          ctx.fillStyle = card;
          ctx.fillRect(px, py, pw, ph);
        }
        ctx.restore();

        const tx = px + pw + 26;
        ctx.textAlign = 'left';
        ctx.fillStyle = rowCol;
        ctx.font = '700 21px "Instrument Sans", sans-serif';
        ctx.fillText(`${lbl.toUpperCase()} · ${c.favorite ? 'TOP 1' : (l === 'en' ? 'NO NEW TOP' : 'SIN TOP')}`, tx, y + rowH * 0.38);

        ctx.fillStyle = text;
        ctx.font = '700 31px "Instrument Sans", sans-serif';
        ctx.fillText(truncateCanvasText_(ctx, favTitle, W - tx - 210), tx, y + rowH * 0.72);

        ctx.textAlign = 'right';
        ctx.fillStyle = rowCol;
        ctx.font = '700 48px "Newsreader", Georgia, serif';
        ctx.fillText(String(c.total), W - 110, y + rowH * 0.56);
        ctx.fillStyle = muted;
        ctx.font = '700 18px "Instrument Sans", sans-serif';
        ctx.fillText('TOTAL', W - 110, y + rowH * 0.76);

        if (i < cats.length - 1) {
          ctx.strokeStyle = border;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(110, y + rowH);
          ctx.lineTo(W - 110, y + rowH);
          ctx.stroke();
        }
        y += rowH;
      }
    }

    // Firma inferior
    ctx.textAlign = 'center';
    ctx.fillStyle = muted;
    ctx.font = '600 26px "Instrument Sans", sans-serif';
    ctx.fillText(`Mediary · ${data.year}`, W / 2, H - 92);

    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve({ blob, dataUrl: canvas.toDataURL('image/png') }), 'image/png');
    });
  }

  let _lastShareBlob = null;
  let _lastShareFilename = 'mediary-rewatch.png';
  let _lastShareUrl = '';
  let _shareVariants = {};
  let _selectedShareThemeId = 'slate-dark';
  let _shareBaseSlug = '';

  function selectShareTheme_(themeId, shouldScroll) {
    if (!SHARE_THEMES_.some(t => t.id === themeId)) return;
    _selectedShareThemeId = themeId;
    const variant = _shareVariants[themeId];
    if (variant) {
      _lastShareBlob = variant.blob;
      _lastShareUrl = variant.dataUrl;
      _lastShareFilename = variant.filename;
    }

    const carousel = document.getElementById('rw-share-carousel');
    if (carousel) {
      carousel.querySelectorAll('.rw-share-theme-card').forEach(card => {
        const active = card.dataset.themeId === themeId;
        card.classList.toggle('is-selected', active);
        card.setAttribute('aria-pressed', active ? 'true' : 'false');
        if (active && shouldScroll) {
          card.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
      });
    }
  }
  window.selectShareTheme_ = selectShareTheme_;

  function cerrarModalShareRewatch_() {
    const m = document.getElementById('rw-share-modal-overlay');
    if (m) m.remove();
    _shareVariants = {};
    _rwState.paused = false;
    const ov = document.getElementById('rewatch-overlay');
    if (ov) ov.classList.remove('is-paused');
    renderCurrentSlide_();
  }
  window.cerrarModalShareRewatch_ = cerrarModalShareRewatch_;

  function isCapacitorNative_() {
    try {
      return !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
    } catch (_) {
      return false;
    }
  }

  function isStandaloneOrWebView_() {
    try {
      if (isCapacitorNative_()) return true;
      const standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
        || window.navigator.standalone === true;
      const ua = navigator.userAgent || '';
      const isWebView = /;\s*wv\)|Android.*Version\/\d/i.test(ua);
      return Boolean(standalone || isWebView);
    } catch (_) {
      return false;
    }
  }

  async function resolveShareBlob_(variant) {
    let blob = (variant && variant.blob) || _lastShareBlob;
    if (blob) return blob;
    const dataUrl = (variant && variant.dataUrl) || _lastShareUrl;
    if (!dataUrl) return null;
    try {
      const res = await fetch(dataUrl);
      blob = await res.blob();
      return blob;
    } catch (_) {
      return null;
    }
  }

  async function descargarImagenRewatch_() {
    const l = getLang_();
    const v = _shareVariants[_selectedShareThemeId];
    const filename = (v && v.filename) || _lastShareFilename || 'mediary-rewatch.png';
    const dataUrl = (v && v.dataUrl) || _lastShareUrl;
    const blob = await resolveShareBlob_(v);
    if (!blob && !dataUrl) return;

    // 1. App oficial Capacitor: guardar directamente en el dispositivo con @capacitor/filesystem
    if (isCapacitorNative_() && dataUrl && window.MediaryNative && typeof window.MediaryNative.saveImageFile === 'function') {
      const saved = await window.MediaryNative.saveImageFile(filename, dataUrl);
      if (saved && saved.ok && !saved.needsShare) {
        if (typeof mostrarToast === 'function') {
          mostrarToast(
            l === 'en' ? 'Image saved to Documents!' : '¡Imagen guardada en Documentos!',
            'success'
          );
        }
        return;
      }
      if (saved && saved.ok && saved.needsShare && typeof window.MediaryNative.shareImageFile === 'function') {
        const shared = await window.MediaryNative.shareImageFile(filename, dataUrl, `Mediary Rewatch ${_rwState.year}`);
        if (shared && (shared.ok || shared.cancelled)) return;
      }
    }

    // 2. Fallback en app oficial / PWA standalone / WebView: selector nativo con navigator.share
    if (blob && isStandaloneOrWebView_()) {
      try {
        const file = new File([blob], filename, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: `Mediary Rewatch ${_rwState.year}`
          });
          return;
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }

    // 3. Navegador web / desktop: descarga directa por Blob URL
    if (blob) {
      try {
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = blobUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => {
          try { URL.revokeObjectURL(blobUrl); } catch (_) {}
        }, 15000);
        if (typeof mostrarToast === 'function') {
          mostrarToast(l === 'en' ? 'Image downloaded!' : '¡Imagen descargada!', 'success');
        }
        return;
      } catch (_) {}
    }

    if (dataUrl) {
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = dataUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
  }
  window.descargarImagenRewatch_ = descargarImagenRewatch_;

  async function enviarImagenNativaRewatch_() {
    const v = _shareVariants[_selectedShareThemeId];
    const filename = (v && v.filename) || _lastShareFilename || 'mediary-rewatch.png';
    const dataUrl = (v && v.dataUrl) || _lastShareUrl;
    const title = `Mediary Rewatch ${_rwState.year}`;

    // 1. App oficial Capacitor: compartir archivo real con @capacitor/share + @capacitor/filesystem
    if (isCapacitorNative_() && dataUrl && window.MediaryNative && typeof window.MediaryNative.shareImageFile === 'function') {
      const res = await window.MediaryNative.shareImageFile(filename, dataUrl, title);
      if (res && (res.ok || res.cancelled)) return;
    }

    // 2. Web Share API estándar
    const blob = await resolveShareBlob_(v);
    if (!blob) return;
    try {
      const file = new File([blob], filename, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title
        });
        return;
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
    await descargarImagenRewatch_();
  }
  window.enviarImagenNativaRewatch_ = enviarImagenNativaRewatch_;

  async function compartirImagenRewatch(mode, catId, ev) {
    if (ev) ev.stopPropagation();
    const l = getLang_();

    // Pausar avance automático mientras se genera/comparte la imagen
    clearTimer_();
    _rwState.paused = true;
    const ov = document.getElementById('rewatch-overlay');
    if (ov) ov.classList.add('is-paused');

    const slug = mode === 'cat' && catId ? `-${catId}` : '';
    _shareBaseSlug = `mediary-rewatch-${_rwState.year}${slug}`;
    _shareVariants = {};

    const activeThemeId = getActiveShareThemeId_();
    _selectedShareThemeId = activeThemeId;

    // Cargar datos y portadas una sola vez para generar rápido las 8 vistas previas
    const data = buildRewatchData_(_rwState.year);
    const catData = mode === 'cat' ? data.activeCats.find(c => c.cfg.id === catId) : null;
    const posterUrls = (mode === 'cat' && catData)
      ? catData.top5.map(it => it.poster || '')
      : data.activeCats.slice(0, 9).map(c => (c.favorite && c.favorite.poster) ? c.favorite.poster : '');
    const preloadedPosters = await Promise.all(posterUrls.map(u => loadPosterSafe_(u)));

    // Renderizar primero el tema activo para abrir el modal de inmediato
    const initialRes = await generarImagenRewatchCanvas_(mode, catId, activeThemeId, preloadedPosters, data);
    const initialFilename = `${_shareBaseSlug}-${activeThemeId}.png`;
    _shareVariants[activeThemeId] = { blob: initialRes.blob, dataUrl: initialRes.dataUrl, filename: initialFilename };
    _lastShareBlob = initialRes.blob;
    _lastShareUrl = initialRes.dataUrl;
    _lastShareFilename = initialFilename;

    const existing = document.getElementById('rw-share-modal-overlay');
    if (existing) existing.remove();

    const canNativeFileShare = (() => {
      if (isCapacitorNative_() && window.MediaryNative && typeof window.MediaryNative.shareImageFile === 'function') {
        const hasShare = !!(window.MediaryNative.getPlugin && window.MediaryNative.getPlugin('Share'));
        const hasFs = !!(window.MediaryNative.getPlugin && window.MediaryNative.getPlugin('Filesystem'));
        if (hasShare && hasFs) return true;
      }
      try {
        if (!initialRes.blob || !navigator.canShare) return false;
        const testFile = new File([initialRes.blob], initialFilename, { type: 'image/png' });
        return navigator.canShare({ files: [testFile] });
      } catch (_) {
        return false;
      }
    })();

    const cardsHtml = SHARE_THEMES_.map(t => {
      const lbl = l === 'en' ? t.labelEn : t.labelEs;
      const isSelected = t.id === activeThemeId;
      const loaded = _shareVariants[t.id];
      return `
        <button type="button"
                class="rw-share-theme-card ${isSelected ? 'is-selected' : ''}"
                data-theme-id="${t.id}"
                aria-pressed="${isSelected ? 'true' : 'false'}"
                onclick="selectShareTheme_('${t.id}', true)">
          <div class="rw-share-theme-frame" style="background:${t.bg};">
            ${loaded
              ? `<img class="rw-share-preview-img" src="${loaded.dataUrl}" alt="${lbl}">`
              : `<div class="rw-share-theme-loading" style="color:${t.muted};">···</div>`
            }
          </div>
          <span class="rw-share-theme-label">${lbl}</span>
        </button>
      `;
    }).join('');

    const modal = document.createElement('div');
    modal.id = 'rw-share-modal-overlay';
    modal.className = 'rw-share-modal-overlay';
    modal.onclick = (e) => { if (e.target === modal) cerrarModalShareRewatch_(); };
    modal.innerHTML = `
      <div class="rw-share-modal-box">
        <div class="rw-share-modal-head">
          <h3 class="rw-share-modal-title">${l === 'en' ? 'Share Rewatch' : 'Compartir Rewatch'}</h3>
          <button type="button" class="rewatch-close-btn" onclick="cerrarModalShareRewatch_()" aria-label="${l === 'en' ? 'Close' : 'Cerrar'}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:20px;height:20px;"><path d="M18 6 6 18M6 6l12 12"/></svg>
          </button>
        </div>
        <div class="rw-share-carousel" id="rw-share-carousel">
          ${cardsHtml}
        </div>
        <div class="rw-share-modal-actions">
          <button type="button" class="btn-modal-cancel" onclick="descargarImagenRewatch_()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;"><path d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3"/></svg>
            <span>${l === 'en' ? 'Download' : 'Descargar'}</span>
          </button>
          ${canNativeFileShare ? `
            <button type="button" class="btn-modal-save" onclick="enviarImagenNativaRewatch_()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;"><path d="M7.217 10.907a2.25 2.25 0 1 0 0 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186 9.566-5.314m-9.566 7.5 9.566 5.314m0 0a2.25 2.25 0 1 0 3.935 2.186 2.25 2.25 0 0 0-3.935-2.186Zm0-12.814a2.25 2.25 0 1 0 3.933-2.185 2.25 2.25 0 0 0-3.933 2.185Z"/></svg>
              <span>${l === 'en' ? 'Share' : 'Compartir'}</span>
            </button>
          ` : ''}
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    // Centrar la tarjeta del tema activo y sincronizar selección al hacer scroll lateral
    const carousel = modal.querySelector('#rw-share-carousel');
    if (carousel) {
      requestAnimationFrame(() => {
        const activeCard = carousel.querySelector(`.rw-share-theme-card[data-theme-id="${activeThemeId}"]`);
        if (activeCard) {
          activeCard.scrollIntoView({ behavior: 'auto', inline: 'center', block: 'nearest' });
        }
      });

      let scrollTimer = null;
      carousel.addEventListener('scroll', () => {
        clearTimeout(scrollTimer);
        scrollTimer = setTimeout(() => {
          const rect = carousel.getBoundingClientRect();
          const centerX = rect.left + rect.width / 2;
          let closestId = null;
          let minDist = Infinity;
          carousel.querySelectorAll('.rw-share-theme-card').forEach(card => {
            const cr = card.getBoundingClientRect();
            const dist = Math.abs((cr.left + cr.width / 2) - centerX);
            if (dist < minDist) {
              minDist = dist;
              closestId = card.dataset.themeId;
            }
          });
          if (closestId && closestId !== _selectedShareThemeId) {
            selectShareTheme_(closestId, false);
          }
        }, 90);
      }, { passive: true });
    }

    // Renderizar los otros 7 temas reutilizando las portadas ya cargadas
    const modalToken = modal;
    const others = SHARE_THEMES_.filter(t => t.id !== activeThemeId);
    for (const t of others) {
      if (!document.body.contains(modalToken)) break;
      const res = await generarImagenRewatchCanvas_(mode, catId, t.id, preloadedPosters, data);
      if (!document.body.contains(modalToken)) break;
      const fname = `${_shareBaseSlug}-${t.id}.png`;
      _shareVariants[t.id] = { blob: res.blob, dataUrl: res.dataUrl, filename: fname };
      if (_selectedShareThemeId === t.id) {
        _lastShareBlob = res.blob;
        _lastShareUrl = res.dataUrl;
        _lastShareFilename = fname;
      }
      const frame = modalToken.querySelector(`.rw-share-theme-card[data-theme-id="${t.id}"] .rw-share-theme-frame`);
      if (frame) {
        const lbl = l === 'en' ? t.labelEn : t.labelEs;
        frame.innerHTML = `<img class="rw-share-preview-img" src="${res.dataUrl}" alt="${lbl}">`;
      }
    }
  }
  window.compartirImagenRewatch = compartirImagenRewatch;

  function compartirMediaryRewatch(ev) {
    compartirImagenRewatch('final', '', ev);
  }
  window.compartirMediaryRewatch = compartirMediaryRewatch;

  function onRewatchKeydown_(e) {
    if (!_rwState.open) return;
    if (e.key === 'Escape') cerrarMediaryRewatch();
    else if (e.key === 'ArrowRight') siguienteSlideRewatch();
    else if (e.key === 'ArrowLeft') anteriorSlideRewatch();
  }

  function ensureOverlay_() {
    let overlay = document.getElementById('rewatch-overlay');
    if (overlay) return overlay;

    overlay = document.createElement('div');
    overlay.id = 'rewatch-overlay';
    overlay.className = 'rewatch-overlay';
    overlay.innerHTML = `
      <div class="rewatch-stage">
        <div class="rewatch-bg-layer"></div>
        <div class="rewatch-top-chrome">
          <div class="rewatch-progress-bars"></div>
          <div class="rewatch-header-row">
            <div class="rewatch-brand-chip">
              <strong>Mediary Rewatch</strong>
              <span id="rewatch-header-year"></span>
            </div>
            <div style="display:flex;align-items:center;gap:10px;">
              <button type="button" id="rewatch-audio-btn" class="rw-audio-bar" onclick="toggleAudioRewatch(event)" style="display:none;" aria-label="Audio">
                <span class="rw-audio-bars-anim"><i></i><i></i><i></i></span>
                <span class="rw-audio-track-label"></span>
              </button>
              <button type="button" class="rewatch-close-btn" onclick="cerrarMediaryRewatch()" aria-label="Cerrar">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:22px;height:22px;"><path d="M18 6 6 18M6 6l12 12"/></svg>
              </button>
            </div>
          </div>
        </div>
        <div class="rewatch-tap-zones">
          <div class="rewatch-tap-prev"></div>
          <div class="rewatch-tap-next"></div>
        </div>
        <div class="rewatch-slide-wrap"></div>
      </div>
    `;

    const tapPrev = overlay.querySelector('.rewatch-tap-prev');
    const tapNext = overlay.querySelector('.rewatch-tap-next');
    if (tapPrev) tapPrev.addEventListener('click', () => anteriorSlideRewatch());
    if (tapNext) tapNext.addEventListener('click', () => siguienteSlideRewatch());

    overlay.addEventListener('touchstart', (e) => {
      if (e.touches && e.touches[0]) {
        _rwState.touchStartX = e.touches[0].clientX;
        _rwState.touchStartY = e.touches[0].clientY;
      }
      _rwState.holdTimer = setTimeout(() => {
        _rwState.paused = true;
        overlay.classList.add('is-paused');
        clearTimer_();
        if (_rwState.audio) {
          try { _rwState.audio.pause(); } catch (_) {}
        }
      }, 220);
    }, { passive: true });

    overlay.addEventListener('touchend', (e) => {
      if (_rwState.holdTimer) {
        clearTimeout(_rwState.holdTimer);
        _rwState.holdTimer = null;
      }
      const wasPaused = _rwState.paused;
      _rwState.paused = false;

      if (e.changedTouches && e.changedTouches[0]) {
        const dx = e.changedTouches[0].clientX - _rwState.touchStartX;
        const dy = e.changedTouches[0].clientY - _rwState.touchStartY;
        if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy)) {
          if (dx < 0) siguienteSlideRewatch();
          else anteriorSlideRewatch();
          return;
        }
      }

      if (wasPaused) {
        renderCurrentSlide_();
      }
    }, { passive: true });

    document.body.appendChild(overlay);
    return overlay;
  }

  function abrirMediaryRewatch(customYear) {
    if (typeof _audioMuestraCancionFav !== 'undefined' && _audioMuestraCancionFav) {
      try { _audioMuestraCancionFav.pause(); } catch (_) {}
    }

    const avail = getRewatchAvailability_();
    const year = customYear || avail.year || new Date().getFullYear();
    const data = buildRewatchData_(year);

    _rwState.year = year;
    _rwState.slides = buildSlides_(data);
    _rwState.index = 0;
    _rwState.dir = 'next';
    _rwState.paused = false;
    _rwState.audioMuted = false;
    _rwState.editingTieCatId = null;
    _rwState.slideTracks = {};
    _rwState.open = true;
    _rwState.soundtrackSession++;

    const overlay = ensureOverlay_();
    const yEl = overlay.querySelector('#rewatch-header-year');
    if (yEl) yEl.textContent = String(year);
    overlay.style.display = 'flex';
    document.body.style.overflow = 'hidden';

    window.addEventListener('keydown', onRewatchKeydown_);
    renderCurrentSlide_();
    prepararSoundtrackRewatch_(year, _rwState.slides, _rwState.soundtrackSession);
  }
  window.abrirMediaryRewatch = abrirMediaryRewatch;

  function cerrarMediaryRewatch() {
    _rwState.open = false;
    _rwState.soundtrackSession++;
    clearTimer_();
    detenerAudioRewatch_();
    if (_rwState.holdTimer) {
      clearTimeout(_rwState.holdTimer);
      _rwState.holdTimer = null;
    }
    const overlay = document.getElementById('rewatch-overlay');
    if (overlay) overlay.style.display = 'none';
    const shareM = document.getElementById('rw-share-modal-overlay');
    if (shareM) shareM.remove();
    document.body.style.overflow = '';
    window.removeEventListener('keydown', onRewatchKeydown_);
  }
  window.cerrarMediaryRewatch = cerrarMediaryRewatch;

  document.addEventListener('DOMContentLoaded', () => {
    actualizarVisibilidadBotonRewatch();
  });
})();
