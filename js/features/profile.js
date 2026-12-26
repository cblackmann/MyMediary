/* Mediary — js/features/profile.js */
let avatarCropperState = {
  img: null,
  canvas: null,
  ctx: null,
  stageSize: 280,
  scale: 1,
  minScale: 1,
  maxScale: 4,
  offsetX: 140,
  offsetY: 140,
  rotation: 0,
  dragging: false,
  dragStartX: 0,
  dragStartY: 0,
  initialTouchDist: 0,
  initialScale: 1,
  eventsAttached: false
};
let avatarSeleccionadoTemp = null;

function procesarSubidaFotoPerfil(e) {
  const file = e.target?.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    const img = new Image();
    img.onload = () => abrirModalRecorteAvatar(img);
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
  e.target.value = '';
}

function abrirModalRecorteAvatar(imgObj) {
  avatarCropperState.img = imgObj;
  avatarCropperState.rotation = 0;
  const canvas = document.getElementById('canvas-crop-avatar');
  if (!canvas) return;
  avatarCropperState.canvas = canvas;
  avatarCropperState.ctx = canvas.getContext('2d');
  
  const stageSize = 280;
  canvas.width = stageSize;
  canvas.height = stageSize;
  avatarCropperState.stageSize = stageSize;
  
  centrarAvatarCropper(true);
  
  const modal = document.getElementById('modal-recortar-avatar');
  if (modal) modal.style.display = 'flex';
  
  conectarEventosCropperAvatar();
  redibujarCropperAvatar();
}

function cerrarModalRecorteAvatar() {
  const modal = document.getElementById('modal-recortar-avatar');
  if (modal) modal.style.display = 'none';
  avatarCropperState.img = null;
}

function obtenerDimensionesRotadas(img, rot) {
  const isRotated = (rot % 180 !== 0);
  return {
    w: isRotated ? img.naturalHeight : img.naturalWidth,
    h: isRotated ? img.naturalWidth : img.naturalHeight
  };
}

function centrarAvatarCropper(resetScale = false) {
  const img = avatarCropperState.img;
  if (!img) return;
  const { w, h } = obtenerDimensionesRotadas(img, avatarCropperState.rotation);
  const S = avatarCropperState.stageSize;
  
  const coverScale = Math.max(S / w, S / h);
  avatarCropperState.minScale = Math.max(0.2, coverScale * 0.7);
  avatarCropperState.maxScale = Math.max(coverScale * 4, 3.5);
  
  if (resetScale || avatarCropperState.scale < avatarCropperState.minScale) {
    avatarCropperState.scale = coverScale;
  }
  
  avatarCropperState.offsetX = S / 2;
  avatarCropperState.offsetY = S / 2;
  
  actualizarSliderZoomAvatar();
  redibujarCropperAvatar();
}

function redibujarCropperAvatar() {
  const { canvas, ctx, img, scale, offsetX, offsetY, rotation, stageSize } = avatarCropperState;
  if (!canvas || !ctx || !img) return;
  
  ctx.save();
  ctx.clearRect(0, 0, stageSize, stageSize);
  
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, stageSize, stageSize);
  
  ctx.translate(offsetX, offsetY);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.scale(scale, scale);
  
  ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  ctx.restore();
}

function actualizarSliderZoomAvatar() {
  const slider = document.getElementById('slider-crop-avatar-zoom');
  if (!slider) return;
  slider.min = avatarCropperState.minScale;
  slider.max = avatarCropperState.maxScale;
  slider.step = ((avatarCropperState.maxScale - avatarCropperState.minScale) / 100).toFixed(4);
  slider.value = avatarCropperState.scale;
}

function onCambiarZoomSliderAvatar(val) {
  avatarCropperState.scale = Math.max(avatarCropperState.minScale, Math.min(avatarCropperState.maxScale, val));
  redibujarCropperAvatar();
}

function ajustarZoomAvatar(delta) {
  const nuevo = avatarCropperState.scale + delta * (avatarCropperState.maxScale - avatarCropperState.minScale);
  onCambiarZoomSliderAvatar(nuevo);
  actualizarSliderZoomAvatar();
}

function rotarAvatarCropper(grados = 90) {
  avatarCropperState.rotation = (avatarCropperState.rotation + grados) % 360;
  centrarAvatarCropper(false);
}

function conectarEventosCropperAvatar() {
  if (avatarCropperState.eventsAttached) return;
  avatarCropperState.eventsAttached = true;
  
  const stage = document.getElementById('avatar-cropper-stage');
  if (!stage) return;
  
  stage.addEventListener('mousedown', e => {
    e.preventDefault();
    avatarCropperState.dragging = true;
    avatarCropperState.dragStartX = e.clientX - avatarCropperState.offsetX;
    avatarCropperState.dragStartY = e.clientY - avatarCropperState.offsetY;
  });
  
  window.addEventListener('mousemove', e => {
    if (!avatarCropperState.dragging) return;
    avatarCropperState.offsetX = e.clientX - avatarCropperState.dragStartX;
    avatarCropperState.offsetY = e.clientY - avatarCropperState.dragStartY;
    redibujarCropperAvatar();
  });
  
  window.addEventListener('mouseup', () => {
    avatarCropperState.dragging = false;
  });
  
  stage.addEventListener('wheel', e => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.08 : 0.92;
    avatarCropperState.scale = Math.max(avatarCropperState.minScale, Math.min(avatarCropperState.maxScale, avatarCropperState.scale * factor));
    actualizarSliderZoomAvatar();
    redibujarCropperAvatar();
  }, { passive: false });
  
  stage.addEventListener('touchstart', e => {
    if (e.touches.length === 1) {
      avatarCropperState.dragging = true;
      avatarCropperState.dragStartX = e.touches[0].clientX - avatarCropperState.offsetX;
      avatarCropperState.dragStartY = e.touches[0].clientY - avatarCropperState.offsetY;
    } else if (e.touches.length === 2) {
      avatarCropperState.dragging = false;
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      avatarCropperState.initialTouchDist = Math.hypot(dx, dy);
      avatarCropperState.initialScale = avatarCropperState.scale;
    }
  }, { passive: false });
  
  stage.addEventListener('touchmove', e => {
    e.preventDefault();
    if (e.touches.length === 1 && avatarCropperState.dragging) {
      avatarCropperState.offsetX = e.touches[0].clientX - avatarCropperState.dragStartX;
      avatarCropperState.offsetY = e.touches[0].clientY - avatarCropperState.dragStartY;
      redibujarCropperAvatar();
    } else if (e.touches.length === 2 && avatarCropperState.initialTouchDist > 0) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const ratio = dist / avatarCropperState.initialTouchDist;
      avatarCropperState.scale = Math.max(avatarCropperState.minScale, Math.min(avatarCropperState.maxScale, avatarCropperState.initialScale * ratio));
      actualizarSliderZoomAvatar();
      redibujarCropperAvatar();
    }
  }, { passive: false });
  
  stage.addEventListener('touchend', e => {
    if (e.touches.length === 0) {
      avatarCropperState.dragging = false;
      avatarCropperState.initialTouchDist = 0;
    } else if (e.touches.length === 1) {
      avatarCropperState.dragging = true;
      avatarCropperState.dragStartX = e.touches[0].clientX - avatarCropperState.offsetX;
      avatarCropperState.dragStartY = e.touches[0].clientY - avatarCropperState.offsetY;
      avatarCropperState.initialTouchDist = 0;
    }
  });
}

function confirmarRecorteAvatar() {
  const { img, scale, offsetX, offsetY, rotation, stageSize } = avatarCropperState;
  if (!img) return;
  
  const outSize = 360;
  const factor = outSize / stageSize;
  const outCanvas = document.createElement('canvas');
  outCanvas.width = outSize;
  outCanvas.height = outSize;
  const outCtx = outCanvas.getContext('2d');
  
  outCtx.fillStyle = '#090d16';
  outCtx.fillRect(0, 0, outSize, outSize);
  
  outCtx.translate(offsetX * factor, offsetY * factor);
  outCtx.rotate((rotation * Math.PI) / 180);
  outCtx.scale(scale * factor, scale * factor);
  outCtx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  
  const dataUrl = outCanvas.toDataURL('image/jpeg', 0.9);
  avatarSeleccionadoTemp = dataUrl;
  
  const prevBox = document.getElementById('crop-confirmed-preview');
  const prevImg = document.getElementById('crop-confirmed-img');
  if (prevImg) prevImg.src = dataUrl;
  if (prevBox) prevBox.style.display = 'flex';
  
  document.querySelectorAll('#avatar-presets-box .avatar-preset-btn').forEach(b => b.classList.remove('selected'));
  
  cerrarModalRecorteAvatar();
  mostrarToastPersonalizado(userPrefs.lang === 'en' ? ' 1:1 crop ready. Click "Save Profile" to apply.' : ' Recorte 1:1 listo. Pulsa "Guardar Perfil" para aplicar.');
}

function quitarFotoPersonalizada() {
  avatarSeleccionadoTemp = '🦊';
  const prevBox = document.getElementById('crop-confirmed-preview');
  if (prevBox) prevBox.style.display = 'none';
  document.querySelectorAll('#avatar-presets-box .avatar-preset-btn').forEach(b => {
    b.classList.toggle('selected', b.textContent === '🦊');
  });
}

// ==========================================
// SISTEMA DE FONDOS DE PESTAÑA DE PERFIL
// ==========================================
const FONDOS_PERFIL_DISPONIBLES = [
  { id: 'predeterminada', nombre: 'Predeterminado', nombreEn: 'Default', iconKey: 'x-mark', hexDark: '', hexLight: '', esDefault: true },
  { id: 'peliculas', nombre: 'Películas', nombreEn: 'Movies', iconKey: 'clapperboard', hexDark: '#b8869b', hexLight: '#945d73' },
  { id: 'cortos', nombre: 'Cortometrajes', nombreEn: 'Short Films', iconKey: 'short-film', hexDark: '#d8afc0', hexLight: '#b8869b' },
  { id: 'documentales', nombre: 'Documentales', nombreEn: 'Documentaries', iconKey: 'video-camera', hexDark: '#6fa882', hexLight: '#477d59' },
  { id: 'docuseries', nombre: 'Docuseries', nombreEn: 'Docuseries', iconKey: 'docuseries', hexDark: '#9bc9aa', hexLight: '#6fa882' },
  { id: 'series', nombre: 'Series', nombreEn: 'TV Shows', iconKey: 'tv', hexDark: '#6ba3a8', hexLight: '#4a7e83' },
  { id: 'musica', nombre: 'Música', nombreEn: 'Music', iconKey: 'musical-note', hexDark: '#c97b84', hexLight: '#a8525c' },
  { id: 'discos', nombre: 'Discos', nombreEn: 'Albums', iconKey: 'disc', hexDark: '#c97b84', hexLight: '#a8525c' },
  { id: 'artistas', nombre: 'Artistas', nombreEn: 'Artists', iconKey: 'microphone', hexDark: '#c97b84', hexLight: '#a8525c' },
  { id: 'conciertos', nombre: 'Conciertos', nombreEn: 'Concerts', iconKey: 'ticket', hexDark: '#c97b84', hexLight: '#a8525c' },
  { id: 'juegos', nombre: 'Videojuegos', nombreEn: 'Video Games', iconKey: 'gamepad', hexDark: '#5b89b8', hexLight: '#3b6a99' },
  { id: 'lecturas', nombre: 'Lecturas', nombreEn: 'Readings', iconKey: 'book-open', hexDark: '#a89f91', hexLight: '#7c7263' },
  { id: 'libros', nombre: 'Libros', nombreEn: 'Books', iconKey: 'book', hexDark: '#c7a26b', hexLight: '#96723c' },
  { id: 'comics', nombre: 'Cómics', nombreEn: 'Comics', iconKey: 'comic-boom', hexDark: '#c87d55', hexLight: '#a3552a' },
  { id: 'mangas', nombre: 'Mangas', nombreEn: 'Manga', iconKey: 'manga', hexDark: '#b85d65', hexLight: '#963f47' }
];
const PORTADAS_DISPONIBLES = FONDOS_PERFIL_DISPONIBLES;

const LEGACY_PROFILE_BG_MAP = {
  cinefilo: 'peliculas',
  melomano: 'musica',
  gamer: 'juegos',
  lector: 'libros',
  superheroe: 'comics',
  otaku: 'mangas'
};

function esPortadaImagenPersonalizada() {
  return false;
}

function normalizarIdFondoPerfil(id) {
  const raw = String(id || '').trim().toLowerCase();
  if (!raw || raw === 'predeterminada') return 'predeterminada';
  if (LEGACY_PROFILE_BG_MAP[raw]) return LEGACY_PROFILE_BG_MAP[raw];
  return FONDOS_PERFIL_DISPONIBLES.some(p => p.id === raw) ? raw : 'predeterminada';
}

function esPortadaValida(cover) {
  const norm = normalizarIdFondoPerfil(cover);
  return norm !== 'predeterminada';
}

function obtenerPortadaActual() {
  const raw = perfilUsuario?.portada || perfilUsuario?.preferencias?.portada || perfilUsuario?.favoritos?.portada || '';
  return normalizarIdFondoPerfil(raw);
}

function _extraerInnerSvgHeroicon(iconKey) {
  const rawSvg = (typeof HEROICONS !== 'undefined' && HEROICONS[iconKey]) ? HEROICONS[iconKey] : '';
  const match = rawSvg.match(/<svg[^>]*>([\s\S]*?)<\/svg>/i);
  return match ? match[1] : '<circle cx="12" cy="12" r="6"/>';
}

function generarDataUriPatronFondoPerfil(iconKey, strokeColor = '#ffffff', iconOpacity = 0.24, dashOpacity = 0.19) {
  const inner = _extraerInnerSvgHeroicon(iconKey);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">`
    + `<g fill="none" stroke="${strokeColor}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="${iconOpacity}">`
    + `<g transform="translate(24,24) rotate(-28) scale(0.9167) translate(-12,-12)">${inner}</g>`
    + `<g transform="translate(72,72) rotate(-28) scale(0.9167) translate(-12,-12)">${inner}</g>`
    + `</g>`
    + `<g stroke="${strokeColor}" stroke-width="2" stroke-linecap="round" stroke-opacity="${dashOpacity}">`
    + `<path d="M68 24h8" transform="rotate(-28 72 24)"/>`
    + `<path d="M20 72h8" transform="rotate(-28 24 72)"/>`
    + `</g>`
    + `</svg>`;
  return `url('data:image/svg+xml,${encodeURIComponent(svg)}')`;
}

