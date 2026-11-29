#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_FILE = path.join(ROOT, 'data', 'colecciones.json');

const TMDB_K = process.env.TMDB_API_KEY || '15d2ea6d0dc1d476efbca3eba2b9bbfb';
const RAWG_K = process.env.RAWG_API_KEY || 'c542e67aec3a4340908f9de9e86038af';

let _activeFetches = 0;
const _fetchQueue = [];
const MAX_CONCURRENT_FETCHES = 16;

function acquireFetchSlot() {
  if (_activeFetches < MAX_CONCURRENT_FETCHES) {
    _activeFetches++;
    return Promise.resolve();
  }
  return new Promise(resolve => _fetchQueue.push(() => { _activeFetches++; resolve(); }));
}

function releaseFetchSlot() {
  _activeFetches--;
  const next = _fetchQueue.shift();
  if (next) next();
}

async function getJson(url, timeoutMs = 15000, retries = 2) {
  await acquireFetchSlot();
  try {
    for (let attempt = 0; attempt <= retries; attempt++) {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), timeoutMs);
      try {
        const r = await fetch(url, {
          signal: ctrl.signal,
          headers: { 'User-Agent': 'MyMediary-CollectionsBot/1.0' }
        });
        if (!r.ok) {
          if (attempt < retries && (r.status === 429 || r.status >= 500)) {
            await new Promise(res => setTimeout(res, 600 * (attempt + 1)));
            continue;
          }
          return null;
        }
        return await r.json();
      } catch {
        if (attempt < retries) {
          await new Promise(res => setTimeout(res, 500 * (attempt + 1)));
          continue;
        }
        return null;
      } finally {
        clearTimeout(t);
      }
    }
    return null;
  } finally {
    releaseFetchSlot();
  }
}

const sortByYearAsc = (a, b) => {
  const ya = parseInt(String(a.anio || '').match(/\d{4}/)?.[0] || '9999', 10);
  const yb = parseInt(String(b.anio || '').match(/\d{4}/)?.[0] || '9999', 10);
  if (ya !== yb) return ya - yb;
  return (a._date || '').localeCompare(b._date || '');
};

async function fetchTmdbFranchise({ id, titulo, query, desc, collectionIds = [], extraMovieIds = [], coverCollectionId = null, tipo = 'Saga' }) {
  const colResults = await Promise.all(
    collectionIds.map(cid => Promise.all([
      getJson(`https://api.themoviedb.org/3/collection/${cid}?api_key=${TMDB_K}&language=es-ES`),
      getJson(`https://api.themoviedb.org/3/collection/${cid}?api_key=${TMDB_K}&language=en-US`)
    ]))
  );

  let coverPoster = '';
  const candidateMap = new Map();

  colResults.forEach(([colEs, colEn], idx) => {
    const cid = collectionIds[idx];
    if ((!coverPoster || cid === coverCollectionId) && colEs?.poster_path) {
      coverPoster = `https://image.tmdb.org/t/p/w342${colEs.poster_path}`;
    }
    const enById = new Map((colEn?.parts || []).map(p => [p.id, p]));
    for (const m of (colEs?.parts || [])) {
      if (!m?.id || !m.release_date || !m.poster_path || m.video) continue;
      if (!candidateMap.has(m.id)) {
        candidateMap.set(m.id, { es: m, en: enById.get(m.id) || null });
      }
    }
  });

  if (extraMovieIds.length) {
    const extraPairs = await Promise.all(
      extraMovieIds.map(mid => Promise.all([
        getJson(`https://api.themoviedb.org/3/movie/${mid}?api_key=${TMDB_K}&language=es-ES`),
        getJson(`https://api.themoviedb.org/3/movie/${mid}?api_key=${TMDB_K}&language=en-US`)
      ]))
    );
    for (const [mEs, mEn] of extraPairs) {
      if (!mEs?.id || !mEs.release_date || !mEs.poster_path || mEs.video) continue;
      if (!candidateMap.has(mEs.id)) {
        candidateMap.set(mEs.id, { es: mEs, en: mEn || null });
      }
    }
  }

  const candidates = Array.from(candidateMap.values());
  const items = [];
  const BATCH = 15;
  for (let i = 0; i < candidates.length; i += BATCH) {
    const chunk = candidates.slice(i, i + BATCH);
    const details = await Promise.all(
      chunk.map(({ es }) => getJson(`https://api.themoviedb.org/3/movie/${es.id}?api_key=${TMDB_K}&language=en-US&append_to_response=credits`))
    );
    chunk.forEach(({ es, en }, idx) => {
      const det = details[idx];
      const runtime = Number(det?.runtime || 0);
      const votes = Number(det?.vote_count ?? es.vote_count ?? 0);
      const genres = Array.isArray(det?.genres) ? det.genres.map(g => g.id) : (es.genre_ids || []);
      const isDoc = genres.includes(99);
      const enTitle = det?.title || en?.title || '';

      // Excluir cortometrajes (< 55 min), documentales detrás de cámaras o especiales TV
      if (runtime > 0 && runtime < 55) return;
      if (runtime === 0 && votes < 20) return;
      if (isDoc) return;
      if (/making of|behind the scenes|featurette|special/i.test(enTitle || es.original_title || '')) return;

      const directors = (det?.credits?.crew || [])
        .filter(c => c.job === 'Director' && c.name)
        .map(c => c.name);
      const creador = directors.slice(0, 2).join(', ');

      const origRaw = es.original_title || en?.original_title || det?.original_title || '';
      const tituloOriginal = isLatinScript(origRaw) ? origRaw : (enTitle || es.title || origRaw);
      const tituloLocalized = es.title || enTitle || '';
      const tituloIngles = (tituloLocalized && tituloLocalized !== tituloOriginal) ? tituloLocalized : '';

      items.push({
        idRef: es.id,
        tituloOriginal,
        tituloIngles,
        creador,
        anio: es.release_date.substring(0, 4),
        _date: es.release_date,
        sinopsis: es.overview || det?.overview || '',
        poster: `https://image.tmdb.org/t/p/w342${es.poster_path}`
      });
    });
  }

  items.sort(sortByYearAsc);
  if (!items.length) return null;
  const finalItems = items.map(({ _date, ...rest }) => rest);
  if (!coverPoster) coverPoster = finalItems[0]?.poster || '';
  return { id, titulo, tipo, query, desc, coverPoster, items: finalItems };
}

async function fetchTmdbCollection(id, titulo, query, desc, tipo = 'Saga') {
  return fetchTmdbFranchise({ id: `col_tmdb_${id}`, titulo, query, desc, collectionIds: [id], tipo });
}

function isLatinScript(str) {
  if (!str) return false;
  return !/[^\u0000-\u024F\u1E00-\u1EFF\s\d\p{P}\p{S}]/u.test(str);
}

