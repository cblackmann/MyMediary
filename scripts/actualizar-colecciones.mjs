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

const RAWG_EXCLUDE_RE = /\b(dlc|expansion pass|season pass|soundtrack|ost|goodies|redkit|open ptr|playtest|demo|beta|benchmark|artbook|art book|strategy guide|bundle|collection|anthology|trilogy|pack|complete edition|goty|game of the year|definitive edition|enhanced edition|director'?s cut|remastered|special edition|legendary edition|anniversary edition|royal edition|prepare to die|scholar of the first sin|phantom liberty|hearts of stone|blood and wine|shadow of the erdtree|ashes of ariandel|ringed city|old hunters|artorias of the abyss|crown of the|left behind|separate ways|mod)\b/i;

function normRawgTitleBase(t) {
  return String(t || '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\s*[:\-–—]\s*(game of the year|goty|complete|definitive|enhanced|special|legendary|anniversary|royal|ultimate|gold|deluxe|remastered|hd|director'?s cut|prepare to die|scholar of the first sin).*$/i, '')
    .replace(/\s*\((?:19|20)\d{2}\)\s*$/i, '')
    .replace(/[^a-z0-9]/g, '');
}

async function fetchRawgDeveloperCollection({ id, titulo, query, desc, devIds = [], minAdded = 10, maxItems = 20 }) {
  const devParam = devIds.join(',');
  const data = await getJson(`https://api.rawg.io/api/games?key=${RAWG_K}&developers=${devParam}&ordering=-added&page_size=40`);
  const candidates = (data?.results || []).filter(g => {
    if (!g?.id || !g.name || !g.background_image || !g.released || g.tba) return false;
    if (!isLatinScript(g.name)) return false;
    if (RAWG_EXCLUDE_RE.test(g.name)) return false;
    if ((g.added || 0) < minAdded) return false;
    return true;
  });

  const devSet = new Set(devIds.map(Number));
  const detailResults = [];
  // Fetch detail for top 28 candidates (in small batches) to verify parents_count === 0 & strict developer role
  const topCandidates = candidates.slice(0, 28);
  for (let i = 0; i < topCandidates.length; i += 6) {
    const batch = topCandidates.slice(i, i + 6);
    const details = await Promise.all(batch.map(g => getJson(`https://api.rawg.io/api/games/${g.id}?key=${RAWG_K}`).catch(() => null)));
    for (let j = 0; j < batch.length; j++) {
      const g = batch[j];
      const det = details[j];
      if (det) {
        if ((det.parents_count || 0) > 0) continue;
        const detDevs = (det.developers || []).map(d => Number(d.id));
        if (detDevs.length && !detDevs.some(dId => devSet.has(dId))) continue;
      }
      detailResults.push({
        idRef: g.id,
        tituloOriginal: g.name,
        tituloIngles: '',
        creador: titulo,
        anio: g.released.substring(0, 4),
        _date: g.released,
        _added: g.added || 0,
        sinopsis: (g.genres || []).map(x => x.name).join(', ') || 'Videojuego',
        poster: g.background_image
      });
    }
  }

  // Deduplicate by normalized base title, keeping the earliest release
  detailResults.sort((a, b) => a._date.localeCompare(b._date) || (b._added - a._added));
  const seenBase = new Set();
  const deduped = [];
  for (const item of detailResults) {
    const base = normRawgTitleBase(item.tituloOriginal);
    if (!base || seenBase.has(base)) continue;
    seenBase.add(base);
    deduped.push(item);
  }

  const finalItems = deduped
    .sort(sortByYearAsc)
    .slice(0, maxItems)
    .map(({ _date, _added, ...rest }) => rest);

  if (!finalItems.length) return null;
  return { id, titulo, tipo: 'Creador', query: query || titulo, desc, coverPoster: finalItems[0]?.poster || '', items: finalItems };
}