function obtenerEstiloFondoPerfil(idFondo = null) {
  const actual = normalizarIdFondoPerfil(idFondo !== null && idFondo !== undefined ? idFondo : obtenerPortadaActual());
  const obj = FONDOS_PERFIL_DISPONIBLES.find(x => x.id === actual);
  if (!obj || obj.esDefault) return null;

  const isLight = (document.documentElement.getAttribute('data-theme') || '').endsWith('-light');
  const hex = isLight ? obj.hexLight : obj.hexDark;
  const bgColor = isLight
    ? `color-mix(in srgb, ${hex} 12%, var(--bg))`
    : `color-mix(in srgb, ${hex} 18%, var(--bg))`;
  const patternUrl = generarDataUriPatronFondoPerfil(
    obj.iconKey,
    hex,
    isLight ? 0.12 : 0.16,
    isLight ? 0.09 : 0.13
  );
  return { id: obj.id, hex, bgColor, patternUrl };
}

function actualizarLabelFondoEnModalEditar(idFondo = null) {
  const lbl = document.getElementById('edit-profile-bg-current-lbl');
  if (!lbl) return;
  const actual = normalizarIdFondoPerfil(idFondo !== null ? idFondo : obtenerPortadaActual());
  const obj = FONDOS_PERFIL_DISPONIBLES.find(x => x.id === actual);
  lbl.textContent = obj ? tLang(obj.nombre, obj.nombreEn) : tLang('Predeterminado', 'Default');
}

function aplicarFondoPestanaPerfil(targetElId = 'vista-perfil', idFondo = null) {
  const el = typeof targetElId === 'string' ? document.getElementById(targetElId) : targetElId;
  if (!el) return;

  const info = obtenerEstiloFondoPerfil(idFondo);
  if (!info) {
    el.classList.remove('has-profile-bg');
    el.style.removeProperty('--profile-bg-color');
    el.style.removeProperty('--profile-bg-pattern');
    if (el.id === 'vista-perfil') actualizarLabelFondoEnModalEditar('predeterminada');
    return;
  }

  el.classList.add('has-profile-bg');
  el.style.setProperty('--profile-bg-color', info.bgColor);
  el.style.setProperty('--profile-bg-pattern', info.patternUrl);
  if (el.id === 'vista-perfil') actualizarLabelFondoEnModalEditar(info.id);
}

function aplicarPortadaEnHeroCard(targetElId = 'perfil-hero-card', idCover = null) {
  const el = typeof targetElId === 'string' ? document.getElementById(targetElId) : targetElId;
  if (!el) return;
  FONDOS_PERFIL_DISPONIBLES.forEach(p => el.classList.remove(`cover-${p.id}`));
  el.classList.remove('cover-cinefilo', 'cover-melomano', 'cover-gamer', 'cover-lector', 'cover-superheroe', 'cover-otaku', 'cover-espacio', 'cover-arcade', 'cover-bosque', 'cover-castillo', 'cover-predeterminada', 'has-custom-cover', 'has-custom-image-cover');
  el.style.backgroundImage = '';
  el.style.backgroundSize = '';
  el.style.backgroundPosition = '';
  el.style.backgroundRepeat = '';

  if (el.id === 'perfil-hero-card' || el.id === 'vista-perfil') {
    aplicarFondoPestanaPerfil('vista-perfil', idCover);
    return;
  }
  if (el.id === 'amigo-modal-hero-card' || el.id === 'vista-perfil-amigo') {
    aplicarFondoPestanaPerfil('vista-perfil-amigo', idCover);
  }
}

function abrirModalElegirPortada() {
  renderizarOpcionesPortadas();
  const m = document.getElementById('modal-elegir-portada');
  if (m) m.style.display = 'flex';
}

function cerrarModalElegirPortada() {
  const m = document.getElementById('modal-elegir-portada');
  if (m) m.style.display = 'none';
}

function renderizarOpcionesPortadas() {
  const c = document.getElementById('profile-covers-options-list');
  if (!c) return;
  const actual = obtenerPortadaActual();
  const isLight = (document.documentElement.getAttribute('data-theme') || '').endsWith('-light');

  const presetsHtml = FONDOS_PERFIL_DISPONIBLES.map(p => {
    const isAct = p.id === actual;
    const iconoHtml = getHeroIcon(p.iconKey, '', 22);
    let tileStyle = '';
    if (!p.esDefault) {
      const hex = isLight ? p.hexLight : p.hexDark;
      const bg = isLight
        ? `color-mix(in srgb, ${hex} 20%, var(--bg))`
        : `color-mix(in srgb, ${hex} 30%, var(--bg))`;
      const pat = generarDataUriPatronFondoPerfil(p.iconKey, hex, isLight ? 0.24 : 0.30, isLight ? 0.18 : 0.22);
      tileStyle = `style="background-color:${bg}; background-image:${pat}; background-repeat:repeat; background-size:64px 64px; border-color:${isAct ? hex : 'var(--border)'}; color:${isLight ? 'var(--text)' : '#f8fafc'};"`;
    }
    return `
      <button type="button" class="cover-option-tile ${p.esDefault ? 'cover-tile-default' : ''} ${isAct ? 'active' : ''}" ${tileStyle} onclick="seleccionarPortadaPerfil('${p.id}')">
        <span class="cover-tile-icon" ${!p.esDefault ? `style="color:${isLight ? p.hexLight : p.hexDark};"` : ''}>${iconoHtml}</span>
        <span class="cover-tile-name">${tLang(p.nombre, p.nombreEn)}</span>
        ${isAct ? `<span class="cover-tile-check">${getHeroIcon('check', '', 15)}</span>` : ''}
      </button>
    `;
  }).join('');

  c.innerHTML = presetsHtml;
}

function seleccionarPortadaPerfil(idCover) {
  const norm = normalizarIdFondoPerfil(idCover);
  perfilUsuario.portada = norm;
  if (!perfilUsuario.preferencias) perfilUsuario.preferencias = {};
  perfilUsuario.preferencias.portada = norm;
  if (!perfilUsuario.favoritos) perfilUsuario.favoritos = {};
  perfilUsuario.favoritos.portada = norm;
  guardarPerfilLocal();
  aplicarFondoPestanaPerfil('vista-perfil', norm);
  renderizarOpcionesPortadas();

  const pObj = FONDOS_PERFIL_DISPONIBLES.find(x => x.id === norm);
  const pNom = pObj ? tLang(pObj.nombre, pObj.nombreEn) : norm;
  mostrarToastPersonalizado(userPrefs.lang === 'en' ? `Background "${pNom}" applied` : `Fondo "${pNom}" aplicado`);

  if (typeof SERVER_API !== 'undefined' && SERVER_API.guardarPerfilUsuario && estado.userEmail) {
    Promise.resolve(SERVER_API.guardarPerfilUsuario(perfilUsuario, estado.userEmail))
      .then(() => {
        if (typeof sincronizarPreferenciasYAppsHaciaNube === 'function') {
          sincronizarPreferenciasYAppsHaciaNube(true);
        }
      })
      .catch(() => {});
  } else if (typeof sincronizarPreferenciasYAppsHaciaNube === 'function') {
    sincronizarPreferenciasYAppsHaciaNube(true);
  }
  if (window.google?.script?.run) {
    google.script.run.guardarPerfilUsuario(perfilUsuario, estado.userEmail);
  }
}

// ==========================================
// SLOT DESTACADO: CANCIÓN FAVORITA CON MUESTRA DE AUDIO
// ==========================================
let _audioMuestraCancionFav = null;
let _audioCancionUrlActual = null;
let _btnMuestraCancionActual = null;
let debounceTimerSong = null;
window.resultadosCancionesCache = [];

function toggleReproducirMuestraCancion(url, btnEl) {
  const l = userPrefs?.lang || 'es';
  if (!url) {
    mostrarToastPersonalizado(l === 'en' ? 'No audio preview available for this song.' : 'No hay muestra de audio disponible para esta canción.');
    return;
  }
  if (_audioMuestraCancionFav) {
    if (_audioCancionUrlActual === url) {
      if (!_audioMuestraCancionFav.paused) {
        _audioMuestraCancionFav.pause();
        actualizarTodosIconosPlay(false);
        return;
      } else {
        _audioMuestraCancionFav.play().catch(e => console.warn(e));
        _btnMuestraCancionActual = btnEl;
        actualizarTodosIconosPlay(true);
        return;
      }
    } else {
      _audioMuestraCancionFav.pause();
      _audioMuestraCancionFav = null;
      actualizarTodosIconosPlay(false);
    }
  }
  _audioCancionUrlActual = url;
  _btnMuestraCancionActual = btnEl;
  _audioMuestraCancionFav = new Audio(url);
  actualizarTodosIconosPlay(true);
  _audioMuestraCancionFav.onended = () => {
    actualizarTodosIconosPlay(false);
  };
  _audioMuestraCancionFav.onerror = () => {
    actualizarTodosIconosPlay(false);
    mostrarToastPersonalizado(l === 'en' ? 'Could not play audio preview.' : 'No se pudo reproducir la muestra de audio.');
  };
  _audioMuestraCancionFav.play().catch(e => {
    console.warn(e);
    actualizarTodosIconosPlay(false);
  });
}

function actualizarIconoPlayAudio(btnEl, isPlaying) {
  if (!btnEl) return;
  const icon = btnEl.querySelector('.icon-play-state');
  if (isPlaying) {
    btnEl.classList.add('playing');
    if (icon) {
      icon.innerHTML = '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>';
      icon.style.marginLeft = '0px';
    }
  } else {
    btnEl.classList.remove('playing');
    if (icon) {
      icon.innerHTML = '<path d="M8 5v14l11-7z"/>';
      icon.style.marginLeft = '2px';
    }
  }
}

function actualizarTodosIconosPlay(isPlaying) {
  document.querySelectorAll('.btn-play-song-badge, .btn-song-play-main, .btn-preview-listen').forEach(b => {
    actualizarIconoPlayAudio(b, false);
  });
  if (isPlaying && _btnMuestraCancionActual) {
    actualizarIconoPlayAudio(_btnMuestraCancionActual, true);
    const parentCard = _btnMuestraCancionActual.closest('.profile-fav-song-card, .song-result-item');
    if (parentCard) {
      parentCard.querySelectorAll('.btn-play-song-badge, .btn-song-play-main, .btn-preview-listen').forEach(b => {
        actualizarIconoPlayAudio(b, true);
      });
    }
  }
}

function renderizarCancionFavorita() {
  const cont = document.getElementById('perfil-song-card-container');
  if (!cont) return;
  const song = perfilUsuario?.cancionFavorita || perfilUsuario?.favoritos?.cancionFavorita || null;
  const l = userPrefs?.lang || 'es';

  if (!song || !song.titulo) {
    cont.innerHTML = `
      <button type="button" class="hero-corner-empty hero-corner-empty-left" onclick="abrirModalSeleccionarCancionFavorita()" title="${l === 'en' ? 'Choose favorite song' : 'Elegir canción favorita'}" aria-label="${l === 'en' ? 'Choose favorite song' : 'Elegir canción favorita'}">
        <span class="hero-corner-empty-icon">${getHeroIcon('musical-note', '', 18)}</span>
      </button>
    `;
    return;
  }

  let urlPosterCancion = song.poster || '';
  if (typeof optimizarUrlPoster === 'function') {
    urlPosterCancion = optimizarUrlPoster(urlPosterCancion, 'thumb');
  }
  if (urlPosterCancion && urlPosterCancion.includes('.jpgjpg')) {
    urlPosterCancion = urlPosterCancion.replace(/\.jpgjpg+/gi, '.jpg');
  }
  if (song.poster && song.poster !== urlPosterCancion && song.poster.includes('.jpgjpg')) {
    song.poster = urlPosterCancion;
    try { localStorage.setItem('mediary_perfil_v1', JSON.stringify(perfilUsuario)); } catch(e) {}
  }
  const esImg = urlPosterCancion && (urlPosterCancion.startsWith('http') || urlPosterCancion.startsWith('data:'));
  cont.innerHTML = `
    <div class="profile-fav-song-card hero-corner-item hero-corner-song" title="${song.titulo}${song.artista ? ' · ' + song.artista : ''}">
      <div class="hero-corner-thumb hero-corner-thumb-song" onclick="abrirModalSeleccionarCancionFavorita()">
        ${esImg ? `<img loading="lazy" decoding="async" src="${urlPosterCancion}" alt="${song.titulo}" onerror="this.onerror=null;this.parentElement.innerHTML='🎵';">` : `<span class="hero-corner-fallback-ico">${getHeroIcon('musical-note', '', 18)}</span>`}
      </div>
      ${song.previewUrl ? `
        <button type="button" class="btn-song-action-icon btn-song-play-main hero-corner-play-btn" onclick="event.stopPropagation(); toggleReproducirMuestraCancion('${song.previewUrl}', this)" title="${l === 'en' ? 'Play sample' : 'Reproducir muestra'}" aria-label="Reproducir muestra">
          <svg class="icon-play-state" viewBox="0 0 24 24" fill="currentColor" style="width:18px;height:18px;"><path d="M8 5v14l11-7z"/></svg>
        </button>
      ` : ''}
    </div>
  `;
}

function abrirModalSeleccionarCancionFavorita() {
  const m = document.getElementById('modal-seleccionar-cancion');
  if (!m) return;
  cambiarTabSelectorCancion('online');
  const btnQuitar = document.getElementById('btn-quitar-cancion-fav');
  const tieneCancion = !!(perfilUsuario?.cancionFavorita && perfilUsuario.cancionFavorita.titulo);
  if (btnQuitar) btnQuitar.style.display = tieneCancion ? 'inline-flex' : 'none';
  const inp = document.getElementById('input-buscar-cancion-online');
  if (inp && !inp.value.trim()) {
    cargarCancionesSugeridasIniciales();
  }
  m.style.display = 'flex';
}

function cerrarModalSeleccionarCancionFavorita() {
  const m = document.getElementById('modal-seleccionar-cancion');
  if (m) m.style.display = 'none';
}

function cambiarTabSelectorCancion(tab) {
  const tabs = ['online', 'misobras', 'manual'];
  tabs.forEach(t => {
    const btn = document.getElementById(`tab-song-${t}`);
    const pane = document.getElementById(`tab-song-content-${t}`);
    if (btn) btn.classList.toggle('active', t === tab);
    if (pane) pane.style.display = (t === tab) ? 'block' : 'none';
  });
  if (tab === 'misobras') {
    cargarCancionesDeMisRegistros();
  }
}

async function cargarCancionesSugeridasIniciales() {
  const resBox = document.getElementById('song-search-results');
  if (!resBox) return;
  const loading = document.getElementById('song-search-loading');
  if (loading) loading.style.display = 'block';
  resBox.innerHTML = '';
  try {
    const resp = await fetch('https://itunes.apple.com/search?term=Queen+Bohemian+Rhapsody&entity=song&limit=10');
    const data = await resp.json();
    if (loading) loading.style.display = 'none';
    if (data.results && data.results.length) {
      renderizarResultadosBusquedaCancion(data.results);
    }
  } catch (e) {
    if (loading) loading.style.display = 'none';
  }
}