async function fetchTmdbDirector(name, desc) {
  const s = await getJson(`https://api.themoviedb.org/3/search/person?api_key=${TMDB_K}&query=${encodeURIComponent(name)}&language=es-ES`);
  const results = s?.results || [];
  const person = results.find(r => r.known_for_department === 'Directing' && r.name?.toLowerCase() === name.toLowerCase())
    || results.find(r => r.known_for_department === 'Directing')
    || results[0];
  if (!person?.id) return null;

  const [credsEs, credsEn] = await Promise.all([
    getJson(`https://api.themoviedb.org/3/person/${person.id}/movie_credits?api_key=${TMDB_K}&language=es-ES`),
    getJson(`https://api.themoviedb.org/3/person/${person.id}/movie_credits?api_key=${TMDB_K}&language=en-US`)
  ]);

  const enById = new Map();
  for (const c of (credsEn?.crew || [])) {
    if (c.job === 'Director' && c.id && !enById.has(c.id)) {
      enById.set(c.id, c);
    }
  }

  const seen = new Set();
  const candidates = [];
  for (const c of (credsEs?.crew || [])) {
    if (c.job !== 'Director' || !c.release_date || !c.poster_path || c.video) continue;
    if (seen.has(c.id)) continue;
    seen.add(c.id);
    candidates.push(c);
  }

  // Consultar detalles en lotes para filtrar cortometrajes y documentales menores
  const items = [];
  const BATCH = 15;
  for (let i = 0; i < candidates.length; i += BATCH) {
    const chunk = candidates.slice(i, i + BATCH);
    const details = await Promise.all(
      chunk.map(m => getJson(`https://api.themoviedb.org/3/movie/${m.id}?api_key=${TMDB_K}&language=en-US`))
    );
    chunk.forEach((m, idx) => {
      const det = details[idx];
      const runtime = Number(det?.runtime || 0);
      const votes = Number(det?.vote_count ?? m.vote_count ?? 0);
      const genres = Array.isArray(det?.genres) ? det.genres.map(g => g.id) : (m.genre_ids || []);
      const isDoc = genres.includes(99);
      const enCred = enById.get(m.id);
      const enTitle = det?.title || enCred?.title || '';

      // Excluir cortometrajes (< 55 min) y registros sin metadatos suficientes
      if (runtime > 0 && runtime < 55) return;
      if (runtime === 0 && votes < 25) return;
      // Excluir documentales menores, making-of, especiales TV o conciertos
      if (isDoc && (votes < 100 || runtime < 65)) return;
      if (/making of|behind the scenes|featurette/i.test(enTitle || m.original_title || '')) return;

      const origRaw = m.original_title || enCred?.original_title || '';
      const tituloOriginal = isLatinScript(origRaw) ? origRaw : (enTitle || m.title || origRaw);
      const tituloLocalized = m.title || enTitle || '';
      const tituloIngles = (tituloLocalized && tituloLocalized !== tituloOriginal) ? tituloLocalized : '';

      items.push({
        idRef: m.id,
        tituloOriginal,
        tituloIngles,
        creador: person.name || name,
        anio: m.release_date.substring(0, 4),
        _date: m.release_date,
        sinopsis: m.overview || det?.overview || '',
        poster: `https://image.tmdb.org/t/p/w342${m.poster_path}`
      });
    });
  }

  items.sort(sortByYearAsc);
  if (!items.length) return null;
  const finalItems = items.map(({ _date, ...rest }) => rest);
  const coverPoster = person.profile_path ? `https://image.tmdb.org/t/p/w342${person.profile_path}` : (finalItems[0]?.poster || '');
  return {
    id: `col_dir_${person.id}`,
    titulo: person.name || name,
    tipo: 'Creador',
    query: person.name || name,
    desc,
    coverPoster,
    items: finalItems
  };
}

const TV_EXCLUDED_GENRES = new Set([10767, 10763, 10764]); // Talk, News, Reality

function mapTvDetailToItem(detEn, detEs, fallbackCreator = '') {
  if (!detEn?.id || !detEn.first_air_date || !detEn.poster_path) return null;
  const genres = Array.isArray(detEn.genres) ? detEn.genres.map(g => g.id) : [];
  if (genres.some(g => TV_EXCLUDED_GENRES.has(g))) return null;
  if (genres.includes(99) && Number(detEn.vote_count || 0) < 150) return null;
  if (['Talk Show', 'News', 'Reality', 'Video'].includes(detEn.type)) return null;
  if (Number(detEn.vote_count || 0) < 15) return null;

  const origRaw = detEn.original_name || detEs?.original_name || detEn.name || '';
  const tituloOriginal = isLatinScript(origRaw) ? origRaw : (detEn.name || detEs?.name || origRaw);
  const localized = detEs?.name || detEn.name || '';
  const tituloIngles = (localized && localized !== tituloOriginal) ? localized : '';
  const creators = (detEn.created_by || []).map(c => c.name).filter(Boolean);
  const creador = creators.length ? creators.slice(0, 2).join(', ') : fallbackCreator;

  return {
    idRef: `tmdb_${detEn.id}`,
    tituloOriginal,
    tituloIngles,
    creador,
    anio: detEn.first_air_date.substring(0, 4),
    _date: detEn.first_air_date,
    sinopsis: detEs?.overview || detEn.overview || '',
    poster: `https://image.tmdb.org/t/p/w342${detEn.poster_path}`
  };
}

async function fetchTmdbTvCreator(names, titulo, desc) {
  const nameList = Array.isArray(names) ? names : [names];
  const people = [];
  for (const n of nameList) {
    const s = await getJson(`https://api.themoviedb.org/3/search/person?api_key=${TMDB_K}&query=${encodeURIComponent(n)}&language=en-US`);
    const results = s?.results || [];
    const person = results.find(r => r.name?.toLowerCase() === n.toLowerCase()) || results[0];
    if (person?.id) people.push(person);
  }
  if (!people.length) return null;

  const personIds = new Set(people.map(p => p.id));
  const creditsList = await Promise.all(
    people.map(p => getJson(`https://api.themoviedb.org/3/person/${p.id}/tv_credits?api_key=${TMDB_K}&language=en-US`))
  );

  const candidateIds = new Set();
  const explicitCreatorIds = new Set();
  const allowedJobs = new Set(['Creator', 'Original Series Creator', 'Showrunner', 'Developer', 'Executive Producer', 'Writer', 'Director', 'Series Director']);
  for (const creds of creditsList) {
    for (const c of (creds?.crew || [])) {
      if (!c?.id || !c.first_air_date || !c.poster_path) continue;
      if (allowedJobs.has(c.job)) candidateIds.add(c.id);
      if (['Creator', 'Original Series Creator', 'Showrunner', 'Developer'].includes(c.job)) {
        explicitCreatorIds.add(c.id);
      }
    }
  }

  const idsArr = Array.from(candidateIds);
  const items = [];
  const BATCH = 15;
  for (let i = 0; i < idsArr.length; i += BATCH) {
    const chunk = idsArr.slice(i, i + BATCH);
    const pairs = await Promise.all(
      chunk.map(tid => Promise.all([
        getJson(`https://api.themoviedb.org/3/tv/${tid}?api_key=${TMDB_K}&language=en-US`),
        getJson(`https://api.themoviedb.org/3/tv/${tid}?api_key=${TMDB_K}&language=es-ES`)
      ]))
    );
    for (const [detEn, detEs] of pairs) {
      if (!detEn?.id) continue;
      const isCreatedBy = (detEn.created_by || []).some(cb => personIds.has(cb.id)) || explicitCreatorIds.has(detEn.id);
      if (!isCreatedBy) continue;
      const item = mapTvDetailToItem(detEn, detEs, titulo);
      if (item) items.push(item);
    }
  }

  items.sort(sortByYearAsc);
  if (!items.length) return null;
  const finalItems = items.map(({ _date, ...rest }) => rest);
  const profilePerson = people.find(p => p.profile_path);
  const coverPoster = profilePerson ? `https://image.tmdb.org/t/p/w342${profilePerson.profile_path}` : (finalItems[0]?.poster || '');

  return {
    id: `col_tv_dir_${people[0].id}`,
    titulo,
    tipo: 'Creador',
    query: titulo,
    desc,
    coverPoster,
    items: finalItems
  };
}

