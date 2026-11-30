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
    { id: 'col_tv_vincegilligan', titulo: 'Vince Gilligan', tipo: 'Creador', query: 'Vince Gilligan', desc: 'Series creadas por Vince Gilligan en orden' },
    { id: 'col_tv_damonlindelof', titulo: 'Damon Lindelof', tipo: 'Creador', query: 'Damon Lindelof', desc: 'Series creadas por Damon Lindelof en orden' },
    { id: 'col_tv_davidsimon', titulo: 'David Simon', tipo: 'Creador', query: 'David Simon', desc: 'Series creadas por David Simon en orden' },
    { id: 'col_tv_michaelschur', titulo: 'Michael Schur', tipo: 'Creador', query: 'Michael Schur', desc: 'Comedias creadas por Michael Schur en orden' },
    { id: 'col_tv_shondarhimes', titulo: 'Shonda Rhimes', tipo: 'Creador', query: 'Shonda Rhimes', desc: 'Series creadas por Shonda Rhimes en orden' },
    { id: 'col_tv_phoebewallerbridge', titulo: 'Phoebe Waller-Bridge', tipo: 'Creador', query: 'Phoebe Waller-Bridge', desc: 'Series creadas por Phoebe Waller-Bridge en orden' },
    { id: 'col_tv_mikeflanagan', titulo: 'Mike Flanagan', tipo: 'Creador', query: 'Mike Flanagan', desc: 'Terror y drama creado por Mike Flanagan en orden' },
    { id: 'col_tv_jessearmstrong', titulo: 'Jesse Armstrong', tipo: 'Creador', query: 'Jesse Armstrong', desc: 'Series creadas por Jesse Armstrong en orden' },
    { id: 'col_tv_amyshermanpalladino', titulo: 'Amy Sherman-Palladino', tipo: 'Creador', query: 'Amy Sherman-Palladino', desc: 'Series creadas por Amy Sherman-Palladino en orden' },
    { id: 'col_tv_davidchase', titulo: 'David Chase', tipo: 'Creador', query: 'David Chase', desc: 'Series creadas por David Chase en orden' },
    { id: 'col_tv_aaronsorkin', titulo: 'Aaron Sorkin', tipo: 'Creador', query: 'Aaron Sorkin', desc: 'Series creadas por Aaron Sorkin en orden' },
    { id: 'col_tv_ryanmurphy', titulo: 'Ryan Murphy', tipo: 'Creador', query: 'Ryan Murphy', desc: 'Series creadas por Ryan Murphy en orden' },
    { id: 'col_tv_taylorsheridan', titulo: 'Taylor Sheridan', tipo: 'Creador', query: 'Taylor Sheridan', desc: 'Series creadas por Taylor Sheridan en orden' },
    { id: 'col_tv_matthewweiner', titulo: 'Matthew Weiner', tipo: 'Creador', query: 'Matthew Weiner', desc: 'Series creadas por Matthew Weiner en orden' },
    { id: 'col_tv_sallywainwright', titulo: 'Sally Wainwright', tipo: 'Creador', query: 'Sally Wainwright', desc: 'Series creadas por Sally Wainwright en orden' },
    { id: 'col_tv_gregdaniels', titulo: 'Greg Daniels', tipo: 'Creador', query: 'Greg Daniels', desc: 'Comedias y series creadas por Greg Daniels en orden' },
    { id: 'col_tv_joynolan', titulo: 'Lisa Joy & Jonathan Nolan', tipo: 'Creador', query: 'Lisa Joy & Jonathan Nolan', desc: 'Series creadas por Lisa Joy y Jonathan Nolan' },
    { id: 'col_tv_charliebrooker', titulo: 'Charlie Brooker', tipo: 'Creador', query: 'Charlie Brooker', desc: 'Series creadas por Charlie Brooker en orden' },
    { id: 'col_tv_billlawrence', titulo: 'Bill Lawrence', tipo: 'Creador', query: 'Bill Lawrence', desc: 'Series creadas por Bill Lawrence en orden' },
    { id: 'col_tv_kauffmancrane', titulo: 'Marta Kauffman & David Crane', tipo: 'Creador', query: 'Marta Kauffman & David Crane', desc: 'Comedias creadas por Marta Kauffman y David Crane' },
    { id: 'col_tv_saga_breaking_bad', titulo: 'Universo Breaking Bad', tipo: 'Saga', query: 'Breaking Bad', desc: 'Breaking Bad y Better Call Saul en orden de estreno' },
    { id: 'col_tv_saga_westeros', titulo: 'Universo Westeros (Game of Thrones)', tipo: 'Saga', query: 'Game of Thrones', desc: 'Game of Thrones y House of the Dragon en orden' },
    { id: 'col_tv_saga_star_wars', titulo: 'Universo Star Wars (Series)', tipo: 'Saga', query: 'Star Wars', desc: 'Series animadas y live-action de Star Wars en orden' },
    { id: 'col_tv_saga_marvel', titulo: 'Universo Marvel (Series)', tipo: 'Saga', query: 'Marvel', desc: 'Series oficiales del universo Marvel en orden' },
    { id: 'col_tv_saga_walking_dead', titulo: 'Universo The Walking Dead', tipo: 'Saga', query: 'The Walking Dead', desc: 'Serie principal y spin-offs oficiales en orden' },
    { id: 'col_tv_saga_yellowstone', titulo: 'Universo Yellowstone', tipo: 'Saga', query: 'Yellowstone', desc: 'Yellowstone, 1883 y 1923 en orden de estreno' },
    { id: 'col_tv_saga_witcher', titulo: 'Universo The Witcher', tipo: 'Saga', query: 'The Witcher', desc: 'Series oficiales del Continente en orden' },
    { id: 'col_tv_saga_doctor_who', titulo: 'Universo Doctor Who', tipo: 'Saga', query: 'Doctor Who', desc: 'Serie clásica, era moderna y spin-offs oficiales' },
    { id: 'col_tv_saga_star_trek', titulo: 'Universo Star Trek', tipo: 'Saga', query: 'Star Trek', desc: 'Series principales de la flota estelar en orden' },
    { id: 'col_tv_saga_avatar', titulo: 'Universo Avatar', tipo: 'Saga', query: 'Avatar', desc: 'La Leyenda de Aang, Korra y live-action en orden' },
    { id: 'col_tv_gen_sitcoms', titulo: 'Sitcoms Icónicas', tipo: 'Saga', query: 'Sitcom', desc: 'Comedias televisivas imprescindibles en orden' },
    { id: 'col_tv_gen_crimen', titulo: 'Crimen y Drama Criminal', tipo: 'Saga', query: 'Crime', desc: 'Grandes dramas criminales de la televisión' },
    { id: 'col_tv_gen_scifi', titulo: 'Ciencia Ficción y Distopías', tipo: 'Saga', query: 'Sci-Fi', desc: 'Mundos futuristas, misterio y distopías en orden' },
    { id: 'col_tv_gen_fantasia', titulo: 'Fantasía Épica y Sobrenatural', tipo: 'Saga', query: 'Fantasy', desc: 'Reinos mágicos, mitología y mundos sobrenaturales' },
    { id: 'col_tv_gen_terror', titulo: 'Terror y Suspenso Psicológico', tipo: 'Saga', query: 'Horror', desc: 'Horror atmosférico y thrillers psicológicos en orden' },
    { id: 'col_tv_gen_medico', titulo: 'Drama Médico', tipo: 'Saga', query: 'Medical', desc: 'Series hospitalarias y drama médico en orden' },
    { id: 'col_tv_gen_politico', titulo: 'Drama Político y Legal', tipo: 'Saga', query: 'Political', desc: 'Poder, tribunales e intriga política en orden' },
    { id: 'col_tv_gen_animacion', titulo: 'Animación para Adultos', tipo: 'Saga', query: 'Adult Animation', desc: 'Sátira, ciencia ficción y animación adulta en orden' },
    { id: 'col_tv_gen_miniseries', titulo: 'Miniseries Imprescindibles', tipo: 'Saga', query: 'Miniseries', desc: 'Historias cerradas y miniseries aclamadas en orden' },
    { id: 'col_tv_gen_kdrama', titulo: 'K-Dramas Esenciales', tipo: 'Saga', query: 'K-Drama', desc: 'Series coreanas esenciales en orden de estreno' }
  ],
  Musica: [
    { id: 'col_mus_thebeatles', titulo: 'The Beatles', tipo: 'Creador', query: 'The Beatles', desc: 'Discografía de estudio en orden' },
    { id: 'col_mus_pinkfloyd', titulo: 'Pink Floyd', tipo: 'Creador', query: 'Pink Floyd', desc: 'Discografía de estudio en orden' },
    { id: 'col_mus_queen', titulo: 'Queen', tipo: 'Creador', query: 'Queen', desc: 'Discografía de estudio en orden' },
    { id: 'col_mus_davidbowie', titulo: 'David Bowie', tipo: 'Creador', query: 'David Bowie', desc: 'Discografía de estudio en orden' },
    { id: 'col_mus_ledzeppelin', titulo: 'Led Zeppelin', tipo: 'Creador', query: 'Led Zeppelin', desc: 'Discografía de estudio en orden' },
    { id: 'col_mus_radiohead', titulo: 'Radiohead', tipo: 'Creador', query: 'Radiohead', desc: 'Discografía de estudio en orden' },
    { id: 'col_mus_nirvana', titulo: 'Nirvana', tipo: 'Creador', query: 'Nirvana', desc: 'Discografía de estudio en orden' },
    { id: 'col_mus_arcticmonkeys', titulo: 'Arctic Monkeys', tipo: 'Creador', query: 'Arctic Monkeys', desc: 'Discografía de estudio en orden' },
    { id: 'col_mus_coldplay', titulo: 'Coldplay', tipo: 'Creador', query: 'Coldplay', desc: 'Discografía de estudio en orden' },
    { id: 'col_mus_thestrokes', titulo: 'The Strokes', tipo: 'Creador', query: 'The Strokes', desc: 'Discografía de estudio en orden' },
    { id: 'col_mus_daftpunk', titulo: 'Daft Punk', tipo: 'Creador', query: 'Daft Punk', desc: 'Discografía de estudio en orden' },
    { id: 'col_mus_michaeljackson', titulo: 'Michael Jackson', tipo: 'Creador', query: 'Michael Jackson', desc: 'Discografía de estudio en orden' },
    { id: 'col_mus_taylorswift', titulo: 'Taylor Swift', tipo: 'Creador', query: 'Taylor Swift', desc: 'Discografía de estudio en orden' },
    { id: 'col_mus_billieeilish', titulo: 'Billie Eilish', tipo: 'Creador', query: 'Billie Eilish', desc: 'Discografía de estudio en orden' },
    { id: 'col_mus_lanadelrey', titulo: 'Lana Del Rey', tipo: 'Creador', query: 'Lana Del Rey', desc: 'Discografía de estudio en orden' },
    { id: 'col_mus_kendricklamar', titulo: 'Kendrick Lamar', tipo: 'Creador', query: 'Kendrick Lamar', desc: 'Discografía de estudio en orden' },
    { id: 'col_mus_kanyewest', titulo: 'Kanye West', tipo: 'Creador', query: 'Kanye West', desc: 'Discografía de estudio en orden' },
    { id: 'col_mus_frankocean', titulo: 'Frank Ocean', tipo: 'Creador', query: 'Frank Ocean', desc: 'Discografía de estudio en orden' },
    { id: 'col_mus_theweeknd', titulo: 'The Weeknd', tipo: 'Creador', query: 'The Weeknd', desc: 'Discografía de estudio en orden' },
    { id: 'col_mus_amywinehouse', titulo: 'Amy Winehouse', tipo: 'Creador', query: 'Amy Winehouse', desc: 'Discografía de estudio en orden' },
    { id: 'col_mus_bobdylan', titulo: 'Bob Dylan', tipo: 'Creador', query: 'Bob Dylan', desc: 'Discografía de estudio en orden' },
    { id: 'col_mus_fleetwoodmac', titulo: 'Fleetwood Mac', tipo: 'Creador', query: 'Fleetwood Mac', desc: 'Discografía de estudio en orden' },
    { id: 'col_mus_metallica', titulo: 'Metallica', tipo: 'Creador', query: 'Metallica', desc: 'Discografía de estudio en orden' },
    { id: 'col_mus_gorillaz', titulo: 'Gorillaz', tipo: 'Creador', query: 'Gorillaz', desc: 'Discografía de estudio en orden' },
    { id: 'col_mus_sodastereo', titulo: 'Soda Stereo', tipo: 'Creador', query: 'Soda Stereo', desc: 'Discografía de estudio en orden' },
    { id: 'col_mus_gustavocerati', titulo: 'Gustavo Cerati', tipo: 'Creador', query: 'Gustavo Cerati', desc: 'Discografía de estudio en orden' },
    { id: 'col_mus_charlygarcia', titulo: 'Charly García', tipo: 'Creador', query: 'Charly García', desc: 'Discografía de estudio en orden' },
    { id: 'col_mus_losbunkers', titulo: 'Los Bunkers', tipo: 'Creador', query: 'Los Bunkers', desc: 'Discografía de estudio en orden' },
    { id: 'col_mus_lostres', titulo: 'Los Tres', tipo: 'Creador', query: 'Los Tres', desc: 'Discografía de estudio en orden' },
    { id: 'col_mus_intiillimani', titulo: 'Inti-Illimani', tipo: 'Creador', query: 'Inti-Illimani', desc: 'Discografía de estudio en orden' },
    { id: 'col_mus_gen_rock_clasico', titulo: 'Rock Clásico', tipo: 'Saga', query: 'Rock Clásico', desc: 'Leyendas esenciales del rock clásico' },
    { id: 'col_mus_gen_alt_indie', titulo: 'Rock Alternativo e Indie', tipo: 'Saga', query: 'Rock Alternativo e Indie', desc: 'Referentes del rock alternativo e indie' },
    { id: 'col_mus_gen_pop', titulo: 'Pop Contemporáneo', tipo: 'Saga', query: 'Pop Contemporáneo', desc: 'Íconos del pop contemporáneo' },
    { id: 'col_mus_gen_hiphop', titulo: 'Hip-Hop y Rap', tipo: 'Saga', query: 'Hip-Hop y Rap', desc: 'Obras fundamentales del hip-hop y rap' },
    { id: 'col_mus_gen_rnb_soul', titulo: 'R&B y Soul', tipo: 'Saga', query: 'R&B y Soul', desc: 'Voces esenciales del R&B y soul' },
    { id: 'col_mus_gen_electronica', titulo: 'Electrónica', tipo: 'Saga', query: 'Electrónica', desc: 'Pioneros y referentes de la música electrónica' },
    { id: 'col_mus_gen_metal', titulo: 'Metal y Hard Rock', tipo: 'Saga', query: 'Metal y Hard Rock', desc: 'Clásicos del metal y hard rock' },
    { id: 'col_mus_gen_rock_espanol', titulo: 'Rock en Español', tipo: 'Saga', query: 'Rock en Español', desc: 'Hitos del rock en español' },
    { id: 'col_mus_gen_rock_chileno', titulo: 'Rock y Pop Chileno', tipo: 'Saga', query: 'Rock y Pop Chileno', desc: 'Esenciales del rock y pop chileno' },
    { id: 'col_mus_gen_nueva_cancion', titulo: 'Nueva Canción y Folclore Latinoamericano', tipo: 'Saga', query: 'Nueva Canción y Folclore Latinoamericano', desc: 'Raíz folclórica y Nueva Canción latinoamericana' },
    { id: 'col_mus_gen_urbano', titulo: 'Urbano Latino y Reggaetón', tipo: 'Saga', query: 'Urbano Latino y Reggaetón', desc: 'Referentes del género urbano latino' },
    { id: 'col_mus_gen_jazz_blues', titulo: 'Jazz y Blues', tipo: 'Saga', query: 'Jazz y Blues', desc: 'Maestros esenciales del jazz y el blues' }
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
    { id: 'col_bk_brandon_sanderson', titulo: 'Brandon Sanderson', tipo: 'Creador', query: 'Brandon Sanderson', desc: 'Novelas principales en orden cronológico' },
    { id: 'col_bk_stephen_king', titulo: 'Stephen King', tipo: 'Creador', query: 'Stephen King', desc: 'Novelas esenciales en orden de publicación' },
    { id: 'col_bk_jrr_tolkien', titulo: 'J.R.R. Tolkien', tipo: 'Creador', query: 'J.R.R. Tolkien', desc: 'Obras principales en orden' },
    { id: 'col_bk_george_rr_martin', titulo: 'George R.R. Martin', tipo: 'Creador', query: 'George R.R. Martin', desc: 'Novelas principales en orden' },
    { id: 'col_bk_agatha_christie', titulo: 'Agatha Christie', tipo: 'Creador', query: 'Agatha Christie', desc: 'Novelas de misterio imprescindibles' },
    { id: 'col_bk_gabriel_garcia_marquez', titulo: 'Gabriel García Márquez', tipo: 'Creador', query: 'Gabriel García Márquez', desc: 'Novelas y relatos principales en orden' },
    { id: 'col_bk_isabel_allende', titulo: 'Isabel Allende', tipo: 'Creador', query: 'Isabel Allende', desc: 'Novelas principales en orden' },
    { id: 'col_bk_haruki_murakami', titulo: 'Haruki Murakami', tipo: 'Creador', query: 'Haruki Murakami', desc: 'Novelas principales en orden cronológico' },
    { id: 'col_bk_jk_rowling', titulo: 'J.K. Rowling', tipo: 'Creador', query: 'J.K. Rowling', desc: 'Obras principales en orden cronológico' },
    { id: 'col_bk_neil_gaiman', titulo: 'Neil Gaiman', tipo: 'Creador', query: 'Neil Gaiman', desc: 'Novelas y relatos principales en orden' },
    { id: 'col_bk_isaac_asimov', titulo: 'Isaac Asimov', tipo: 'Creador', query: 'Isaac Asimov', desc: 'Ciencia ficción y relatos esenciales' },
    { id: 'col_bk_george_orwell', titulo: 'George Orwell', tipo: 'Creador', query: 'George Orwell', desc: 'Obras principales en orden cronológico' },
    { id: 'col_bk_dostoyevski', titulo: 'Fiódor Dostoyevski', tipo: 'Creador', query: 'Fiódor Dostoyevski', desc: 'Novelas principales en orden cronológico' },
    { id: 'col_bk_jane_austen', titulo: 'Jane Austen', tipo: 'Creador', query: 'Jane Austen', desc: 'Novelas completas en orden de publicación' },
    { id: 'col_bk_ursula_leguin', titulo: 'Ursula K. Le Guin', tipo: 'Creador', query: 'Ursula K. Le Guin', desc: 'Novelas principales en orden cronológico' },
    { id: 'col_bk_margaret_atwood', titulo: 'Margaret Atwood', tipo: 'Creador', query: 'Margaret Atwood', desc: 'Novelas principales en orden cronológico' },
    { id: 'col_bk_julio_cortazar', titulo: 'Julio Cortázar', tipo: 'Creador', query: 'Julio Cortázar', desc: 'Novelas y colecciones de relatos en orden' },
    { id: 'col_bk_roberto_bolano', titulo: 'Roberto Bolaño', tipo: 'Creador', query: 'Roberto Bolaño', desc: 'Novelas y relatos esenciales en orden' },
    { id: 'col_bk_jorge_luis_borges', titulo: 'Jorge Luis Borges', tipo: 'Creador', query: 'Jorge Luis Borges', desc: 'Colecciones de relatos y ensayos esenciales' },
    { id: 'col_bk_mario_vargas_llosa', titulo: 'Mario Vargas Llosa', tipo: 'Creador', query: 'Mario Vargas Llosa', desc: 'Novelas principales en orden cronológico' },
    { id: 'col_bk_patrick_rothfuss', titulo: 'Patrick Rothfuss', tipo: 'Creador', query: 'Patrick Rothfuss', desc: 'Obras principales en orden cronológico' },
    { id: 'col_bk_pierce_brown', titulo: 'Pierce Brown', tipo: 'Creador', query: 'Pierce Brown', desc: 'Novelas principales en orden cronológico' },
    { id: 'col_bk_saga_stormlight', titulo: 'The Stormlight Archive', tipo: 'Saga', query: 'The Stormlight Archive', desc: 'Orden oficial de lectura de Roshar' },
    { id: 'col_bk_saga_mistborn', titulo: 'Mistborn', tipo: 'Saga', query: 'Mistborn', desc: 'Era 1 y Era 2 en orden oficial' },
    { id: 'col_bk_saga_cosmere', titulo: 'Cosmere', tipo: 'Saga', query: 'Cosmere', desc: 'Universo del Cosmere en orden de publicación' },
    { id: 'col_bk_saga_middle_earth', titulo: 'Middle-earth', tipo: 'Saga', query: 'Middle-earth', desc: 'The Hobbit, The Lord of the Rings y Silmarillion' },
    { id: 'col_bk_saga_asoiaf', titulo: 'A Song of Ice and Fire', tipo: 'Saga', query: 'A Song of Ice and Fire', desc: 'Serie principal en orden oficial' },
    { id: 'col_bk_saga_harry_potter', titulo: 'Harry Potter', tipo: 'Saga', query: 'Harry Potter', desc: 'Los siete libros oficiales en orden' },
    { id: 'col_bk_saga_percy_jackson', titulo: 'Percy Jackson & the Olympians', tipo: 'Saga', query: 'Percy Jackson', desc: 'Serie principal en orden oficial' },
    { id: 'col_bk_saga_witcher', titulo: 'The Witcher', tipo: 'Saga', query: 'The Witcher', desc: 'Orden oficial de lectura de Geralt de Rivia' },
    { id: 'col_bk_saga_dune', titulo: 'Dune', tipo: 'Saga', query: 'Dune', desc: 'Hexalogía original de Frank Herbert' },
    { id: 'col_bk_saga_foundation', titulo: 'Foundation', tipo: 'Saga', query: 'Foundation', desc: 'Ciclo oficial de la Fundación en orden de publicación' },
    { id: 'col_bk_saga_wheel_of_time', titulo: 'The Wheel of Time', tipo: 'Saga', query: 'The Wheel of Time', desc: 'Los 14 libros principales y precuela oficial' },
    { id: 'col_bk_saga_dark_tower', titulo: 'The Dark Tower', tipo: 'Saga', query: 'The Dark Tower', desc: 'Serie completa en orden oficial' },
    { id: 'col_bk_saga_kingkiller', titulo: 'The Kingkiller Chronicle', tipo: 'Saga', query: 'The Kingkiller Chronicle', desc: 'Crónica del Asesino de Reyes en orden' },
    { id: 'col_bk_saga_red_rising', titulo: 'Red Rising', tipo: 'Saga', query: 'Red Rising', desc: 'Saga completa de Amanecer Rojo en orden' },
    { id: 'col_bk_saga_hunger_games', titulo: 'The Hunger Games', tipo: 'Saga', query: 'The Hunger Games', desc: 'Trilogía original y precuelas oficiales' },
    { id: 'col_bk_saga_narnia', titulo: 'The Chronicles of Narnia', tipo: 'Saga', query: 'The Chronicles of Narnia', desc: 'Los siete libros en orden de publicación' },
    { id: 'col_bk_saga_discworld', titulo: 'Discworld', tipo: 'Saga', query: 'Discworld', desc: 'Entregas fundamentales del Mundodisco en orden' },
    { id: 'col_bk_saga_expanse', titulo: 'The Expanse', tipo: 'Saga', query: 'The Expanse', desc: 'Las 9 novelas principales en orden oficial' },
    { id: 'col_bk_saga_three_body', titulo: "Remembrance of Earth's Past", tipo: 'Saga', query: "Remembrance of Earth's Past", desc: 'Trilogía del Problema de los Tres Cuerpos' },
    { id: 'col_bk_saga_sherlock', titulo: 'Sherlock Holmes', tipo: 'Saga', query: 'Sherlock Holmes', desc: 'Canon completo de Arthur Conan Doyle en orden' },
    { id: 'col_bk_saga_poirot', titulo: 'Hercule Poirot', tipo: 'Saga', query: 'Hercule Poirot', desc: 'Casos esenciales de Hercule Poirot en orden' },
    { id: 'col_bk_saga_cementerio', titulo: 'The Cemetery of Forgotten Books', tipo: 'Saga', query: 'The Cemetery of Forgotten Books', desc: 'Tetralogía de El Cementerio de los Libros Olvidados' }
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

let _EXT_COLECCIONES_DATA = null;
let _EXT_COLECCIONES_PROMISE = null;

function cargarColeccionesExternasBot() {
  if (_EXT_COLECCIONES_DATA) return Promise.resolve(_EXT_COLECCIONES_DATA);
  if (_EXT_COLECCIONES_PROMISE) return _EXT_COLECCIONES_PROMISE;
  _EXT_COLECCIONES_PROMISE = fetch('./data/colecciones.json?v=320')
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

function obtenerColeccionesParaCategoria() {
  const key = obtenerClaveColeccionesCat();
  const extCols = _EXT_COLECCIONES_DATA?.categorias?.[key];
  if (Array.isArray(extCols) && extCols.length) {
    return extCols;
  }
  return COLECCIONES_DISCOVER_BASE[key] || [];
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
          </div>
        `;
        card.onclick = () => abrirColeccionDiscover(col);
        grid.appendChild(card);
      });
      bodyEl.appendChild(grid);
    };

    buildGrid(lblCreadores, directores);
    const lblSecundaria = cat === 'Musica' ? tLang('Géneros', 'Genres') : tLang('Sagas', 'Sagas');
    buildGrid(lblSecundaria, sagas);
  };

  vCols.innerHTML = `
    <div style="display:flex; align-items:center; gap:10px; margin-bottom:14px;">
      <button type="button" class="btn-discover-back" id="btn-cols-volver" title="${tLang('Volver', 'Back')}" aria-label="${tLang('Volver', 'Back')}">
        <svg class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18"/></svg>
      </button>
      <h2 style="margin:0; font-size:1.22rem; font-weight:800; color:var(--text);">${tLang('Colecciones', 'Collections')}</h2>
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
    <div style="display:flex; align-items:center; gap:10px; margin-bottom:16px;">
      <button type="button" class="btn-discover-back" id="btn-col-volver" title="${tLang('Volver', 'Back')}" aria-label="${tLang('Volver', 'Back')}">
        <svg class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18"/></svg>
      </button>
      <h2 style="margin:0; font-size:1.25rem; font-weight:800; color:var(--text); min-width:0; flex:1;">${esc(col.titulo)}</h2>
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
      const miReg = typeof buscarRegistroUsuarioParaProducto === 'function' ? buscarRegistroUsuarioParaProducto(itemConCat) : null;
      const yaRegistrada = Boolean(miReg);

      const friendsWatched = (typeof obtenerAmigosActividadItem === 'function'
        ? obtenerAmigosActividadItem(itemConCat, cat).filter(a => a.tipo === 'visto')
        : []).slice(0, 3);

      const friendsBubblesHtml = friendsWatched.length ? `
        <div class="discover-col-friends-bubbles" onclick="event.stopPropagation()">
          ${friendsWatched.map(act => {
            const avHtml = act.amigoAvatar && (act.amigoAvatar.startsWith('http') || act.amigoAvatar.startsWith('data:'))
              ? `<img loading="lazy" decoding="async" src="${esc(act.amigoAvatar)}" alt="${esc(act.amigo)}">`
              : `<span>${esc(act.amigoAvatar || '🦊')}</span>`;
            const actKey = encodeURIComponent(JSON.stringify(act));
            return `<button type="button" class="discover-col-friend-bubble" data-act="${actKey}" onclick="abrirModalDetalleActividadAmigo(this)" title="${esc(act.amigo)} ${tLang('ya la vio', 'watched this')}">${avHtml}</button>`;
          }).join('')}
        </div>
      ` : '';

      const ticketHtml = yaRegistrada ? `
        <span class="discover-col-reg-ticket" title="${tLang('Ya registrada', 'Already logged')}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
        </span>
      ` : '';

      const metaParts = [it.creador, it.anio].filter(Boolean);
      const metaText = metaParts.length ? `(${metaParts.join(', ')})` : '';

      const card = document.createElement('div');
      card.className = 'discover-card discover-col-item-card';
      card.style.cursor = 'pointer';
      card.innerHTML = `
        <div class="discover-col-poster-wrap">
          <img class="discover-poster" loading="lazy" src="${esc(it.poster || fallbackSvg)}" onerror="this.onerror=null;this.src='${fallbackSvg}';" alt="${esc(it.tituloOriginal || '')}">
          ${friendsBubblesHtml}
          ${ticketHtml}
        </div>
        <div class="discover-body">
          <div class="discover-title">${esc(it.tituloOriginal || '')}</div>
          ${metaText ? `<div class="discover-col-item-meta">${esc(metaText)}</div>` : ''}
          <div class="discover-col-actions-row">
            <button type="button" class="btn-col-icon-action btn-col-reg ${yaRegistrada ? 'is-active' : ''}" title="${yaRegistrada ? tLang('Registrada', 'Logged') : tLang('Marcar como registrada', 'Mark as logged')}" aria-label="${tLang('Marcar como registrada', 'Mark as logged')}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12.75 11.25 15 15 9.75"/><circle cx="12" cy="12" r="9"/></svg>
            </button>
            <button type="button" class="btn-col-icon-action btn-col-wl ${yaEnLista ? 'is-active' : ''}" title="${yaEnLista ? tLang('En Watchlist', 'In Watchlist') : tLang('Agregar a Watchlist', 'Add to Watchlist')}" aria-label="${tLang('Agregar a Watchlist', 'Add to Watchlist')}">
              <svg viewBox="0 0 24 24" fill="${yaEnLista ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0 1 11.186 0Z"/></svg>
            </button>
          </div>
        </div>
      `;
      const btnReg = card.querySelector('.btn-col-reg');
      if (btnReg) {
        btnReg.onclick = e => {
          e.stopPropagation();
          if (miReg && typeof abrirEditorRegistroCompleto === 'function') {
            abrirEditorRegistroCompleto(miReg.id);
          } else if (typeof registrarDirectoDesdeDiscover === 'function') {
            registrarDirectoDesdeDiscover(itemConCat);
          }
        };
      }
      const btnWl = card.querySelector('.btn-col-wl');
      if (btnWl) {
        btnWl.onclick = e => {
          e.stopPropagation();
          if (typeof agregarAWatchlistDirecto === 'function') {
            agregarAWatchlistDirecto(itemConCat, btnWl);
          }
          const ahoraEnLista = typeof estaEnWatchlist === 'function' ? estaEnWatchlist(itemConCat) : !btnWl.classList.contains('is-active');
          btnWl.classList.toggle('is-active', ahoraEnLista);
          const svg = btnWl.querySelector('svg');
          if (svg) svg.setAttribute('fill', ahoraEnLista ? 'currentColor' : 'none');
        };
      }
      card.onclick = e => {
        if (e.target.closest('.btn-col-icon-action, .discover-col-friend-bubble')) return;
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
  const creatorLabelMap = {};
  const addCreatorSignal = (rawCreator, weight) => {
    const clean = String(rawCreator || '').split(',')[0].trim();
    const c = _normSwipeKey(clean);
    if (!c) return;
    userCreatorScore[c] = (userCreatorScore[c] || 0) + weight;
    if (!creatorLabelMap[c]) creatorLabelMap[c] = clean;
  };

  (estado.registros || []).filter(r => r.categoria === cat && r.creador).forEach(r => {
    const cal = Number(r.calificacion) || 0;
    const w = cal >= 4 ? 4 : (cal > 0 && cal < 2.5 ? -2 : 2);
    addCreatorSignal(r.creador, w);
  });
  (estado.watchlist || []).filter(w => w.categoria === cat && w.creador).forEach(w => {
    addCreatorSignal(w.creador, 2.5);
  });

  // Incluir también títulos de colecciones curadas para enriquecer recomendaciones similares
  const colsPool = (obtenerColeccionesParaCategoria() || []).flatMap(c => c.items || []);
  const combinedPool = [...pool, ...colsPool];

  const seen = new Set();
  const filtered = [];
  combinedPool.forEach(it => {
    const tit = it.tituloOriginal || it.titulo || '';
    const k = _normSwipeKey(tit);
    if (!k || seen.has(k) || dislikedSet.has(k) || regsSet.has(k) || wlSet.has(k) || _swipeState.skippedKeys.has(k)) return;
    seen.add(k);
    const rawC = String(it.creador || '').split(',')[0].trim();
    const cKey = _normSwipeKey(rawC);
    if (cKey && rawC && !creatorLabelMap[cKey]) creatorLabelMap[cKey] = rawC;
    const algoScore = (prefs.likedCreators[cKey] || 0) * 3 + (userCreatorScore[cKey] || 0);
    filtered.push({ ...it, categoria: cat, subcategoria: sub, _algoScore: algoScore + Math.random() * 0.6 });
  });

  _swipeState.creatorLabelMap = { ...(prefs.creatorLabels || {}), ...creatorLabelMap };
  filtered.sort((a, b) => b._algoScore - a._algoScore);
  return filtered;
}

function actualizarAlgoritmoSwipePorCreador(rawCreator, delta) {
  const clean = String(rawCreator || '').split(',')[0].trim();
  const cKey = _normSwipeKey(clean);
  if (!cKey) return;
  const prefs = leerSwipePrefs();
  prefs.likedCreators = prefs.likedCreators || {};
  prefs.creatorLabels = prefs.creatorLabels || {};
  prefs.likedCreators[cKey] = (prefs.likedCreators[cKey] || 0) + delta;
  if (clean) prefs.creatorLabels[cKey] = clean;
  guardarSwipePrefs(prefs);
}

function recargarMasParaSwipe() {
  if (_swipeState.loadingMore || typeof SERVER_API === 'undefined') return;
  _swipeState.loadingMore = true;
  const cols = obtenerColeccionesParaCategoria();
  const prefs = leerSwipePrefs();

  // Combinar creadores de swipePrefs + registros + watchlist
  const combinedScores = { ...(prefs.likedCreators || {}) };
  const labelMap = { ...(prefs.creatorLabels || {}), ...(_swipeState.creatorLabelMap || {}) };
  (estado.registros || []).filter(r => r.categoria === _swipeState.cat && r.creador).forEach(r => {
    const clean = String(r.creador).split(',')[0].trim();
    const k = _normSwipeKey(clean);
    if (!k) return;
    const cal = Number(r.calificacion) || 0;
    combinedScores[k] = (combinedScores[k] || 0) + (cal >= 4 ? 3 : (cal > 0 && cal < 2.5 ? -2 : 1));
    if (!labelMap[k]) labelMap[k] = clean;
  });
  (estado.watchlist || []).filter(w => w.categoria === _swipeState.cat && w.creador).forEach(w => {
    const clean = String(w.creador).split(',')[0].trim();
    const k = _normSwipeKey(clean);
    if (!k) return;
    combinedScores[k] = (combinedScores[k] || 0) + 2;
    if (!labelMap[k]) labelMap[k] = clean;
  });

  const topLiked = Object.entries(combinedScores)
    .filter(([, sc]) => sc > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const pickCreator = topLiked.length ? topLiked[Math.floor(Math.random() * topLiked.length)][0] : '';
  const randomCol = cols[Math.floor(Math.random() * cols.length)];
  const query = (pickCreator && (labelMap[pickCreator] || pickCreator)) || (randomCol ? randomCol.query : '2024');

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
    guardarSwipePrefs(prefs);
    actualizarAlgoritmoSwipePorCreador(item.creador, -2);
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
    actualizarAlgoritmoSwipePorCreador(item.creador, 2.5);
    if (typeof agregarAWatchlistDirecto === 'function') {
      agregarAWatchlistDirecto(item, null);
    }
  }
  if (_swipeState.deck.length < 3) recargarMasParaSwipe();
  renderizarTarjetaSwipeActual();
}

function abrirModalRegistroRapidoSwipe(item) {
  if (!item) return;
  const modal = document.getElementById('modal-edicion');
  const tituloEl = document.getElementById('modal-titulo');
  const contEl = document.getElementById('modal-contenido');
  const btnConfirm = document.getElementById('btn-modal-confirmar');
  if (!modal || !tituloEl || !contEl || !btnConfirm) return;

  const l = (typeof userPrefs !== 'undefined' && userPrefs.lang) || 'es';
  const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const tit = item.tituloOriginal || item.titulo || '';
  const phFecha = tLang('dd/mm/aaaa', 'dd/mm/yyyy');
  const hoy = new Date();
  const hoyStr = `${String(hoy.getDate()).padStart(2, '0')}/${String(hoy.getMonth() + 1).padStart(2, '0')}/${hoy.getFullYear()}`;

  tituloEl.textContent = tLang('Registro rápido', 'Quick Log');
  contEl.innerHTML = `
    <div style="margin-bottom:12px;">
      <div style="font-size:0.95rem; font-weight:700; color:var(--text);">${esc(tit)}</div>
      <div style="font-size:0.78rem; color:var(--muted);">${esc(item.creador || '')}${item.anio ? ` (${esc(item.anio)})` : ''}</div>
    </div>

    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;flex-wrap:wrap;gap:6px;">
      <span style="font-size:0.8rem;color:var(--muted);font-weight:600;">${tLang('Fecha:', 'Date:')}</span>
      <div class="date-precision-tabs" id="swipe-prec-tabs">
        <button type="button" class="date-prec-btn active" data-prec="dia">${tLang('Día', 'Day')}</button>
        <button type="button" class="date-prec-btn" data-prec="semana">${tLang('Semana', 'Week')}</button>
        <button type="button" class="date-prec-btn" data-prec="mes">${tLang('Mes', 'Month')}</button>
        <button type="button" class="date-prec-btn" data-prec="anio">${tLang('Año', 'Year')}</button>
      </div>
    </div>

    <div id="swipe-wrap-prec-dia" style="margin-bottom:10px;">
      <div style="display:flex; gap:8px; align-items:center;">
        <input type="text" id="swipe-reg-fecha-dia" class="form-input date-input" placeholder="${phFecha}" value="${hoyStr}" style="flex:1;">
        <button type="button" class="btn-today-pill btn-today-input" id="btn-swipe-fecha-hoy" style="height:38px; padding:0 12px;">${tLang('Hoy', 'Today')}</button>
      </div>
    </div>

    <div id="swipe-wrap-prec-semana" style="display:none;margin-bottom:10px;">
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <div style="flex:1;min-width:85px;"><label style="font-size:0.74rem;color:var(--muted);">${tLang('Año:', 'Year:')}</label><select id="swipe-sel-sem-anio" class="form-input" style="height:38px;padding:4px 8px;"></select></div>
        <div style="flex:1.2;min-width:105px;"><label style="font-size:0.74rem;color:var(--muted);">${tLang('Mes:', 'Month:')}</label><select id="swipe-sel-sem-mes" class="form-input" style="height:38px;padding:4px 8px;"></select></div>
        <div style="flex:1.8;min-width:150px;"><label style="font-size:0.74rem;color:var(--muted);">${tLang('Semana:', 'Week:')}</label><select id="swipe-sel-sem-num" class="form-input" style="height:38px;padding:4px 8px;"></select></div>
      </div>
    </div>

    <div id="swipe-wrap-prec-mes" style="display:none;margin-bottom:10px;">
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <div style="flex:1.2;min-width:120px;"><label style="font-size:0.74rem;color:var(--muted);">${tLang('Mes:', 'Month:')}</label><select id="swipe-sel-mes-nombre" class="form-input" style="height:38px;padding:4px 8px;"></select></div>
        <div style="flex:1;min-width:95px;"><label style="font-size:0.74rem;color:var(--muted);">${tLang('Año:', 'Year:')}</label><select id="swipe-sel-mes-anio" class="form-input" style="height:38px;padding:4px 8px;"></select></div>
      </div>
    </div>

    <div id="swipe-wrap-prec-anio" style="display:none;margin-bottom:10px;">
      <label style="font-size:0.74rem;color:var(--muted);">${tLang('Año:', 'Year:')}</label><select id="swipe-sel-solo-anio" class="form-input" style="height:38px;padding:4px 8px;max-width:160px;"></select>
    </div>

    <div class="checkbox-row" style="margin-bottom:14px;">
      <input type="checkbox" id="swipe-reg-sin-fecha">
      <label for="swipe-reg-sin-fecha">${tLang('Sin fecha', 'No date')}</label>
    </div>

    <div style="margin-bottom:12px;">
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:4px;">
        <label style="font-size:0.84rem; color:var(--muted); font-weight:600; margin:0;">${tLang('Calificación:', 'Rating:')}</label>
        <span id="swipe-reg-rating-label" style="font-size:0.82rem; font-weight:700; color:var(--accent);">0.0 / 5</span>
      </div>
      <div id="swipe-reg-stars" style="display:flex; gap:6px; align-items:center;"></div>
    </div>

    <div>
      <label style="font-size:0.84rem; color:var(--muted); font-weight:600; display:block; margin-bottom:4px;">${tLang('Comentario:', 'Comment:')}</label>
      <textarea id="swipe-reg-comentario" class="comment-box" rows="3" placeholder="${tLang('Escribe una reseña o nota breve...', 'Write a short review or note...')}"></textarea>
    </div>
  `;

  let precActual = 'dia';
  const tabs = contEl.querySelectorAll('#swipe-prec-tabs .date-prec-btn');
  const wraps = {
    dia: document.getElementById('swipe-wrap-prec-dia'),
    semana: document.getElementById('swipe-wrap-prec-semana'),
    mes: document.getElementById('swipe-wrap-prec-mes'),
    anio: document.getElementById('swipe-wrap-prec-anio')
  };
  tabs.forEach(btn => {
    btn.onclick = () => {
      precActual = btn.dataset.prec || 'dia';
      tabs.forEach(b => b.classList.toggle('active', b === btn));
      Object.entries(wraps).forEach(([k, el]) => {
        if (el) el.style.display = (k === precActual) ? 'block' : 'none';
      });
    };
  });

  const anios = typeof obtenerListaAniosFechaAproximada === 'function' ? obtenerListaAniosFechaAproximada() : [hoy.getFullYear(), hoy.getFullYear() - 1];
  const mesesEs = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  const mesesEn = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const mesesDisp = l === 'en' ? mesesEn : mesesEs;

  const semAnio = document.getElementById('swipe-sel-sem-anio');
  const semMes = document.getElementById('swipe-sel-sem-mes');
  const semNum = document.getElementById('swipe-sel-sem-num');
  const poblarSemSwipe = () => {
    if (!semAnio || !semMes || !semNum) return;
    const y = Number(semAnio.value) || hoy.getFullYear();
    const m = Number(semMes.value) || 0;
    const daysInM = new Date(y, m + 1, 0).getDate();
    const opts = [];
    for (let dStart = 1; dStart <= daysInM; dStart += 7) {
      const dEnd = Math.min(daysInM, dStart + 6);
      const s1 = `${String(dStart).padStart(2, '0')}/${String(m + 1).padStart(2, '0')}/${y}`;
      const s2 = `${String(dEnd).padStart(2, '0')}/${String(m + 1).padStart(2, '0')}/${y}`;
      opts.push(`<option value="${s1} ➔ ${s2}">${s1} ➔ ${s2}</option>`);
    }
    semNum.innerHTML = opts.join('');
  };
  if (semAnio && semMes) {
    semAnio.innerHTML = anios.map(a => `<option value="${a}">${a}</option>`).join('');
    semMes.innerHTML = mesesDisp.map((m, idx) => `<option value="${idx}" ${idx === hoy.getMonth() ? 'selected' : ''}>${m}</option>`).join('');
    poblarSemSwipe();
    semAnio.onchange = poblarSemSwipe;
    semMes.onchange = poblarSemSwipe;
  }

  const mesNom = document.getElementById('swipe-sel-mes-nombre');
  const mesAnio = document.getElementById('swipe-sel-mes-anio');
  if (mesNom && mesAnio) {
    mesNom.innerHTML = mesesEs.map((m, idx) => `<option value="${m}" ${idx === hoy.getMonth() ? 'selected' : ''}>${mesesDisp[idx]}</option>`).join('');
    mesAnio.innerHTML = anios.map(a => `<option value="${a}">${a}</option>`).join('');
  }
  const soloAnio = document.getElementById('swipe-sel-solo-anio');
  if (soloAnio) soloAnio.innerHTML = anios.map(a => `<option value="${a}">${a}</option>`).join('');

  let fpSwipe = null;
  if (typeof flatpickr !== 'undefined') {
    fpSwipe = flatpickr('#swipe-reg-fecha-dia', {
      locale: (l === 'en' ? 'default' : 'es'),
      dateFormat: 'd/m/Y',
      allowInput: false,
      disableMobile: true,
      defaultDate: hoyStr
    });
  }
  const btnHoy = document.getElementById('btn-swipe-fecha-hoy');
  if (btnHoy) {
    btnHoy.onclick = () => {
      const inp = document.getElementById('swipe-reg-fecha-dia');
      if (fpSwipe) fpSwipe.setDate(new Date(), true);
      else if (inp) inp.value = hoyStr;
      const chk = document.getElementById('swipe-reg-sin-fecha');
      if (chk) chk.checked = false;
    };
  }

  let califActual = 0;
  const starsEl = document.getElementById('swipe-reg-stars');
  const ratingLbl = document.getElementById('swipe-reg-rating-label');
  const renderStars = (val) => {
    if (!starsEl) return;
    starsEl.innerHTML = '';
    for (let i = 1; i <= 5; i++) {
      const s = document.createElement('span');
      s.className = 'star';
      s.style.cursor = 'pointer';
      s.style.fontSize = '1.65rem';
      const fillPct = val >= i ? 100 : (val >= i - 0.5 ? 50 : 0);
      s.innerHTML = fillPct === 100
        ? '<span style="color:var(--accent);">★</span>'
        : (fillPct === 50
          ? '<span style="background:linear-gradient(90deg,var(--accent) 50%, var(--muted) 50%);-webkit-background-clip:text;-webkit-text-fill-color:transparent;">★</span>'
          : '<span style="color:var(--muted);opacity:0.45;">★</span>');
      s.onclick = e => {
        const rect = s.getBoundingClientRect();
        const nextVal = (e.clientX - rect.left < rect.width / 2) ? i - 0.5 : i;
        califActual = (califActual === nextVal) ? 0 : nextVal;
        renderStars(califActual);
        if (ratingLbl) ratingLbl.textContent = `${califActual.toFixed(1)} / 5`;
      };
      starsEl.appendChild(s);
    }
  };
  renderStars(0);

  btnConfirm.textContent = tLang('Guardar registro', 'Save log');
  btnConfirm.disabled = false;
  btnConfirm.onclick = () => {
    const sinF = document.getElementById('swipe-reg-sin-fecha')?.checked;
    let fechaGuardar = 'Sin fecha';
    if (!sinF) {
      if (precActual === 'dia') {
        fechaGuardar = (document.getElementById('swipe-reg-fecha-dia')?.value || '').trim() || hoyStr;
      } else if (precActual === 'semana') {
        fechaGuardar = document.getElementById('swipe-sel-sem-num')?.value || hoyStr;
      } else if (precActual === 'mes') {
        fechaGuardar = `${document.getElementById('swipe-sel-mes-nombre')?.value || mesesEs[hoy.getMonth()]} ${document.getElementById('swipe-sel-mes-anio')?.value || hoy.getFullYear()}`;
      } else if (precActual === 'anio') {
        fechaGuardar = String(document.getElementById('swipe-sel-solo-anio')?.value || hoy.getFullYear());
      }
    }

    const rawCom = (document.getElementById('swipe-reg-comentario')?.value || '').trim();
    const comFinal = typeof asegurarPuntoFinal === 'function' ? asegurarPuntoFinal(rawCom) : rawCom;
    const c = item.categoria || _swipeState.cat || 'Peliculas';
    const s = item.subcategoria || _swipeState.sub || 'Películas';
    const savedId = typeof window.uuid_ === 'function' ? window.uuid_() : (`reg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);

    const payload = {
      id: savedId,
      categoria: c,
      subcategoria: s,
      titulo: tit,
      tituloBase: tit,
      subtitulo: item.tituloIngles || '',
      creador: item.creador || '',
      anio: item.anio || '',
      fechaInicio: fechaGuardar,
      fechaFin: fechaGuardar,
      calificacion: Number(califActual) || 0,
      comentario: comFinal,
      poster: item.poster || '',
      horas: '',
      esTemporadaUnica: false,
      numTempActual: '',
      totalTempOficiales: '',
      esRewatch: false
    };

    btnConfirm.disabled = true;
    btnConfirm.textContent = tLang('Guardando...', 'Saving...');

    const finalizar = (res) => {
      btnConfirm.disabled = false;
      btnConfirm.textContent = tLang('Guardar cambios', 'Save changes');
      if (res?.exito === false) {
        if (typeof mostrarToastPersonalizado === 'function') mostrarToastPersonalizado(res.error || tLang('Error al guardar', 'Save error'));
        return;
      }
      if (Array.isArray(estado.registros) && !estado.registros.some(r => r.id === (res?.id || savedId))) {
        estado.registros.unshift({ ...payload, id: res?.id || savedId });
      }
      const delta = payload.calificacion >= 4 ? 4 : (payload.calificacion > 0 && payload.calificacion < 2.5 ? -2 : 2);
      actualizarAlgoritmoSwipePorCreador(item.creador, delta);

      const idx = _swipeState.deck.findIndex(x => _normSwipeKey(x.tituloOriginal || x.titulo) === _normSwipeKey(tit));
      if (idx >= 0) _swipeState.deck.splice(idx, 1);
      if (typeof cerrarModal === 'function') cerrarModal();
      else modal.style.display = 'none';

      if (_swipeState.deck.length < 3) recargarMasParaSwipe();
      renderizarTarjetaSwipeActual();
      if (typeof mostrarToastPersonalizado === 'function') {
        mostrarToastPersonalizado(tLang('¡Registrado! Recomendaciones actualizadas', 'Logged! Recommendations updated'));
      }
    };

    if (typeof google !== 'undefined' && google?.script?.run) {
      google.script.run.withSuccessHandler(finalizar).guardarRegistro(payload, estado.userEmail);
    } else {
      finalizar({ exito: true, id: savedId });
    }
  };

  modal.style.display = 'flex';
}

function obtenerPosterAltaResSwipe(url) {
  const u = String(url || '').trim();
  if (!u) return '';
  return u
    .replace(/\/t\/p\/w(?:92|154|185|300|342|500)\//i, '/t/p/w780/')
    .replace(/\/(\d+)x(\d+)bb\.(jpg|png|webp)/i, '/1000x1000bb.$3')
    .replace(/\/(\d+)x(\d+)-(\d+)\.(jpg|png|webp)/i, '/1000x1000-$3.$4')
    .replace(/-(S|M)\.jpg$/i, '-L.jpg')
    .replace(/&zoom=1\b/i, '&zoom=2')
    .replace(/\/media\/(?:resize\/\d+\/-|crop\/\d+\/\d+)\/games\//i, '/media/games/');
}

function renderizarTarjetaSwipeActual() {
  const vSwp = document.getElementById('vista-discover-swipe');
  if (!vSwp) return;
  const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const current = _swipeState.deck[0] || null;
  const fallbackSvg = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='450' fill='%23334155'><rect width='100%' height='100%'/></svg>";
  const highResPoster = current ? (obtenerPosterAltaResSwipe(current.poster) || fallbackSvg) : fallbackSvg;

  vSwp.innerHTML = `
    <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:14px;">
      <button type="button" class="btn-discover-back" id="btn-swipe-volver" title="${tLang('Volver', 'Back')}" aria-label="${tLang('Volver', 'Back')}">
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
          <img class="swipe-card-poster" src="${esc(highResPoster)}" onerror="this.onerror=null;this.src='${fallbackSvg}';" alt="${esc(current.tituloOriginal || '')}" draggable="false">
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
        <button type="button" class="swipe-btn swipe-btn-quick" id="btn-swipe-quick-log" title="${tLang('Registro rápido', 'Quick log')}">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12.75 11.25 15 15 9.75"/><circle cx="12" cy="12" r="9"/></svg>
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
  const btnQuick = document.getElementById('btn-swipe-quick-log');
  const btnYes = document.getElementById('btn-swipe-yes');
  if (btnNo) btnNo.onclick = () => swipeAccionDislike();
  if (btnSkip) btnSkip.onclick = () => swipeAccionSkip();
  if (btnQuick) btnQuick.onclick = () => abrirModalRegistroRapidoSwipe(current);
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