async function ejecutarBuscarCancionOnline(query) {
  const q = (query || document.getElementById('input-buscar-cancion-online')?.value || '').trim();
  const resBox = document.getElementById('song-search-results');
  const loading = document.getElementById('song-search-loading');
  if (!resBox) return;
  if (!q) {
    cargarCancionesSugeridasIniciales();
    return;
  }
  if (loading) loading.style.display = 'block';
  resBox.innerHTML = '';
  try {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=song&limit=15`;
    const resp = await fetch(url);
    const data = await resp.json();
    if (loading) loading.style.display = 'none';
    if (!data.results || !data.results.length) {
      resBox.innerHTML = `<div style="padding:24px; text-align:center; color:var(--muted); font-size:0.85rem;">${tLang(`No se encontraron canciones para "${q}". Intenta con otro término o artista.`, `No songs found for "${q}". Try another search term or artist.`)}</div>`;
      return;
    }
    renderizarResultadosBusquedaCancion(data.results);
  } catch (err) {
    if (loading) loading.style.display = 'none';
    resBox.innerHTML = `<div style="padding:24px; text-align:center; color:var(--muted); font-size:0.85rem;">${tLang(`Error al buscar canciones en línea: ${err.message || err}. Puedes ingresarla en la pestaña Personalizada.`, `Error searching songs online: ${err.message || err}. You can enter it manually in the Custom tab.`)}</div>`;
  }
}

function renderizarResultadosBusquedaCancion(items) {
  const resBox = document.getElementById('song-search-results');
  if (!resBox) return;
  const l = userPrefs?.lang || 'es';
  window.resultadosCancionesCache = items;
  resBox.innerHTML = items.map((it, idx) => {
    const tit = it.trackName || tLang('Sin título', 'Untitled');
    const art = it.artistName || tLang('Artista desconocido', 'Unknown artist');
    const alb = it.collectionName || '';
    const img = it.artworkUrl100 ? it.artworkUrl100.replace('100x100bb', '300x300bb') : '';
    const prev = it.previewUrl || '';
    return `
      <div class="song-result-item" style="display:flex; align-items:center; justify-content:space-between; gap:12px; padding:10px 12px; border-radius:8px; border:1px solid var(--border); background:var(--card); transition:var(--tr);">
        <div style="display:flex; align-items:center; gap:12px; min-width:0; flex:1;">
          <div style="width:48px; height:48px; min-width:48px; border-radius:6px; overflow:hidden; position:relative; background:var(--bg); flex-shrink:0;">
            ${img ? `<img loading="lazy" decoding="async" src="${img}" alt="${tit}" style="width:100%; height:100%; object-fit:cover;" onerror="this.onerror=null;this.parentElement.innerHTML='🎵';">` : `<div style="width:100%;height:100%;display:grid;place-items:center;">🎵</div>`}
            ${prev ? `
              <button type="button" class="btn-preview-listen" onclick="event.stopPropagation(); toggleReproducirMuestraCancion('${prev}', this)" title="${l === 'en' ? 'Listen preview' : 'Escuchar muestra'}" style="position:absolute; inset:0; margin:auto; width:26px; height:26px; border-radius:50%; background:rgba(0,0,0,0.65); border:1px solid #10b981; color:#fff; display:grid; place-items:center; cursor:pointer;">
                <svg class="icon-play-state" viewBox="0 0 24 24" fill="currentColor" style="width:12px;height:12px;margin-left:2px;"><path d="M8 5v14l11-7z"/></svg>
              </button>
            ` : ''}
          </div>
          <div style="flex:1; min-width:0;">
            <div style="font-weight:700; font-size:0.88rem; color:var(--text); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${tit}</div>
            <div style="font-size:0.75rem; color:var(--muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:2px;">
              <span>${art}</span> ${alb ? `· <span style="opacity:0.8;">${alb}</span>` : ''}
            </div>
            ${prev ? `
              <div style="font-size:0.68rem; color:#10b981; margin-top:2px; font-weight:600;">
                ▶ ${l === 'en' ? '30s Preview available' : 'Muestra 30s disponible'}
              </div>
            ` : ''}
          </div>
        </div>
        <button type="button" class="btn-save" style="margin:0; width:auto; padding:6px 14px; font-size:0.78rem; flex-shrink:0;" onclick="seleccionarCancionCatalogo(${idx})">
          ${l === 'en' ? 'Choose' : 'Elegir'}
        </button>
      </div>
    `;
  }).join('');
}

function seleccionarCancionCatalogo(idx) {
  const it = window.resultadosCancionesCache ? window.resultadosCancionesCache[idx] : null;
  if (!it) return;
  const songObj = {
    titulo: it.trackName || tLang('Sin título', 'Untitled'),
    artista: it.artistName || tLang('Artista desconocido', 'Unknown artist'),
    album: it.collectionName || '',
    poster: it.artworkUrl100 ? it.artworkUrl100.replace('100x100bb', '500x500bb') : '',
    previewUrl: it.previewUrl || '',
    anio: it.releaseDate ? it.releaseDate.substring(0, 4) : ''
  };
  asignarCancionFavorita(songObj);
}

function cargarCancionesDeMisRegistros() {
  const box = document.getElementById('song-misobras-list');
  if (!box) return;
  const l = userPrefs?.lang || 'es';
  const regs = (estado.registros || []).filter(r => r.categoria === 'Musica');
  if (!regs.length) {
    box.innerHTML = `<div style="padding:20px; text-align:center; color:var(--muted); font-size:0.84rem;">${l === 'en' ? 'You have no registered songs in Mediary yet. Use online search above!' : 'No tienes registros en Música todavía. ¡Busca en línea arriba!'}</div>`;
    return;
  }
  const vistos = new Set();
  box.innerHTML = regs.map((r) => {
    const k = (r.titulo || '').toLowerCase().trim();
    if (vistos.has(k)) return '';
    vistos.add(k);
    return `
      <div class="song-result-item" style="display:flex; align-items:center; justify-content:space-between; gap:12px; padding:10px 12px; border-radius:8px; border:1px solid var(--border); background:var(--card); transition:var(--tr);">
        <div style="display:flex; align-items:center; gap:12px; min-width:0; flex:1;">
          <div style="width:48px; height:48px; min-width:48px; border-radius:6px; overflow:hidden; background:var(--bg); flex-shrink:0;">
            ${r.poster ? `<img loading="lazy" decoding="async" src="${r.poster}" alt="${r.titulo}" style="width:100%; height:100%; object-fit:cover;">` : `<div style="width:100%; height:100%; display:grid; place-items:center; font-size:1.4rem;">🎵</div>`}
          </div>
          <div style="flex:1; min-width:0;">
            <div style="font-weight:700; font-size:0.88rem; color:var(--text); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${r.titulo}</div>
            <div style="font-size:0.75rem; color:var(--muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:2px;">
              <span>${r.creador || ''}</span> ${r.subcategoria ? `· <span style="opacity:0.8;">${r.subcategoria}</span>` : ''}
            </div>
          </div>
        </div>
        <button type="button" class="btn-save" style="margin:0; width:auto; padding:6px 14px; font-size:0.78rem; flex-shrink:0;" onclick="seleccionarCancionDeRegistro('${r.id}')">
          ${l === 'en' ? 'Choose' : 'Elegir'}
        </button>
      </div>
    `;
  }).filter(Boolean).join('');
}

async function seleccionarCancionDeRegistro(regId) {
  const r = (estado.registros || []).find(x => x.id === regId);
  if (!r) return;
  const l = userPrefs?.lang || 'es';
  let prevUrl = '';
  let posterFinal = r.poster || '';
  let albumFinal = r.subcategoria || '';
  try {
    const q = `${r.titulo} ${r.creador || ''}`.trim();
    const resp = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=song&limit=3`);
    const data = await resp.json();
    if (data.results && data.results.length > 0) {
      const match = data.results[0];
      prevUrl = match.previewUrl || '';
      if (!posterFinal && match.artworkUrl100) posterFinal = match.artworkUrl100.replace('100x100bb', '500x500bb');
      if (!albumFinal) albumFinal = match.collectionName || '';
    }
  } catch (e) {
    console.warn(e);
  }
  const songObj = {
    titulo: r.titulo,
    artista: r.creador || '',
    album: albumFinal,
    poster: posterFinal,
    previewUrl: prevUrl,
    anio: r.anio || ''
  };
  asignarCancionFavorita(songObj);
}

function actualizarPreviewCancionManual() {
  // Can be expanded if needed
}