async function fetchTmdbTvCuratedList({ id, titulo, query, desc, tvIds = [], coverTvId = null, tipo = 'Saga' }) {
  const uniqueIds = Array.from(new Set(tvIds));
  const items = [];
  let coverPoster = '';
  const BATCH = 15;

  for (let i = 0; i < uniqueIds.length; i += BATCH) {
    const chunk = uniqueIds.slice(i, i + BATCH);
    const pairs = await Promise.all(
      chunk.map(tid => Promise.all([
        getJson(`https://api.themoviedb.org/3/tv/${tid}?api_key=${TMDB_K}&language=en-US`),
        getJson(`https://api.themoviedb.org/3/tv/${tid}?api_key=${TMDB_K}&language=es-ES`)
      ]))
    );
    for (const [detEn, detEs] of pairs) {
      if (!detEn?.id) continue;
      if (detEn.id === coverTvId && detEn.poster_path) {
        coverPoster = `https://image.tmdb.org/t/p/w342${detEn.poster_path}`;
      }
      const item = mapTvDetailToItem(detEn, detEs, '');
      if (item) items.push(item);
    }
  }

  items.sort(sortByYearAsc);
  if (!items.length) return null;
  const finalItems = items.map(({ _date, ...rest }) => rest);
  if (!coverPoster) coverPoster = finalItems[0]?.poster || '';
  return { id, titulo, tipo, query: query || titulo, desc, coverPoster, items: finalItems };
}

let _mbChain = Promise.resolve();
let _mbLastTime = 0;

function mbGetJson(url) {
  _mbChain = _mbChain.then(async () => {
    const now = Date.now();
    const wait = Math.max(0, 1100 - (now - _mbLastTime));
    if (wait > 0) await new Promise(r => setTimeout(r, wait));
    _mbLastTime = Date.now();
    for (let attempt = 0; attempt < 3; attempt++) {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 12000);
      try {
        const r = await fetch(url, {
          signal: ctrl.signal,
          headers: { 'User-Agent': 'MyMediary-CollectionsBot/1.0 (https://github.com/cblackmann/MyMediary)' }
        });
        if (r.ok) return await r.json();
        if (r.status === 503 || r.status === 429) {
          await new Promise(res => setTimeout(res, 1500 * (attempt + 1)));
          continue;
        }
        return null;
      } catch {
        await new Promise(res => setTimeout(res, 800 * (attempt + 1)));
      } finally {
        clearTimeout(t);
      }
    }
    return null;
  });
  return _mbChain;
}

const normMusicStr = s => String(s || '')
  .toLowerCase()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/\s*[\(\[].*?[\)\]]\s*/g, ' ')
  .replace(/[^a-z0-9]/g, '');

const EXCLUDE_ALBUM_RE = /\b(live|en vivo|unplugged|greatest hits|best of|anthology|box set|essentials|collection|grandes exitos|exitos|lo mejor de|antologia|remix|remixed|deluxe|super deluxe|anniversary edition|remastered|soundtrack|karaoke|tribute|cover)\b/i;

const _musicArtistCache = new Map();

async function fetchMusicArtistAlbums(artist, desc) {
  const cacheKey = normMusicStr(artist);
  if (_musicArtistCache.has(cacheKey)) return _musicArtistCache.get(cacheKey);

  const [dzArt, itRes, mbSearch] = await Promise.all([
    getJson(`https://api.deezer.com/search/artist?q=${encodeURIComponent(artist)}&limit=5`),
    getJson(`https://itunes.apple.com/search?term=${encodeURIComponent(artist)}&entity=album&limit=50`),
    mbGetJson(`https://musicbrainz.org/ws/2/artist?query=artist:${encodeURIComponent(`"${artist}"`)}&fmt=json&limit=5`)
  ]);

  const dzMatch = (dzArt?.data || []).find(a => normMusicStr(a.name) === cacheKey) || dzArt?.data?.[0];
  let dzAlbums = [];
  if (dzMatch?.id) {
    const dzAl = await getJson(`https://api.deezer.com/artist/${dzMatch.id}/albums?limit=100`);
    dzAlbums = (dzAl?.data || []).filter(a => a.record_type === 'album');
  }

  const coverMap = new Map();
  for (const al of dzAlbums) {
    const k = normMusicStr(al.title);
    if (k && al.cover_big && !coverMap.has(k)) coverMap.set(k, al.cover_big);
  }
  for (const al of (itRes?.results || [])) {
    const aNorm = normMusicStr(al.artistName);
    if (!aNorm.includes(cacheKey.slice(0, Math.min(6, cacheKey.length)))) continue;
    const k = normMusicStr(al.collectionName);
    if (k && al.artworkUrl100 && !coverMap.has(k)) {
      coverMap.set(k, al.artworkUrl100.replace('100x100bb', '600x600bb'));
    }
  }

  const mbArtists = mbSearch?.artists || [];
  const mbArtist = mbArtists.find(a => normMusicStr(a.name) === cacheKey) || mbArtists[0];
  const seen = new Set();
  const items = [];

  if (mbArtist?.id) {
    const rg = await mbGetJson(`https://musicbrainz.org/ws/2/release-group?artist=${mbArtist.id}&type=album&limit=100&fmt=json`);
    const groups = (rg?.['release-groups'] || []).filter(g =>
      g['primary-type'] === 'Album' &&
      (!g['secondary-types'] || g['secondary-types'].length === 0) &&
      g['first-release-date']
    );
    for (const g of groups) {
      const tit = g.title || '';
      if (!tit || !isLatinScript(tit) || EXCLUDE_ALBUM_RE.test(tit)) continue;
      const k = normMusicStr(tit);
      if (!k || seen.has(k)) continue;
      seen.add(k);
      const poster = coverMap.get(k)
        || Array.from(coverMap.entries()).find(([ck]) => ck.includes(k) || k.includes(ck))?.[1]
        || `https://coverartarchive.org/release-group/${g.id}/front-500`;
      items.push({
        idRef: `mb_${g.id}`,
        tituloOriginal: tit,
        tituloIngles: '',
        creador: mbArtist.name || artist,
        anio: g['first-release-date'].substring(0, 4),
        _date: g['first-release-date'],
        sinopsis: 'Álbum de estudio',
        poster
      });
    }
  }

  // Fallback a Deezer si MusicBrainz no devolvió álbumes
  if (!items.length && dzAlbums.length) {
    for (const al of dzAlbums) {
      const tit = al.title || '';
      if (!tit || !isLatinScript(tit) || EXCLUDE_ALBUM_RE.test(tit)) continue;
      const k = normMusicStr(tit);
      if (!k || seen.has(k)) continue;
      seen.add(k);
      items.push({
        idRef: `dz_${al.id}`,
        tituloOriginal: tit,
        tituloIngles: '',
        creador: dzMatch?.name || artist,
        anio: al.release_date ? al.release_date.substring(0, 4) : '',
        _date: al.release_date || '9999',
        sinopsis: 'Álbum de estudio',
        poster: al.cover_big || al.cover_medium || ''
      });
    }
  }

  items.sort(sortByYearAsc);
  if (!items.length) return null;
  const finalItems = items.map(({ _date, ...rest }) => rest);
  const coverPoster = dzMatch?.picture_big || finalItems[0]?.poster || '';
  const colObj = {
    id: `col_mus_${cacheKey}`,
    titulo: artist,
    tipo: 'Creador',
    query: artist,
    desc,
    coverPoster,
    items: finalItems
  };
  _musicArtistCache.set(cacheKey, colObj);
  return colObj;
}