async function fetchCuratedRawgSagaCollection({ id, titulo, query, desc, games = [] }) {
  const seenIds = new Set();
  const seenTitles = new Set();
  const items = [];

  for (let i = 0; i < games.length; i += 5) {
    const batch = games.slice(i, i + 5);
    const results = await Promise.all(batch.map(async entry => {
      const qTitle = typeof entry === 'string' ? entry : entry.titulo;
      const expectedYear = typeof entry === 'object' ? entry.anio : null;
      const creatorHint = typeof entry === 'object' ? (entry.creador || '') : '';
      const res = await getJson(`https://api.rawg.io/api/games?key=${RAWG_K}&search=${encodeURIComponent(qTitle)}&search_precise=true&page_size=10`).catch(() => null);
      const list = (res?.results || []).filter(g => g?.id && g.name && g.background_image && isLatinScript(g.name));
      if (!list.length) return null;

      const normQ = normRawgTitleBase(qTitle);
      const scored = list.map(g => {
        let score = 0;
        const normG = normRawgTitleBase(g.name);
        if (g.name.toLowerCase().trim() === qTitle.toLowerCase().trim()) score += 100;
        else if (normG === normQ) score += 80;
        else if (normG.includes(normQ) || normQ.includes(normG)) score += 35;
        if (expectedYear && g.released) {
          const y = parseInt(g.released.substring(0, 4), 10);
          const diff = Math.abs(y - expectedYear);
          if (diff === 0) score += 60;
          else if (diff <= 1) score += 35;
          else if (diff <= 2) score += 10;
          else score -= 30;
        }
        if (RAWG_EXCLUDE_RE.test(g.name)) score -= 70;
        if (/\b(fan|fangame|mod|remake|demake|tribute|parody|clone|guide|wiki)\b/i.test(g.name) && !/\bremake\b/i.test(qTitle)) score -= 80;
        score += Math.min(20, Math.log10((g.added || 1) + 1) * 5);
        return { g, score };
      }).sort((a, b) => b.score - a.score);

      const best = scored[0]?.g;
      if (!best) return null;

      // Fetch detail to get accurate developer name
      const det = await getJson(`https://api.rawg.io/api/games/${best.id}?key=${RAWG_K}`).catch(() => null);
      const devName = creatorHint || (det?.developers?.[0]?.name) || '';
      const rel = best.released || det?.released || (expectedYear ? `${expectedYear}-01-01` : '');
      const anio = rel ? rel.substring(0, 4) : (expectedYear ? String(expectedYear) : '');

      return {
        idRef: best.id,
        tituloOriginal: qTitle,
        tituloIngles: '',
        creador: devName,
        anio,
        _date: rel || `${anio || '9999'}-01-01`,
        sinopsis: (best.genres || []).map(x => x.name).join(', ') || 'Videojuego',
        poster: best.background_image
      };
    }));

    for (const item of results) {
      if (!item) continue;
      const k = `${normRawgTitleBase(item.tituloOriginal)}_${item.anio || ''}`;
      if (seenIds.has(item.idRef) || seenTitles.has(k)) continue;
      seenIds.add(item.idRef);
      seenTitles.add(k);
      items.push(item);
    }
  }

  items.sort(sortByYearAsc);
  const finalItems = items.map(({ _date, ...rest }) => rest);
  if (!finalItems.length) return null;
  return { id, titulo, tipo: 'Saga', query: query || titulo, desc, coverPoster: finalItems[0]?.poster || '', items: finalItems };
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

const _bookResolveCache = new Map();

async function resolveBookEntry({ titulo, creador, anio }) {
  const key = `${titulo}__${creador}`.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (_bookResolveCache.has(key)) return _bookResolveCache.get(key);

  const prom = (async () => {
    const firstAuthor = String(creador || '').split(',')[0].trim();
    const olUrl = `https://openlibrary.org/search.json?title=${encodeURIComponent(titulo)}&author=${encodeURIComponent(firstAuthor)}&fields=key,title,first_publish_year,cover_i&limit=5`;
    const ol = await getJson(olUrl);
    const docs = ol?.docs || [];
    const withCover = docs.find(d => d.cover_i) || docs[0];
    let poster = withCover?.cover_i ? `https://covers.openlibrary.org/b/id/${withCover.cover_i}-L.jpg` : '';
    let idRef = withCover?.key || '';

    if (!poster) {
      const gb = await getJson(`https://www.googleapis.com/books/v1/volumes?q=intitle:${encodeURIComponent(titulo)}+inauthor:${encodeURIComponent(firstAuthor)}&maxResults=3`);
      const vol = (gb?.items || []).find(v => v.volumeInfo?.imageLinks?.thumbnail) || gb?.items?.[0];
      if (vol?.volumeInfo?.imageLinks?.thumbnail) {
        poster = vol.volumeInfo.imageLinks.thumbnail.replace(/^http:/, 'https:').replace('&edge=curl', '');
      }
      if (!idRef && vol?.id) idRef = `gb_${vol.id}`;
    }

    return {
      idRef: idRef || `bk_${key.slice(0, 24)}`,
      tituloOriginal: titulo,
      tituloIngles: '',
      creador,
      anio: String(anio || withCover?.first_publish_year || ''),
      _date: String(anio || withCover?.first_publish_year || '9999'),
      sinopsis: 'Libro literario',
      poster
    };
  })();

  _bookResolveCache.set(key, prom);
  return prom;
}

async function fetchCuratedBooksCollection({ id, titulo, tipo, desc, books = [], preserveOrder = false }) {
  const resolved = await Promise.all(books.map(b => resolveBookEntry(b)));
  const ordered = preserveOrder ? resolved : [...resolved].sort(sortByYearAsc);
  const items = ordered.map(({ _date, ...rest }) => rest);
  if (!items.length) return null;
  const coverPoster = items.find(i => i.poster)?.poster || '';
  return { id, titulo, tipo, query: titulo, desc, coverPoster, items };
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

  function getJuegosTaskFns() {
  return [
    // Categoría 1: Desarrolladoras Destacadas (20)
    () => fetchRawgDeveloperCollection({ id: 'col_gm_fromsoftware', titulo: 'FromSoftware', query: 'FromSoftware', desc: "Demon's Souls, Dark Souls, Bloodborne, Sekiro & Elden Ring", devIds: [6763], minAdded: 30 }),
    () => fetchRawgDeveloperCollection({ id: 'col_gm_nintendo_epd', titulo: 'Nintendo EPD / EAD', query: 'Nintendo EPD', desc: 'Zelda, Mario, Splatoon, Animal Crossing & Pikmin', devIds: [16257], minAdded: 150, maxItems: 22 }),
    () => fetchRawgDeveloperCollection({ id: 'col_gm_naughty_dog', titulo: 'Naughty Dog', query: 'Naughty Dog', desc: 'Crash Bandicoot, Jak & Daxter, Uncharted & The Last of Us', devIds: [13071], minAdded: 20 }),
    () => fetchRawgDeveloperCollection({ id: 'col_gm_rockstar', titulo: 'Rockstar Games', query: 'Rockstar North', desc: 'Grand Theft Auto, Red Dead, Bully & Max Payne', devIds: [10, 3524, 9526], minAdded: 30 }),
    () => fetchRawgDeveloperCollection({ id: 'col_gm_cdpr', titulo: 'CD Projekt Red', query: 'CD PROJEKT RED', desc: 'The Witcher & Cyberpunk 2077', devIds: [9023], minAdded: 20 }),
    () => fetchRawgDeveloperCollection({ id: 'col_gm_larian', titulo: 'Larian Studios', query: 'Larian Studios', desc: "Divinity: Original Sin & Baldur's Gate 3", devIds: [4056], minAdded: 15 }),
    () => fetchRawgDeveloperCollection({ id: 'col_gm_valve', titulo: 'Valve', query: 'Valve', desc: 'Half-Life, Portal, Left 4 Dead, Counter-Strike & Dota', devIds: [1612], minAdded: 40 }),
    () => fetchRawgDeveloperCollection({ id: 'col_gm_bethesda', titulo: 'Bethesda Game Studios', query: 'Bethesda Game Studios', desc: 'The Elder Scrolls, Fallout 3/4/76 & Starfield', devIds: [4207], minAdded: 30 }),
    () => fetchRawgDeveloperCollection({ id: 'col_gm_santa_monica', titulo: 'Santa Monica Studio', query: 'Santa Monica Studio', desc: 'God of War', devIds: [14278, 18720], minAdded: 10 }),
    () => fetchRawgDeveloperCollection({ id: 'col_gm_insomniac', titulo: 'Insomniac Games', query: 'Insomniac Games', desc: "Spyro, Ratchet & Clank, Resistance & Marvel's Spider-Man", devIds: [5342], minAdded: 15 }),
    () => fetchRawgDeveloperCollection({ id: 'col_gm_capcom', titulo: 'Capcom', query: 'Capcom', desc: 'Resident Evil, Devil May Cry, Monster Hunter & Street Fighter', devIds: [3678], minAdded: 150, maxItems: 22 }),
    () => fetchRawgDeveloperCollection({ id: 'col_gm_square_enix', titulo: 'Square Enix', query: 'Square Enix', desc: 'Final Fantasy, Kingdom Hearts, NieR & Dragon Quest', devIds: [4132], minAdded: 120, maxItems: 22 }),
    () => fetchRawgDeveloperCollection({ id: 'col_gm_kojima', titulo: 'Kojima Productions', query: 'Kojima Productions', desc: 'Metal Gear Solid & Death Stranding', devIds: [9300], minAdded: 10 }),
    () => fetchRawgDeveloperCollection({ id: 'col_gm_bioware', titulo: 'BioWare', query: 'BioWare', desc: "Baldur's Gate, KotOR, Mass Effect & Dragon Age", devIds: [8933], minAdded: 30 }),
    () => fetchRawgDeveloperCollection({ id: 'col_gm_team_cherry', titulo: 'Team Cherry', query: 'Team Cherry', desc: 'Hollow Knight & Silksong', devIds: [3748], minAdded: 1 }),
    () => fetchRawgDeveloperCollection({ id: 'col_gm_supergiant', titulo: 'Supergiant Games', query: 'Supergiant Games', desc: 'Bastion, Transistor, Pyre & Hades', devIds: [3513], minAdded: 5 }),
    () => fetchRawgDeveloperCollection({ id: 'col_gm_remedy', titulo: 'Remedy Entertainment', query: 'Remedy Entertainment', desc: 'Max Payne, Alan Wake & Control', devIds: [6294], minAdded: 15 }),
    () => fetchRawgDeveloperCollection({ id: 'col_gm_obsidian', titulo: 'Obsidian Entertainment', query: 'Obsidian Entertainment', desc: 'Fallout: New Vegas, Pillars of Eternity & The Outer Worlds', devIds: [409], minAdded: 20 }),
    () => fetchRawgDeveloperCollection({ id: 'col_gm_mojang', titulo: 'Mojang Studios', query: 'Mojang', desc: 'Minecraft, Minecraft Dungeons & Legends', devIds: [313], minAdded: 1 }),
    () => fetchRawgDeveloperCollection({ id: 'col_gm_unknown_worlds', titulo: 'Unknown Worlds Entertainment', query: 'Unknown Worlds Entertainment', desc: 'Natural Selection & Subnautica', devIds: [3825], minAdded: 1 }),

    // Categoría 2: Sagas de Videojuegos (25)
    () => fetchCuratedRawgSagaCollection({
      id: 'col_gm_saga_zelda', titulo: 'The Legend of Zelda', query: 'The Legend of Zelda', desc: 'Aventuras principales de Hyrule',
      games: [
        { titulo: 'The Legend of Zelda', anio: 1986 },
        { titulo: 'Zelda II: The Adventure of Link', anio: 1987 },
        { titulo: 'The Legend of Zelda: A Link to the Past', anio: 1991 },
        { titulo: "The Legend of Zelda: Link's Awakening", anio: 1993 },
        { titulo: 'The Legend of Zelda: Ocarina of Time', anio: 1998 },
        { titulo: "The Legend of Zelda: Majora's Mask", anio: 2000 },
        { titulo: 'The Legend of Zelda: Oracle of Seasons', anio: 2001 },
        { titulo: 'The Legend of Zelda: Oracle of Ages', anio: 2001 },
        { titulo: 'The Legend of Zelda: The Wind Waker', anio: 2002 },
        { titulo: 'The Legend of Zelda: The Minish Cap', anio: 2004 },
        { titulo: 'The Legend of Zelda: Twilight Princess', anio: 2006 },
        { titulo: 'The Legend of Zelda: Phantom Hourglass', anio: 2007 },
        { titulo: 'The Legend of Zelda: Spirit Tracks', anio: 2009 },
        { titulo: 'The Legend of Zelda: Skyward Sword', anio: 2011 },
        { titulo: 'The Legend of Zelda: A Link Between Worlds', anio: 2013 },
        { titulo: 'Hyrule Warriors', anio: 2014 },
        { titulo: 'The Legend of Zelda: Breath of the Wild', anio: 2017 },
        { titulo: 'Hyrule Warriors: Age of Calamity', anio: 2020 },
        { titulo: 'The Legend of Zelda: Tears of the Kingdom', anio: 2023 },
        { titulo: 'The Legend of Zelda: Echoes of Wisdom', anio: 2024 }
      ]
    }),
    () => fetchCuratedRawgSagaCollection({
      id: 'col_gm_saga_mario', titulo: 'Super Mario', query: 'Super Mario', desc: 'Plataformas principales de Mario',
      games: [
        { titulo: 'Super Mario Bros.', anio: 1985 },
        { titulo: 'Super Mario Bros. 2', anio: 1988 },
        { titulo: 'Super Mario Bros. 3', anio: 1988 },
        { titulo: 'Super Mario World', anio: 1990 },
        { titulo: 'Super Mario 64', anio: 1996 },
        { titulo: 'Super Mario Sunshine', anio: 2002 },
        { titulo: 'New Super Mario Bros.', anio: 2006 },
        { titulo: 'Super Mario Galaxy', anio: 2007 },
        { titulo: 'New Super Mario Bros. Wii', anio: 2009 },
        { titulo: 'Super Mario Galaxy 2', anio: 2010 },
        { titulo: 'Super Mario 3D Land', anio: 2011 },
        { titulo: 'New Super Mario Bros. U', anio: 2012 },
        { titulo: 'Super Mario 3D World', anio: 2013 },
        { titulo: 'Super Mario Odyssey', anio: 2017 },
        { titulo: 'Super Mario Bros. Wonder', anio: 2023 }
      ]
    }),
    () => fetchCuratedRawgSagaCollection({
      id: 'col_gm_saga_dark_souls', titulo: 'Dark Souls', query: 'Dark Souls', desc: 'La trilogía Souls de FromSoftware',
      games: [
        { titulo: 'Dark Souls', anio: 2011, creador: 'FromSoftware' },
        { titulo: 'Dark Souls II', anio: 2014, creador: 'FromSoftware' },
        { titulo: 'Dark Souls III', anio: 2016, creador: 'FromSoftware' }
      ]
    }),
    () => fetchCuratedRawgSagaCollection({
      id: 'col_gm_saga_gta', titulo: 'Grand Theft Auto', query: 'Grand Theft Auto', desc: 'Entregas principales de GTA',
      games: [
        { titulo: 'Grand Theft Auto', anio: 1997 },
        { titulo: 'Grand Theft Auto 2', anio: 1999 },
        { titulo: 'Grand Theft Auto III', anio: 2001 },
        { titulo: 'Grand Theft Auto: Vice City', anio: 2002 },
        { titulo: 'Grand Theft Auto: San Andreas', anio: 2004 },
        { titulo: 'Grand Theft Auto: Liberty City Stories', anio: 2005 },
        { titulo: 'Grand Theft Auto: Vice City Stories', anio: 2006 },
        { titulo: 'Grand Theft Auto IV', anio: 2008 },
        { titulo: 'Grand Theft Auto: Chinatown Wars', anio: 2009 },
        { titulo: 'Grand Theft Auto V', anio: 2013 }
      ]
    }),
    () => fetchCuratedRawgSagaCollection({
      id: 'col_gm_saga_red_dead', titulo: 'Red Dead', query: 'Red Dead', desc: 'La frontera del Oeste por Rockstar',
      games: [
        { titulo: 'Red Dead Revolver', anio: 2004 },
        { titulo: 'Red Dead Redemption', anio: 2010 },
        { titulo: 'Red Dead Redemption: Undead Nightmare', anio: 2010 },
        { titulo: 'Red Dead Redemption 2', anio: 2018 }
      ]
    }),
    () => fetchCuratedRawgSagaCollection({
      id: 'col_gm_saga_witcher', titulo: 'The Witcher', query: 'The Witcher', desc: 'La saga de Geralt de Rivia',
      games: [
        { titulo: 'The Witcher', anio: 2007, creador: 'CD Projekt Red' },
        { titulo: 'The Witcher 2: Assassins of Kings', anio: 2011, creador: 'CD Projekt Red' },
        { titulo: 'The Witcher 3: Wild Hunt', anio: 2015, creador: 'CD Projekt Red' },
        { titulo: 'Gwent: The Witcher Card Game', anio: 2018, creador: 'CD Projekt Red' },
        { titulo: 'Thronebreaker: The Witcher Tales', anio: 2018, creador: 'CD Projekt Red' }
      ]
    }),
    () => fetchCuratedRawgSagaCollection({
      id: 'col_gm_saga_tlou', titulo: 'The Last of Us', query: 'The Last of Us', desc: 'Supervivencia narrativa por Naughty Dog',
      games: [
        { titulo: 'The Last of Us', anio: 2013, creador: 'Naughty Dog' },
        { titulo: 'The Last of Us Part II', anio: 2020, creador: 'Naughty Dog' }
      ]
    }),
    () => fetchCuratedRawgSagaCollection({
      id: 'col_gm_saga_gow', titulo: 'God of War', query: 'God of War', desc: 'Mitología griega y nórdica de Kratos',
      games: [
        { titulo: 'God of War', anio: 2005, creador: 'Santa Monica Studio' },
        { titulo: 'God of War II', anio: 2007, creador: 'Santa Monica Studio' },
        { titulo: 'God of War: Chains of Olympus', anio: 2008 },
        { titulo: 'God of War III', anio: 2010, creador: 'Santa Monica Studio' },
        { titulo: 'God of War: Ghost of Sparta', anio: 2010 },
        { titulo: 'God of War: Ascension', anio: 2013, creador: 'Santa Monica Studio' },
        { titulo: 'God of War', anio: 2018, creador: 'Santa Monica Studio' },
        { titulo: 'God of War Ragnarök', anio: 2022, creador: 'Santa Monica Studio' }
      ]
    }),
    () => fetchCuratedRawgSagaCollection({
      id: 'col_gm_saga_re', titulo: 'Resident Evil', query: 'Resident Evil', desc: 'Survival horror clásico y moderno',
      games: [
        { titulo: 'Resident Evil', anio: 1996, creador: 'Capcom' },
        { titulo: 'Resident Evil 2', anio: 1998, creador: 'Capcom' },
        { titulo: 'Resident Evil 3: Nemesis', anio: 1999, creador: 'Capcom' },
        { titulo: 'Resident Evil Code: Veronica', anio: 2000, creador: 'Capcom' },
        { titulo: 'Resident Evil 0', anio: 2002, creador: 'Capcom' },
        { titulo: 'Resident Evil 4', anio: 2005, creador: 'Capcom' },
        { titulo: 'Resident Evil 5', anio: 2009, creador: 'Capcom' },
        { titulo: 'Resident Evil: Revelations', anio: 2012, creador: 'Capcom' },
        { titulo: 'Resident Evil 6', anio: 2012, creador: 'Capcom' },
        { titulo: 'Resident Evil: Revelations 2', anio: 2015, creador: 'Capcom' },
        { titulo: 'Resident Evil 7: Biohazard', anio: 2017, creador: 'Capcom' },
        { titulo: 'Resident Evil Village', anio: 2021, creador: 'Capcom' }
      ]
    }),
    () => fetchCuratedRawgSagaCollection({
      id: 'col_gm_saga_ff', titulo: 'Final Fantasy', query: 'Final Fantasy', desc: 'Entregas principales de Final Fantasy',
      games: [
        { titulo: 'Final Fantasy', anio: 1987 },
        { titulo: 'Final Fantasy II', anio: 1988 },
        { titulo: 'Final Fantasy III', anio: 1990 },
        { titulo: 'Final Fantasy IV', anio: 1991 },
        { titulo: 'Final Fantasy V', anio: 1992 },
        { titulo: 'Final Fantasy VI', anio: 1994 },
        { titulo: 'Final Fantasy VII', anio: 1997 },
        { titulo: 'Final Fantasy VIII', anio: 1999 },
        { titulo: 'Final Fantasy IX', anio: 2000 },
        { titulo: 'Final Fantasy X', anio: 2001 },
        { titulo: 'Final Fantasy XII', anio: 2006 },
        { titulo: 'Final Fantasy XIII', anio: 2009 },
        { titulo: 'Final Fantasy XIV Online', anio: 2010 },
        { titulo: 'Final Fantasy XV', anio: 2016 },
        { titulo: 'Final Fantasy VII Remake', anio: 2020 },
        { titulo: 'Final Fantasy XVI', anio: 2023 },
        { titulo: 'Final Fantasy VII Rebirth', anio: 2024 }
      ]
    }),
    () => fetchCuratedRawgSagaCollection({
      id: 'col_gm_saga_tes', titulo: 'The Elder Scrolls', query: 'The Elder Scrolls', desc: 'RPG de mundo abierto en Tamriel',
      games: [
        { titulo: 'The Elder Scrolls: Arena', anio: 1994 },
        { titulo: 'The Elder Scrolls II: Daggerfall', anio: 1996 },
        { titulo: 'The Elder Scrolls III: Morrowind', anio: 2002 },
        { titulo: 'The Elder Scrolls IV: Oblivion', anio: 2006 },
        { titulo: 'The Elder Scrolls V: Skyrim', anio: 2011 },
        { titulo: 'The Elder Scrolls Online', anio: 2014 }
      ]
    }),
    () => fetchCuratedRawgSagaCollection({
      id: 'col_gm_saga_fallout', titulo: 'Fallout', query: 'Fallout', desc: 'Rol postapocalíptico en el Yermo',
      games: [
        { titulo: 'Fallout', anio: 1997 },
        { titulo: 'Fallout 2', anio: 1998 },
        { titulo: 'Fallout Tactics: Brotherhood of Steel', anio: 2001 },
        { titulo: 'Fallout 3', anio: 2008 },
        { titulo: 'Fallout: New Vegas', anio: 2010 },
        { titulo: 'Fallout 4', anio: 2015 },
        { titulo: 'Fallout 76', anio: 2018 }
      ]
    }),
    () => fetchCuratedRawgSagaCollection({
      id: 'col_gm_saga_mgs', titulo: 'Metal Gear', query: 'Metal Gear', desc: 'Sigilo táctico de Hideo Kojima',
      games: [
        { titulo: 'Metal Gear', anio: 1987 },
        { titulo: 'Metal Gear 2: Solid Snake', anio: 1990 },
        { titulo: 'Metal Gear Solid', anio: 1998 },
        { titulo: 'Metal Gear Solid 2: Sons of Liberty', anio: 2001 },
        { titulo: 'Metal Gear Solid 3: Snake Eater', anio: 2004 },
        { titulo: 'Metal Gear Solid: Portable Ops', anio: 2006 },
        { titulo: 'Metal Gear Solid 4: Guns of the Patriots', anio: 2008 },
        { titulo: 'Metal Gear Solid: Peace Walker', anio: 2010 },
        { titulo: 'Metal Gear Rising: Revengeance', anio: 2013 },
        { titulo: 'Metal Gear Solid V: Ground Zeroes', anio: 2014 },
        { titulo: 'Metal Gear Solid V: The Phantom Pain', anio: 2015 }
      ]
    }),
    () => fetchCuratedRawgSagaCollection({
      id: 'col_gm_saga_hk', titulo: 'Hollow Knight', query: 'Hollow Knight', desc: 'Hallownest y Pharloom por Team Cherry',
      games: [
        { titulo: 'Hollow Knight', anio: 2017, creador: 'Team Cherry' },
        { titulo: 'Hollow Knight: Silksong', anio: 2025, creador: 'Team Cherry' }
      ]
    }),
    () => fetchCuratedRawgSagaCollection({
      id: 'col_gm_saga_bg', titulo: "Baldur's Gate", query: "Baldur's Gate", desc: 'Rol clásico y moderno en los Reinos Olvidados',
      games: [
        { titulo: "Baldur's Gate", anio: 1998 },
        { titulo: "Baldur's Gate II: Shadows of Amn", anio: 2000 },
        { titulo: "Baldur's Gate: Dark Alliance", anio: 2001 },
        { titulo: "Baldur's Gate: Dark Alliance II", anio: 2004 },
        { titulo: "Baldur's Gate 3", anio: 2023 }
      ]
    }),
    () => fetchCuratedRawgSagaCollection({
      id: 'col_gm_saga_ac', titulo: "Assassin's Creed", query: "Assassin's Creed", desc: 'La Hermandad de los Asesinos a través de la historia',
      games: [
        { titulo: "Assassin's Creed", anio: 2007 },
        { titulo: "Assassin's Creed II", anio: 2009 },
        { titulo: "Assassin's Creed: Brotherhood", anio: 2010 },
        { titulo: "Assassin's Creed: Revelations", anio: 2011 },
        { titulo: "Assassin's Creed III", anio: 2012 },
        { titulo: "Assassin's Creed IV: Black Flag", anio: 2013 },
        { titulo: "Assassin's Creed Rogue", anio: 2014 },
        { titulo: "Assassin's Creed Unity", anio: 2014 },
        { titulo: "Assassin's Creed Syndicate", anio: 2015 },
        { titulo: "Assassin's Creed Origins", anio: 2017 },
        { titulo: "Assassin's Creed Odyssey", anio: 2018 },
        { titulo: "Assassin's Creed Valhalla", anio: 2020 },
        { titulo: "Assassin's Creed Mirage", anio: 2023 },
        { titulo: "Assassin's Creed Shadows", anio: 2025 }
      ]
    }),
    () => fetchCuratedRawgSagaCollection({
      id: 'col_gm_saga_pokemon', titulo: 'Pokémon', query: 'Pokémon', desc: 'Entregas principales por generación',
      games: [
        { titulo: 'Pokémon Red', anio: 1996 },
        { titulo: 'Pokémon Yellow', anio: 1998 },
        { titulo: 'Pokémon Gold', anio: 1999 },
        { titulo: 'Pokémon Ruby', anio: 2002 },
        { titulo: 'Pokémon FireRed', anio: 2004 },
        { titulo: 'Pokémon Diamond', anio: 2006 },
        { titulo: 'Pokémon HeartGold', anio: 2009 },
        { titulo: 'Pokémon Black', anio: 2010 },
        { titulo: 'Pokémon X', anio: 2013 },
        { titulo: 'Pokémon Sun', anio: 2016 },
        { titulo: 'Pokémon Sword', anio: 2019 },
        { titulo: 'Pokémon Legends: Arceus', anio: 2022 },
        { titulo: 'Pokémon Scarlet', anio: 2022 }
      ]
    }),
    () => fetchCuratedRawgSagaCollection({
      id: 'col_gm_saga_halo', titulo: 'Halo', query: 'Halo', desc: 'La saga del Jefe Maestro',
      games: [
        { titulo: 'Halo: Combat Evolved', anio: 2001 },
        { titulo: 'Halo 2', anio: 2004 },
        { titulo: 'Halo 3', anio: 2007 },
        { titulo: 'Halo Wars', anio: 2009 },
        { titulo: 'Halo 3: ODST', anio: 2009 },
        { titulo: 'Halo: Reach', anio: 2010 },
        { titulo: 'Halo 4', anio: 2012 },
        { titulo: 'Halo 5: Guardians', anio: 2015 },
        { titulo: 'Halo Wars 2', anio: 2017 },
        { titulo: 'Halo Infinite', anio: 2021 }
      ]
    }),
    () => fetchCuratedRawgSagaCollection({
      id: 'col_gm_saga_me', titulo: 'Mass Effect', query: 'Mass Effect', desc: 'Ópera espacial RPG por BioWare',
      games: [
        { titulo: 'Mass Effect', anio: 2007, creador: 'BioWare' },
        { titulo: 'Mass Effect 2', anio: 2010, creador: 'BioWare' },
        { titulo: 'Mass Effect 3', anio: 2012, creador: 'BioWare' },
        { titulo: 'Mass Effect: Andromeda', anio: 2017, creador: 'BioWare' }
      ]
    }),
    () => fetchCuratedRawgSagaCollection({
      id: 'col_gm_saga_uncharted', titulo: 'Uncharted', query: 'Uncharted', desc: 'Aventuras de Nathan Drake y Chloe Frazer',
      games: [
        { titulo: "Uncharted: Drake's Fortune", anio: 2007, creador: 'Naughty Dog' },
        { titulo: 'Uncharted 2: Among Thieves', anio: 2009, creador: 'Naughty Dog' },
        { titulo: "Uncharted 3: Drake's Deception", anio: 2011, creador: 'Naughty Dog' },
        { titulo: 'Uncharted: Golden Abyss', anio: 2011 },
        { titulo: "Uncharted 4: A Thief's End", anio: 2016, creador: 'Naughty Dog' },
        { titulo: 'Uncharted: The Lost Legacy', anio: 2017, creador: 'Naughty Dog' }
      ]
    }),
    () => fetchCuratedRawgSagaCollection({
      id: 'col_gm_saga_spiderman', titulo: "Marvel's Spider-Man", query: "Marvel's Spider-Man", desc: 'El universo arácnido de Insomniac Games',
      games: [
        { titulo: "Marvel's Spider-Man", anio: 2018, creador: 'Insomniac Games' },
        { titulo: "Marvel's Spider-Man: Miles Morales", anio: 2020, creador: 'Insomniac Games' },
        { titulo: "Marvel's Spider-Man 2", anio: 2023, creador: 'Insomniac Games' }
      ]
    }),
    () => fetchCuratedRawgSagaCollection({
      id: 'col_gm_saga_hl_portal', titulo: 'Half-Life & Portal', query: 'Half-Life & Portal', desc: 'Black Mesa y Aperture Science por Valve',
      games: [
        { titulo: 'Half-Life', anio: 1998, creador: 'Valve' },
        { titulo: 'Half-Life 2', anio: 2004, creador: 'Valve' },
        { titulo: 'Half-Life 2: Episode One', anio: 2006, creador: 'Valve' },
        { titulo: 'Portal', anio: 2007, creador: 'Valve' },
        { titulo: 'Half-Life 2: Episode Two', anio: 2007, creador: 'Valve' },
        { titulo: 'Portal 2', anio: 2011, creador: 'Valve' },
        { titulo: 'Half-Life: Alyx', anio: 2020, creador: 'Valve' }
      ]
    }),
    () => fetchCuratedRawgSagaCollection({
      id: 'col_gm_saga_bioshock', titulo: 'BioShock', query: 'BioShock', desc: 'Rapture y Columbia',
      games: [
        { titulo: 'BioShock', anio: 2007 },
        { titulo: 'BioShock 2', anio: 2010 },
        { titulo: 'BioShock Infinite', anio: 2013 }
      ]
    }),
    () => fetchCuratedRawgSagaCollection({
      id: 'col_gm_saga_persona', titulo: 'Persona', query: 'Persona', desc: 'Entregas principales de Persona',
      games: [
        { titulo: 'Revelations: Persona', anio: 1996 },
        { titulo: 'Persona 2: Innocent Sin', anio: 1999 },
        { titulo: 'Persona 2: Eternal Punishment', anio: 2000 },
        { titulo: 'Persona 3', anio: 2006 },
        { titulo: 'Persona 4', anio: 2008 },
        { titulo: 'Persona 5', anio: 2016 },
        { titulo: 'Persona 5 Strikers', anio: 2020 },
        { titulo: 'Persona 3 Reload', anio: 2024 }
      ]
    }),
    () => fetchCuratedRawgSagaCollection({
      id: 'col_gm_saga_sh', titulo: 'Silent Hill', query: 'Silent Hill', desc: 'Terror psicológico en la niebla',
      games: [
        { titulo: 'Silent Hill', anio: 1999 },
        { titulo: 'Silent Hill 2', anio: 2001 },
        { titulo: 'Silent Hill 3', anio: 2003 },
        { titulo: 'Silent Hill 4: The Room', anio: 2004 },
        { titulo: 'Silent Hill: Origins', anio: 2007 },
        { titulo: 'Silent Hill: Homecoming', anio: 2008 },
        { titulo: 'Silent Hill: Shattered Memories', anio: 2009 },
        { titulo: 'Silent Hill: Downpour', anio: 2012 },
        { titulo: 'Silent Hill 2 Remake', anio: 2024 }
      ]
    })
  ];
}

async function main() {
  console.log('Iniciando Bot Curador de Colecciones...');
  if (process.argv.includes("--only=juegos")) {
    const fns = getJuegosTaskFns();
    const out = [];
    for (let i = 0; i < fns.length; i += 3) {
      const batch = fns.slice(i, i + 3).map(fn => fn().catch(err => { console.error("Error en tarea Juegos:", err?.message || err); return null; }));
      out.push(...(await Promise.all(batch)));
      console.log(`Progreso Juegos: ${Math.min(i + 3, fns.length)}/${fns.length}`);
    }
    const existing = JSON.parse(await fs.readFile(OUT_FILE, "utf8"));
    existing.updatedAt = new Date().toISOString();
    existing.categorias.Juegos = out.filter(Boolean);
    await fs.writeFile(OUT_FILE, JSON.stringify(existing, null, 2) + '\n', "utf8");
    console.log("Colecciones guardadas (solo Juegos):", Object.fromEntries(Object.entries(existing.categorias).map(([k, v]) => [k, v.length])));
    return;
  }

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

  const juegosTaskFns = getJuegosTaskFns();

  const librosTasks = [
    // Categoría 1: Autores Destacados (22)
    fetchCuratedBooksCollection({
      id: 'col_bk_brandon_sanderson', titulo: 'Brandon Sanderson', tipo: 'Creador', desc: 'Novelas principales en orden cronológico',
      books: [
        { titulo: 'Elantris', creador: 'Brandon Sanderson', anio: 2005 },
        { titulo: 'Mistborn: The Final Empire', creador: 'Brandon Sanderson', anio: 2006 },
        { titulo: 'The Well of Ascension', creador: 'Brandon Sanderson', anio: 2007 },
        { titulo: 'The Hero of Ages', creador: 'Brandon Sanderson', anio: 2008 },
        { titulo: 'Warbreaker', creador: 'Brandon Sanderson', anio: 2009 },
        { titulo: 'The Way of Kings', creador: 'Brandon Sanderson', anio: 2010 },
        { titulo: 'The Alloy of Law', creador: 'Brandon Sanderson', anio: 2011 },
        { titulo: 'Words of Radiance', creador: 'Brandon Sanderson', anio: 2014 },
        { titulo: 'Shadows of Self', creador: 'Brandon Sanderson', anio: 2015 },
        { titulo: 'The Bands of Mourning', creador: 'Brandon Sanderson', anio: 2016 },
        { titulo: 'Oathbringer', creador: 'Brandon Sanderson', anio: 2017 },
        { titulo: 'Skyward', creador: 'Brandon Sanderson', anio: 2018 },
        { titulo: 'Rhythm of War', creador: 'Brandon Sanderson', anio: 2020 },
        { titulo: 'The Lost Metal', creador: 'Brandon Sanderson', anio: 2022 },
        { titulo: 'Tress of the Emerald Sea', creador: 'Brandon Sanderson', anio: 2023 },
        { titulo: 'Yumi and the Nightmare Painter', creador: 'Brandon Sanderson', anio: 2023 },
        { titulo: 'The Sunlit Man', creador: 'Brandon Sanderson', anio: 2023 },
        { titulo: 'Wind and Truth', creador: 'Brandon Sanderson', anio: 2024 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_stephen_king', titulo: 'Stephen King', tipo: 'Creador', desc: 'Novelas esenciales en orden de publicación',
      books: [
        { titulo: 'Carrie', creador: 'Stephen King', anio: 1974 },
        { titulo: "'Salem's Lot", creador: 'Stephen King', anio: 1975 },
        { titulo: 'The Shining', creador: 'Stephen King', anio: 1977 },
        { titulo: 'The Stand', creador: 'Stephen King', anio: 1978 },
        { titulo: 'The Dead Zone', creador: 'Stephen King', anio: 1979 },
        { titulo: 'Pet Sematary', creador: 'Stephen King', anio: 1983 },
        { titulo: 'It', creador: 'Stephen King', anio: 1986 },
        { titulo: 'Misery', creador: 'Stephen King', anio: 1987 },
        { titulo: 'The Green Mile', creador: 'Stephen King', anio: 1996 },
        { titulo: '11/22/63', creador: 'Stephen King', anio: 2011 },
        { titulo: 'Doctor Sleep', creador: 'Stephen King', anio: 2013 },
        { titulo: 'The Institute', creador: 'Stephen King', anio: 2019 },
        { titulo: 'Fairy Tale', creador: 'Stephen King', anio: 2022 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_jrr_tolkien', titulo: 'J.R.R. Tolkien', tipo: 'Creador', desc: 'Obras principales en orden',
      books: [
        { titulo: 'The Hobbit', creador: 'J.R.R. Tolkien', anio: 1937 },
        { titulo: 'The Fellowship of the Ring', creador: 'J.R.R. Tolkien', anio: 1954 },
        { titulo: 'The Two Towers', creador: 'J.R.R. Tolkien', anio: 1954 },
        { titulo: 'The Return of the King', creador: 'J.R.R. Tolkien', anio: 1955 },
        { titulo: 'The Silmarillion', creador: 'J.R.R. Tolkien', anio: 1977 },
        { titulo: 'Unfinished Tales', creador: 'J.R.R. Tolkien', anio: 1980 },
        { titulo: 'The Children of Húrin', creador: 'J.R.R. Tolkien', anio: 2007 },
        { titulo: 'Beren and Lúthien', creador: 'J.R.R. Tolkien', anio: 2017 },
        { titulo: 'The Fall of Gondolin', creador: 'J.R.R. Tolkien', anio: 2018 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_george_rr_martin', titulo: 'George R.R. Martin', tipo: 'Creador', desc: 'Novelas principales en orden',
      books: [
        { titulo: 'Dying of the Light', creador: 'George R.R. Martin', anio: 1977 },
        { titulo: 'Fevre Dream', creador: 'George R.R. Martin', anio: 1982 },
        { titulo: 'A Game of Thrones', creador: 'George R.R. Martin', anio: 1996 },
        { titulo: 'A Clash of Kings', creador: 'George R.R. Martin', anio: 1998 },
        { titulo: 'A Storm of Swords', creador: 'George R.R. Martin', anio: 2000 },
        { titulo: 'A Feast for Crows', creador: 'George R.R. Martin', anio: 2005 },
        { titulo: 'A Dance with Dragons', creador: 'George R.R. Martin', anio: 2011 },
        { titulo: 'A Knight of the Seven Kingdoms', creador: 'George R.R. Martin', anio: 2015 },
        { titulo: 'Fire & Blood', creador: 'George R.R. Martin', anio: 2018 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_agatha_christie', titulo: 'Agatha Christie', tipo: 'Creador', desc: 'Novelas de misterio imprescindibles',
      books: [
        { titulo: 'The Mysterious Affair at Styles', creador: 'Agatha Christie', anio: 1920 },
        { titulo: 'The Murder of Roger Ackroyd', creador: 'Agatha Christie', anio: 1926 },
        { titulo: 'The Murder at the Vicarage', creador: 'Agatha Christie', anio: 1930 },
        { titulo: 'Murder on the Orient Express', creador: 'Agatha Christie', anio: 1934 },
        { titulo: 'The A.B.C. Murders', creador: 'Agatha Christie', anio: 1936 },
        { titulo: 'Death on the Nile', creador: 'Agatha Christie', anio: 1937 },
        { titulo: 'And Then There Were None', creador: 'Agatha Christie', anio: 1939 },
        { titulo: 'Evil Under the Sun', creador: 'Agatha Christie', anio: 1941 },
        { titulo: 'Five Little Pigs', creador: 'Agatha Christie', anio: 1942 },
        { titulo: 'Crooked House', creador: 'Agatha Christie', anio: 1949 },
        { titulo: 'A Murder Is Announced', creador: 'Agatha Christie', anio: 1950 },
        { titulo: 'Endless Night', creador: 'Agatha Christie', anio: 1967 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_gabriel_garcia_marquez', titulo: 'Gabriel García Márquez', tipo: 'Creador', desc: 'Novelas y relatos principales en orden',
      books: [
        { titulo: 'La hojarasca', creador: 'Gabriel García Márquez', anio: 1955 },
        { titulo: 'El coronel no tiene quien le escriba', creador: 'Gabriel García Márquez', anio: 1961 },
        { titulo: 'La mala hora', creador: 'Gabriel García Márquez', anio: 1962 },
        { titulo: 'Cien años de soledad', creador: 'Gabriel García Márquez', anio: 1967 },
        { titulo: 'El otoño del patriarca', creador: 'Gabriel García Márquez', anio: 1975 },
        { titulo: 'Crónica de una muerte anunciada', creador: 'Gabriel García Márquez', anio: 1981 },
        { titulo: 'El amor en los tiempos del cólera', creador: 'Gabriel García Márquez', anio: 1985 },
        { titulo: 'El general en su laberinto', creador: 'Gabriel García Márquez', anio: 1989 },
        { titulo: 'Doce cuentos peregrinos', creador: 'Gabriel García Márquez', anio: 1992 },
        { titulo: 'Del amor y otros demonios', creador: 'Gabriel García Márquez', anio: 1994 },
        { titulo: 'Memoria de mis putas tristes', creador: 'Gabriel García Márquez', anio: 2004 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_isabel_allende', titulo: 'Isabel Allende', tipo: 'Creador', desc: 'Novelas principales en orden',
      books: [
        { titulo: 'La casa de los espíritus', creador: 'Isabel Allende', anio: 1982 },
        { titulo: 'De amor y de sombra', creador: 'Isabel Allende', anio: 1984 },
        { titulo: 'Eva Luna', creador: 'Isabel Allende', anio: 1987 },
        { titulo: 'El plan infinito', creador: 'Isabel Allende', anio: 1991 },
        { titulo: 'Paula', creador: 'Isabel Allende', anio: 1994 },
        { titulo: 'Hija de la fortuna', creador: 'Isabel Allende', anio: 1999 },
        { titulo: 'Retrato en sepia', creador: 'Isabel Allende', anio: 2000 },
        { titulo: 'La ciudad de las bestias', creador: 'Isabel Allende', anio: 2002 },
        { titulo: 'Inés del alma mía', creador: 'Isabel Allende', anio: 2006 },
        { titulo: 'El amante japonés', creador: 'Isabel Allende', anio: 2015 },
        { titulo: 'Largo pétalo de mar', creador: 'Isabel Allende', anio: 2019 },
        { titulo: 'Violeta', creador: 'Isabel Allende', anio: 2022 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_haruki_murakami', titulo: 'Haruki Murakami', tipo: 'Creador', desc: 'Novelas principales en orden cronológico',
      books: [
        { titulo: 'Hear the Wind Sing', creador: 'Haruki Murakami', anio: 1979 },
        { titulo: 'A Wild Sheep Chase', creador: 'Haruki Murakami', anio: 1982 },
        { titulo: 'Hard-Boiled Wonderland and the End of the World', creador: 'Haruki Murakami', anio: 1985 },
        { titulo: 'Norwegian Wood', creador: 'Haruki Murakami', anio: 1987 },
        { titulo: 'Dance Dance Dance', creador: 'Haruki Murakami', anio: 1988 },
        { titulo: 'South of the Border, West of the Sun', creador: 'Haruki Murakami', anio: 1992 },
        { titulo: 'The Wind-Up Bird Chronicle', creador: 'Haruki Murakami', anio: 1994 },
        { titulo: 'Sputnik Sweetheart', creador: 'Haruki Murakami', anio: 1999 },
        { titulo: 'Kafka on the Shore', creador: 'Haruki Murakami', anio: 2002 },
        { titulo: 'After Dark', creador: 'Haruki Murakami', anio: 2004 },
        { titulo: '1Q84', creador: 'Haruki Murakami', anio: 2009 },
        { titulo: 'Colorless Tsukuru Tazaki and His Years of Pilgrimage', creador: 'Haruki Murakami', anio: 2013 },
        { titulo: 'Killing Commendatore', creador: 'Haruki Murakami', anio: 2017 },
        { titulo: 'The City and Its Uncertain Walls', creador: 'Haruki Murakami', anio: 2023 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_jk_rowling', titulo: 'J.K. Rowling', tipo: 'Creador', desc: 'Obras principales en orden cronológico',
      books: [
        { titulo: "Harry Potter and the Philosopher's Stone", creador: 'J.K. Rowling', anio: 1997 },
        { titulo: 'Harry Potter and the Chamber of Secrets', creador: 'J.K. Rowling', anio: 1998 },
        { titulo: 'Harry Potter and the Prisoner of Azkaban', creador: 'J.K. Rowling', anio: 1999 },
        { titulo: 'Harry Potter and the Goblet of Fire', creador: 'J.K. Rowling', anio: 2000 },
        { titulo: 'Harry Potter and the Order of the Phoenix', creador: 'J.K. Rowling', anio: 2003 },
        { titulo: 'Harry Potter and the Half-Blood Prince', creador: 'J.K. Rowling', anio: 2005 },
        { titulo: 'Harry Potter and the Deathly Hallows', creador: 'J.K. Rowling', anio: 2007 },
        { titulo: 'The Casual Vacancy', creador: 'J.K. Rowling', anio: 2012 },
        { titulo: "The Cuckoo's Calling", creador: 'J.K. Rowling', anio: 2013 },
        { titulo: 'The Silkworm', creador: 'J.K. Rowling', anio: 2014 },
        { titulo: 'Career of Evil', creador: 'J.K. Rowling', anio: 2015 },
        { titulo: 'Lethal White', creador: 'J.K. Rowling', anio: 2018 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_neil_gaiman', titulo: 'Neil Gaiman', tipo: 'Creador', desc: 'Novelas y relatos principales en orden',
      books: [
        { titulo: 'Good Omens', creador: 'Neil Gaiman, Terry Pratchett', anio: 1990 },
        { titulo: 'Neverwhere', creador: 'Neil Gaiman', anio: 1996 },
        { titulo: 'Stardust', creador: 'Neil Gaiman', anio: 1999 },
        { titulo: 'American Gods', creador: 'Neil Gaiman', anio: 2001 },
        { titulo: 'Coraline', creador: 'Neil Gaiman', anio: 2002 },
        { titulo: 'Anansi Boys', creador: 'Neil Gaiman', anio: 2005 },
        { titulo: 'Fragile Things', creador: 'Neil Gaiman', anio: 2006 },
        { titulo: 'The Graveyard Book', creador: 'Neil Gaiman', anio: 2008 },
        { titulo: 'The Ocean at the End of the Lane', creador: 'Neil Gaiman', anio: 2013 },
        { titulo: 'Norse Mythology', creador: 'Neil Gaiman', anio: 2017 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_isaac_asimov', titulo: 'Isaac Asimov', tipo: 'Creador', desc: 'Ciencia ficción y relatos esenciales',
      books: [
        { titulo: 'Pebble in the Sky', creador: 'Isaac Asimov', anio: 1950 },
        { titulo: 'I, Robot', creador: 'Isaac Asimov', anio: 1950 },
        { titulo: 'Foundation', creador: 'Isaac Asimov', anio: 1951 },
        { titulo: 'Foundation and Empire', creador: 'Isaac Asimov', anio: 1952 },
        { titulo: 'Second Foundation', creador: 'Isaac Asimov', anio: 1953 },
        { titulo: 'The Caves of Steel', creador: 'Isaac Asimov', anio: 1954 },
        { titulo: 'The End of Eternity', creador: 'Isaac Asimov', anio: 1955 },
        { titulo: 'The Naked Sun', creador: 'Isaac Asimov', anio: 1957 },
        { titulo: 'The Gods Themselves', creador: 'Isaac Asimov', anio: 1972 },
        { titulo: "Foundation's Edge", creador: 'Isaac Asimov', anio: 1982 },
        { titulo: 'The Robots of Dawn', creador: 'Isaac Asimov', anio: 1983 },
        { titulo: 'Prelude to Foundation', creador: 'Isaac Asimov', anio: 1988 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_george_orwell', titulo: 'George Orwell', tipo: 'Creador', desc: 'Obras principales en orden cronológico',
      books: [
        { titulo: 'Down and Out in Paris and London', creador: 'George Orwell', anio: 1933 },
        { titulo: 'Burmese Days', creador: 'George Orwell', anio: 1934 },
        { titulo: "A Clergyman's Daughter", creador: 'George Orwell', anio: 1935 },
        { titulo: 'Keep the Aspidistra Flying', creador: 'George Orwell', anio: 1936 },
        { titulo: 'The Road to Wigan Pier', creador: 'George Orwell', anio: 1937 },
        { titulo: 'Homage to Catalonia', creador: 'George Orwell', anio: 1938 },
        { titulo: 'Coming Up for Air', creador: 'George Orwell', anio: 1939 },
        { titulo: 'Animal Farm', creador: 'George Orwell', anio: 1945 },
        { titulo: 'Nineteen Eighty-Four', creador: 'George Orwell', anio: 1949 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_dostoyevski', titulo: 'Fiódor Dostoyevski', tipo: 'Creador', desc: 'Novelas principales en orden cronológico',
      books: [
        { titulo: 'Poor Folk', creador: 'Fiódor Dostoyevski', anio: 1846 },
        { titulo: 'The Double', creador: 'Fiódor Dostoyevski', anio: 1846 },
        { titulo: 'White Nights', creador: 'Fiódor Dostoyevski', anio: 1848 },
        { titulo: 'The House of the Dead', creador: 'Fiódor Dostoyevski', anio: 1862 },
        { titulo: 'Notes from Underground', creador: 'Fiódor Dostoyevski', anio: 1864 },
        { titulo: 'Crime and Punishment', creador: 'Fiódor Dostoyevski', anio: 1866 },
        { titulo: 'The Gambler', creador: 'Fiódor Dostoyevski', anio: 1867 },
        { titulo: 'The Idiot', creador: 'Fiódor Dostoyevski', anio: 1869 },
        { titulo: 'Demons', creador: 'Fiódor Dostoyevski', anio: 1872 },
        { titulo: 'The Brothers Karamazov', creador: 'Fiódor Dostoyevski', anio: 1880 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_jane_austen', titulo: 'Jane Austen', tipo: 'Creador', desc: 'Novelas completas en orden de publicación',
      books: [
        { titulo: 'Sense and Sensibility', creador: 'Jane Austen', anio: 1811 },
        { titulo: 'Pride and Prejudice', creador: 'Jane Austen', anio: 1813 },
        { titulo: 'Mansfield Park', creador: 'Jane Austen', anio: 1814 },
        { titulo: 'Emma', creador: 'Jane Austen', anio: 1815 },
        { titulo: 'Northanger Abbey', creador: 'Jane Austen', anio: 1817 },
        { titulo: 'Persuasion', creador: 'Jane Austen', anio: 1817 },
        { titulo: 'Lady Susan', creador: 'Jane Austen', anio: 1871 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_ursula_leguin', titulo: 'Ursula K. Le Guin', tipo: 'Creador', desc: 'Novelas principales en orden cronológico',
      books: [
        { titulo: "Rocannon's World", creador: 'Ursula K. Le Guin', anio: 1966 },
        { titulo: 'A Wizard of Earthsea', creador: 'Ursula K. Le Guin', anio: 1968 },
        { titulo: 'The Left Hand of Darkness', creador: 'Ursula K. Le Guin', anio: 1969 },
        { titulo: 'The Tombs of Atuan', creador: 'Ursula K. Le Guin', anio: 1970 },
        { titulo: 'The Lathe of Heaven', creador: 'Ursula K. Le Guin', anio: 1971 },
        { titulo: 'The Farthest Shore', creador: 'Ursula K. Le Guin', anio: 1972 },
        { titulo: 'The Dispossessed', creador: 'Ursula K. Le Guin', anio: 1974 },
        { titulo: 'Tehanu', creador: 'Ursula K. Le Guin', anio: 1990 },
        { titulo: 'The Telling', creador: 'Ursula K. Le Guin', anio: 2000 },
        { titulo: 'Lavinia', creador: 'Ursula K. Le Guin', anio: 2008 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_margaret_atwood', titulo: 'Margaret Atwood', tipo: 'Creador', desc: 'Novelas principales en orden cronológico',
      books: [
        { titulo: 'The Edible Woman', creador: 'Margaret Atwood', anio: 1969 },
        { titulo: 'Surfacing', creador: 'Margaret Atwood', anio: 1972 },
        { titulo: 'The Handmaid\'s Tale', creador: 'Margaret Atwood', anio: 1985 },
        { titulo: "Cat's Eye", creador: 'Margaret Atwood', anio: 1988 },
        { titulo: 'The Robber Bride', creador: 'Margaret Atwood', anio: 1993 },
        { titulo: 'Alias Grace', creador: 'Margaret Atwood', anio: 1996 },
        { titulo: 'The Blind Assassin', creador: 'Margaret Atwood', anio: 2000 },
        { titulo: 'Oryx and Crake', creador: 'Margaret Atwood', anio: 2003 },
        { titulo: 'The Penelopiad', creador: 'Margaret Atwood', anio: 2005 },
        { titulo: 'The Year of the Flood', creador: 'Margaret Atwood', anio: 2009 },
        { titulo: 'MaddAddam', creador: 'Margaret Atwood', anio: 2013 },
        { titulo: 'The Testaments', creador: 'Margaret Atwood', anio: 2019 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_julio_cortazar', titulo: 'Julio Cortázar', tipo: 'Creador', desc: 'Novelas y colecciones de relatos en orden',
      books: [
        { titulo: 'Bestiario', creador: 'Julio Cortázar', anio: 1951 },
        { titulo: 'Final del juego', creador: 'Julio Cortázar', anio: 1956 },
        { titulo: 'Las armas secretas', creador: 'Julio Cortázar', anio: 1959 },
        { titulo: 'Los premios', creador: 'Julio Cortázar', anio: 1960 },
        { titulo: 'Historias de cronopios y de famas', creador: 'Julio Cortázar', anio: 1962 },
        { titulo: 'Rayuela', creador: 'Julio Cortázar', anio: 1963 },
        { titulo: 'Todos los fuegos el fuego', creador: 'Julio Cortázar', anio: 1966 },
        { titulo: '62/Modelo para armar', creador: 'Julio Cortázar', anio: 1968 },
        { titulo: 'Libro de Manuel', creador: 'Julio Cortázar', anio: 1973 },
        { titulo: 'Queremos tanto a Glenda', creador: 'Julio Cortázar', anio: 1980 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_roberto_bolano', titulo: 'Roberto Bolaño', tipo: 'Creador', desc: 'Novelas y relatos esenciales en orden',
      books: [
        { titulo: 'La pista de hielo', creador: 'Roberto Bolaño', anio: 1993 },
        { titulo: 'La literatura nazi en América', creador: 'Roberto Bolaño', anio: 1996 },
        { titulo: 'Estrella distante', creador: 'Roberto Bolaño', anio: 1996 },
        { titulo: 'Llamadas telefónicas', creador: 'Roberto Bolaño', anio: 1997 },
        { titulo: 'Los detectives salvajes', creador: 'Roberto Bolaño', anio: 1998 },
        { titulo: 'Amuleto', creador: 'Roberto Bolaño', anio: 1999 },
        { titulo: 'Nocturno de Chile', creador: 'Roberto Bolaño', anio: 2000 },
        { titulo: 'Putas asesinas', creador: 'Roberto Bolaño', anio: 2001 },
        { titulo: '2666', creador: 'Roberto Bolaño', anio: 2004 },
        { titulo: 'El Tercer Reich', creador: 'Roberto Bolaño', anio: 2010 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_jorge_luis_borges', titulo: 'Jorge Luis Borges', tipo: 'Creador', desc: 'Colecciones de relatos y ensayos esenciales',
      books: [
        { titulo: 'Historia universal de la infamia', creador: 'Jorge Luis Borges', anio: 1935 },
        { titulo: 'El jardín de senderos que se bifurcan', creador: 'Jorge Luis Borges', anio: 1941 },
        { titulo: 'Ficciones', creador: 'Jorge Luis Borges', anio: 1944 },
        { titulo: 'El Aleph', creador: 'Jorge Luis Borges', anio: 1949 },
        { titulo: 'Otras inquisiciones', creador: 'Jorge Luis Borges', anio: 1952 },
        { titulo: 'El hacedor', creador: 'Jorge Luis Borges', anio: 1960 },
        { titulo: 'El informe de Brodie', creador: 'Jorge Luis Borges', anio: 1970 },
        { titulo: 'El libro de arena', creador: 'Jorge Luis Borges', anio: 1975 },
        { titulo: 'La memoria de Shakespeare', creador: 'Jorge Luis Borges', anio: 1983 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_mario_vargas_llosa', titulo: 'Mario Vargas Llosa', tipo: 'Creador', desc: 'Novelas principales en orden cronológico',
      books: [
        { titulo: 'La ciudad y los perros', creador: 'Mario Vargas Llosa', anio: 1963 },
        { titulo: 'La casa verde', creador: 'Mario Vargas Llosa', anio: 1966 },
        { titulo: 'Conversación en La Catedral', creador: 'Mario Vargas Llosa', anio: 1969 },
        { titulo: 'Pantaleón y las visitadoras', creador: 'Mario Vargas Llosa', anio: 1973 },
        { titulo: 'La tía Julia y el escribidor', creador: 'Mario Vargas Llosa', anio: 1977 },
        { titulo: 'La guerra del fin del mundo', creador: 'Mario Vargas Llosa', anio: 1981 },
        { titulo: 'Lituma en los Andes', creador: 'Mario Vargas Llosa', anio: 1993 },
        { titulo: 'La fiesta del Chivo', creador: 'Mario Vargas Llosa', anio: 2000 },
        { titulo: 'Travesuras de la niña mala', creador: 'Mario Vargas Llosa', anio: 2006 },
        { titulo: 'El sueño del celta', creador: 'Mario Vargas Llosa', anio: 2010 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_patrick_rothfuss', titulo: 'Patrick Rothfuss', tipo: 'Creador', desc: 'Obras principales en orden cronológico',
      books: [
        { titulo: 'The Name of the Wind', creador: 'Patrick Rothfuss', anio: 2007 },
        { titulo: "The Wise Man's Fear", creador: 'Patrick Rothfuss', anio: 2011 },
        { titulo: 'The Slow Regard of Silent Things', creador: 'Patrick Rothfuss', anio: 2014 },
        { titulo: 'The Narrow Road Between Desires', creador: 'Patrick Rothfuss', anio: 2023 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_pierce_brown', titulo: 'Pierce Brown', tipo: 'Creador', desc: 'Novelas principales en orden cronológico',
      books: [
        { titulo: 'Red Rising', creador: 'Pierce Brown', anio: 2014 },
        { titulo: 'Golden Son', creador: 'Pierce Brown', anio: 2015 },
        { titulo: 'Morning Star', creador: 'Pierce Brown', anio: 2016 },
        { titulo: 'Iron Gold', creador: 'Pierce Brown', anio: 2018 },
        { titulo: 'Dark Age', creador: 'Pierce Brown', anio: 2019 },
        { titulo: 'Light Bringer', creador: 'Pierce Brown', anio: 2023 }
      ]
    }),

    // Categoría 2: Sagas Literarias (22)
    fetchCuratedBooksCollection({
      id: 'col_bk_saga_stormlight', titulo: 'The Stormlight Archive', tipo: 'Saga', preserveOrder: true, desc: 'Orden oficial de lectura de Roshar',
      books: [
        { titulo: 'The Way of Kings', creador: 'Brandon Sanderson', anio: 2010 },
        { titulo: 'Words of Radiance', creador: 'Brandon Sanderson', anio: 2014 },
        { titulo: 'Edgedancer', creador: 'Brandon Sanderson', anio: 2016 },
        { titulo: 'Oathbringer', creador: 'Brandon Sanderson', anio: 2017 },
        { titulo: 'Dawnshard', creador: 'Brandon Sanderson', anio: 2020 },
        { titulo: 'Rhythm of War', creador: 'Brandon Sanderson', anio: 2020 },
        { titulo: 'Wind and Truth', creador: 'Brandon Sanderson', anio: 2024 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_saga_mistborn', titulo: 'Mistborn', tipo: 'Saga', preserveOrder: true, desc: 'Era 1 y Era 2 en orden oficial',
      books: [
        { titulo: 'Mistborn: The Final Empire', creador: 'Brandon Sanderson', anio: 2006 },
        { titulo: 'The Well of Ascension', creador: 'Brandon Sanderson', anio: 2007 },
        { titulo: 'The Hero of Ages', creador: 'Brandon Sanderson', anio: 2008 },
        { titulo: 'The Alloy of Law', creador: 'Brandon Sanderson', anio: 2011 },
        { titulo: 'Shadows of Self', creador: 'Brandon Sanderson', anio: 2015 },
        { titulo: 'The Bands of Mourning', creador: 'Brandon Sanderson', anio: 2016 },
        { titulo: 'Mistborn: Secret History', creador: 'Brandon Sanderson', anio: 2016 },
        { titulo: 'The Lost Metal', creador: 'Brandon Sanderson', anio: 2022 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_saga_cosmere', titulo: 'Cosmere', tipo: 'Saga', preserveOrder: true, desc: 'Universo del Cosmere en orden de publicación',
      books: [
        { titulo: 'Elantris', creador: 'Brandon Sanderson', anio: 2005 },
        { titulo: 'Mistborn: The Final Empire', creador: 'Brandon Sanderson', anio: 2006 },
        { titulo: 'The Well of Ascension', creador: 'Brandon Sanderson', anio: 2007 },
        { titulo: 'The Hero of Ages', creador: 'Brandon Sanderson', anio: 2008 },
        { titulo: 'Warbreaker', creador: 'Brandon Sanderson', anio: 2009 },
        { titulo: 'The Way of Kings', creador: 'Brandon Sanderson', anio: 2010 },
        { titulo: 'The Alloy of Law', creador: 'Brandon Sanderson', anio: 2011 },
        { titulo: 'Words of Radiance', creador: 'Brandon Sanderson', anio: 2014 },
        { titulo: 'Arcanum Unbounded', creador: 'Brandon Sanderson', anio: 2016 },
        { titulo: 'Oathbringer', creador: 'Brandon Sanderson', anio: 2017 },
        { titulo: 'Rhythm of War', creador: 'Brandon Sanderson', anio: 2020 },
        { titulo: 'The Lost Metal', creador: 'Brandon Sanderson', anio: 2022 },
        { titulo: 'Tress of the Emerald Sea', creador: 'Brandon Sanderson', anio: 2023 },
        { titulo: 'Yumi and the Nightmare Painter', creador: 'Brandon Sanderson', anio: 2023 },
        { titulo: 'The Sunlit Man', creador: 'Brandon Sanderson', anio: 2023 },
        { titulo: 'Wind and Truth', creador: 'Brandon Sanderson', anio: 2024 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_saga_middle_earth', titulo: 'Middle-earth', tipo: 'Saga', preserveOrder: true, desc: 'The Hobbit, The Lord of the Rings y Silmarillion',
      books: [
        { titulo: 'The Hobbit', creador: 'J.R.R. Tolkien', anio: 1937 },
        { titulo: 'The Fellowship of the Ring', creador: 'J.R.R. Tolkien', anio: 1954 },
        { titulo: 'The Two Towers', creador: 'J.R.R. Tolkien', anio: 1954 },
        { titulo: 'The Return of the King', creador: 'J.R.R. Tolkien', anio: 1955 },
        { titulo: 'The Silmarillion', creador: 'J.R.R. Tolkien', anio: 1977 },
        { titulo: 'The Children of Húrin', creador: 'J.R.R. Tolkien', anio: 2007 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_saga_asoiaf', titulo: 'A Song of Ice and Fire', tipo: 'Saga', preserveOrder: true, desc: 'Serie principal en orden oficial',
      books: [
        { titulo: 'A Game of Thrones', creador: 'George R.R. Martin', anio: 1996 },
        { titulo: 'A Clash of Kings', creador: 'George R.R. Martin', anio: 1998 },
        { titulo: 'A Storm of Swords', creador: 'George R.R. Martin', anio: 2000 },
        { titulo: 'A Feast for Crows', creador: 'George R.R. Martin', anio: 2005 },
        { titulo: 'A Dance with Dragons', creador: 'George R.R. Martin', anio: 2011 },
        { titulo: 'A Knight of the Seven Kingdoms', creador: 'George R.R. Martin', anio: 2015 },
        { titulo: 'Fire & Blood', creador: 'George R.R. Martin', anio: 2018 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_saga_harry_potter', titulo: 'Harry Potter', tipo: 'Saga', preserveOrder: true, desc: 'Los siete libros oficiales en orden',
      books: [
        { titulo: "Harry Potter and the Philosopher's Stone", creador: 'J.K. Rowling', anio: 1997 },
        { titulo: 'Harry Potter and the Chamber of Secrets', creador: 'J.K. Rowling', anio: 1998 },
        { titulo: 'Harry Potter and the Prisoner of Azkaban', creador: 'J.K. Rowling', anio: 1999 },
        { titulo: 'Harry Potter and the Goblet of Fire', creador: 'J.K. Rowling', anio: 2000 },
        { titulo: 'Harry Potter and the Order of the Phoenix', creador: 'J.K. Rowling', anio: 2003 },
        { titulo: 'Harry Potter and the Half-Blood Prince', creador: 'J.K. Rowling', anio: 2005 },
        { titulo: 'Harry Potter and the Deathly Hallows', creador: 'J.K. Rowling', anio: 2007 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_saga_percy_jackson', titulo: 'Percy Jackson & the Olympians', tipo: 'Saga', preserveOrder: true, desc: 'Serie principal en orden oficial',
      books: [
        { titulo: 'The Lightning Thief', creador: 'Rick Riordan', anio: 2005 },
        { titulo: 'The Sea of Monsters', creador: 'Rick Riordan', anio: 2006 },
        { titulo: "The Titan's Curse", creador: 'Rick Riordan', anio: 2007 },
        { titulo: 'The Battle of the Labyrinth', creador: 'Rick Riordan', anio: 2008 },
        { titulo: 'The Last Olympian', creador: 'Rick Riordan', anio: 2009 },
        { titulo: 'The Chalice of the Gods', creador: 'Rick Riordan', anio: 2023 },
        { titulo: 'Wrath of the Triple Goddess', creador: 'Rick Riordan', anio: 2024 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_saga_witcher', titulo: 'The Witcher', tipo: 'Saga', preserveOrder: true, desc: 'Orden oficial de lectura de Geralt de Rivia',
      books: [
        { titulo: 'Ostatnie życzenie', creador: 'Andrzej Sapkowski', anio: 1993 },
        { titulo: 'Miecz przeznaczenia', creador: 'Andrzej Sapkowski', anio: 1992 },
        { titulo: 'Krew elfów', creador: 'Andrzej Sapkowski', anio: 1994 },
        { titulo: 'Czas pogardy', creador: 'Andrzej Sapkowski', anio: 1995 },
        { titulo: 'Chrzest ognia', creador: 'Andrzej Sapkowski', anio: 1996 },
        { titulo: 'Wieża Jaskółki', creador: 'Andrzej Sapkowski', anio: 1997 },
        { titulo: 'Pani Jeziora', creador: 'Andrzej Sapkowski', anio: 1999 },
        { titulo: 'Sezon burz', creador: 'Andrzej Sapkowski', anio: 2013 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_saga_dune', titulo: 'Dune', tipo: 'Saga', preserveOrder: true, desc: 'Hexalogía original de Frank Herbert',
      books: [
        { titulo: 'Dune', creador: 'Frank Herbert', anio: 1965 },
        { titulo: 'Dune Messiah', creador: 'Frank Herbert', anio: 1969 },
        { titulo: 'Children of Dune', creador: 'Frank Herbert', anio: 1976 },
        { titulo: 'God Emperor of Dune', creador: 'Frank Herbert', anio: 1981 },
        { titulo: 'Heretics of Dune', creador: 'Frank Herbert', anio: 1984 },
        { titulo: 'Chapterhouse: Dune', creador: 'Frank Herbert', anio: 1985 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_saga_foundation', titulo: 'Foundation', tipo: 'Saga', preserveOrder: true, desc: 'Ciclo oficial de la Fundación en orden de publicación',
      books: [
        { titulo: 'Foundation', creador: 'Isaac Asimov', anio: 1951 },
        { titulo: 'Foundation and Empire', creador: 'Isaac Asimov', anio: 1952 },
        { titulo: 'Second Foundation', creador: 'Isaac Asimov', anio: 1953 },
        { titulo: "Foundation's Edge", creador: 'Isaac Asimov', anio: 1982 },
        { titulo: 'Foundation and Earth', creador: 'Isaac Asimov', anio: 1986 },
        { titulo: 'Prelude to Foundation', creador: 'Isaac Asimov', anio: 1988 },
        { titulo: 'Forward the Foundation', creador: 'Isaac Asimov', anio: 1993 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_saga_wheel_of_time', titulo: 'The Wheel of Time', tipo: 'Saga', preserveOrder: true, desc: 'Los 14 libros principales y precuela oficial',
      books: [
        { titulo: 'The Eye of the World', creador: 'Robert Jordan', anio: 1990 },
        { titulo: 'The Great Hunt', creador: 'Robert Jordan', anio: 1990 },
        { titulo: 'The Dragon Reborn', creador: 'Robert Jordan', anio: 1991 },
        { titulo: 'The Shadow Rising', creador: 'Robert Jordan', anio: 1992 },
        { titulo: 'The Fires of Heaven', creador: 'Robert Jordan', anio: 1993 },
        { titulo: 'Lord of Chaos', creador: 'Robert Jordan', anio: 1994 },
        { titulo: 'A Crown of Swords', creador: 'Robert Jordan', anio: 1996 },
        { titulo: 'The Path of Daggers', creador: 'Robert Jordan', anio: 1998 },
        { titulo: "Winter's Heart", creador: 'Robert Jordan', anio: 2000 },
        { titulo: 'Crossroads of Twilight', creador: 'Robert Jordan', anio: 2003 },
        { titulo: 'New Spring', creador: 'Robert Jordan', anio: 2004 },
        { titulo: 'Knife of Dreams', creador: 'Robert Jordan', anio: 2005 },
        { titulo: 'The Gathering Storm', creador: 'Robert Jordan, Brandon Sanderson', anio: 2009 },
        { titulo: 'Towers of Midnight', creador: 'Robert Jordan, Brandon Sanderson', anio: 2010 },
        { titulo: 'A Memory of Light', creador: 'Robert Jordan, Brandon Sanderson', anio: 2013 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_saga_dark_tower', titulo: 'The Dark Tower', tipo: 'Saga', preserveOrder: true, desc: 'Serie completa en orden oficial',
      books: [
        { titulo: 'The Gunslinger', creador: 'Stephen King', anio: 1982 },
        { titulo: 'The Drawing of the Three', creador: 'Stephen King', anio: 1987 },
        { titulo: 'The Waste Lands', creador: 'Stephen King', anio: 1991 },
        { titulo: 'Wizard and Glass', creador: 'Stephen King', anio: 1997 },
        { titulo: 'Wolves of the Calla', creador: 'Stephen King', anio: 2003 },
        { titulo: 'Song of Susannah', creador: 'Stephen King', anio: 2004 },
        { titulo: 'The Dark Tower', creador: 'Stephen King', anio: 2004 },
        { titulo: 'The Wind Through the Keyhole', creador: 'Stephen King', anio: 2012 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_saga_kingkiller', titulo: 'The Kingkiller Chronicle', tipo: 'Saga', preserveOrder: true, desc: 'Crónica del Asesino de Reyes en orden',
      books: [
        { titulo: 'The Name of the Wind', creador: 'Patrick Rothfuss', anio: 2007 },
        { titulo: "The Wise Man's Fear", creador: 'Patrick Rothfuss', anio: 2011 },
        { titulo: 'The Slow Regard of Silent Things', creador: 'Patrick Rothfuss', anio: 2014 },
        { titulo: 'The Narrow Road Between Desires', creador: 'Patrick Rothfuss', anio: 2023 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_saga_red_rising', titulo: 'Red Rising', tipo: 'Saga', preserveOrder: true, desc: 'Saga completa de Amanecer Rojo en orden',
      books: [
        { titulo: 'Red Rising', creador: 'Pierce Brown', anio: 2014 },
        { titulo: 'Golden Son', creador: 'Pierce Brown', anio: 2015 },
        { titulo: 'Morning Star', creador: 'Pierce Brown', anio: 2016 },
        { titulo: 'Iron Gold', creador: 'Pierce Brown', anio: 2018 },
        { titulo: 'Dark Age', creador: 'Pierce Brown', anio: 2019 },
        { titulo: 'Light Bringer', creador: 'Pierce Brown', anio: 2023 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_saga_hunger_games', titulo: 'The Hunger Games', tipo: 'Saga', preserveOrder: true, desc: 'Trilogía original y precuelas oficiales',
      books: [
        { titulo: 'The Hunger Games', creador: 'Suzanne Collins', anio: 2008 },
        { titulo: 'Catching Fire', creador: 'Suzanne Collins', anio: 2009 },
        { titulo: 'Mockingjay', creador: 'Suzanne Collins', anio: 2010 },
        { titulo: 'The Ballad of Songbirds and Snakes', creador: 'Suzanne Collins', anio: 2020 },
        { titulo: 'Sunrise on the Reaping', creador: 'Suzanne Collins', anio: 2025 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_saga_narnia', titulo: 'The Chronicles of Narnia', tipo: 'Saga', preserveOrder: true, desc: 'Los siete libros en orden de publicación',
      books: [
        { titulo: 'The Lion, the Witch and the Wardrobe', creador: 'C.S. Lewis', anio: 1950 },
        { titulo: 'Prince Caspian', creador: 'C.S. Lewis', anio: 1951 },
        { titulo: 'The Voyage of the Dawn Treader', creador: 'C.S. Lewis', anio: 1952 },
        { titulo: 'The Silver Chair', creador: 'C.S. Lewis', anio: 1953 },
        { titulo: 'The Horse and His Boy', creador: 'C.S. Lewis', anio: 1954 },
        { titulo: "The Magician's Nephew", creador: 'C.S. Lewis', anio: 1955 },
        { titulo: 'The Last Battle', creador: 'C.S. Lewis', anio: 1956 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_saga_discworld', titulo: 'Discworld', tipo: 'Saga', preserveOrder: true, desc: 'Entregas fundamentales del Mundodisco en orden',
      books: [
        { titulo: 'The Colour of Magic', creador: 'Terry Pratchett', anio: 1983 },
        { titulo: 'The Light Fantastic', creador: 'Terry Pratchett', anio: 1986 },
        { titulo: 'Equal Rites', creador: 'Terry Pratchett', anio: 1987 },
        { titulo: 'Mort', creador: 'Terry Pratchett', anio: 1987 },
        { titulo: 'Wyrd Sisters', creador: 'Terry Pratchett', anio: 1988 },
        { titulo: 'Guards! Guards!', creador: 'Terry Pratchett', anio: 1989 },
        { titulo: 'Small Gods', creador: 'Terry Pratchett', anio: 1992 },
        { titulo: 'Men at Arms', creador: 'Terry Pratchett', anio: 1993 },
        { titulo: 'Hogfather', creador: 'Terry Pratchett', anio: 1996 },
        { titulo: 'Night Watch', creador: 'Terry Pratchett', anio: 2002 },
        { titulo: 'Going Postal', creador: 'Terry Pratchett', anio: 2004 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_saga_expanse', titulo: 'The Expanse', tipo: 'Saga', preserveOrder: true, desc: 'Las 9 novelas principales en orden oficial',
      books: [
        { titulo: 'Leviathan Wakes', creador: 'James S.A. Corey', anio: 2011 },
        { titulo: "Caliban's War", creador: 'James S.A. Corey', anio: 2012 },
        { titulo: "Abaddon's Gate", creador: 'James S.A. Corey', anio: 2013 },
        { titulo: 'Cibola Burn', creador: 'James S.A. Corey', anio: 2014 },
        { titulo: 'Nemesis Games', creador: 'James S.A. Corey', anio: 2015 },
        { titulo: "Babylon's Ashes", creador: 'James S.A. Corey', anio: 2016 },
        { titulo: 'Persepolis Rising', creador: 'James S.A. Corey', anio: 2017 },
        { titulo: "Tiamat's Wrath", creador: 'James S.A. Corey', anio: 2019 },
        { titulo: 'Leviathan Falls', creador: 'James S.A. Corey', anio: 2021 },
        { titulo: "Memory's Legion", creador: 'James S.A. Corey', anio: 2022 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_saga_three_body', titulo: "Remembrance of Earth's Past", tipo: 'Saga', preserveOrder: true, desc: 'Trilogía del Problema de los Tres Cuerpos',
      books: [
        { titulo: 'The Three-Body Problem', creador: 'Liu Cixin', anio: 2008 },
        { titulo: 'The Dark Forest', creador: 'Liu Cixin', anio: 2008 },
        { titulo: "Death's End", creador: 'Liu Cixin', anio: 2010 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_saga_sherlock', titulo: 'Sherlock Holmes', tipo: 'Saga', preserveOrder: true, desc: 'Canon completo de Arthur Conan Doyle en orden',
      books: [
        { titulo: 'A Study in Scarlet', creador: 'Arthur Conan Doyle', anio: 1887 },
        { titulo: 'The Sign of the Four', creador: 'Arthur Conan Doyle', anio: 1890 },
        { titulo: 'The Adventures of Sherlock Holmes', creador: 'Arthur Conan Doyle', anio: 1892 },
        { titulo: 'The Memoirs of Sherlock Holmes', creador: 'Arthur Conan Doyle', anio: 1893 },
        { titulo: 'The Hound of the Baskervilles', creador: 'Arthur Conan Doyle', anio: 1902 },
        { titulo: 'The Return of Sherlock Holmes', creador: 'Arthur Conan Doyle', anio: 1905 },
        { titulo: 'The Valley of Fear', creador: 'Arthur Conan Doyle', anio: 1915 },
        { titulo: 'His Last Bow', creador: 'Arthur Conan Doyle', anio: 1917 },
        { titulo: 'The Case-Book of Sherlock Holmes', creador: 'Arthur Conan Doyle', anio: 1927 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_saga_poirot', titulo: 'Hercule Poirot', tipo: 'Saga', preserveOrder: true, desc: 'Casos esenciales de Hercule Poirot en orden',
      books: [
        { titulo: 'The Mysterious Affair at Styles', creador: 'Agatha Christie', anio: 1920 },
        { titulo: 'The Murder of Roger Ackroyd', creador: 'Agatha Christie', anio: 1926 },
        { titulo: 'Peril at End House', creador: 'Agatha Christie', anio: 1932 },
        { titulo: 'Murder on the Orient Express', creador: 'Agatha Christie', anio: 1934 },
        { titulo: 'The A.B.C. Murders', creador: 'Agatha Christie', anio: 1936 },
        { titulo: 'Cards on the Table', creador: 'Agatha Christie', anio: 1936 },
        { titulo: 'Death on the Nile', creador: 'Agatha Christie', anio: 1937 },
        { titulo: 'Evil Under the Sun', creador: 'Agatha Christie', anio: 1941 },
        { titulo: 'Five Little Pigs', creador: 'Agatha Christie', anio: 1942 },
        { titulo: 'Curtain', creador: 'Agatha Christie', anio: 1975 }
      ]
    }),
    fetchCuratedBooksCollection({
      id: 'col_bk_saga_cementerio', titulo: 'The Cemetery of Forgotten Books', tipo: 'Saga', preserveOrder: true, desc: 'Tetralogía de El Cementerio de los Libros Olvidados',
      books: [
        { titulo: 'La sombra del viento', creador: 'Carlos Ruiz Zafón', anio: 2001 },
        { titulo: 'El juego del ángel', creador: 'Carlos Ruiz Zafón', anio: 2008 },
        { titulo: 'El prisionero del cielo', creador: 'Carlos Ruiz Zafón', anio: 2011 },
        { titulo: 'El laberinto de los espíritus', creador: 'Carlos Ruiz Zafón', anio: 2016 }
      ]
    })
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

  const runJuegosBatched = async () => {
    const out = [];
    for (let i = 0; i < juegosTaskFns.length; i += 3) {
      const batch = juegosTaskFns.slice(i, i + 3).map(fn => fn().catch(err => {
        console.error('Error en tarea Juegos:', err?.message || err);
        return null;
      }));
      const res = await Promise.all(batch);
      out.push(...res);
    }
    return out;
  };

  const onlyLibros = process.argv.includes('--only=libros');
  if (onlyLibros) {
    const existing = JSON.parse(await fs.readFile(OUT_FILE, 'utf8'));
    const librosRaw = await Promise.all(librosTasks);
    existing.updatedAt = new Date().toISOString();
    existing.categorias.Libros = librosRaw.filter(Boolean);
    await fs.writeFile(OUT_FILE, JSON.stringify(existing, null, 2) + '\n', 'utf8');
    console.log('Colecciones guardadas (solo Libros):', Object.fromEntries(Object.entries(existing.categorias).map(([k, v]) => [k, v.length])));
    return;
  }

  const onlyJuegos = process.argv.includes('--only=juegos');
  if (onlyJuegos) {
    const existing = JSON.parse(await fs.readFile(OUT_FILE, 'utf8'));
    const juegosRaw = await runJuegosBatched();
    existing.updatedAt = new Date().toISOString();
    existing.categorias.Juegos = juegosRaw.filter(Boolean);
    await fs.writeFile(OUT_FILE, JSON.stringify(existing, null, 2) + '\n', 'utf8');
    console.log('Colecciones guardadas (solo Juegos):', Object.fromEntries(Object.entries(existing.categorias).map(([k, v]) => [k, v.length])));
    return;
  }

  const [peliculasRaw, seriesRaw, musicaArtistsRaw, juegosRaw, librosRaw, comicsRaw, mangasRaw] = await Promise.all([
    Promise.all(peliculasTasks),
    Promise.all(seriesTasks),
    Promise.all(musicaArtistsTasks),
    runJuegosBatched(),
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