async function buscarMuestraParaCancionManual() {
  const tit = document.getElementById('input-song-manual-titulo')?.value.trim();
  const art = document.getElementById('input-song-manual-artista')?.value.trim();
  const l = userPrefs?.lang || 'es';
  if (!tit) {
    mostrarToastPersonalizado(l === 'en' ? 'Enter a song title first.' : 'Escribe primero el título de la canción.');
    return;
  }
  mostrarToastPersonalizado(l === 'en' ? 'Searching sample in iTunes...' : 'Buscando muestra en iTunes...');
  try {
    const q = `${tit} ${art}`.trim();
    const resp = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=song&limit=3`);
    const data = await resp.json();
    if (data.results && data.results.length > 0) {
      const match = data.results[0];
      if (match.previewUrl) {
        document.getElementById('input-song-manual-audio').value = match.previewUrl;
      }
      if (!document.getElementById('input-song-manual-poster').value && match.artworkUrl100) {
        document.getElementById('input-song-manual-poster').value = match.artworkUrl100.replace('100x100bb', '500x500bb');
      }
      mostrarToastPersonalizado(l === 'en' ? 'Sample found!' : '¡Muestra de audio encontrada!');
    } else {
      mostrarToastPersonalizado(l === 'en' ? 'No preview sample found in iTunes.' : 'No se encontró muestra en iTunes.');
    }
  } catch (e) {
    mostrarToastPersonalizado(l === 'en' ? 'Error searching iTunes.' : 'Error al buscar en iTunes.');
  }
}

function guardarCancionManual() {
  const tit = document.getElementById('input-song-manual-titulo')?.value.trim();
  const art = document.getElementById('input-song-manual-artista')?.value.trim();
  const alb = document.getElementById('input-song-manual-album')?.value.trim();
  const img = document.getElementById('input-song-manual-poster')?.value.trim();
  const aud = document.getElementById('input-song-manual-audio')?.value.trim();
  const l = userPrefs?.lang || 'es';
  if (!tit || !art) {
    mostrarToastPersonalizado(l === 'en' ? 'Title and artist are required.' : 'El título y artista son requeridos.');
    return;
  }
  const songObj = {
    titulo: tit,
    artista: art,
    album: alb || '',
    poster: img || '',
    previewUrl: aud || ''
  };
  asignarCancionFavorita(songObj);
}

function asignarCancionFavorita(songObj) {
  if (!perfilUsuario) perfilUsuario = {};
  perfilUsuario.cancionFavorita = songObj;
  if (!perfilUsuario.favoritos) perfilUsuario.favoritos = {};
  perfilUsuario.favoritos.cancionFavorita = songObj;
  if (!perfilUsuario.preferencias) perfilUsuario.preferencias = {};
  perfilUsuario.preferencias.cancionFavorita = songObj;
  guardarPerfilLocal();
  renderizarCancionFavorita();
  cerrarModalSeleccionarCancionFavorita();
  if (typeof google !== 'undefined' && google.script?.run && estado.userEmail) {
    google.script.run.guardarPerfilUsuario(perfilUsuario, estado.userEmail);
  }
  const l = userPrefs?.lang || 'es';
  mostrarToastPersonalizado(l === 'en' ? `"${songObj.titulo}" set as favorite song 🎵` : `"${songObj.titulo}" guardada como tu canción favorita 🎵`);
}

function abrirModalConfirmarQuitarCancion() {
  const m = document.getElementById('modal-confirmar-quitar-cancion');
  if (m) m.style.display = 'flex';
}

function cerrarModalConfirmarQuitarCancion() {
  const m = document.getElementById('modal-confirmar-quitar-cancion');
  if (m) m.style.display = 'none';
}

function ejecutarQuitarCancionFavorita() {
  if (perfilUsuario) {
    perfilUsuario.cancionFavorita = null;
    if (perfilUsuario.favoritos) delete perfilUsuario.favoritos.cancionFavorita;
    if (perfilUsuario.preferencias) perfilUsuario.preferencias.cancionFavorita = null;
    guardarPerfilLocal();
    renderizarCancionFavorita();
    if (typeof google !== 'undefined' && google.script?.run && estado.userEmail) {
      google.script.run.guardarPerfilUsuario(perfilUsuario, estado.userEmail);
    }
  }
  cerrarModalConfirmarQuitarCancion();
  cerrarModalSeleccionarCancionFavorita();
  if (_audioMuestraCancionFav && !_audioMuestraCancionFav.paused) {
    _audioMuestraCancionFav.pause();
    _audioMuestraCancionFav = null;
    actualizarTodosIconosPlay(false);
  }
  const l = userPrefs?.lang || 'es';
  mostrarToastPersonalizado(l === 'en' ? 'Favorite song removed' : 'Canción favorita retirada');
}
window.abrirModalSeleccionarCancionFavorita = abrirModalSeleccionarCancionFavorita;
window.cerrarModalSeleccionarCancionFavorita = cerrarModalSeleccionarCancionFavorita;
window.cambiarTabSelectorCancion = cambiarTabSelectorCancion;
window.ejecutarBuscarCancionOnline = ejecutarBuscarCancionOnline;
window.seleccionarCancionCatalogo = seleccionarCancionCatalogo;
window.seleccionarCancionDeRegistro = seleccionarCancionDeRegistro;
window.asignarCancionFavorita = asignarCancionFavorita;
window.toggleReproducirMuestraCancion = toggleReproducirMuestraCancion;
window.abrirModalConfirmarQuitarCancion = abrirModalConfirmarQuitarCancion;
window.cerrarModalConfirmarQuitarCancion = cerrarModalConfirmarQuitarCancion;
window.ejecutarQuitarCancionFavorita = ejecutarQuitarCancionFavorita;
window.guardarCancionManual = guardarCancionManual;
window.buscarMuestraParaCancionManual = buscarMuestraParaCancionManual;

// ==========================================
// SLOT DESTACADO: PERSONAJE FAVORITO
// ==========================================
let debounceTimerChar = null;
let obraSeleccionadaParaChar = null;

function renderizarPersonajeFavorito() {
  const cont = document.getElementById('perfil-character-card-container');
  if (!cont) return;
  const char = perfilUsuario?.personajeFavorito || perfilUsuario?.favoritos?.personajeFavorito || null;
  const l = userPrefs?.lang || 'es';

  if (!char || !char.nombre) {
    cont.innerHTML = `
      <button type="button" class="hero-corner-empty hero-corner-empty-right" onclick="abrirModalSeleccionarPersonaje()" title="${l === 'en' ? 'Choose favorite character' : 'Elegir personaje favorito'}" aria-label="${l === 'en' ? 'Choose favorite character' : 'Elegir personaje favorito'}">
        <span class="hero-corner-empty-icon">${getHeroIcon('user', '', 18)}</span>
      </button>
    `;
    return;
  }

  const esImg = char.imagen && (char.imagen.startsWith('http') || char.imagen.startsWith('data:'));
  cont.innerHTML = `
    <div class="profile-fav-char-card hero-corner-item hero-corner-char" onclick="abrirModalSeleccionarPersonaje()" aria-label="${l === 'en' ? 'Favorite character' : 'Personaje favorito'}">
      <div class="hero-corner-thumb hero-corner-thumb-char">
        ${esImg ? `<img loading="lazy" decoding="async" src="${char.imagen}" alt="" onerror="this.onerror=null;this.parentElement.innerHTML='👤';">` : `<span class="hero-corner-fallback-ico">${char.imagen || '👤'}</span>`}
      </div>
    </div>
  `;
}

const PERSONAJES_CATALOGO_CURADO = [
 { nombre: 'Batman / Bruce Wayne', obra: 'DC Comics · Cómics & Cine', obraEn: 'DC Comics · Comics & Film', imagen: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/60/Batman_in_Justice_League_TV_series.png/330px-Batman_in_Justice_League_TV_series.png', categoria: 'comics' },
 { nombre: 'Son Goku', obra: 'Dragon Ball · Anime & Manga', obraEn: 'Dragon Ball · Anime & Manga', imagen: 'https://s4.anilist.co/file/anilistcdn/character/large/246-wsRRr6z1kii8.png', categoria: 'anime' },
 { nombre: 'Monkey D. Luffy', obra: 'One Piece · Anime & Manga', obraEn: 'One Piece · Anime & Manga', imagen: 'https://s4.anilist.co/file/anilistcdn/character/large/b40-MNypXsxSRb1R.png', categoria: 'anime' },
 { nombre: 'Spider-Man / Peter Parker', obra: 'Marvel · Cómics & Cine', obraEn: 'Marvel · Comics & Film', imagen: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0f/Spiderman_%282714533036%29.jpg/330px-Spiderman_%282714533036%29.jpg', categoria: 'comics' },
 { nombre: 'Walter White', obra: 'Breaking Bad · Serie de TV', obraEn: 'Breaking Bad · TV Series', imagen: 'https://thumb.wikimedia.org/wikipedia/en/thumb/0/03/Walter_White_S5B.png/330px-Walter_White_S5B.png', categoria: 'cine' },
 { nombre: 'Geralt de Rivia', nombreEn: 'Geralt of Rivia', obra: 'The Witcher · Videojuegos & Saga', obraEn: 'The Witcher · Video Games & Saga', imagen: 'https://thumb.wikimedia.org/wikipedia/en/thumb/c/c9/Geralt_of_Rivia_Witcher_3.png/330px-Geralt_of_Rivia_Witcher_3.png', categoria: 'juegos' },
 { nombre: 'Arthur Morgan', obra: 'Red Dead Redemption 2 · Videojuegos', obraEn: 'Red Dead Redemption 2 · Video Games', imagen: 'https://thumb.wikimedia.org/wikipedia/en/thumb/e/e0/Arthur_Morgan_RDR2.jpg/330px-Arthur_Morgan_RDR2.jpg', categoria: 'juegos' },
 { nombre: 'Joel Miller', obra: 'The Last of Us · Videojuegos & Serie', obraEn: 'The Last of Us · Video Games & Series', imagen: 'https://thumb.wikimedia.org/wikipedia/en/thumb/4/46/Video_Game_Cover_-_The_Last_of_Us.jpg/330px-Video_Game_Cover_-_The_Last_of_Us.jpg', categoria: 'juegos' },
 { nombre: 'Darth Vader', obra: 'Star Wars · Saga Galáctica', obraEn: 'Star Wars · Galactic Saga', imagen: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/76/Darth_Vader_%285042831388%29.jpg/330px-Darth_Vader_%285042831388%29.jpg', categoria: 'cine' },
 { nombre: 'Satoru Gojo', obra: 'Jujutsu Kaisen · Anime & Manga', obraEn: 'Jujutsu Kaisen · Anime & Manga', imagen: 'https://s4.anilist.co/file/anilistcdn/character/large/b127691-9zqh1xpIubn7.png', categoria: 'anime' },
 { nombre: 'Levi Ackerman', obra: 'Shingeki no Kyojin · Anime & Manga', obraEn: 'Attack on Titan · Anime & Manga', imagen: 'https://s4.anilist.co/file/anilistcdn/character/large/b45627-CR68RyZmddGG.png', categoria: 'anime' },
 { nombre: 'Joker', obra: 'DC Comics · Cómics & Cine', obraEn: 'DC Comics · Comics & Film', imagen: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/85/Cosplay_of_The_Joker_at_MCM_London_Comic_Con.jpg/330px-Cosplay_of_The_Joker_at_MCM_London_Comic_Con.jpg', categoria: 'comics' }
];

window.resultadosPersonajesCache = [];
let filtroCategoriaPersonajesActivo = 'todos';

function abrirModalSeleccionarPersonaje() {
 const m = document.getElementById('modal-seleccionar-personaje');
 if (!m) return;
 cambiarTabSelectorPersonaje('online');
 const btnQuitar = document.getElementById('btn-quitar-personaje-fav');
 const tieneChar = !!(perfilUsuario?.personajeFavorito && perfilUsuario.personajeFavorito.nombre);
 if (btnQuitar) btnQuitar.style.display = tieneChar ? 'inline-flex' : 'none';
 cargarCatalogoPersonajesIniciales();
 m.style.display = 'flex';
}

function cerrarModalSeleccionarPersonaje() {
 const m = document.getElementById('modal-seleccionar-personaje');
 if (m) m.style.display = 'none';
}

function cambiarTabSelectorPersonaje(tab) {
 const tabs = ['online', 'manual', 'misobras'];
 tabs.forEach(t => {
 document.getElementById(`tab-char-${t}`)?.classList.toggle('active', t === tab);
 const pane = document.getElementById(`tab-char-content-${t}`);
 if (pane) pane.style.display = (t === tab) ? 'block' : 'none';
 });
 if (tab === 'online') {
 if (!window.resultadosPersonajesCache || !window.resultadosPersonajesCache.length) {
 cargarCatalogoPersonajesIniciales();
 }
 } else if (tab === 'misobras') {
 cargarObrasParaPersonaje();
 } else if (tab === 'manual') {
 actualizarPreviewPersonajeManual();
 }
}

function cargarCatalogoPersonajesIniciales() {
 const input = document.getElementById('input-buscar-personaje-online');
 if (input) input.value = '';
 filtrarCatalogoPersonajes('todos');
}

function filtrarCatalogoPersonajes(cat) {
 filtroCategoriaPersonajesActivo = cat;
 ['todos', 'anime', 'comics', 'juegos', 'cine'].forEach(c => {
 const btn = document.getElementById(`char-filter-${c}`);
 if (btn) btn.classList.toggle('active', c === cat);
 });
 const filtrados = (cat === 'todos')
 ? PERSONAJES_CATALOGO_CURADO
 : PERSONAJES_CATALOGO_CURADO.filter(p => p.categoria === cat);
 window.resultadosPersonajesCache = filtrados;
 renderizarResultadosBusquedaPersonaje(filtrados, '');
}

function ejecutarBuscarPersonajeOnline() {
 const input = document.getElementById('input-buscar-personaje-online');
 const q = String(input ? input.value : '').trim();
 if (q.length < 2) {
 cargarCatalogoPersonajesIniciales();
 return;
 }
 buscarPersonajeEnVivo(q);
}

function debouncedBuscarPersonaje(val) {
 clearTimeout(debounceTimerChar);
 const q = String(val || '').trim();
 if (q.length < 2) {
 cargarCatalogoPersonajesIniciales();
 return;
 }
 const loadEl = document.getElementById('char-search-loading');
 if (loadEl) loadEl.style.display = 'block';
 debounceTimerChar = setTimeout(() => {
 buscarPersonajeEnVivo(q);
 }, 450);
}

async function buscarPersonajeEnVivo(query) {
 const loadEl = document.getElementById('char-search-loading');
 const resBox = document.getElementById('char-search-results');
 if (loadEl) loadEl.style.display = 'block';
 try {
 const items = [];
 const byKey = new Map();
 const qLow = String(query || '').trim().toLowerCase();

 const esImagenCosplayONoRep = (url) => {
 if (!url) return true;
 const u = String(url).toLowerCase();
 if (u.includes('questionmark') || u.includes('qm_50') || u.includes('noimage')) return true;
 return /cosplay|comic[-_ ]?con|sdcc|wondercon|dragon[-_ ]?con|nycc|fan[-_ ]?expo|anime[-_ ]?expo|convention|costume|statue|figurine|action[-_ ]?figure|funko|lego|plush|merchandise|mural|graffiti|grotesque/.test(u);
 };

 const addUnique = (nom, obra, img, fuente = '', scoreBoost = 0) => {
 const nomNorm = String(nom || '').trim();
 if (!nomNorm) return;
 const cleanImg = (img && !esImagenCosplayONoRep(img)) ? String(img).trim() : '';
 const cleanObra = String(obra || tLang('Personaje de Ficción', 'Fictional Character')).trim();
 const key = nomNorm.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

 const nLow = nomNorm.toLowerCase();
 let score = scoreBoost;
 if (nLow === qLow) score += 100;
 else if (nLow.startsWith(qLow)) score += 60;
 else if (nLow.includes(qLow)) score += 30;
 if (cleanImg) score += 40;

 if (byKey.has(key)) {
 const existing = byKey.get(key);
 if (!existing.imagen && cleanImg) existing.imagen = cleanImg;
 if ((!existing.obra || existing.obra === 'Personaje de Ficción' || existing.obra === 'Fictional Character') && cleanObra) {
 existing.obra = cleanObra;
 }
 existing._score = Math.max(existing._score, score);
 return;
 }

 const entry = {
 nombre: nomNorm,
 obra: cleanObra,
 imagen: cleanImg,
 cita: '',
 fuente,
 _score: score
 };
 byKey.set(key, entry);
 items.push(entry);
 };

 // 1. Coincidencias en el catálogo curado
 PERSONAJES_CATALOGO_CURADO.forEach(p => {
 if (p.nombre.toLowerCase().includes(qLow) || p.obra.toLowerCase().includes(qLow)) {
 addUnique(p.nombre, p.obra, p.imagen, tLang('Destacado', 'Featured'), 50);
 }
 });

 // 2. AniList GraphQL (personajes de anime/manga ordenados por popularidad)
 const fetchAniList = async () => {
 try {
 const queryGql = `query ($search: String) {
 Page(page: 1, perPage: 10) {
 characters(search: $search, sort: [FAVOURITES_DESC, SEARCH_MATCH]) {
 id
 name { full userPreferred native }
 image { large medium }
 media(perPage: 1, sort: POPULARITY_DESC) {
 nodes {
 title { userPreferred english native }
 }
 }
 }
 }
 }`;
 const resp = await fetch('https://graphql.anilist.co', {
 method: 'POST',
 headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
 body: JSON.stringify({ query: queryGql, variables: { search: query } }),
 signal: (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) ? AbortSignal.timeout(4500) : undefined
 });
 if (!resp.ok) return;
 const data = await resp.json();
 const chars = data?.data?.Page?.characters || [];
 chars.forEach((c, idx) => {
 const nom = c.name?.userPreferred || c.name?.full || '';
 const obra = c.media?.nodes?.[0]?.title?.userPreferred || c.media?.nodes?.[0]?.title?.english || 'Anime / Manga';
 const img = c.image?.large || c.image?.medium || '';
 if (nom) addUnique(nom, `${obra} · Anime`, img, 'AniList', Math.max(0, 20 - idx * 2));
 });
 } catch (eAni) {}
 };

 // 3. Jikan / MyAnimeList (complemento de personajes populares)
 const fetchJikan = async () => {
 try {
 const url = `https://api.jikan.moe/v4/characters?q=${encodeURIComponent(query)}&order_by=favorites&sort=desc&limit=8`;
 const resp = await fetch(url, {
 signal: (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) ? AbortSignal.timeout(4500) : undefined
 });
 if (!resp.ok) return;
 const data = await resp.json();
 const chars = data?.data || [];
 chars.forEach((c, idx) => {
 const nom = c.name || '';
 const img = c.images?.jpg?.image_url || c.images?.webp?.image_url || '';
 const nick = Array.isArray(c.nicknames) && c.nicknames.length ? c.nicknames[0] : '';
 const obra = nick ? `${nick} · Anime / Manga` : 'Anime / Manga';
 if (nom && img) addUnique(nom, obra, img, 'MAL', Math.max(0, 15 - idx * 2));
 });
 } catch (eJikan) {}
 };

 // 4. Wikipedia EN con pilicense=any (permite retratos oficiales del infobox y evita cosplays)
 const esWikiPaginaPersonaje = (title, desc) => {
 const titLow = String(title || '').toLowerCase();
 const descLow = String(desc || '').toLowerCase();
 if (!titLow) return false;

 // Excluir desambiguaciones, obras, personas reales, etc.
 if (/disambiguation|topics referred to|list of /.test(descLow) || titLow.includes('(disambiguation)')) return false;
 if (/\((film|movie|tv series|television series|series|video game|album|song|novel|book|comic|franchise|soundtrack|película|serie|álbum|videojuego)\b/.test(titLow)) return false;
 if (/^(american|british|canadian|australian|japanese|spanish|mexican|french|german|italian)?\s*(actor|actress|singer|musician|politician|footballer|athlete|director|writer|author|activist)\b/.test(descLow)) return false;
 if (/\b(film directed by|television series|video game developed|studio album|rock band|pop band|película de|serie de televisión|videojuego de)\b/.test(descLow)) return false;

 return /(character|protagonist|antagonist|superhero|supervillain|villain|antihero|fictional|titular|mascot|comics|marvel|dc |star wars|disney|pixar|pokemon|pokémon|mario|zelda|sonic|harry potter|anime|manga|personaje|superhéroe|supervillano|ficticio)/.test(descLow)
 || /\((character|comics|fictional character|personaje|breaking bad|game of thrones|star wars|marvel|dc comics)\b/.test(titLow);
 };

 const fetchWikipedia = async (wikiSub, searchQuery, boost = 0) => {
 try {
 const url = `https://${wikiSub}.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrsearch=${encodeURIComponent(searchQuery)}&gsrlimit=10&prop=pageimages|description&piprop=thumbnail&pithumbsize=400&pilicense=any`;
 const resp = await fetch(url, {
 signal: (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) ? AbortSignal.timeout(4500) : undefined
 });
 if (!resp.ok) return;
 const data = await resp.json();
 const pages = Object.values(data.query?.pages || {});
 pages.forEach(p => {
 const title = p.title || '';
 const desc = p.description || '';
 if (!esWikiPaginaPersonaje(title, desc)) return;
 const nomLimpio = title.replace(/\s*\([^)]*\)/g, '').trim();
 const obraTxt = desc || tLang('Personaje de Ficción', 'Fictional Character');
 const img = p.thumbnail?.source || '';
 addUnique(nomLimpio, obraTxt, img, `Wikipedia (${wikiSub.toUpperCase()})`, boost);
 });
 } catch (eWiki) {}
 };

 const tasks = [
 fetchAniList(),
 fetchJikan(),
 fetchWikipedia('en', query, 25),
 fetchWikipedia('en', `${query} character`, 20)
 ];
 if (getLang_() !== 'en') {
 tasks.push(fetchWikipedia('es', `${query} personaje`, 5));
 }

 await Promise.allSettled(tasks);

 items.sort((a, b) => (b._score || 0) - (a._score || 0));
 window.resultadosPersonajesCache = items;
 renderizarResultadosBusquedaPersonaje(items, query);
 } catch (err) {
 if (resBox) {
 resBox.innerHTML = `<div style="text-align:center; padding:20px; color:#f87171; font-size:0.84rem; grid-column:1/-1;">${tLang('Error al buscar personajes. Puedes usar la pestaña "Crear a mi gusto" para añadirlo directamente.', 'Error searching characters. You can use the "Custom" tab to add one directly.')}</div>`;
 }
 } finally {
 if (loadEl) loadEl.style.display = 'none';
 }
}