async function fetchMusicGenreCollection({ id, titulo, desc, artists = [] }) {
  const items = [];
  let coverPoster = '';
  const seen = new Set();

  for (const artist of artists) {
    const cacheKey = normMusicStr(artist);
    let repItem = null;
    const cached = _musicArtistCache.get(cacheKey);
    if (cached?.items?.length) {
      if (!coverPoster && cached.coverPoster) coverPoster = cached.coverPoster;
      repItem = cached.items[0];
    } else {
      const dzArt = await getJson(`https://api.deezer.com/search/artist?q=${encodeURIComponent(artist)}&limit=5`);
      const dzMatch = (dzArt?.data || []).find(a => normMusicStr(a.name) === cacheKey) || dzArt?.data?.[0];
      if (!coverPoster && dzMatch?.picture_big) coverPoster = dzMatch.picture_big;

      if (dzMatch?.id) {
        const dzAl = await getJson(`https://api.deezer.com/artist/${dzMatch.id}/albums?limit=50`);
        const dzStudio = (dzAl?.data || []).filter(a =>
          a.record_type === 'album' &&
          a.title &&
          isLatinScript(a.title) &&
          !EXCLUDE_ALBUM_RE.test(a.title)
        ).sort((a, b) => (a.release_date || '9999').localeCompare(b.release_date || '9999'));
        const pickDz = dzStudio[0] || (dzAl?.data || []).find(a => a.record_type === 'album' && a.title && isLatinScript(a.title));
        if (pickDz) {
          repItem = {
            idRef: `dz_${pickDz.id}`,
            tituloOriginal: pickDz.title.replace(/\s*\((?:Remaster|Deluxe|Expanded).*?\)\s*/gi, '').trim(),
            tituloIngles: '',
            creador: artist,
            anio: pickDz.release_date ? pickDz.release_date.substring(0, 4) : '',
            _date: pickDz.release_date || '9999',
            sinopsis: `Álbum representativo · ${titulo}`,
            poster: pickDz.cover_big || pickDz.cover_medium || ''
          };
        }
      }

      if (!repItem) {
        const itRes = await getJson(`https://itunes.apple.com/search?term=${encodeURIComponent(artist)}&entity=album&limit=25`);
        const studioCands = (itRes?.results || []).filter(al => {
          const tit = al.collectionName || '';
          return tit && isLatinScript(tit) && !EXCLUDE_ALBUM_RE.test(tit) && al.releaseDate;
        }).sort((a, b) => (a.releaseDate || '').localeCompare(b.releaseDate || ''));
        const pick = studioCands[0];
        if (pick) {
          repItem = {
            idRef: `it_${pick.collectionId}`,
            tituloOriginal: pick.collectionName.replace(/\s*\((?:Remaster|Deluxe|Expanded).*?\)\s*/gi, '').trim(),
            tituloIngles: '',
            creador: artist,
            anio: pick.releaseDate.substring(0, 4),
            _date: pick.releaseDate,
            sinopsis: `Álbum representativo · ${pick.primaryGenreName || titulo}`,
            poster: (pick.artworkUrl100 || '').replace('100x100bb', '600x600bb')
          };
        }
      }
    }

    if (repItem) {
      const k = normMusicStr(`${repItem.creador}_${repItem.tituloOriginal}`);
      if (!seen.has(k)) {
        seen.add(k);
        items.push({ ...repItem, _date: repItem._date || repItem.anio || '9999' });
      }
    }
  }

  items.sort(sortByYearAsc);
  if (!items.length) return null;
  const finalItems = items.map(({ _date, ...rest }) => rest);
  if (!coverPoster) coverPoster = finalItems[0]?.poster || '';
  return { id, titulo, tipo: 'Saga', query: titulo, desc, coverPoster, items: finalItems };
}

async function fetchRawgGames(titulo, query, desc, tipo = 'Saga', mode = 'search') {
  let url = `https://api.rawg.io/api/games?key=${RAWG_K}&search=${encodeURIComponent(query)}&page_size=15`;
  if (mode === 'developer') {
    const dev = await getJson(`https://api.rawg.io/api/developers?key=${RAWG_K}&search=${encodeURIComponent(query)}&page_size=1`);
    const devId = dev?.results?.[0]?.id;
    if (devId) url = `https://api.rawg.io/api/games?key=${RAWG_K}&developers=${devId}&ordering=-added&page_size=15`;
  }
  const data = await getJson(url);
  const items = (data?.results || [])
    .filter(g => g.name && g.background_image)
    .map(g => ({
      idRef: g.id,
      tituloOriginal: g.name,
      tituloIngles: '',
      creador: mode === 'developer' ? titulo : '',
      anio: g.released ? g.released.substring(0, 4) : '',
      _date: g.released || '9999',
      sinopsis: (g.genres || []).map(x => x.name).join(', ') || 'Videojuego',
      poster: g.background_image
    }))
    .sort(sortByYearAsc)
    .map(({ _date, ...rest }) => rest);
  if (!items.length) return null;
  return { id: `col_gm_${query.toLowerCase().replace(/[^a-z0-9]/g, '')}`, titulo, tipo, query, desc, coverPoster: items[0]?.poster || '', items: items.slice(0, 18) };
}

async function fetchBooks(titulo, query, desc, tipo = 'Creador') {
  const ol = await getJson(`https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=16`);
  const seen = new Set();
  const items = [];
  (ol?.docs || []).forEach(d => {
    if (!d.title || !d.cover_i) return;
    const k = d.title.toLowerCase().trim();
    if (seen.has(k)) return;
    seen.add(k);
    items.push({
      tituloOriginal: d.title,
      tituloIngles: '',
      creador: d.author_name?.slice(0, 2).join(', ') || titulo,
      anio: d.first_publish_year ? String(d.first_publish_year) : '',
      _date: d.first_publish_year ? String(d.first_publish_year) : '9999',
      sinopsis: d.publisher?.[0] ? `Editorial: ${d.publisher[0]}` : 'Libro literario',
      poster: `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg`
    });
  });
  items.sort(sortByYearAsc);
  if (!items.length) return null;
  const finalItems = items.slice(0, 16).map(({ _date, ...rest }) => rest);
  return { id: `col_bk_${query.toLowerCase().replace(/[^a-z0-9]/g, '')}`, titulo, tipo, query, desc, coverPoster: finalItems[0]?.poster || '', items: finalItems };
}

async function fetchManga(titulo, query, desc, tipo = 'Creador') {
  const kRes = await getJson(`https://kitsu.io/api/edge/manga?filter[text]=${encodeURIComponent(query)}&page[limit]=12`);
  const items = (kRes?.data || [])
    .map(it => {
      const a = it.attributes || {};
      const tit = a.titles?.en_jp || a.canonicalTitle || a.titles?.en || '';
      if (!tit) return null;
      return {
        tituloOriginal: tit,
        tituloIngles: a.titles?.en && a.titles.en !== tit ? a.titles.en : '',
        creador: tipo === 'Creador' ? titulo : '',
        anio: a.startDate ? a.startDate.substring(0, 4) : '',
        _date: a.startDate || '9999',
        sinopsis: a.synopsis ? a.synopsis.substring(0, 200) + '...' : 'Manga',
        poster: a.posterImage?.medium || a.posterImage?.small || ''
      };
    })
    .filter(Boolean)
    .sort(sortByYearAsc)
    .map(({ _date, ...rest }) => rest);
  if (!items.length) return null;
  return { id: `col_mg_${query.toLowerCase().replace(/[^a-z0-9]/g, '')}`, titulo, tipo, query, desc, coverPoster: items[0]?.poster || '', items };
}

async function discoverTrendingCollections(existingIds) {
  const trending = await getJson(`https://api.themoviedb.org/3/trending/movie/week?api_key=${TMDB_K}&language=es-ES`);
  const found = [];
  for (const m of (trending?.results || []).slice(0, 8)) {
    const det = await getJson(`https://api.themoviedb.org/3/movie/${m.id}?api_key=${TMDB_K}&language=es-ES`);
    const col = det?.belongs_to_collection;
    if (col?.id && !existingIds.has(`col_tmdb_${col.id}`)) {
      existingIds.add(`col_tmdb_${col.id}`);
      const built = await fetchTmdbCollection(col.id, col.name.replace(/\s*-\s*Colección|\s*Collection/i, '').trim(), col.name, 'Saga en tendencia', 'Saga');
      if (built && built.items.length >= 2) found.push(built);
      if (found.length >= 2) break;
    }
  }
  return found;
}

