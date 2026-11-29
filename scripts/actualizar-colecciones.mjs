#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_FILE = path.join(ROOT, 'data', 'colecciones.json');

const TMDB_K = process.env.TMDB_API_KEY || '15d2ea6d0dc1d476efbca3eba2b9bbfb';
const RAWG_K = process.env.RAWG_API_KEY || 'c542e67aec3a4340908f9de9e86038af';

async function getJson(url, timeoutMs = 8000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(url, {
      signal: ctrl.signal,
      headers: { 'User-Agent': 'MyMediary-CollectionsBot/1.0' }
    });
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

const sortByYearAsc = (a, b) => {
  const ya = parseInt(String(a.anio || '').match(/\d{4}/)?.[0] || '9999', 10);
  const yb = parseInt(String(b.anio || '').match(/\d{4}/)?.[0] || '9999', 10);
  if (ya !== yb) return ya - yb;
  return (a._date || '').localeCompare(b._date || '');
};

async function fetchTmdbCollection(id, titulo, query, desc, tipo = 'Saga') {
  const data = await getJson(`https://api.themoviedb.org/3/collection/${id}?api_key=${TMDB_K}&language=es-ES`);
  if (!data?.parts?.length) return null;
  const items = data.parts
    .filter(m => m && m.title && m.release_date)
    .map(m => ({
      idRef: m.id,
      tituloOriginal: m.original_title || m.title,
      tituloIngles: m.title !== m.original_title ? m.title : '',
      creador: '',
      anio: m.release_date.substring(0, 4),
      _date: m.release_date,
      sinopsis: m.overview || '',
      poster: m.poster_path ? `https://image.tmdb.org/t/p/w342${m.poster_path}` : ''
    }))
  const finalItems = items.sort(sortByYearAsc).map(({ _date, ...rest }) => rest);
  if (!finalItems.length) return null;
  const coverPoster = data.poster_path ? `https://image.tmdb.org/t/p/w342${data.poster_path}` : (finalItems[0]?.poster || '');
  return { id: `col_tmdb_${id}`, titulo, tipo, query, desc, coverPoster, items: finalItems };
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

async function fetchTmdbSeriesList(titulo, query, desc, tipo = 'Saga', creatorFilter = '') {
  const s = await getJson(`https://api.themoviedb.org/3/search/tv?api_key=${TMDB_K}&query=${encodeURIComponent(query)}&language=es-ES`);
  const list = (s?.results || []).filter(t => t.poster_path).slice(0, 12);
  const items = list.map(t => ({
    idRef: `tmdb_${t.id}`,
    tituloOriginal: t.name || t.original_name || '',
    tituloIngles: '',
    creador: creatorFilter || '',
    anio: t.first_air_date ? t.first_air_date.substring(0, 4) : '',
    _date: t.first_air_date || '9999',
    sinopsis: t.overview || '',
    poster: `https://image.tmdb.org/t/p/w342${t.poster_path}`
  })).sort(sortByYearAsc).map(({ _date, ...rest }) => rest);
  if (!items.length) return null;
  return { id: `col_tv_${query.toLowerCase().replace(/[^a-z0-9]/g, '')}`, titulo, tipo, query, desc, coverPoster: items[0]?.poster || '', items };
}

async function fetchMusicArtistAlbums(artist, desc) {
  const [it, dzArt] = await Promise.all([
    getJson(`https://itunes.apple.com/search?term=${encodeURIComponent(artist)}&entity=album&limit=25`),
    getJson(`https://api.deezer.com/search/artist?q=${encodeURIComponent(artist)}&limit=1`)
  ]);
  const seen = new Set();
  const items = [];
  (it?.results || []).forEach(al => {
    const aName = (al.artistName || '').toLowerCase();
    if (!aName.includes(artist.toLowerCase().split(' ')[0])) return;
    const tit = al.collectionName || '';
    if (!tit || /\bsingle\b/i.test(tit)) return;
    const k = tit.toLowerCase().replace(/\s*\(.*?\)\s*/g, '').trim();
    if (seen.has(k)) return;
    seen.add(k);
    items.push({
      tituloOriginal: tit,
      tituloIngles: '',
      creador: al.artistName || artist,
      anio: al.releaseDate ? al.releaseDate.substring(0, 4) : '',
      _date: al.releaseDate || '9999',
      sinopsis: `Álbum discográfico · ${al.trackCount || ''} canciones · ${al.primaryGenreName || 'Música'}`,
      poster: (al.artworkUrl100 || '').replace('100x100bb', '600x600bb')
    });
  });
  items.sort(sortByYearAsc);
  if (!items.length) return null;
  const finalItems = items.slice(0, 18).map(({ _date, ...rest }) => rest);
  const coverPoster = dzArt?.data?.[0]?.picture_big || finalItems[0]?.poster || '';
  return {
    id: `col_mus_${artist.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
    titulo: artist,
    tipo: 'Creador',
    query: artist,
    desc,
    coverPoster,
    items: finalItems
  };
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
    fetchTmdbCollection(10, 'Star Wars', 'Star Wars', 'La saga galáctica en orden de estreno'),
    fetchTmdbCollection(86311, 'Los Vengadores (MCU)', 'Avengers', 'Saga principal de los Vengadores'),
    fetchTmdbCollection(119, 'El Señor de los Anillos', 'Lord of the Rings', 'Trilogía de la Tierra Media'),
    fetchTmdbCollection(1241, 'Harry Potter', 'Harry Potter', 'Saga completa en orden de salida'),
    fetchTmdbCollection(726871, 'Dune', 'Dune', 'Adaptación de Denis Villeneuve'),
    fetchTmdbCollection(10194, 'Toy Story', 'Toy Story', 'Clásicos de Pixar'),
    fetchTmdbCollection(230, 'El Padrino', 'The Godfather', 'Trilogía de Francis Ford Coppola'),
    fetchTmdbCollection(573436, 'Spider-Verse', 'Spider-Verse', 'Animación de Spider-Man'),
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
    fetchTmdbSeriesList('Vince Gilligan', 'Breaking Bad', 'Breaking Bad & Better Call Saul', 'Creador', 'Vince Gilligan'),
    fetchTmdbSeriesList('Star Wars (Series)', 'Mandalorian', 'Series del universo Star Wars', 'Saga'),
    fetchTmdbSeriesList('Juego de Tronos', 'Game of Thrones', 'Westeros y House of the Dragon', 'Saga'),
    fetchTmdbSeriesList('Mike Flanagan', 'Haunting of Hill House', 'Terror psicológico', 'Creador', 'Mike Flanagan'),
    fetchTmdbSeriesList('David Fincher', 'Mindhunter', 'Suspenso y crimen', 'Creador', 'David Fincher')
  ];

  const musicaTasks = [
    fetchMusicArtistAlbums('Radiohead', 'Discografía en orden cronológico'),
    fetchMusicArtistAlbums('Pink Floyd', 'Álbumes de estudio'),
    fetchMusicArtistAlbums('Kendrick Lamar', 'Discografía esencial'),
    fetchMusicArtistAlbums('Daft Punk', 'Electrónica icónica'),
    fetchMusicArtistAlbums('Taylor Swift', 'Discografía por eras'),
    fetchMusicArtistAlbums('The Beatles', 'Discografía clásica')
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

  const [peliculasRaw, seriesRaw, musicaRaw, juegosRaw, librosRaw, comicsRaw, mangasRaw] = await Promise.all([
    Promise.all(peliculasTasks),
    Promise.all(seriesTasks),
    Promise.all(musicaTasks),
    Promise.all(juegosTasks),
    Promise.all(librosTasks),
    Promise.all(comicsTasks),
    Promise.all(mangasTasks)
  ]);

  const peliculas = peliculasRaw.filter(Boolean);
  const existingMovieIds = new Set(peliculas.map(c => c.id));
  const extraTrending = await discoverTrendingCollections(existingMovieIds);
  peliculas.push(...extraTrending);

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