function renderizarResultadosBusquedaPersonaje(items, query) {
 const resBox = document.getElementById('char-search-results');
 if (!resBox) return;
 if (!items || !items.length) {
 resBox.innerHTML = `
 <div style="text-align:center; padding:26px 12px; color:var(--muted); font-size:0.86rem;">
 ${tLang(`Sin resultados para "<strong>${query}</strong>".`, `No results for "<strong>${query}</strong>".`)}
 <div style="margin-top:8px;">
 <button type="button" class="char-flat-filter-btn active" onclick="cambiarTabSelectorPersonaje('manual')">${tLang('Crear manualmente →', 'Create manually →')}</button>
 </div>
 </div>
 `;
 return;
 }

 const fallbackAvatarSvg = '<svg style="width:20px;height:20px;opacity:0.45;" class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"/></svg>';
 const chevronSvg = '<svg class="char-flat-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>';

 resBox.innerHTML = items.map((c, idx) => {
 const esImg = c.imagen && (c.imagen.startsWith('http') || c.imagen.startsWith('data:'));
 const charNom = getLang_() === 'en' ? (c.nombreEn || c.nombre) : c.nombre;
 const charObra = getLang_() === 'en' ? (c.obraEn || c.obra) : c.obra;
 return `
 <div class="char-flat-row" onclick="seleccionarPersonajePorIndice(${idx})">
 <div class="char-flat-avatar">
 ${esImg ? `<img src="${c.imagen}" alt="${charNom}" loading="lazy" onerror="this.onerror=null;this.parentElement.innerHTML='${fallbackAvatarSvg.replace(/'/g, "\\'")}';">` : fallbackAvatarSvg}
 </div>
 <div class="char-flat-row-meta">
 <strong class="char-flat-row-name">${charNom}</strong>
 <span class="char-flat-row-sub">${charObra}</span>
 </div>
 ${chevronSvg}
 </div>
 `;
 }).join('');
}

function manejarSubidaFotoPersonaje(e) {
 const file = e.target.files?.[0];
 if (!file) return;
 const reader = new FileReader();
 reader.onload = function(event) {
 const img = new Image();
 img.onload = function() {
 const canvas = document.createElement('canvas');
 const maxDim = 320;
 let w = img.width, h = img.height;
 if (w > h) {
 if (w > maxDim) { h = Math.round(h * maxDim / w); w = maxDim; }
 } else {
 if (h > maxDim) { w = Math.round(h * maxDim / h); h = maxDim; }
 }
 canvas.width = w;
 canvas.height = h;
 const ctx = canvas.getContext('2d');
 ctx.drawImage(img, 0, 0, w, h);
 const dataUrl = canvas.toDataURL('image/jpeg', 0.85);

 const inpImg = document.getElementById('input-char-manual-imagen');
 if (inpImg) inpImg.value = dataUrl;
 actualizarPreviewPersonajeManual();
 };
 img.src = event.target.result;
 };
 reader.readAsDataURL(file);
}

function actualizarPreviewPersonajeManual() {
 const nom = document.getElementById('input-char-manual-nombre')?.value.trim();
 const obra = document.getElementById('input-char-manual-obra')?.value.trim();
 const img = document.getElementById('input-char-manual-imagen')?.value.trim();
 const cita = document.getElementById('input-char-manual-cita')?.value.trim();

 const prevName = document.getElementById('preview-char-name');
 const prevWork = document.getElementById('preview-char-work');
 const prevBox = document.getElementById('preview-char-avatar-box');
 const prevQuote = document.getElementById('preview-char-quote');

 const fallbackSvg = '<svg style="width:22px;height:22px;opacity:0.45;" class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"/></svg>';

 if (prevName) prevName.textContent = nom || tLang('Nombre', 'Name');
 if (prevWork) prevWork.textContent = obra || tLang('Obra o franquicia', 'Work or franchise');
 if (prevBox) {
 if (img && (img.startsWith('http') || img.startsWith('data:'))) {
 prevBox.innerHTML = `<img loading="lazy" decoding="async" src="${img}" style="width:100%;height:100%;object-fit:cover;" onerror="this.onerror=null;this.parentElement.innerHTML='${fallbackSvg.replace(/'/g, "\\'")}';">`;
 } else {
 prevBox.innerHTML = img || fallbackSvg;
 }
 }
 if (prevQuote) {
 if (cita) {
 prevQuote.style.display = 'block';
 prevQuote.textContent = `"${cita}"`;
 } else {
 prevQuote.style.display = 'none';
 }
 }
}

function seleccionarPersonajePorIndice(idx) {
 if (!window.resultadosPersonajesCache || !window.resultadosPersonajesCache[idx]) return;
 const charObj = window.resultadosPersonajesCache[idx];
 asignarPersonajeFavorito(charObj);
}

function seleccionarPersonajeOnline(safeCharJson) {
 try {
 const charObj = JSON.parse(decodeURIComponent(safeCharJson));
 asignarPersonajeFavorito(charObj);
 } catch (e) {}
}

function cargarObrasParaPersonaje() {
 const box = document.getElementById('char-obras-lista');
 if (!box) return;
 filtrarMisObrasParaPersonaje('');
}

function filtrarMisObrasParaPersonaje(filtro) {
 const box = document.getElementById('char-obras-lista');
 if (!box) return;
 const q = String(filtro || '').toLowerCase().trim();
 const regs = (estado.registros || []).filter(r => {
 if (!q) return true;
 return (r.titulo && r.titulo.toLowerCase().includes(q)) || (r.creador && r.creador.toLowerCase().includes(q));
 });

 if (!regs.length) {
 box.innerHTML = `<div style="color:var(--muted); font-size:0.82rem; padding:16px; text-align:center;">${tLang('No se encontraron registros en tu historial.', 'No entries found in your history.')}</div>`;
 return;
 }

 const l = getLang_();
 const chevronSvg = '<svg class="char-flat-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>';
 box.innerHTML = regs.slice(0, 30).map(r => {
 const catLbl = (typeof traducirNombreCat === 'function') ? traducirNombreCat(r.categoria) : r.categoria;
 const subLbl = I18N[l]?.subs?.[r.subcategoria] || r.subcategoria || '';
 return `
 <div class="char-flat-row char-obra-row ${obraSeleccionadaParaChar?.id === r.id ? 'selected' : ''}" data-obra-id="${r.id}" onclick="seleccionarObraParaPersonaje('${r.id}')">
 ${r.poster ? `<img loading="lazy" decoding="async" src="${r.poster}" class="char-flat-obra-thumb" alt="">` : `<div class="char-flat-obra-thumb"></div>`}
 <div class="char-flat-row-meta">
 <strong class="char-flat-row-name">${r.titulo}</strong>
 <span class="char-flat-row-sub">${catLbl}${subLbl ? ` · ${subLbl}` : ''}</span>
 </div>
 ${chevronSvg}
 </div>
 `;
 }).join('');
}

function seleccionarObraParaPersonaje(idReg) {
 const r = (estado.registros || []).find(x => String(x.id) === String(idReg));
 if (!r) return;
 obraSeleccionadaParaChar = r;
 document.querySelectorAll('.char-obra-row').forEach(el => {
 el.classList.toggle('selected', String(el.getAttribute('data-obra-id')) === String(r.id));
 });

 const formBox = document.getElementById('char-obra-selected-form');
 const imgEl = document.getElementById('char-obra-selected-img');
 const catEl = document.getElementById('char-obra-selected-cat');
 const titEl = document.getElementById('char-obra-selected-title');
 const inpName = document.getElementById('input-char-from-obra-name');

 if (imgEl) imgEl.src = r.poster || '';
 if (catEl) catEl.textContent = `${r.categoria} • ${r.subcategoria || ''}`;
 if (titEl) titEl.textContent = r.titulo;
 if (inpName) {
 inpName.value = '';
 inpName.focus();
 }
 if (formBox) formBox.style.display = 'block';
}

function confirmarPersonajeDeObra() {
 if (!obraSeleccionadaParaChar) return mostrarToastPersonalizado(userPrefs.lang === 'en' ? ' Please select a title first.' : ' Por favor selecciona una obra primero.');
 const nom = document.getElementById('input-char-from-obra-name')?.value.trim();
 const cita = document.getElementById('input-char-from-obra-quote')?.value.trim();
 if (!nom) return mostrarToastPersonalizado(userPrefs.lang === 'en' ? ' Please enter the character name.' : ' Por favor escribe el nombre del personaje.');

 const charObj = {
 nombre: nom,
 obra: obraSeleccionadaParaChar.titulo,
 categoria: obraSeleccionadaParaChar.categoria,
 imagen: obraSeleccionadaParaChar.poster || '',
 cita: cita || '',
 fuente: 'obra'
 };
 asignarPersonajeFavorito(charObj);
}

function guardarPersonajeManual() {
 const nom = document.getElementById('input-char-manual-nombre')?.value.trim();
 const obra = document.getElementById('input-char-manual-obra')?.value.trim();
 const img = document.getElementById('input-char-manual-imagen')?.value.trim();
 const cita = document.getElementById('input-char-manual-cita')?.value.trim();

 if (!nom) return mostrarToastPersonalizado(userPrefs.lang === 'en' ? ' Please enter the character name.' : ' Por favor escribe el nombre del personaje.');
 if (!obra) return mostrarToastPersonalizado(userPrefs.lang === 'en' ? ' Please enter the work or franchise origin.' : ' Por favor escribe la obra o franquicia de origen.');

 const charObj = {
 nombre: nom,
 obra: obra,
 imagen: img || '',
 cita: cita || '',
 fuente: 'manual'
 };
 asignarPersonajeFavorito(charObj);
}

function asignarPersonajeFavorito(charObj) {
 if (!charObj || !charObj.nombre) return;
 perfilUsuario.personajeFavorito = charObj;
 if (!perfilUsuario.favoritos) perfilUsuario.favoritos = {};
 perfilUsuario.favoritos.personajeFavorito = charObj;
 guardarPerfilLocal();
 renderizarPersonajeFavorito();
 cerrarModalSeleccionarPersonaje();
 mostrarToastPersonalizado(userPrefs.lang === 'en' ? ` ${charObj.nombre} is now your Favorite Character!` : ` ¡${charObj.nombre} es ahora tu Personaje Favorito!`);
 if (typeof google !== 'undefined' && google.script?.run) {
 google.script.run.guardarPerfilUsuario(perfilUsuario, estado.userEmail);
 }
}

function abrirModalConfirmarQuitarPersonaje() {
 const m = document.getElementById('modal-confirmar-quitar-personaje');
 if (m) m.style.display = 'flex';
}

function cerrarModalConfirmarQuitarPersonaje() {
 const m = document.getElementById('modal-confirmar-quitar-personaje');
 if (m) m.style.display = 'none';
}

function quitarPersonajeFavorito() {
 abrirModalConfirmarQuitarPersonaje();
}

function ejecutarQuitarPersonajeFavorito() {
 cerrarModalConfirmarQuitarPersonaje();
 perfilUsuario.personajeFavorito = null;
 if (perfilUsuario.favoritos) {
 delete perfilUsuario.favoritos.personajeFavorito;
 }
 guardarPerfilLocal();
 renderizarPersonajeFavorito();
 cerrarModalSeleccionarPersonaje();
 mostrarToastPersonalizado(userPrefs.lang === 'en' ? ' Favorite character removed from profile.' : ' Personaje favorito quitado del perfil.');
 if (typeof google !== 'undefined' && google.script?.run) {
 google.script.run.guardarPerfilUsuario(perfilUsuario, estado.userEmail);
 }
}
function abrirModalEditarPerfil() {
 document.getElementById('input-perfil-nickname').value = perfilUsuario.nickname || '';
 document.getElementById('input-perfil-bio').value = perfilUsuario.bio || '';
 avatarSeleccionadoTemp = perfilUsuario.avatar || '';
 const esFoto = avatarSeleccionadoTemp.startsWith('data:image') || avatarSeleccionadoTemp.startsWith('http');
 const prevBox = document.getElementById('crop-confirmed-preview');
 const prevImg = document.getElementById('crop-confirmed-img');
 if (esFoto) {
 if (prevImg) prevImg.src = avatarSeleccionadoTemp;
 if (prevBox) prevBox.style.display = 'flex';
 } else {
 if (prevBox) prevBox.style.display = 'none';
 }
 const fInp = document.getElementById('input-perfil-avatar-file');
 if (fInp) fInp.value = '';
 const box = document.getElementById('avatar-presets-box');
 if (box) {
 box.innerHTML = '';
 AVATARES_PRESET.forEach(emo => {
 const b = document.createElement('button');
 b.type = 'button';
 b.className = `avatar-preset-btn ${(!esFoto && avatarSeleccionadoTemp === emo) ? 'selected' : ''}`;
 b.textContent = emo;
 b.onclick = () => {
 avatarSeleccionadoTemp = emo;
 if (prevBox) prevBox.style.display = 'none';
 document.querySelectorAll('#avatar-presets-box .avatar-preset-btn').forEach(x => x.classList.remove('selected'));
 b.classList.add('selected');
 };
 box.appendChild(b);
 });
 }
 actualizarLabelFondoEnModalEditar();
 document.getElementById('modal-editar-perfil').style.display = 'flex';
}
function cerrarModalEditarPerfil() {
 document.getElementById('modal-editar-perfil').style.display = 'none';
}
function guardarCambiosPerfilUsuario() {
 const nick = document.getElementById('input-perfil-nickname').value.trim() || tLang('Cinéfilo & Lector', 'Cinephile & Reader');
 const bio = document.getElementById('input-perfil-bio').value.trim() || tLang('Coleccionando historias en Mediary', 'Collecting stories on Mediary');
 perfilUsuario.nickname = nick;
 perfilUsuario.bio = bio;
 if (avatarSeleccionadoTemp) {
 perfilUsuario.avatar = avatarSeleccionadoTemp;
 }
 guardarPerfilLocal();
 registrarCuentaEnDispositivo(estado.userEmail, perfilUsuario.nickname, perfilUsuario.avatar);
 renderizarCabeceraPerfil();
 cerrarModalEditarPerfil();
 google.script.run.withSuccessHandler(() => {
 mostrarToastPersonalizado(userPrefs.lang === 'en' ? 'Profile updated in Supabase! ' : '¡Perfil actualizado en Supabase! ');
 }).guardarPerfilUsuario(perfilUsuario, estado.userEmail);
}
function obtenerTodasLasSubcategoriasFavoritos() {
  const lista = [];
  const ordenCats = (Array.isArray(userPrefs?.categoriasOrden) && userPrefs.categoriasOrden.length)
    ? [...userPrefs.categoriasOrden, ...Object.keys(CONFIG).filter(k => !userPrefs.categoriasOrden.includes(k))]
    : Object.keys(CONFIG);
  ordenCats.forEach(catKey => {
    if (!CONFIG[catKey] || !Array.isArray(CONFIG[catKey].subs)) return;
    CONFIG[catKey].subs.forEach(s => {
      // Excluir Watchlists, Temporadas y Conciertos
      if (!s.esWatchlist && s.id !== 'Temporadas' && s.id !== 'Conciertos') {
        lista.push({ cat: catKey, catNombre: CONFIG[catKey].nombre, sub: s.id, subNombre: s.nombre, emoji: s.emoji });
      }
    });
  });
  return lista;
}