async function main() {
  console.log('Iniciando Bot Curador de Colecciones...');

  const peliculasTasks = [
    fetchTmdbFranchise({
      id: 'col_saga_star_wars',
      titulo: 'Star Wars',
      query: 'Star Wars',
      desc: 'Saga Skywalker e historias oficiales en orden de estreno',
      collectionIds: [10],
      extraMovieIds: [12180, 330457, 348350]
    }),
    fetchTmdbFranchise({
      id: 'col_saga_mcu',
      titulo: 'Marvel Cinematic Universe (MCU)',
      query: 'Avengers',
      desc: 'Películas oficiales del Universo Cinematográfico de Marvel',
      collectionIds: [131292, 131295, 131296, 86311, 284433, 422834, 618529, 531241, 529892, 623911],
      extraMovieIds: [1724, 497698, 566525, 524434, 533535, 986056, 617126],
      coverCollectionId: 86311
    }),
    fetchTmdbFranchise({
      id: 'col_saga_middle_earth',
      titulo: 'Middle-earth',
      query: 'Lord of the Rings',
      desc: 'The Lord of the Rings & The Hobbit en orden de estreno',
      collectionIds: [119, 121938],
      extraMovieIds: [839033],
      coverCollectionId: 119
    }),
    fetchTmdbFranchise({
      id: 'col_saga_wizarding_world',
      titulo: 'Wizarding World',
      query: 'Harry Potter',
      desc: 'Harry Potter & Fantastic Beasts en orden de estreno',
      collectionIds: [1241, 435259],
      coverCollectionId: 1241
    }),
    fetchTmdbFranchise({
      id: 'col_saga_james_bond',
      titulo: 'James Bond (007)',
      query: 'James Bond',
      desc: 'Saga oficial de 007 en orden cronológico',
      collectionIds: [645]
    }),
    fetchTmdbFranchise({
      id: 'col_saga_godfather',
      titulo: 'The Godfather',
      query: 'The Godfather',
      desc: 'Trilogía de Francis Ford Coppola',
      collectionIds: [230]
    }),
    fetchTmdbFranchise({
      id: 'col_saga_dark_knight',
      titulo: 'The Dark Knight Trilogy',
      query: 'The Dark Knight',
      desc: 'Trilogía de Christopher Nolan',
      collectionIds: [263]
    }),
    fetchTmdbFranchise({
      id: 'col_saga_spiderman',
      titulo: 'Spider-Man',
      query: 'Spider-Man',
      desc: 'Raimi, Amazing, MCU & Spider-Verse en orden',
      collectionIds: [556, 125574, 531241, 573436],
      coverCollectionId: 556
    }),
    fetchTmdbFranchise({
      id: 'col_saga_jurassic',
      titulo: 'Jurassic Park & Jurassic World',
      query: 'Jurassic Park',
      desc: 'Saga jurásica completa en orden',
      collectionIds: [328]
    }),
    fetchTmdbFranchise({
      id: 'col_saga_toy_story',
      titulo: 'Toy Story',
      query: 'Toy Story',
      desc: 'Saga de Pixar en orden de estreno',
      collectionIds: [10194]
    }),
    fetchTmdbFranchise({
      id: 'col_saga_bttf',
      titulo: 'Back to the Future',
      query: 'Back to the Future',
      desc: 'Trilogía clásica de Robert Zemeckis',
      collectionIds: [264]
    }),
    fetchTmdbFranchise({
      id: 'col_saga_indiana_jones',
      titulo: 'Indiana Jones',
      query: 'Indiana Jones',
      desc: 'Aventuras completas en orden de estreno',
      collectionIds: [84]
    }),
    fetchTmdbFranchise({
      id: 'col_saga_mission_impossible',
      titulo: 'Mission: Impossible',
      query: 'Mission Impossible',
      desc: 'Saga completa de Ethan Hunt',
      collectionIds: [87359]
    }),
    fetchTmdbFranchise({
      id: 'col_saga_matrix',
      titulo: 'The Matrix',
      query: 'The Matrix',
      desc: 'Tetralogía de ciencia ficción',
      collectionIds: [2344]
    }),
    fetchTmdbFranchise({
      id: 'col_saga_alien',
      titulo: 'Alien',
      query: 'Alien',
      desc: 'Saga principal y precuelas oficiales',
      collectionIds: [8091, 135416],
      extraMovieIds: [945961],
      coverCollectionId: 8091
    }),
    fetchTmdbFranchise({
      id: 'col_saga_terminator',
      titulo: 'Terminator',
      query: 'Terminator',
      desc: 'Saga completa en orden de estreno',
      collectionIds: [528]
    }),
    fetchTmdbFranchise({
      id: 'col_saga_mad_max',
      titulo: 'Mad Max',
      query: 'Mad Max',
      desc: 'Saga de George Miller en orden',
      collectionIds: [8945]
    }),
    fetchTmdbFranchise({
      id: 'col_saga_planet_apes',
      titulo: 'Planet of the Apes',
      query: 'Planet of the Apes',
      desc: 'Saga clásica y reboot moderno',
      collectionIds: [1709, 173710],
      coverCollectionId: 173710
    }),
    fetchTmdbFranchise({
      id: 'col_saga_john_wick',
      titulo: 'John Wick',
      query: 'John Wick',
      desc: 'Saga completa y spin-off oficial',
      collectionIds: [404609],
      extraMovieIds: [541671]
    }),
    fetchTmdbFranchise({
      id: 'col_saga_fast_furious',
      titulo: 'Fast & Furious',
      query: 'Fast Furious',
      desc: 'Saga principal y Hobbs & Shaw',
      collectionIds: [9485],
      extraMovieIds: [384018]
    }),
    fetchTmdbFranchise({
      id: 'col_saga_rocky_creed',
      titulo: 'Rocky & Creed',
      query: 'Rocky',
      desc: 'Saga completa de Rocky Balboa y Adonis Creed',
      collectionIds: [1575, 553717],
      coverCollectionId: 1575
    }),
    fetchTmdbFranchise({
      id: 'col_saga_xmen',
      titulo: 'X-Men',
      query: 'X-Men',
      desc: 'X-Men, Wolverine y Deadpool en orden',
      collectionIds: [748, 453993, 448150],
      extraMovieIds: [340102],
      coverCollectionId: 748
    }),
    fetchTmdbFranchise({
      id: 'col_saga_dune',
      titulo: 'Dune',
      query: 'Dune',
      desc: 'Saga cinematográfica de Denis Villeneuve',
      collectionIds: [726871]
    }),
    fetchTmdbFranchise({
      id: 'col_saga_avatar',
      titulo: 'Avatar',
      query: 'Avatar',
      desc: 'Saga de Pandora de James Cameron',
      collectionIds: [87096]
    }),
    fetchTmdbFranchise({
      id: 'col_saga_shrek',
      titulo: 'Shrek',
      query: 'Shrek',
      desc: 'Saga animada de DreamWorks en orden',
      collectionIds: [2150]
    }),
    fetchTmdbDirector('Alfred Hitchcock', 'Maestro del suspenso en orden'),
    fetchTmdbDirector('Stanley Kubrick', 'Filmografía completa en orden'),
    fetchTmdbDirector('Martin Scorsese', 'Filmografía completa en orden'),
    fetchTmdbDirector('Steven Spielberg', 'Filmografía completa en orden'),
    fetchTmdbDirector('Quentin Tarantino', 'Filmografía completa en orden'),
    fetchTmdbDirector('Christopher Nolan', 'Filmografía completa en orden'),
    fetchTmdbDirector('Denis Villeneuve', 'Filmografía completa en orden'),
    fetchTmdbDirector('Greta Gerwig', 'Filmografía completa en orden'),
    fetchTmdbDirector('Sofia Coppola', 'Filmografía completa en orden'),
    fetchTmdbDirector('Céline Sciamma', 'Filmografía completa en orden'),
    fetchTmdbDirector('Agnès Varda', 'Filmografía completa en orden'),
    fetchTmdbDirector('Kathryn Bigelow', 'Filmografía completa en orden'),
    fetchTmdbDirector('Chloé Zhao', 'Filmografía completa en orden'),
    fetchTmdbDirector('Hayao Miyazaki', 'Filmografía completa en orden'),
    fetchTmdbDirector('Akira Kurosawa', 'Filmografía completa en orden'),
    fetchTmdbDirector('Bong Joon-ho', 'Filmografía completa en orden'),
    fetchTmdbDirector('Park Chan-wook', 'Filmografía completa en orden'),
    fetchTmdbDirector('Guillermo del Toro', 'Filmografía completa en orden'),
    fetchTmdbDirector('Alfonso Cuarón', 'Filmografía completa en orden'),
    fetchTmdbDirector('David Fincher', 'Filmografía completa en orden')
  ];

  const seriesTasks = [
    // Categoría 1: Creadores y Showrunners (20)
    fetchTmdbTvCreator('Vince Gilligan', 'Vince Gilligan', 'Series creadas por Vince Gilligan en orden'),
    fetchTmdbTvCreator('Damon Lindelof', 'Damon Lindelof', 'Series creadas por Damon Lindelof en orden'),
    fetchTmdbTvCreator('David Simon', 'David Simon', 'Series creadas por David Simon en orden'),
    fetchTmdbTvCreator('Michael Schur', 'Michael Schur', 'Comedias creadas por Michael Schur en orden'),
    fetchTmdbTvCreator('Shonda Rhimes', 'Shonda Rhimes', 'Series creadas por Shonda Rhimes en orden'),
    fetchTmdbTvCreator('Phoebe Waller-Bridge', 'Phoebe Waller-Bridge', 'Series creadas por Phoebe Waller-Bridge en orden'),
    fetchTmdbTvCreator('Mike Flanagan', 'Mike Flanagan', 'Terror y drama creado por Mike Flanagan en orden'),
    fetchTmdbTvCreator('Jesse Armstrong', 'Jesse Armstrong', 'Series creadas por Jesse Armstrong en orden'),
    fetchTmdbTvCreator('Amy Sherman-Palladino', 'Amy Sherman-Palladino', 'Series creadas por Amy Sherman-Palladino en orden'),
    fetchTmdbTvCreator('David Chase', 'David Chase', 'Series creadas por David Chase en orden'),
    fetchTmdbTvCreator('Aaron Sorkin', 'Aaron Sorkin', 'Series creadas por Aaron Sorkin en orden'),
    fetchTmdbTvCreator('Ryan Murphy', 'Ryan Murphy', 'Series creadas por Ryan Murphy en orden'),
    fetchTmdbTvCreator('Taylor Sheridan', 'Taylor Sheridan', 'Series creadas por Taylor Sheridan en orden'),
    fetchTmdbTvCreator('Matthew Weiner', 'Matthew Weiner', 'Series creadas por Matthew Weiner en orden'),
    fetchTmdbTvCreator('Sally Wainwright', 'Sally Wainwright', 'Series creadas por Sally Wainwright en orden'),
    fetchTmdbTvCreator('Greg Daniels', 'Greg Daniels', 'Comedias y series creadas por Greg Daniels en orden'),
    fetchTmdbTvCreator(['Lisa Joy', 'Jonathan Nolan'], 'Lisa Joy & Jonathan Nolan', 'Series creadas por Lisa Joy y Jonathan Nolan'),
    fetchTmdbTvCreator('Charlie Brooker', 'Charlie Brooker', 'Series creadas por Charlie Brooker en orden'),
    fetchTmdbTvCreator('Bill Lawrence', 'Bill Lawrence', 'Series creadas por Bill Lawrence en orden'),
    fetchTmdbTvCreator(['Marta Kauffman', 'David Crane'], 'Marta Kauffman & David Crane', 'Comedias creadas por Marta Kauffman y David Crane'),

    // Categoría 2: Sagas y Universos (10)
    fetchTmdbTvCuratedList({
      id: 'col_tv_saga_breaking_bad',
      titulo: 'Universo Breaking Bad',
      query: 'Breaking Bad',
      desc: 'Breaking Bad y Better Call Saul en orden de estreno',
      tvIds: [1396, 60059],
      coverTvId: 1396
    }),
    fetchTmdbTvCuratedList({
      id: 'col_tv_saga_westeros',
      titulo: 'Universo Westeros (Game of Thrones)',
      query: 'Game of Thrones',
      desc: 'Game of Thrones y House of the Dragon en orden',
      tvIds: [1399, 94997],
      coverTvId: 1399
    }),
    fetchTmdbTvCuratedList({
      id: 'col_tv_saga_star_wars',
      titulo: 'Universo Star Wars (Series)',
      query: 'Star Wars',
      desc: 'Series animadas y live-action de Star Wars en orden',
      tvIds: [4194, 60554, 82856, 105971, 115036, 92830, 83867, 114461, 114479, 202879],
      coverTvId: 82856
    }),
    fetchTmdbTvCuratedList({
      id: 'col_tv_saga_marvel',
      titulo: 'Universo Marvel (Series)',
      query: 'Marvel',
      desc: 'Series oficiales del universo Marvel en orden',
      tvIds: [61889, 38472, 67178, 85271, 88396, 84958, 91363, 88329, 92749, 92782, 92783, 138501, 202555],
      coverTvId: 84958
    }),
    fetchTmdbTvCuratedList({
      id: 'col_tv_saga_walking_dead',
      titulo: 'Universo The Walking Dead',
      query: 'The Walking Dead',
      desc: 'Serie principal y spin-offs oficiales en orden',
      tvIds: [1402, 62286, 94305, 136248, 194583, 211684, 206586],
      coverTvId: 1402
    }),
    fetchTmdbTvCuratedList({
      id: 'col_tv_saga_yellowstone',
      titulo: 'Universo Yellowstone',
      query: 'Yellowstone',
      desc: 'Yellowstone, 1883 y 1923 en orden de estreno',
      tvIds: [73586, 118357, 157744],
      coverTvId: 73586
    }),
    fetchTmdbTvCuratedList({
      id: 'col_tv_saga_witcher',
      titulo: 'Universo The Witcher',
      query: 'The Witcher',
      desc: 'Series oficiales del Continente en orden',
      tvIds: [71912, 106541],
      coverTvId: 71912
    }),
    fetchTmdbTvCuratedList({
      id: 'col_tv_saga_doctor_who',
      titulo: 'Universo Doctor Who',
      query: 'Doctor Who',
      desc: 'Serie clásica, era moderna y spin-offs oficiales',
      tvIds: [121, 57243, 424, 203, 239770],
      coverTvId: 57243
    }),
    fetchTmdbTvCuratedList({
      id: 'col_tv_saga_star_trek',
      titulo: 'Universo Star Trek',
      query: 'Star Trek',
      desc: 'Series principales de la flota estelar en orden',
      tvIds: [253, 655, 580, 1855, 314, 67198, 85949, 103516],
      coverTvId: 655
    }),
    fetchTmdbTvCuratedList({
      id: 'col_tv_saga_avatar',
      titulo: 'Universo Avatar',
      query: 'Avatar',
      desc: 'La Leyenda de Aang, Korra y live-action en orden',
      tvIds: [246, 33880, 82452],
      coverTvId: 246
    }),

    // Categoría 2: Grupos por Género (10)
    fetchTmdbTvCuratedList({
      id: 'col_tv_gen_sitcoms',
      titulo: 'Sitcoms Icónicas',
      query: 'Sitcom',
      desc: 'Comedias televisivas imprescindibles en orden',
      tvIds: [1400, 1668, 3452, 4589, 2316, 8592, 18347, 48891, 61662, 125935],
      coverTvId: 2316
    }),
    fetchTmdbTvCuratedList({
      id: 'col_tv_gen_crimen',
      titulo: 'Crimen y Drama Criminal',
      query: 'Crime',
      desc: 'Grandes dramas criminales de la televisión',
      tvIds: [1398, 1438, 1396, 60059, 46648, 60622, 67744, 60574, 63351, 69740],
      coverTvId: 1398
    }),
    fetchTmdbTvCuratedList({
      id: 'col_tv_gen_scifi',
      titulo: 'Ciencia Ficción y Distopías',
      query: 'Sci-Fi',
      desc: 'Mundos futuristas, misterio y distopías en orden',
      tvIds: [4087, 1972, 4607, 1705, 42009, 63639, 63247, 70523, 95396, 125988],
      coverTvId: 95396
    }),
    fetchTmdbTvCuratedList({
      id: 'col_tv_gen_fantasia',
      titulo: 'Fantasía Épica y Sobrenatural',
      query: 'Fantasy',
      desc: 'Reinos mágicos, mitología y mundos sobrenaturales',
      tvIds: [95, 1622, 1399, 66732, 71912, 68507, 85720, 90802, 94997, 84773],
      coverTvId: 66732
    }),
    fetchTmdbTvCuratedList({
      id: 'col_tv_gen_terror',
      titulo: 'Terror y Suspenso Psicológico',
      query: 'Horror',
      desc: 'Horror atmosférico y thrillers psicológicos en orden',
      tvIds: [1920, 1413, 40008, 54671, 72844, 92507, 97400, 117488, 124364],
      coverTvId: 72844
    }),
    fetchTmdbTvCuratedList({
      id: 'col_tv_gen_medico',
      titulo: 'Drama Médico',
      query: 'Medical',
      desc: 'Series hospitalarias y drama médico en orden',
      tvIds: [4588, 4556, 1408, 1416, 18125, 39793, 59659, 71712, 133478, 250307],
      coverTvId: 1408
    }),
    fetchTmdbTvCuratedList({
      id: 'col_tv_gen_politico',
      titulo: 'Drama Político y Legal',
      query: 'Political',
      desc: 'Poder, tribunales e intriga política en orden',
      tvIds: [688, 1435, 37680, 1407, 40075, 39269, 1425, 46533, 76331, 205050],
      coverTvId: 76331
    }),
    fetchTmdbTvCuratedList({
      id: 'col_tv_gen_animacion',
      titulo: 'Animación para Adultos',
      query: 'Adult Animation',
      desc: 'Sátira, ciencia ficción y animación adulta en orden',
      tvIds: [456, 2190, 615, 10283, 32726, 60625, 61222, 86831, 95557, 94605],
      coverTvId: 94605
    }),
    fetchTmdbTvCuratedList({
      id: 'col_tv_gen_miniseries',
      titulo: 'Miniseries Imprescindibles',
      query: 'Miniseries',
      desc: 'Historias cerradas y miniseries aclamadas en orden',
      tvIds: [4613, 1427, 1431, 61569, 66276, 66292, 70574, 87108, 79788, 87739],
      coverTvId: 87108
    }),
    fetchTmdbTvCuratedList({
      id: 'col_tv_gen_kdrama',
      titulo: 'K-Dramas Esenciales',
      query: 'K-Drama',
      desc: 'Series coreanas esenciales en orden de estreno',
      tvIds: [64010, 65143, 67915, 78173, 75820, 94796, 70593, 93405, 99966, 136283],
      coverTvId: 93405
    })
  ];

  const musicaArtistsTasks = [
    fetchMusicArtistAlbums('The Beatles', 'Discografía de estudio en orden'),
    fetchMusicArtistAlbums('Pink Floyd', 'Discografía de estudio en orden'),
    fetchMusicArtistAlbums('Queen', 'Discografía de estudio en orden'),
    fetchMusicArtistAlbums('David Bowie', 'Discografía de estudio en orden'),
    fetchMusicArtistAlbums('Led Zeppelin', 'Discografía de estudio en orden'),
    fetchMusicArtistAlbums('Radiohead', 'Discografía de estudio en orden'),
    fetchMusicArtistAlbums('Nirvana', 'Discografía de estudio en orden'),
    fetchMusicArtistAlbums('Arctic Monkeys', 'Discografía de estudio en orden'),
    fetchMusicArtistAlbums('Coldplay', 'Discografía de estudio en orden'),
    fetchMusicArtistAlbums('The Strokes', 'Discografía de estudio en orden'),
    fetchMusicArtistAlbums('Daft Punk', 'Discografía de estudio en orden'),
    fetchMusicArtistAlbums('Michael Jackson', 'Discografía de estudio en orden'),
    fetchMusicArtistAlbums('Taylor Swift', 'Discografía de estudio en orden'),
    fetchMusicArtistAlbums('Billie Eilish', 'Discografía de estudio en orden'),
    fetchMusicArtistAlbums('Lana Del Rey', 'Discografía de estudio en orden'),
    fetchMusicArtistAlbums('Kendrick Lamar', 'Discografía de estudio en orden'),
    fetchMusicArtistAlbums('Kanye West', 'Discografía de estudio en orden'),
    fetchMusicArtistAlbums('Frank Ocean', 'Discografía de estudio en orden'),
    fetchMusicArtistAlbums('The Weeknd', 'Discografía de estudio en orden'),
    fetchMusicArtistAlbums('Amy Winehouse', 'Discografía de estudio en orden'),
    fetchMusicArtistAlbums('Bob Dylan', 'Discografía de estudio en orden'),
    fetchMusicArtistAlbums('Fleetwood Mac', 'Discografía de estudio en orden'),
    fetchMusicArtistAlbums('Metallica', 'Discografía de estudio en orden'),
    fetchMusicArtistAlbums('Gorillaz', 'Discografía de estudio en orden'),
    fetchMusicArtistAlbums('Soda Stereo', 'Discografía de estudio en orden'),
    fetchMusicArtistAlbums('Gustavo Cerati', 'Discografía de estudio en orden'),
    fetchMusicArtistAlbums('Charly García', 'Discografía de estudio en orden'),
    fetchMusicArtistAlbums('Los Bunkers', 'Discografía de estudio en orden'),
    fetchMusicArtistAlbums('Los Tres', 'Discografía de estudio en orden'),
    fetchMusicArtistAlbums('Inti-Illimani', 'Discografía de estudio en orden')
  ];

  const musicaGenreDefs = [
    {
      id: 'col_mus_gen_rock_clasico',
      titulo: 'Rock Clásico',
      desc: 'Leyendas esenciales del rock clásico',
      artists: ['The Beatles', 'Led Zeppelin', 'Pink Floyd', 'Queen', 'The Rolling Stones', 'The Who', 'Fleetwood Mac', 'The Doors', 'Creedence Clearwater Revival', 'Jimi Hendrix']
    },
    {
      id: 'col_mus_gen_alt_indie',
      titulo: 'Rock Alternativo e Indie',
      desc: 'Referentes del rock alternativo e indie',
      artists: ['Radiohead', 'Arctic Monkeys', 'The Strokes', 'Nirvana', 'Foo Fighters', 'Red Hot Chili Peppers', 'Muse', 'The Smiths', 'Arcade Fire', 'Tame Impala']
    },
    {
      id: 'col_mus_gen_pop',
      titulo: 'Pop Contemporáneo',
      desc: 'Íconos del pop contemporáneo',
      artists: ['Taylor Swift', 'Billie Eilish', 'Lana Del Rey', 'Dua Lipa', 'Lorde', 'Harry Styles', 'Olivia Rodrigo', 'Adele', 'Bruno Mars', 'Ariana Grande']
    },
    {
      id: 'col_mus_gen_hiphop',
      titulo: 'Hip-Hop y Rap',
      desc: 'Obras fundamentales del hip-hop y rap',
      artists: ['Kendrick Lamar', 'Kanye West', 'Tyler, The Creator', 'Eminem', 'Jay-Z', 'Nas', 'OutKast', 'J. Cole', 'Drake', 'MF DOOM']
    },
    {
      id: 'col_mus_gen_rnb_soul',
      titulo: 'R&B y Soul',
      desc: 'Voces esenciales del R&B y soul',
      artists: ['Frank Ocean', 'The Weeknd', 'Amy Winehouse', 'SZA', 'Stevie Wonder', 'Marvin Gaye', 'Alicia Keys', "D'Angelo", 'Daniel Caesar', 'Lauryn Hill']
    },
    {
      id: 'col_mus_gen_electronica',
      titulo: 'Electrónica',
      desc: 'Pioneros y referentes de la música electrónica',
      artists: ['Daft Punk', 'Gorillaz', 'The Chemical Brothers', 'Aphex Twin', 'Justice', 'Massive Attack', 'Disclosure', 'Porter Robinson', 'Fred again..', 'Avicii']
    },
    {
      id: 'col_mus_gen_metal',
      titulo: 'Metal y Hard Rock',
      desc: 'Clásicos del metal y hard rock',
      artists: ['Metallica', 'Black Sabbath', 'Iron Maiden', 'System of a Down', 'Tool', 'Megadeth', 'Slipknot', 'Slayer', 'Rage Against the Machine', 'Deftones']
    },
    {
      id: 'col_mus_gen_rock_espanol',
      titulo: 'Rock en Español',
      desc: 'Hitos del rock en español',
      artists: ['Soda Stereo', 'Gustavo Cerati', 'Charly García', 'Luis Alberto Spinetta', 'Andrés Calamaro', 'Héroes del Silencio', 'Café Tacvba', 'Fito Páez', 'Caifanes', 'Enanitos Verdes']
    },
    {
      id: 'col_mus_gen_rock_chileno',
      titulo: 'Rock y Pop Chileno',
      desc: 'Esenciales del rock y pop chileno',
      artists: ['Los Bunkers', 'Los Tres', 'Los Prisioneros', 'Jorge González', 'Mon Laferte', 'Javiera Mena', 'Gepe', 'Alex Anwandter', 'Chancho en Piedra', 'Francisca Valenzuela']
    },
    {
      id: 'col_mus_gen_nueva_cancion',
      titulo: 'Nueva Canción y Folclore Latinoamericano',
      desc: 'Raíz folclórica y Nueva Canción latinoamericana',
      artists: ['Inti-Illimani', 'Quilapayún', 'Víctor Jara', 'Violeta Parra', 'Illapu', 'Los Jaivas', 'Sol y Lluvia', 'Mercedes Sosa', 'Silvio Rodríguez', 'Atahualpa Yupanqui']
    },
    {
      id: 'col_mus_gen_urbano',
      titulo: 'Urbano Latino y Reggaetón',
      desc: 'Referentes del género urbano latino',
      artists: ['Bad Bunny', 'Rosalía', 'Daddy Yankee', 'J Balvin', 'Karol G', 'Rauw Alejandro', 'Feid', 'Tego Calderón', 'Don Omar', 'Residente']
    },
    {
      id: 'col_mus_gen_jazz_blues',
      titulo: 'Jazz y Blues',
      desc: 'Maestros esenciales del jazz y el blues',
      artists: ['Miles Davis', 'John Coltrane', 'Nina Simone', 'Ella Fitzgerald', 'Louis Armstrong', 'B.B. King', 'Chet Baker', 'Bill Evans', 'Duke Ellington', 'Kamasi Washington']
    }
  ];

  const juegosTasks = [
    fetchRawgGames('FromSoftware', 'FromSoftware', 'Soulsborne & Elden Ring', 'Creador', 'developer'),
    fetchRawgGames('The Legend of Zelda', 'Zelda', 'Saga de Hyrule', 'Saga', 'search'),
    fetchRawgGames('Resident Evil', 'Resident Evil', 'Survival horror', 'Saga', 'search'),
    fetchRawgGames('Final Fantasy', 'Final Fantasy', 'RPG legendario', 'Saga', 'search'),
    fetchRawgGames('Hideo Kojima', 'Metal Gear', 'Metal Gear & Death Stranding', 'Creador', 'search'),
    fetchRawgGames('Rockstar Games', 'Rockstar', 'GTA & Red Dead', 'Creador', 'developer')
  ];

  const librosTasks = [
    fetchBooks('Brandon Sanderson', 'Brandon Sanderson', 'Cosmere y fantasía épica'),
    fetchBooks('Stephen King', 'Stephen King', 'Terror y suspenso'),
    fetchBooks('Gabriel García Márquez', 'Gabriel Garcia Marquez', 'Realismo mágico'),
    fetchBooks('Haruki Murakami', 'Haruki Murakami', 'Ficción contemporánea'),
    fetchBooks('Agatha Christie', 'Agatha Christie', 'Misterio clásico'),
    fetchBooks('Saga Dune', 'Dune Frank Herbert', 'Universo de Arrakis', 'Saga')
  ];

  const comicsTasks = [
    fetchBooks('Alan Moore', 'Alan Moore', 'Watchmen, V de Vendetta'),
    fetchBooks('Frank Miller', 'Frank Miller', 'Batman, Sin City, Daredevil'),
    fetchBooks('Batman', 'Batman comic', 'Caballero Oscuro', 'Saga'),
    fetchBooks('Spider-Man', 'Spider-Man comic', 'Clásicos y modernos', 'Saga')
  ];

  const mangasTasks = [
    fetchManga('Naoki Urasawa', 'Naoki Urasawa', 'Monster, 20th Century Boys'),
    fetchManga('Kentaro Miura', 'Berserk', 'Berserk y fantasía oscura'),
    fetchManga('Eiichiro Oda', 'One Piece', 'One Piece'),
    fetchManga('Takehiko Inoue', 'Vagabond', 'Vagabond & Slam Dunk'),
    fetchManga('Tatsuki Fujimoto', 'Chainsaw Man', 'Chainsaw Man & Look Back')
  ];

  const [peliculasRaw, seriesRaw, musicaArtistsRaw, juegosRaw, librosRaw, comicsRaw, mangasRaw] = await Promise.all([
    Promise.all(peliculasTasks),
    Promise.all(seriesTasks),
    Promise.all(musicaArtistsTasks),
    Promise.all(juegosTasks),
    Promise.all(librosTasks),
    Promise.all(comicsTasks),
    Promise.all(mangasTasks)
  ]);

  const musicaGenresRaw = [];
  for (const def of musicaGenreDefs) {
    musicaGenresRaw.push(await fetchMusicGenreCollection(def));
    await new Promise(r => setTimeout(r, 250));
  }
  const musicaRaw = [...musicaArtistsRaw, ...musicaGenresRaw];

  const peliculas = peliculasRaw.filter(Boolean);

  const output = {
    updatedAt: new Date().toISOString(),
    categorias: {
      Peliculas: peliculas,
      Series: seriesRaw.filter(Boolean),
      Musica: musicaRaw.filter(Boolean),
      Juegos: juegosRaw.filter(Boolean),
      Libros: librosRaw.filter(Boolean),
      Comics: comicsRaw.filter(Boolean),
      Mangas: mangasRaw.filter(Boolean)
    }
  };

  await fs.mkdir(path.dirname(OUT_FILE), { recursive: true });
  await fs.writeFile(OUT_FILE, JSON.stringify(output, null, 2) + '\n', 'utf8');
  console.log(`Colecciones guardadas en ${OUT_FILE}:`, Object.fromEntries(Object.entries(output.categorias).map(([k, v]) => [k, v.length])));
}

main().catch(err => {
  console.error('Error ejecutando Bot Curador:', err);
  process.exit(1);
});