function abrirModalConfigurarFavoritosVisibles() {
  const modal = document.getElementById('modal-configurar-favoritos-visibles');
  const box = document.getElementById('lista-configurar-favoritos-visibles');
  if (!modal || !box) return;

  if (!perfilUsuario.favoritosOcultos) perfilUsuario.favoritosOcultos = {};
  const subs = obtenerTodasLasSubcategoriasFavoritos();
  const l = userPrefs.lang || 'es';

  box.innerHTML = '';
  subs.forEach(item => {
    const keyFav = `${item.cat}__${item.sub}`;
    const estaOculto = !!perfilUsuario.favoritosOcultos[keyFav];
    const subLabel = (I18N[l]?.subs && I18N[l].subs[item.sub]) || item.subNombre;
    const catLabel = (typeof traducirNombreCat === 'function') ? traducirNombreCat(item.cat) : (CONFIG[item.cat]?.nombre || item.cat);

    const row = document.createElement('label');
    row.style.cssText = 'display:flex; align-items:center; justify-content:space-between; padding:9px 12px; border-radius:6px; cursor:pointer; background:rgba(255,255,255,0.03); transition:background 0.15s ease; border:1px solid var(--border);';
    row.innerHTML = `
      <div style="display:flex; align-items:center; gap:10px; min-width:0; flex:1;">
        <span class="emoji-dyn" style="font-size:1.1rem; flex-shrink:0;">${item.emoji}</span>
        <div style="min-width:0; flex:1;">
          <strong style="font-size:0.86rem; color:var(--text); display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${subLabel}</strong>
          <span style="font-size:0.72rem; color:var(--muted);">${catLabel}</span>
        </div>
      </div>
      <input type="checkbox" ${estaOculto ? '' : 'checked'} style="width:18px; height:18px; accent-color:var(--accent); cursor:pointer;" onchange="toggleVisibilidadFavoritoDesdeModal('${keyFav}', this.checked)">
    `;
    box.appendChild(row);
  });

  modal.style.display = 'flex';
}

function cerrarModalConfigurarFavoritosVisibles() {
  const modal = document.getElementById('modal-configurar-favoritos-visibles');
  if (modal) modal.style.display = 'none';
  renderizarFavoritosPerfil();
}

function toggleVisibilidadFavoritoDesdeModal(keyFav, isChecked) {
  if (!perfilUsuario.favoritosOcultos) perfilUsuario.favoritosOcultos = {};
  if (isChecked) {
    delete perfilUsuario.favoritosOcultos[keyFav];
  } else {
    perfilUsuario.favoritosOcultos[keyFav] = true;
  }
  guardarPerfilLocal();
  if (typeof google !== 'undefined' && google.script && google.script.run && estado.userEmail) {
    google.script.run.guardarPerfilUsuario(perfilUsuario, estado.userEmail);
  }
}

function marcarTodosFavoritosVisibles(mostrarTodas) {
  if (!perfilUsuario.favoritosOcultos) perfilUsuario.favoritosOcultos = {};
  if (mostrarTodas) {
    perfilUsuario.favoritosOcultos = {};
  }
  guardarPerfilLocal();
  if (typeof google !== 'undefined' && google.script && google.script.run && estado.userEmail) {
    google.script.run.guardarPerfilUsuario(perfilUsuario, estado.userEmail);
  }
  abrirModalConfigurarFavoritosVisibles();
}

function toggleModoConfigurarVisiblesFavs() {
  abrirModalConfigurarFavoritosVisibles();
}
function toggleMostrarFavoritoSub(keyFav) {
  if (!perfilUsuario.favoritosOcultos) perfilUsuario.favoritosOcultos = {};
  if (perfilUsuario.favoritosOcultos[keyFav]) {
    delete perfilUsuario.favoritosOcultos[keyFav];
  } else {
    perfilUsuario.favoritosOcultos[keyFav] = true;
  }
  guardarPerfilLocal();
  renderizarFavoritosPerfil();
  if (typeof google !== 'undefined' && google.script && google.script.run && estado.userEmail) {
    google.script.run.guardarPerfilUsuario(perfilUsuario, estado.userEmail);
  }
}
function renderizarFavoritosPerfil() {
  const grid = document.getElementById('perfil-favoritos-grid');
  if (!grid) return;
  grid.innerHTML = '';
  if (!perfilUsuario.favoritosOcultos) perfilUsuario.favoritosOcultos = {};
  const subs = obtenerTodasLasSubcategoriasFavoritos();
  const l = userPrefs.lang || 'es';
  const favFrag = document.createDocumentFragment();

  subs.forEach(item => {
    const keyFav = `${item.cat}__${item.sub}`;
    if (perfilUsuario.favoritosOcultos[keyFav]) return;

    const fav = perfilUsuario.favoritos?.[keyFav] || null;
    const subLabel = I18N[l]?.subs?.[item.sub] || item.subNombre;
    const card = document.createElement('div');
    card.className = 'fav-slot-card';
    card.onclick = () => abrirSelectorFavoritoSub(item.cat, item.sub);

    card.innerHTML = `
      <div class="fav-slot-poster" title="${fav ? fav.titulo : tLang('Elegir ', 'Choose ') + subLabel}">
        <span class="fav-slot-subcat-icon" title="${subLabel}">${item.emoji}</span>
        ${fav ? `
          <button type="button" class="fav-slot-edit-btn" onclick="event.stopPropagation(); abrirSelectorFavoritoSub('${item.cat}', '${item.sub}')" title="${tLang('Cambiar favorito', 'Change favorite')}" aria-label="${tLang('Editar favorito', 'Edit favorite')}">
            <svg class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px;"><path d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.832 19.82a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Zm0 0L19.5 7.125"/></svg>
          </button>
        ` : ''}
        ${fav?.poster ? `<img loading="lazy" decoding="async" src="${fav.poster}" alt="${fav.titulo}">` : `
          <div class="fav-slot-empty-wrap">
            <span class="fav-empty-plus">+</span>
          </div>
        `}
      </div>
      <div class="fav-slot-info">
        <div class="fav-slot-title" title="${fav ? fav.titulo : subLabel}">${fav ? fav.titulo : `<span style="opacity:0.4;">${subLabel}</span>`}</div>
      </div>
      <div class="fav-individual-shelf" aria-hidden="true">
        <svg viewBox="0 0 120 12" preserveAspectRatio="none" class="fav-shelf-svg">
          <rect x="0" y="1" width="120" height="4" rx="1.5" fill="currentColor" opacity="0.32"/>
          <line x1="2" y1="1.5" x2="118" y2="1.5" stroke="currentColor" stroke-width="1" opacity="0.5"/>
          <path d="M14 5 L18 11 L22 5 Z" fill="currentColor" opacity="0.22"/>
          <path d="M98 5 L102 11 L106 5 Z" fill="currentColor" opacity="0.22"/>
        </svg>
      </div>
    `;
    favFrag.appendChild(card);
  });

  grid.appendChild(favFrag);
  aplicarEstilosGlobales();
}
function perteneceASub(x, cat, sub) { if (x.categoria !== cat) return false;
if (cat === 'Peliculas') return sub === 'Películas' ? (x.subcategoria === 'Películas' || x.subcategoria === 'Nuevas' || x.subcategoria === 'Rewatches') : (sub === 'Cortometrajes' ? x.subcategoria === 'Cortometrajes' : x.subcategoria === sub);
if (cat === 'Documentales') return sub === 'Series Documentales' ? (x.subcategoria === 'Series Documentales' || String(x.subcategoria || '').toLowerCase().includes('docuserie')) : x.subcategoria === sub;
if (cat === 'Series') return sub === 'Temporadas' ? (x.subcategoria === 'Temporadas' || x.subcategoria.includes('Temporada')) : (sub === 'Series Completas' ? (x.subcategoria === 'Series Completas' || x.subcategoria.includes('Serie ')) : x.subcategoria === sub);
if (cat === 'Musica') return sub === 'Discos' ? (x.subcategoria === 'Discos' || x.subcategoria === 'Disco') : (sub === 'Artistas/Grupos' ? (x.subcategoria === 'Artistas/Grupos' || x.subcategoria === 'Artistas' || x.subcategoria === 'Artista') : (sub === 'Conciertos' ? (x.subcategoria === 'Conciertos' || x.subcategoria === 'Concierto') : x.subcategoria === sub));
if (cat === 'Juegos') return sub === 'Videojuegos' ? (x.subcategoria === 'Videojuegos' || x.subcategoria === 'Juegos' || x.subcategoria === 'General') : x.subcategoria === sub;
if (cat === 'Lecturas') return sub === 'Libros' ? (x.subcategoria === 'Libros' || x.subcategoria === 'Libro') : (sub === 'Cómics' ? (x.subcategoria === 'Cómics' || x.subcategoria === 'Cómic') : (sub === 'Mangas' ? (x.subcategoria === 'Mangas' || x.subcategoria === 'Manga') : x.subcategoria === sub));
return x.subcategoria === sub; }
const obtenerRegistrosDeSubcategoria = (cat, sub, ignorarFiltroAnio = false) => { const base = (ignorarFiltroAnio || !estado.anioActivo || estado.anioActivo === 'todos') ? estado.registros : estado.registros.filter(r => extraerAnioDeRegistro(r) === estado.anioActivo); return base.filter(x => perteneceASub(x, cat, sub)); }; function abrirSelectorFavoritoSub(cat, sub) { estado.subFavEnEdicion = { cat, sub }; const keyFav = `${cat}__${sub}`;
const subLabel = I18N[getLang_()]?.subs?.[sub] || sub;
document.getElementById('titulo-modal-fav').textContent = tLang(` Favorito en ${subLabel}`, ` Favorite in ${subLabel}`); document.getElementById('input-filtro-fav').value = ''; document.getElementById('btn-quitar-fav').style.display = perfilUsuario.favoritos?.[keyFav] ? 'inline-block' : 'none';
filtrarOpcionesFavorito(''); document.getElementById('modal-seleccionar-favorito').style.display = 'flex'; }
function cerrarModalSeleccionarFavorito() { document.getElementById('modal-seleccionar-favorito').style.display = 'none'; estado.subFavEnEdicion = null; }
function filtrarOpcionesFavorito(q) { if (!estado.subFavEnEdicion) return; const { cat, sub } = estado.subFavEnEdicion; const box = document.getElementById('lista-candidatos-fav'); box.innerHTML = ''; const qNorm = (q || '').trim().toLowerCase();
const subLabel = I18N[getLang_()]?.subs?.[sub] || sub;
const propios = obtenerRegistrosDeSubcategoria(cat, sub, true) .filter(r => !qNorm || r.titulo.toLowerCase().includes(qNorm) || (r.creador || '').toLowerCase().includes(qNorm))
.sort((a, b) => (Number(b.calificacion) || 0) - (Number(a.calificacion) || 0)); const vistos = new Set(); propios.forEach(r => { const k = r.titulo.toLowerCase();
if (vistos.has(k)) return; vistos.add(k); const row = document.createElement('div'); row.className = 'result-item'; row.style.borderRadius = '8px'; row.style.border = '1px solid var(--border)'; row.innerHTML = ` <img loading="lazy" decoding="async" class="result-thumb" src="${r.poster || 'data:image/svg+xml,'}"> <div style="flex:1;"> <div style="font-weight:700; font-size:0.9rem;">${r.titulo}</div> <div style="font-size:0.78rem; color:var(--muted);">${r.creador || ''} ${r.anio ? '(' + r.anio + ')' : ''} · <span style="color:var(--star-active);"> ${Number(r.calificacion || 0).toFixed(1)}</span></div> </div> <button type="button" class="btn-wl-play" style="max-width:85px;">${tLang('Elegir', 'Choose')} </button> `;
row.onclick = () => asignarFavoritoSubcategoria({ titulo: r.titulo, creador: r.creador, anio: r.anio, poster: r.poster, calificacion: r.calificacion
}); box.appendChild(row); }); if (!propios.length && !qNorm) { box.innerHTML = `<div style="padding:14px; text-align:center; color:var(--muted); font-size:0.84rem;">${tLang(`No tienes registros aún en <strong>${subLabel}</strong>. Escribe el título arriba para buscarlo en línea y elegirlo como favorito.`, `You don't have entries in <strong>${subLabel}</strong> yet. Type a title above to search online and pick it as your favorite.`)}</div>`; }
clearTimeout(timerDebounceFav); if (qNorm.length >= 2) { const loadingMsg = document.createElement('div'); loadingMsg.style.cssText = 'padding:8px; color:var(--muted); font-size:0.78rem; text-align:center;'; loadingMsg.textContent = tLang('Buscando...', 'Searching...');
box.appendChild(loadingMsg); timerDebounceFav = setTimeout(() => { google.script.run.withSuccessHandler(items => { if (loadingMsg.parentNode) loadingMsg.remove();
(items || []).forEach(it => { const k = (it.tituloOriginal || '').toLowerCase(); if (vistos.has(k)) return; vistos.add(k); const row = document.createElement('div'); row.className = 'result-item'; row.style.borderRadius = '8px'; row.style.border = '1px dashed var(--border)'; row.innerHTML = ` <img loading="lazy" decoding="async" class="result-thumb" src="${it.poster || 'data:image/svg+xml,'}"> <div style="flex:1;"> <div style="font-weight:700; font-size:0.9rem;">${it.tituloOriginal}</div> <div style="font-size:0.78rem; color:var(--muted);">${it.creador || ''} ${it.anio ? '(' + it.anio + ')' : ''} <span style="color:var(--accent);">(${tLang('Catálogo online', 'Online catalog')})</span></div> </div> <button type="button" class="btn-wl-play" style="max-width:85px;">${tLang('Elegir', 'Choose')} </button> `;
row.onclick = () => asignarFavoritoSubcategoria({ titulo: it.tituloOriginal, creador: it.creador, anio: it.anio, poster: it.poster, calificacion: 5
}); box.appendChild(row); }); }).buscarEnServidor(q.trim(), cat, sub); }, 150); }
}
function asignarFavoritoSubcategoria(favObj) { if (!estado.subFavEnEdicion) return; const { cat, sub } = estado.subFavEnEdicion; if (!perfilUsuario.favoritos) perfilUsuario.favoritos = {}; perfilUsuario.favoritos[`${cat}__${sub}`] = favObj;
const subLabel = I18N[getLang_()]?.subs?.[sub] || sub;
guardarPerfilLocal(); renderizarFavoritosPerfil(); cerrarModalSeleccionarFavorito(); google.script.run.guardarPerfilUsuario(perfilUsuario, estado.userEmail); mostrarToastPersonalizado(userPrefs.lang === 'en' ? ` "${favObj.titulo}" chosen as favorite in ${subLabel}` : ` "${favObj.titulo}" elegido como favorito de ${subLabel}`); }
function quitarFavoritoSubcategoria() { if (!estado.subFavEnEdicion) return; const { cat, sub } = estado.subFavEnEdicion; if (perfilUsuario.favoritos) delete perfilUsuario.favoritos[`${cat}__${sub}`];
guardarPerfilLocal(); renderizarFavoritosPerfil(); cerrarModalSeleccionarFavorito(); google.script.run.guardarPerfilUsuario(perfilUsuario, estado.userEmail); }
// === VISTA EN GRANDE DE AVATARES / FOTOS DE PERFIL (LONG PRESS) ===
let _longPressTimer = null;
let _longPressTriggered = false;
let _longPressStartX = 0;
let _longPressStartY = 0;
let _avatarTargetInfo = null;

function abrirLightboxAvatar(avatarData, nombre = '') {
  if (!avatarData) avatarData = '🦊';
  const modal = document.getElementById('modal-lightbox-avatar');
  if (!modal) return;
  const box = document.getElementById('lightbox-avatar-content');
  const nameEl = document.getElementById('lightbox-avatar-name');
  const l = userPrefs.lang || 'es';
  if (nameEl) nameEl.textContent = nombre ? (nombre.startsWith('@') ? nombre : `${nombre}`) : '';
  
  const esImg = typeof avatarData === 'string' && (avatarData.startsWith('http') || avatarData.startsWith('data:image'));
  if (esImg) {
    box.innerHTML = `<img src="${avatarData}" alt="Avatar" class="lightbox-avatar-img">`;
  } else {
    box.innerHTML = `<div class="lightbox-avatar-emoji">${avatarData}</div>`;
  }
  modal.style.display = 'flex';
}
window.abrirLightboxAvatar = abrirLightboxAvatar;

function cerrarLightboxAvatar() {
  const modal = document.getElementById('modal-lightbox-avatar');
  if (modal) modal.style.display = 'none';
}
window.cerrarLightboxAvatar = cerrarLightboxAvatar;

function obtenerInfoAvatarDesdeElemento(el) {
  if (!el) return null;
  const target = el.closest('[data-avatar-zoom], #perfil-avatar-render, #amigo-modal-avatar, #act-modal-friend-avatar, .feed-user-avatar, .friend-avatar-wrap, .discover-friend-avatar-btn, .discover-avatar-circle, .profile-avatar-box');
  if (!target) return null;

  if (target.getAttribute('data-avatar-zoom')) {
    return {
      avatar: target.getAttribute('data-avatar-zoom'),
      name: target.getAttribute('data-avatar-name') || ''
    };
  }
  if (target.id === 'perfil-avatar-render' || target.classList.contains('profile-avatar-box')) {
    return {
      avatar: perfilUsuario.avatar || '🦊',
      name: perfilUsuario.nickname || tLang('Mi Perfil', 'My Profile')
    };
  }
  if (target.id === 'amigo-modal-avatar') {
    return {
      avatar: amigoSeleccionadoActual ? amigoSeleccionadoActual.avatar : '🦊',
      name: amigoSeleccionadoActual ? amigoSeleccionadoActual.nickname : tLang('Amigo', 'Friend')
    };
  }
  const img = target.querySelector('img');
  if (img && img.src) {
    return {
      avatar: img.src,
      name: target.getAttribute('data-avatar-name') || target.getAttribute('title') || ''
    };
  }
  const span = target.querySelector('span');
  if (span && span.textContent.trim()) {
    return {
      avatar: span.textContent.trim(),
      name: target.getAttribute('data-avatar-name') || target.getAttribute('title') || ''
    };
  }
  return null;
}

function inicializarLongPressAvatares() {
  const onStart = (clientX, clientY, target) => {
    const info = obtenerInfoAvatarDesdeElemento(target);
    if (!info) return;
    _avatarTargetInfo = info;
    _longPressTriggered = false;
    _longPressStartX = clientX;
    _longPressStartY = clientY;
    clearTimeout(_longPressTimer);
    _longPressTimer = setTimeout(() => {
      _longPressTriggered = true;
      if (window.navigator && window.navigator.vibrate) {
        try { window.navigator.vibrate(40); } catch (_) {}
      }
      abrirLightboxAvatar(_avatarTargetInfo.avatar, _avatarTargetInfo.name);
    }, 450);
  };

  const onMove = (clientX, clientY) => {
    if (!_longPressTimer) return;
    if (Math.hypot(clientX - _longPressStartX, clientY - _longPressStartY) > 10) {
      clearTimeout(_longPressTimer);
      _longPressTimer = null;
    }
  };

  const onCancel = () => {
    if (_longPressTimer) {
      clearTimeout(_longPressTimer);
      _longPressTimer = null;
    }
  };

  // Touch handlers
  document.addEventListener('touchstart', (e) => {
    if (e.touches && e.touches.length === 1) {
      onStart(e.touches[0].clientX, e.touches[0].clientY, e.target);
    }
  }, { passive: true });

  document.addEventListener('touchmove', (e) => {
    if (e.touches && e.touches.length > 0) {
      onMove(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: true });

  document.addEventListener('touchend', (e) => {
    if (_longPressTriggered) {
      e.preventDefault();
      e.stopPropagation();
      setTimeout(() => { _longPressTriggered = false; }, 350);
    }
    onCancel();
  }, { passive: false });

  document.addEventListener('touchcancel', onCancel, { passive: true });

  // Mouse handlers (Desktop)
  document.addEventListener('mousedown', (e) => {
    if (e.button === 0) {
      onStart(e.clientX, e.clientY, e.target);
    }
  });

  document.addEventListener('mousemove', (e) => {
    onMove(e.clientX, e.clientY);
  });

  document.addEventListener('mouseup', (e) => {
    if (_longPressTriggered) {
      e.stopPropagation();
      setTimeout(() => { _longPressTriggered = false; }, 350);
    }
    onCancel();
  });

  // Capture clicks to suppress triggering normal action if long press activated
  document.addEventListener('click', (e) => {
    if (_longPressTriggered) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
}

function renderizarResumenMetricasPerfil() {
  const totalEl = document.getElementById('perfil-summary-total');
  const avgEl = document.getElementById('perfil-summary-avg');
  const friendsEl = document.getElementById('perfil-summary-friends');

  const regs = (typeof estado !== 'undefined' && Array.isArray(estado.registros)) ? estado.registros : [];
  if (totalEl) totalEl.textContent = String(regs.length);

  const calificados = regs.filter(r => Number(r?.calificacion) > 0);
  if (avgEl) {
    if (calificados.length > 0) {
      const sum = calificados.reduce((acc, r) => acc + Number(r.calificacion), 0);
      avgEl.textContent = (sum / calificados.length).toFixed(1);
    } else {
      avgEl.textContent = '—';
    }
  }

  let amigosList = (typeof estado !== 'undefined' && Array.isArray(estado.amigos)) ? estado.amigos : [];
  if (!amigosList.length && typeof estado !== 'undefined' && estado.userEmail) {
    try {
      const cached = localStorage.getItem('mediary_cache_amigos_' + estado.userEmail.toLowerCase());
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) amigosList = parsed;
      }
    } catch (_) {}
  }
  if (friendsEl) friendsEl.textContent = String(amigosList.length);
}
window.renderizarResumenMetricasPerfil = renderizarResumenMetricasPerfil;

function renderizarUltimosAgregadosPerfil() {
  const cont = document.getElementById('perfil-ultimos-agregados-carousel');
  if (!cont) return;
  const l = (typeof userPrefs !== 'undefined' && userPrefs?.lang) || 'es';
  const regs = (typeof estado !== 'undefined' && Array.isArray(estado.registros)) ? [...estado.registros] : [];

  if (!regs.length) {
    cont.innerHTML = `<div style="padding:14px 2px; color:var(--muted); font-size:0.84rem;">${l === 'en' ? 'No entries added yet.' : 'Aún no tienes registros agregados.'}</div>`;
    return;
  }

  const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const getTs = (r) => {
    if (r.timestamp && Number(r.timestamp) > 0) return Number(r.timestamp);
    const fFin = r.fechaFin || r.fecha_fin || '';
    const fIni = r.fechaInicio || r.fecha_inicio || '';
    const f = (fFin && fFin !== 'Sin fecha' && !(typeof esEnProgresoTexto === 'function' && esEnProgresoTexto(fFin))) ? fFin : fIni;
    if (f && typeof timestampDeFecha === 'function') {
      const t = timestampDeFecha(f);
      if (t > 0) return t;
    }
    return 0;
  };

  const getDayVal = (r) => {
    const fFin = r.fechaFin || r.fecha_fin || '';
    const fIni = r.fechaInicio || r.fecha_inicio || '';
    const raw = (fFin && fFin !== 'Sin fecha' && !(typeof esEnProgresoTexto === 'function' && esEnProgresoTexto(fFin)))
      ? fFin
      : ((fIni && fIni !== 'Sin fecha') ? fIni : '');
    if (raw) {
      const mIso = String(raw).match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (mIso) return Number(`${mIso[1]}${mIso[2]}${mIso[3]}`);
      const mSlash = String(raw).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
      if (mSlash) return Number(`${mSlash[3]}${mSlash[2].padStart(2, '0')}${mSlash[1].padStart(2, '0')}`);
    }
    if (r.timestamp && Number(r.timestamp) > 0) {
      const d = new Date(Number(r.timestamp));
      if (!isNaN(d.getTime())) {
        return Number(`${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`);
      }
    }
    return 0;
  };

  regs.sort((a, b) => {
    const dayA = getDayVal(a);
    const dayB = getDayVal(b);
    if (dayB !== dayA) return dayB - dayA;
    return getTs(a) - getTs(b);
  });
  const recientes = regs.slice(0, 15);

  cont.innerHTML = recientes.map(it => {
    const subObj = CONFIG[it.categoria]?.subs?.find(s => s.id === it.subcategoria);
    const catIcon = subObj?.emoji || CONFIG[it.categoria]?.emoji || '';
    const subNom = (I18N[l]?.subs && I18N[l].subs[it.subcategoria]) || subObj?.nombre || it.subcategoria || '';
    const enProg = (typeof esEnProgresoTexto === 'function' && esEnProgresoTexto(it.fechaFin || it.fecha_fin));
    const califNum = Number(it.calificacion) || 0;
    const horasLimpia = (typeof limpiarTextoHoras === 'function') ? limpiarTextoHoras(it.horas) : '';
    const creatorYearParts = [];
    if (it.creador && String(it.creador).trim()) creatorYearParts.push(esc(it.creador));
    if (it.anio && String(it.anio).trim()) creatorYearParts.push(esc(it.anio));
    const creatorYearTxt = creatorYearParts.join(', ');

    const posterSrc = it.poster ? (typeof optimizarUrlPoster === 'function' ? optimizarUrlPoster(it.poster, 'thumb') : it.poster) : '';
    const posterHtml = posterSrc
      ? `<img src="${esc(posterSrc)}" loading="lazy" alt="${esc(it.titulo)}" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='grid';"><div class="feed-poster-placeholder" style="width:100%;height:100%;display:none;place-items:center;font-size:1.6rem;background:var(--bg);">${catIcon}</div>`
      : `<div class="feed-poster-placeholder" style="width:100%;height:100%;display:grid;place-items:center;font-size:1.6rem;background:var(--bg);">${catIcon}</div>`;

    let ratingTimeHtml = '';
    if (enProg) {
      const txtProg = (typeof obtenerTextoEnProgreso === 'function') ? (obtenerTextoEnProgreso(it.categoria, it.subcategoria) || (l === 'en' ? 'In progress' : 'En curso')) : (l === 'en' ? 'In progress' : 'En curso');
      ratingTimeHtml = `<div class="feed-card-rating-row"><span class="feed-status-inprog-text"><span class="feed-status-inprog-dot"></span><span>${txtProg}</span></span>${horasLimpia ? `<span class="feed-card-hours">${getHeroIcon('clock', '', 12)} ${horasLimpia}</span>` : ''}</div>`;
    } else if (califNum > 0 || horasLimpia) {
      ratingTimeHtml = `
        <div class="feed-card-rating-row">
          ${califNum > 0 && typeof renderEstrellasVisuales === 'function' ? `<span class="feed-card-stars">${renderEstrellasVisuales(califNum)}</span>` : ''}
          ${horasLimpia ? `<span class="feed-card-hours">${getHeroIcon('clock', '', 12)} ${horasLimpia}</span>` : ''}
        </div>
      `;
    }

    const reviewHtml = (it.comentario && it.comentario.trim() !== '')
      ? `<div class="feed-review-integrated">"${esc(it.comentario)}"</div>`
      : '';
    const rwIconHtml = it.esRewatch
      ? `<span class="feed-rewatch-icon" title="${typeof t === 'function' ? t('badge_rewatch') : 'Rewatch'}">${getHeroIcon('rewatch', '', 14)}</span>`
      : '';

    const formatDateBadge = (r) => {
      const fFin = r.fechaFin || r.fecha_fin || '';
      const fIni = r.fechaInicio || r.fecha_inicio || '';
      const raw = (fFin && fFin !== 'Sin fecha' && !(typeof esEnProgresoTexto === 'function' && esEnProgresoTexto(fFin)))
        ? fFin
        : ((fIni && fIni !== 'Sin fecha') ? fIni : '');
      if (raw) {
        const mIso = String(raw).match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (mIso) return `${mIso[3]}/${mIso[2]}/${mIso[1].slice(2)}`;
        const mSlash = String(raw).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
        if (mSlash) return `${mSlash[1].padStart(2, '0')}/${mSlash[2].padStart(2, '0')}/${mSlash[3].slice(2)}`;
        return String(raw);
      }
      if (r.timestamp && Number(r.timestamp) > 0) {
        const d = new Date(Number(r.timestamp));
        if (!isNaN(d.getTime())) {
          return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getFullYear()).slice(2)}`;
        }
      }
      return '';
    };
    const fechaTxt = formatDateBadge(it);

    const safeId = String(it.id || '').replace(/'/g, "\\'");
    return `
      <div class="amigo-feed-row home-friend-card perfil-recent-card" onclick="if(typeof abrirFichaTecnica==='function') abrirFichaTecnica('${safeId}')">
        <div class="feed-card-body">
          <div class="feed-card-poster-wrap">
            ${posterHtml}
            <span class="home-en-progreso-subcat-icon-overlay" title="${esc(subNom)}">${catIcon}</span>
          </div>
          <div class="feed-card-info">
            <div class="perfil-recent-title-row">
              <div class="feed-card-title"><span class="perfil-recent-title-text">${esc(it.titulo)}</span>${rwIconHtml}</div>
              ${fechaTxt ? `<span class="perfil-recent-date">${esc(fechaTxt)}</span>` : ''}
            </div>
            ${it.tituloIngles && it.tituloIngles !== it.titulo ? `<div class="feed-card-subtitle">${esc(it.tituloIngles)}</div>` : ''}
            ${creatorYearTxt ? `<div class="feed-card-meta">${creatorYearTxt}</div>` : ''}
            ${ratingTimeHtml}
            ${reviewHtml}
          </div>
        </div>
      </div>
    `;
  }).join('');
}
window.renderizarUltimosAgregadosPerfil = renderizarUltimosAgregadosPerfil;

window.esPortadaImagenPersonalizada = esPortadaImagenPersonalizada;
window.obtenerPortadaActual = obtenerPortadaActual;
window.obtenerEstiloFondoPerfil = obtenerEstiloFondoPerfil;
window.aplicarFondoPestanaPerfil = aplicarFondoPestanaPerfil;
window.FONDOS_PERFIL_DISPONIBLES = FONDOS_PERFIL_DISPONIBLES;
window.generarDataUriPatronFondoPerfil = generarDataUriPatronFondoPerfil;
window.aplicarPortadaEnHeroCard = aplicarPortadaEnHeroCard;
window.abrirModalElegirPortada = abrirModalElegirPortada;
window.cerrarModalElegirPortada = cerrarModalElegirPortada;
window.renderizarOpcionesPortadas = renderizarOpcionesPortadas;
window.seleccionarPortadaPerfil = seleccionarPortadaPerfil;

const METAS_ANUALES_CONFIG_ = [
  { key: 'peliculas', accesoKey: 'Peliculas::Películas', cat: 'Peliculas', icon: 'clapperboard', colorVar: '--cat-color-peliculas', labelEs: 'Películas', labelEn: 'Movies' },
  { key: 'temporadas', accesoKey: 'Series::Temporadas', cat: 'Series', icon: 'tv', colorVar: '--cat-color-series', labelEs: 'Temporadas', labelEn: 'Seasons' },
  { key: 'discos', accesoKey: 'Musica::Discos', cat: 'Musica', icon: 'disc', colorVar: '--cat-color-musica', labelEs: 'Discos', labelEn: 'Albums' },
  { key: 'juegos', accesoKey: 'Juegos::Videojuegos', cat: 'Juegos', icon: 'gamepad', colorVar: '--cat-color-juegos', labelEs: 'Juegos', labelEn: 'Games' },
  { key: 'libros', accesoKey: 'Lecturas::Libros', cat: 'Lecturas', icon: 'book', colorVar: '--cat-color-libros', labelEs: 'Libros', labelEn: 'Books' },
  { key: 'comics', accesoKey: 'Lecturas::Cómics', cat: 'Lecturas', icon: 'comic-boom', colorVar: '--cat-color-comics', labelEs: 'Cómics', labelEn: 'Comics' }
];

function obtenerMetasOrdenadas_() {
  const ordenAcc = (typeof obtenerOrdenAccesoRapido === 'function') ? obtenerOrdenAccesoRapido() : [];
  const ordenCats = (typeof obtenerCategoriasOrdenadas === 'function') ? obtenerCategoriasOrdenadas(true) : [];
  const ordenLect = (typeof obtenerSubcategoriasLecturasOrdenadas === 'function') ? obtenerSubcategoriasLecturasOrdenadas(true) : [];

  return [...METAS_ANUALES_CONFIG_].sort((a, b) => {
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
      const subA = a.accesoKey.split('::')[1];
      const subB = b.accesoKey.split('::')[1];
      return ordenLect.indexOf(subA) - ordenLect.indexOf(subB);
    }
    return 0;
  });
}

function obtenerMetasAnioActual_(anio) {
  const y = String(anio || new Date().getFullYear());
  const all = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.metasAnuales && typeof userPrefs.metasAnuales === 'object')
    ? userPrefs.metasAnuales
    : {};
  const obj = (all[y] && typeof all[y] === 'object') ? all[y] : {};
  const res = {};
  METAS_ANUALES_CONFIG_.forEach(m => {
    const val = parseInt(obj[m.key], 10);
    res[m.key] = (Number.isFinite(val) && val > 0) ? val : 0;
  });
  return res;
}

function contarProgresoMetasAnio_(anio) {
  const y = Number(anio || new Date().getFullYear());
  const counts = { peliculas: 0, libros: 0, comics: 0, discos: 0, temporadas: 0, juegos: 0 };
  const regs = (typeof estado !== 'undefined' && estado && Array.isArray(estado.registros)) ? estado.registros : [];

  regs.forEach(r => {
    if (!r) return;
    if (typeof esEnProgresoTexto === 'function' && esEnProgresoTexto(r.fechaFin)) return;
    const fStr = (r.fechaFin && r.fechaFin !== 'Sin fecha') ? r.fechaFin : r.fechaInicio;
    const d = (typeof parsearFechaAObjeto === 'function') ? parsearFechaAObjeto(fStr) : (fStr ? new Date(fStr) : null);
    if (!d || Number.isNaN(d.getTime()) || d.getFullYear() !== y) return;

    const cat = r.categoria;
    const sub = r.subcategoria || '';
    if (cat === 'Peliculas' && sub !== 'Cortometrajes') {
      counts.peliculas++;
    } else if (cat === 'Lecturas') {
      if (sub === 'Libros') counts.libros++;
      else if (sub === 'Cómics') counts.comics++;
    } else if (cat === 'Musica') {
      if (!sub || sub === 'Discos' || sub === 'Álbumes') counts.discos++;
    } else if (cat === 'Series') {
      if (sub === 'Temporadas' || sub.includes('Temporada') || /\[S\d+\]/i.test(r.titulo || '')) counts.temporadas++;
    } else if (cat === 'Juegos') {
      if (!sub || sub === 'Videojuegos') counts.juegos++;
    }
  });

  return counts;
}

function renderizarMetasPerfil() {
  const cont = document.getElementById('perfil-metas-grid');
  if (!cont) return;

  const l = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang) || 'es';
  const anio = new Date().getFullYear();
  const yearLbl = document.getElementById('perfil-metas-year-lbl');
  if (yearLbl) yearLbl.textContent = String(anio);

  const metas = obtenerMetasAnioActual_(anio);
  const counts = contarProgresoMetasAnio_(anio);
  const activas = obtenerMetasOrdenadas_().filter(m => metas[m.key] > 0);

  if (!activas.length) {
    cont.innerHTML = `
      <div class="perfil-meta-empty">
        <span>${l === 'en' ? `No goals set for ${anio} yet.` : `Aún no tienes metas definidas para ${anio}.`}</span>
        <button type="button" class="btn-modal-cancel" style="padding:6px 12px; font-size:0.78rem;" onclick="abrirModalEditarMetas()">
          ${l === 'en' ? 'Set goals' : 'Definir metas'}
        </button>
      </div>
    `;
    return;
  }

  cont.innerHTML = `
    <div class="perfil-metas-list">
      ${activas.map(m => {
        const target = metas[m.key];
        const cur = counts[m.key] || 0;
        const pct = Math.min(100, Math.round((cur / target) * 100));
        const done = cur >= target;
        const label = l === 'en' ? m.labelEn : m.labelEs;
        const iconHtml = (typeof getHeroIcon === 'function') ? getHeroIcon(m.icon, '', 16) : '';
        const checkHtml = done && typeof getHeroIcon === 'function'
          ? `<span style="color:var(${m.colorVar}); display:inline-flex; align-items:center;">${getHeroIcon('check', '', 14)}</span>`
          : '';
        return `
          <div class="perfil-meta-row" onclick="abrirModalEditarMetas()" title="${l === 'en' ? 'Edit goals' : 'Editar metas'}">
            <div class="perfil-meta-head">
              <div class="perfil-meta-left">
                <span class="perfil-meta-icon" style="color:var(${m.colorVar});">${iconHtml}</span>
                <span class="perfil-meta-name">${label}</span>
              </div>
              <div class="perfil-meta-nums">
                ${checkHtml}
                <span>${cur}</span>
                <span class="perfil-meta-target">/ ${target}</span>
              </div>
            </div>
            <div class="perfil-meta-bar-track">
              <div class="perfil-meta-bar-fill" style="width:${pct}%; background:var(${m.colorVar});"></div>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}
window.renderizarMetasPerfil = renderizarMetasPerfil;

let _metasDraftAnual = {};

function abrirModalEditarMetas() {
  const l = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang) || 'es';
  const anio = new Date().getFullYear();
  _metasDraftAnual = obtenerMetasAnioActual_(anio);

  let modal = document.getElementById('modal-editar-metas');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'modal-editar-metas';
    modal.className = 'modal-overlay';
    modal.style.display = 'none';
    modal.onclick = (e) => { if (e.target === modal) cerrarModalEditarMetas(); };
    document.body.appendChild(modal);
  }

  const closeIcon = (typeof getHeroIcon === 'function') ? getHeroIcon('x-mark', '', 20) : '✕';
  const minusIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;"><path d="M5 12h14"/></svg>`;
  const plusIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;"><path d="M12 5v14M5 12h14"/></svg>`;
  const ordenadas = obtenerMetasOrdenadas_();

  modal.innerHTML = `
    <div class="modal-box" style="max-width:400px;">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;">
        <h3 style="margin:0;color:var(--text);font-size:1.05rem;">${l === 'en' ? `Goals ${anio}` : `Metas ${anio}`}</h3>
        <button type="button" class="btn-reading-time-close" onclick="cerrarModalEditarMetas()" aria-label="${l === 'en' ? 'Close' : 'Cerrar'}">
          ${closeIcon}
        </button>
      </div>
      <div class="metas-edit-list">
        ${ordenadas.map(m => {
          const iconHtml = (typeof getHeroIcon === 'function') ? getHeroIcon(m.icon, '', 17) : '';
          const lbl = l === 'en' ? m.labelEn : m.labelEs;
          const val = _metasDraftAnual[m.key] || 0;
          return `
            <div class="metas-edit-row">
              <div class="metas-edit-left">
                <span class="perfil-meta-icon" style="color:var(${m.colorVar});">${iconHtml}</span>
                <span class="metas-edit-label">${lbl}</span>
              </div>
              <div class="metas-edit-stepper">
                <button type="button" class="metas-stepper-btn" onclick="ajustarMetaModal_('${m.key}', -1)" aria-label="-">${minusIcon}</button>
                <input type="number" min="0" max="9999" id="meta-input-${m.key}" class="metas-stepper-input" value="${val}" oninput="actualizarMetaModalInput_('${m.key}', this.value)">
                <button type="button" class="metas-stepper-btn" onclick="ajustarMetaModal_('${m.key}', 1)" aria-label="+">${plusIcon}</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
      <div class="modal-actions" style="margin-top:16px;">
        <button type="button" class="btn-modal-cancel" onclick="cerrarModalEditarMetas()">${l === 'en' ? 'Cancel' : 'Cancelar'}</button>
        <button type="button" class="btn-modal-save" onclick="guardarModalEditarMetas_()">${l === 'en' ? 'Save' : 'Guardar'}</button>
      </div>
    </div>
  `;

  modal.style.display = 'flex';
}
window.abrirModalEditarMetas = abrirModalEditarMetas;

function ajustarMetaModal_(key, delta) {
  const cur = parseInt(_metasDraftAnual[key], 10) || 0;
  const next = Math.max(0, Math.min(9999, cur + delta));
  _metasDraftAnual[key] = next;
  const inp = document.getElementById(`meta-input-${key}`);
  if (inp) inp.value = String(next);
}
window.ajustarMetaModal_ = ajustarMetaModal_;

function actualizarMetaModalInput_(key, val) {
  const n = parseInt(val, 10);
  _metasDraftAnual[key] = (Number.isFinite(n) && n > 0) ? Math.min(9999, n) : 0;
}
window.actualizarMetaModalInput_ = actualizarMetaModalInput_;

function cerrarModalEditarMetas() {
  const modal = document.getElementById('modal-editar-metas');
  if (modal) modal.style.display = 'none';
}
window.cerrarModalEditarMetas = cerrarModalEditarMetas;

function guardarModalEditarMetas_() {
  const anio = String(new Date().getFullYear());
  if (typeof userPrefs === 'undefined' || !userPrefs) userPrefs = {};
  if (!userPrefs.metasAnuales || typeof userPrefs.metasAnuales !== 'object') {
    userPrefs.metasAnuales = {};
  }
  const clean = {};
  METAS_ANUALES_CONFIG_.forEach(m => {
    const inp = document.getElementById(`meta-input-${m.key}`);
    const v = parseInt(inp ? inp.value : _metasDraftAnual[m.key], 10);
    if (Number.isFinite(v) && v > 0) clean[m.key] = Math.min(9999, v);
  });
  userPrefs.metasAnuales[anio] = clean;

  if (typeof guardarPreferenciasLocales === 'function') {
    guardarPreferenciasLocales(true);
  }
  renderizarMetasPerfil();
  cerrarModalEditarMetas();
}
window.guardarModalEditarMetas_ = guardarModalEditarMetas_;
