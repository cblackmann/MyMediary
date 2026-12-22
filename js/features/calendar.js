/* Mediary — js/features/calendar.js */
/* ============================================================
   LÓGICA DEL CALENDARIO Y PRÓXIMOS ESTRENOS
   ============================================================ */

let calAnioActivo = new Date().getFullYear();
let calMesActivo = new Date().getMonth(); // 0 - 11
let calDiaSeleccionadoKey = null; // 'YYYY-MM-DD'
let calModoSubvista = 'grid'; // 'grid' | 'estrenos'
let calFiltroEstrenosCat = 'todas';
let calBusquedaEstrenos = '';
let calCalendarioActivo = 'todos'; // 'todos' | 'personal' | <calendarId>
let calCalendariosLista = []; // Calendarios personalizados propios
let calCalendariosCompartidos = []; // Calendarios compartidos por amigos
let calCalendariosInvitaciones = []; // Invitaciones pendientes de amigos
let calRenamingId = null; // ID de calendario en edición inline ('personal' o cal.id)
let calConfirmDeleteId = null; // Confirmación inline 2-pasos para eliminar calendario

function obtenerNombreCalendarioPersonal() {
  const isEn = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en');
  const custom = (typeof userPrefs !== 'undefined' && userPrefs && typeof userPrefs.nombreCalendarioPersonal === 'string')
    ? userPrefs.nombreCalendarioPersonal.trim()
    : '';
  if (custom) return custom;
  try {
    const saved = localStorage.getItem('mediary_cal_personal_name');
    if (saved && saved.trim()) return saved.trim();
  } catch (_) {}
  return isEn ? 'My Calendar' : 'Mi Calendario';
}
window.obtenerNombreCalendarioPersonal = obtenerNombreCalendarioPersonal;

function guardarNombreCalendarioPersonalLocalYNube(nuevoNombre) {
  const limpio = String(nuevoNombre || '').trim();
  if (typeof userPrefs !== 'undefined' && userPrefs) {
    userPrefs.nombreCalendarioPersonal = limpio;
  }
  try {
    if (limpio) localStorage.setItem('mediary_cal_personal_name', limpio);
    else localStorage.removeItem('mediary_cal_personal_name');
  } catch (_) {}
  const email = (typeof estado !== 'undefined' && estado && estado.userEmail) ? String(estado.userEmail).toLowerCase() : '';
  if (email && typeof SERVER_API !== 'undefined' && typeof SERVER_API.guardarNombreCalendarioPersonal === 'function') {
    SERVER_API.guardarNombreCalendarioPersonal(email, limpio).catch(() => {});
  }
}

function escapeHtmlCal(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizarFechaAKeyYYYYMMDD(val) {
  if (!val) return null;
  if (val instanceof Date && !isNaN(val.getTime())) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const s = String(val).trim();
  const mDmy = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (mDmy) {
    const d = mDmy[1].padStart(2, '0');
    const m = mDmy[2].padStart(2, '0');
    const y = mDmy[3];
    return `${y}-${m}-${d}`;
  }
  const mYmd = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (mYmd) {
    const y = mYmd[1];
    const m = mYmd[2].padStart(2, '0');
    const d = mYmd[3].padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const parsed = new Date(s);
  if (!isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return null;
}

function obtenerFechaHoyKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function esSerieCompletaRegistro(r) {
  if (!r) return false;
  const c = String(r.categoria || '').trim().toLowerCase();
  const s = String(r.subcategoria || '').trim().toLowerCase();
  return c === 'series' && (s === 'series completas' || s.includes('completa') || s.includes('complete'));
}
window.esSerieCompletaRegistro = esSerieCompletaRegistro;

function obtenerFechaKeyDeRegistro(r) {
  if (!r || esSerieCompletaRegistro(r)) return null;
  let fStr = (r.fechaFin && r.fechaFin !== 'Sin fecha' && typeof esEnProgresoTexto === 'function' && !esEnProgresoTexto(r.fechaFin))
    ? r.fechaFin
    : '';
  if (!fStr && r.fechaInicio && r.fechaInicio !== 'Sin fecha') {
    fStr = r.fechaInicio;
  }
  if (!fStr && r.fecha && r.fecha !== 'Sin fecha') {
    fStr = r.fecha;
  }
  if (fStr) {
    const key = normalizarFechaAKeyYYYYMMDD(fStr);
    if (key) return key;
  }
  return null;
}

function agruparRegistrosPorDia() {
  const mapa = {};
  const regs = Array.isArray(estado.registros) ? estado.registros : [];
  for (const r of regs) {
    if (esSerieCompletaRegistro(r)) continue;
    const key = obtenerFechaKeyDeRegistro(r);
    if (!key) continue;
    if (!mapa[key]) mapa[key] = [];
    mapa[key].push(r);
  }
  return mapa;
}

function cargarCalendariosEstrenos() {
  try {
    const email = (estado && estado.userEmail) ? String(estado.userEmail).toLowerCase() : '';
    let raw = email ? localStorage.getItem('mediary_calendarios_estrenos_' + email) : null;
    if (!raw) raw = localStorage.getItem('mediary_calendarios_estrenos');
    if (raw) {
      const parsed = JSON.parse(raw);
      calCalendariosLista = Array.isArray(parsed) ? parsed : [];
    } else {
      calCalendariosLista = [];
    }
  } catch (err) {
    console.error('Error al cargar calendarios de estrenos:', err);
    calCalendariosLista = [];
  }
}
window.cargarCalendariosEstrenos = cargarCalendariosEstrenos;

function guardarCalendariosEstrenosStorage(syncServer = true) {
  try {
    const email = (estado && estado.userEmail) ? String(estado.userEmail).toLowerCase() : '';
    const json = JSON.stringify(calCalendariosLista || []);
    localStorage.setItem('mediary_calendarios_estrenos', json);
    if (email) {
      localStorage.setItem('mediary_calendarios_estrenos_' + email, json);
    }
    if (syncServer && email && typeof SERVER_API !== 'undefined' && typeof SERVER_API.guardarCalendariosEstrenosUsuario === 'function') {
      SERVER_API.guardarCalendariosEstrenosUsuario(email, calCalendariosLista).catch(e => {
        console.warn('No se pudo sincronizar calendarios de estrenos con el servidor:', e);
      });
    }
  } catch (err) {
    console.error('Error al guardar calendarios de estrenos:', err);
  }
  actualizarContadorEstrenosUI();
}
window.guardarCalendariosEstrenosStorage = guardarCalendariosEstrenosStorage;

async function sincronizarCalendariosEstrenosServidor() {
  const email = (estado && estado.userEmail) ? String(estado.userEmail).toLowerCase() : '';
  if (!email || typeof SERVER_API === 'undefined' || typeof SERVER_API.obtenerCalendariosEstrenosPropiosYCompartidos !== 'function') {
    return;
  }
  try {
    const res = await SERVER_API.obtenerCalendariosEstrenosPropiosYCompartidos(email);
    if (res && res.exito) {
      if (Array.isArray(res.propios) && (res.propios.length > 0 || !calCalendariosLista.length)) {
        calCalendariosLista = res.propios;
        guardarCalendariosEstrenosStorage(false);
      }
      if (res.nombreCalendarioPersonal && typeof userPrefs !== 'undefined' && userPrefs) {
        userPrefs.nombreCalendarioPersonal = res.nombreCalendarioPersonal;
        try { localStorage.setItem('mediary_cal_personal_name', res.nombreCalendarioPersonal); } catch (_) {}
      }
      calCalendariosCompartidos = Array.isArray(res.compartidos) ? res.compartidos : [];
      calCalendariosInvitaciones = Array.isArray(res.invitaciones) ? res.invitaciones : [];
      if (typeof verificarInvitacionesCalendarioNotif === 'function') {
        verificarInvitacionesCalendarioNotif(calCalendariosInvitaciones);
      }
      if (typeof renderizarBannerInvitacionesCalendario === 'function') {
        renderizarBannerInvitacionesCalendario();
      }
      actualizarContadorEstrenosUI();
      if (estado.categoria === 'calendario') {
        renderizarVistaCalendarioCompleta();
      }
    }
  } catch (err) {
    console.warn('Error sincronizando calendarios compartidos:', err);
  }
}
window.sincronizarCalendariosEstrenosServidor = sincronizarCalendariosEstrenosServidor;

function obtenerTodosLosEstrenosVisibles() {
  const personalLabel = obtenerNombreCalendarioPersonal();
  const result = [];

  const personales = Array.isArray(estado.proximosEstrenos) ? estado.proximosEstrenos : [];
  for (const e of personales) {
    result.push({
      ...e,
      calendarioId: e.calendarioId || 'personal',
      calendarioNombre: personalLabel,
      esCompartido: false
    });
  }

  for (const cal of (calCalendariosLista || [])) {
    const items = Array.isArray(cal.items) ? cal.items : [];
    for (const it of items) {
      result.push({
        ...it,
        calendarioId: cal.id,
        calendarioNombre: cal.nombre,
        esCompartido: false
      });
    }
  }

  for (const cal of (calCalendariosCompartidos || [])) {
    const items = Array.isArray(cal.items) ? cal.items : [];
    for (const it of items) {
      result.push({
        ...it,
        calendarioId: cal.id,
        calendarioNombre: cal.nombre,
        ownerEmail: cal.propietarioEmail,
        ownerNombre: cal.propietarioNombre || cal.propietarioEmail,
        esCompartido: true
      });
    }
  }

  return result;
}
window.obtenerTodosLosEstrenosVisibles = obtenerTodosLosEstrenosVisibles;

function agruparEstrenosPorDia() {
  const mapa = {};
  const estrenos = obtenerTodosLosEstrenosVisibles();
  for (const e of estrenos) {
    const key = normalizarFechaAKeyYYYYMMDD(e.fechaEstreno);
    if (!key) continue;
    if (!mapa[key]) mapa[key] = [];
    mapa[key].push(e);
  }
  return mapa;
}

function renderizarEstrellasEstreno(estrenosDia) {
  if (!Array.isArray(estrenosDia) || estrenosDia.length === 0) return '';
  const vistos = new Set();
  const stars = [];
  for (const e of estrenosDia) {
    const metaCol = (typeof obtenerMetaColorCategoria === 'function') ? obtenerMetaColorCategoria(e.categoria, '') : null;
    const color = metaCol ? metaCol.colorVar : 'var(--accent)';
    const nom = metaCol ? metaCol.nombre : (e.categoria || 'Estreno');
    if (vistos.has(color)) continue;
    vistos.add(color);
    stars.push(`<span class="cal-estreno-star" style="color:${color};" title="${escapeHtmlCal(e.titulo)} (${escapeHtmlCal(nom)})">✦</span>`);
    if (stars.length >= 3) break;
  }
  return `<span class="cal-estreno-stars-wrap">${stars.join('')}</span>`;
}

function cargarProximosEstrenos() {
  try {
    let raw = null;
    if (estado.userEmail) {
      raw = localStorage.getItem('mediary_proximos_estrenos_' + estado.userEmail.toLowerCase());
    }
    if (!raw) {
      raw = localStorage.getItem('mediary_proximos_estrenos');
    }
    if (raw) {
      estado.proximosEstrenos = JSON.parse(raw);
      if (!Array.isArray(estado.proximosEstrenos)) estado.proximosEstrenos = [];
    } else {
      estado.proximosEstrenos = [];
    }
  } catch (err) {
    console.error('Error al cargar próximos estrenos:', err);
    estado.proximosEstrenos = [];
  }
  cargarCalendariosEstrenos();
  actualizarContadorEstrenosUI();
}
window.cargarProximosEstrenos = cargarProximosEstrenos;

function guardarProximosEstrenosStorage() {
  try {
    const json = JSON.stringify(estado.proximosEstrenos || []);
    localStorage.setItem('mediary_proximos_estrenos', json);
    if (estado.userEmail) {
      localStorage.setItem('mediary_proximos_estrenos_' + estado.userEmail.toLowerCase(), json);
    }
  } catch (err) {
    console.error('Error al guardar próximos estrenos en storage:', err);
  }
  actualizarContadorEstrenosUI();
}
window.guardarProximosEstrenosStorage = guardarProximosEstrenosStorage;

function actualizarContadorEstrenosUI() {
  const total = obtenerTodosLosEstrenosVisibles().length;
  const b1 = document.getElementById('cal-badge-estrenos-count');
  if (b1) b1.textContent = total;
  const b2 = document.getElementById('cal-count-estrenos-badge');
  if (b2) b2.textContent = total;
}
window.actualizarContadorEstrenosUI = actualizarContadorEstrenosUI;

function abrirVistaCalendario(pushNav = true) {
  try {
    if (pushNav && estado.categoria === 'calendario') {
      volverDesdeCalendario();
      return;
    }
    if (pushNav) registrarNavegacionApp('calendario');
    guardarEstadoNavegacionActual('calendario', '');
    resetearBuscadoresYFormularios();
    if (estado.categoria === 'listas') {
      estado.vistaPreviaCalendario = 'listas';
    } else if (estado.categoria !== 'calendario') {
      estado.vistaPreviaCalendario = 'inicio';
    }
    estado.categoria = 'calendario';
    estado.subcategoria = '';
    actualizarNavWebActiva();
    if (typeof actualizarVisibilidadMenuInferior === 'function') actualizarVisibilidadMenuInferior(false);

    const vIni = document.getElementById('vista-inicio'); if (vIni) vIni.style.display = 'none';
    const vCat = document.getElementById('vista-categoria'); if (vCat) vCat.style.display = 'none';
    const vDis = document.getElementById('vista-discover'); if (vDis) vDis.style.display = 'none';
    const vAm = document.getElementById('vista-amigos'); if (vAm) vAm.style.display = 'none';
    const vPerf = document.getElementById('vista-perfil'); if (vPerf) vPerf.style.display = 'none';
    const vList = document.getElementById('vista-listas-extendida'); if (vList) vList.style.display = 'none';
    const vWl = document.getElementById('vista-watchlists'); if (vWl) vWl.style.display = 'none';
    const vAmPerf = document.getElementById('vista-perfil-amigo'); if (vAmPerf) vAmPerf.style.display = 'none';
    const vAmRegs = document.getElementById('vista-registros-amigo'); if (vAmRegs) vAmRegs.style.display = 'none';
    const vProd = document.getElementById('vista-detalle-producto'); if (vProd) vProd.style.display = 'none';

    const vCal = document.getElementById('vista-calendario');
    if (vCal) {
      vCal.style.display = 'block';
      if (typeof animarEntradaSubtab === 'function') animarEntradaSubtab(vCal);
    }

    if (!calDiaSeleccionadoKey) {
      calDiaSeleccionadoKey = obtenerFechaHoyKey();
    }
    const hoy = new Date();
    if (calAnioActivo === undefined || calAnioActivo === null) calAnioActivo = hoy.getFullYear();
    if (calMesActivo === undefined || calMesActivo === null) calMesActivo = hoy.getMonth();

    poblarSelectoresMesYAnio();
    renderizarVistaCalendarioCompleta();
    sincronizarCalendariosEstrenosServidor();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (err) {
    console.error('Error al abrir vista calendario:', err);
  }
}
window.abrirVistaCalendario = abrirVistaCalendario;

function volverDesdeCalendario() {
  if (window.history && window.history.length > 1 && typeof appNavHistory !== 'undefined' && appNavHistory.length > 1) {
    history.back();
    return;
  }
  const vCal = document.getElementById('vista-calendario');
  const destino = (estado.vistaPreviaCalendario === 'listas') ? 'listas' : 'inicio';
  const elDestino = destino === 'listas' ? document.getElementById('vista-listas-extendida') : document.getElementById('vista-inicio');

  if (typeof animarSalidaVistaAtras === 'function') {
    animarSalidaVistaAtras(vCal, () => {
      if (typeof actualizarVisibilidadMenuInferior === 'function') {
        actualizarVisibilidadMenuInferior(true);
      }
      if (destino === 'listas') {
        if (typeof abrirVistaDashboardListas === 'function') abrirVistaDashboardListas(false);
      } else {
        if (typeof irInicio === 'function') irInicio(false);
      }
      const targetBtn = destino === 'listas' ? 'm-btn-listas-ext' : 'm-btn-inicio';
      if (typeof actualizarBarraNavegacionMovil === 'function') {
        actualizarBarraNavegacionMovil(targetBtn);
      }
    }, elDestino);
  } else {
    if (typeof actualizarVisibilidadMenuInferior === 'function') {
      actualizarVisibilidadMenuInferior(true);
    }
    if (destino === 'listas') {
      if (typeof abrirVistaDashboardListas === 'function') abrirVistaDashboardListas(false);
    } else {
      if (typeof irInicio === 'function') irInicio(false);
    }
    const targetBtn = destino === 'listas' ? 'm-btn-listas-ext' : 'm-btn-inicio';
    if (typeof actualizarBarraNavegacionMovil === 'function') {
      actualizarBarraNavegacionMovil(targetBtn);
    }
  }
}
window.volverDesdeCalendario = volverDesdeCalendario;

function cambiarModoSubvistaCalendario(modo, dirHint) {
  const prevModo = calModoSubvista || 'grid';
  calModoSubvista = modo || 'grid';
  const btnGrid = document.getElementById('btn-tab-cal-grid');
  const btnEstrenos = document.getElementById('btn-tab-cal-estrenos');
  const subGrid = document.getElementById('cal-subvista-grid');
  const subEstrenos = document.getElementById('cal-subvista-estrenos');

  if (btnGrid) btnGrid.classList.toggle('active', calModoSubvista === 'grid');
  if (btnEstrenos) btnEstrenos.classList.toggle('active', calModoSubvista === 'estrenos');
  if (subGrid) subGrid.style.display = calModoSubvista === 'grid' ? 'block' : 'none';
  if (subEstrenos) subEstrenos.style.display = calModoSubvista === 'estrenos' ? 'block' : 'none';

  renderizarVistaCalendarioCompleta();

  const dir = dirHint || (calModoSubvista === 'estrenos' && prevModo === 'grid' ? 'next' : (calModoSubvista === 'grid' && prevModo === 'estrenos' ? 'prev' : ''));
  const activeEl = calModoSubvista === 'estrenos' ? subEstrenos : subGrid;
  if (dir && activeEl && typeof animarEntradaSubtab === 'function') {
    animarEntradaSubtab(activeEl, dir);
  }
}
window.cambiarModoSubvistaCalendario = cambiarModoSubvistaCalendario;

(function initSwipeVistaCalendario() {
  const vCalSwipe = document.getElementById('vista-calendario');
  if (!vCalSwipe || vCalSwipe.dataset.swipeCalInit) return;
  vCalSwipe.dataset.swipeCalInit = '1';
  let touchStartX = 0, touchStartY = 0, touchLastX = 0, touchLastY = 0, touchStartTime = 0, touchIgnored = false;
  let lastCalWheel = 0;

  const procesarFinSwipeCal = (endX, endY) => {
    if (touchIgnored) return;
    touchIgnored = true;
    if (Date.now() - touchStartTime > 750) return;
    const modalAbierto = document.querySelector('.modal-overlay[style*="display: flex"], .modal-overlay[style*="display:flex"]');
    if (modalAbierto) return;
    const dx = endX - touchStartX;
    const dy = endY - touchStartY;
    if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy) * 1.15) {
      if (dx < 0 && calModoSubvista === 'grid') {
        cambiarModoSubvistaCalendario('estrenos', 'next');
      } else if (dx > 0 && calModoSubvista === 'estrenos') {
        cambiarModoSubvistaCalendario('grid', 'prev');
      }
    }
  };

  vCalSwipe.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) { touchIgnored = true; return; }
    const tgt = e.target;
    if (tgt && tgt.closest && tgt.closest('input, textarea, select, .cal-dd-menu, .modal-overlay, .cal-estrenos-filters, .cal-calendars-bar, .calendario-view-toggle')) {
      touchIgnored = true;
      return;
    }
    touchIgnored = false;
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
    touchLastX = touchStartX;
    touchLastY = touchStartY;
    touchStartTime = Date.now();
  }, { passive: true });

  vCalSwipe.addEventListener('touchmove', (e) => {
    if (touchIgnored || !e.touches || !e.touches.length) return;
    touchLastX = e.touches[0].clientX;
    touchLastY = e.touches[0].clientY;
  }, { passive: true });

  vCalSwipe.addEventListener('touchend', (e) => {
    const t = e.changedTouches && e.changedTouches[0];
    procesarFinSwipeCal(t ? t.clientX : touchLastX, t ? t.clientY : touchLastY);
  }, { passive: true });

  vCalSwipe.addEventListener('touchcancel', () => {
    procesarFinSwipeCal(touchLastX, touchLastY);
  }, { passive: true });

  vCalSwipe.addEventListener('wheel', (e) => {
    const tgt = e.target;
    if (tgt && tgt.closest && tgt.closest('input, textarea, select, .cal-estrenos-filters, .calendario-view-toggle, .cal-dd-menu, .modal-overlay')) return;
    if (Math.abs(e.deltaX) > 40 && Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.3) {
      if (Date.now() - lastCalWheel < 380) return;
      if (e.deltaX > 0 && calModoSubvista === 'grid') {
        lastCalWheel = Date.now();
        cambiarModoSubvistaCalendario('estrenos', 'next');
      } else if (e.deltaX < 0 && calModoSubvista === 'estrenos') {
        lastCalWheel = Date.now();
        cambiarModoSubvistaCalendario('grid', 'prev');
      }
    }
  }, { passive: true });
})();

const CAL_MESES_FALLBACK_ES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const CAL_MESES_FALLBACK_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function obtenerNombreMesCalendario(idx) {
  const l = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang) || 'es';
  const i18nArr = (typeof I18N !== 'undefined' && I18N[l]?.meses) || (typeof window.I18N !== 'undefined' && window.I18N[l]?.meses) || (typeof MEDIARY_I18N_ES !== 'undefined' && MEDIARY_I18N_ES.meses);
  if (Array.isArray(i18nArr) && i18nArr[idx]) return i18nArr[idx];
  const fallback = l === 'en' ? CAL_MESES_FALLBACK_EN : CAL_MESES_FALLBACK_ES;
  return fallback[idx] || `Mes ${idx + 1}`;
}
window.obtenerNombreMesCalendario = obtenerNombreMesCalendario;

function toggleDropdownMesCalendario(eventOrForce) {
  if (eventOrForce && typeof eventOrForce.stopPropagation === 'function') {
    eventOrForce.stopPropagation();
  }
  const menu = document.getElementById('cal-menu-mes');
  const trigger = document.getElementById('cal-trigger-mes');
  const menuAnio = document.getElementById('cal-menu-anio');
  const triggerAnio = document.getElementById('cal-trigger-anio');
  if (menuAnio) menuAnio.classList.remove('open');
  if (triggerAnio) {
    triggerAnio.classList.remove('active');
    triggerAnio.setAttribute('aria-expanded', 'false');
  }
  if (!menu || !trigger) return;
  const isOpen = (typeof eventOrForce === 'boolean') ? eventOrForce : !menu.classList.contains('open');
  menu.classList.toggle('open', isOpen);
  trigger.classList.toggle('active', isOpen);
  trigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
}
window.toggleDropdownMesCalendario = toggleDropdownMesCalendario;

function toggleDropdownAnioCalendario(eventOrForce) {
  if (eventOrForce && typeof eventOrForce.stopPropagation === 'function') {
    eventOrForce.stopPropagation();
  }
  const menu = document.getElementById('cal-menu-anio');
  const trigger = document.getElementById('cal-trigger-anio');
  const menuMes = document.getElementById('cal-menu-mes');
  const triggerMes = document.getElementById('cal-trigger-mes');
  if (menuMes) menuMes.classList.remove('open');
  if (triggerMes) {
    triggerMes.classList.remove('active');
    triggerMes.setAttribute('aria-expanded', 'false');
  }
  if (!menu || !trigger) return;
  const isOpen = (typeof eventOrForce === 'boolean') ? eventOrForce : !menu.classList.contains('open');
  menu.classList.toggle('open', isOpen);
  trigger.classList.toggle('active', isOpen);
  trigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
}
window.toggleDropdownAnioCalendario = toggleDropdownAnioCalendario;

function cerrarDropdownsCalendario() {
  const menuMes = document.getElementById('cal-menu-mes');
  const triggerMes = document.getElementById('cal-trigger-mes');
  const menuAnio = document.getElementById('cal-menu-anio');
  const triggerAnio = document.getElementById('cal-trigger-anio');
  if (menuMes) menuMes.classList.remove('open');
  if (triggerMes) {
    triggerMes.classList.remove('active');
    triggerMes.setAttribute('aria-expanded', 'false');
  }
  if (menuAnio) menuAnio.classList.remove('open');
  if (triggerAnio) {
    triggerAnio.classList.remove('active');
    triggerAnio.setAttribute('aria-expanded', 'false');
  }
}
window.cerrarDropdownsCalendario = cerrarDropdownsCalendario;

document.addEventListener('click', (e) => {
  const path = (e.composedPath && e.composedPath()) || [];
  const isInside = path.some(el => el && el.id && (el.id === 'cal-dd-mes' || el.id === 'cal-dd-anio'));
  const closestTarget = (e.target && typeof e.target.closest === 'function')
    ? (e.target.closest('#cal-dd-mes') || e.target.closest('#cal-dd-anio'))
    : null;
  if (!isInside && !closestTarget) {
    cerrarDropdownsCalendario();
  }
});

function seleccionarMesCalendario(val, e) {
  if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
  calMesActivo = parseInt(val, 10);
  cerrarDropdownsCalendario();
  poblarSelectoresMesYAnio();
  renderizarGridMesCalendario();
  renderizarDetalleDiaSeleccionado();
}
window.seleccionarMesCalendario = seleccionarMesCalendario;

function seleccionarAnioCalendario(val, e) {
  if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
  calAnioActivo = parseInt(val, 10);
  cerrarDropdownsCalendario();
  poblarSelectoresMesYAnio();
  renderizarGridMesCalendario();
  renderizarDetalleDiaSeleccionado();
}
window.seleccionarAnioCalendario = seleccionarAnioCalendario;

function poblarSelectoresMesYAnio() {
  const nombreMes = obtenerNombreMesCalendario(calMesActivo);

  const lblMes = document.getElementById('cal-lbl-mes');
  if (lblMes) lblMes.textContent = nombreMes;

  const lblAnio = document.getElementById('cal-lbl-anio');
  if (lblAnio) lblAnio.textContent = String(calAnioActivo);

  const menuMes = document.getElementById('cal-menu-mes');
  if (menuMes) {
    const mesesItems = [];
    for (let i = 0; i < 12; i++) {
      const nom = obtenerNombreMesCalendario(i);
      const isSel = Number(calMesActivo) === i;
      mesesItems.push(`
        <button type="button" class="cal-dd-item ${isSel ? 'selected' : ''}" onclick="event.stopPropagation(); seleccionarMesCalendario(${i}, event)" role="option" aria-selected="${isSel ? 'true' : 'false'}">
          <span>${nom}</span>
          ${isSel ? '<span style="font-size:0.75rem;color:var(--accent);">✓</span>' : ''}
        </button>
      `);
    }
    menuMes.innerHTML = mesesItems.join('');
  }

  const anioActual = new Date().getFullYear();
  const aniosSet = new Set([anioActual - 2, anioActual - 1, anioActual, anioActual + 1, anioActual + 2, anioActual + 3]);
  if (calAnioActivo) aniosSet.add(Number(calAnioActivo));

  if (typeof estado !== 'undefined' && estado) {
    if (Array.isArray(estado.registros)) {
      estado.registros.forEach(r => {
        const k = obtenerFechaKeyDeRegistro(r);
        if (k) {
          const y = parseInt(k.slice(0, 4), 10);
          if (y >= 1990 && y <= anioActual + 10) aniosSet.add(y);
        }
      });
    }
    if (Array.isArray(estado.proximosEstrenos)) {
      estado.proximosEstrenos.forEach(e => {
        const k = normalizarFechaAKeyYYYYMMDD(e.fechaEstreno);
        if (k) {
          const y = parseInt(k.slice(0, 4), 10);
          if (y >= 1990 && y <= anioActual + 10) aniosSet.add(y);
        }
      });
    }
  }

  const aniosArr = Array.from(aniosSet).sort((a, b) => b - a);
  const menuAnio = document.getElementById('cal-menu-anio');
  if (menuAnio) {
    menuAnio.innerHTML = aniosArr.map(y => {
      const isSel = Number(calAnioActivo) === y;
      return `
        <button type="button" class="cal-dd-item ${isSel ? 'selected' : ''}" onclick="event.stopPropagation(); seleccionarAnioCalendario(${y}, event)" role="option" aria-selected="${isSel ? 'true' : 'false'}">
          <span>${y}</span>
          ${isSel ? '<span style="font-size:0.75rem;color:var(--accent);">✓</span>' : ''}
        </button>
      `;
    }).join('');
  }

  // Soporte de compatibilidad con selects ocultos
  const selMes = document.getElementById('cal-select-mes');
  const selAnio = document.getElementById('cal-select-anio');
  if (selMes) selMes.value = String(calMesActivo);
  if (selAnio) {
    selAnio.innerHTML = aniosArr.map(y => `<option value="${y}" ${Number(calAnioActivo) === y ? 'selected' : ''}>${y}</option>`).join('');
    selAnio.value = String(calAnioActivo);
  }
}
window.poblarSelectoresMesYAnio = poblarSelectoresMesYAnio;

function onSelectMesCalendario(val) {
  seleccionarMesCalendario(val);
}
window.onSelectMesCalendario = onSelectMesCalendario;

function onSelectAnioCalendario(val) {
  seleccionarAnioCalendario(val);
}
window.onSelectAnioCalendario = onSelectAnioCalendario;

function cambiarMesCalendario(delta) {
  calMesActivo += delta;
  if (calMesActivo < 0) {
    calMesActivo = 11;
    calAnioActivo -= 1;
  } else if (calMesActivo > 11) {
    calMesActivo = 0;
    calAnioActivo += 1;
  }
  poblarSelectoresMesYAnio();
  renderizarGridMesCalendario();
}
window.cambiarMesCalendario = cambiarMesCalendario;

function irAHoyCalendario() {
  const hoy = new Date();
  calAnioActivo = hoy.getFullYear();
  calMesActivo = hoy.getMonth();
  calDiaSeleccionadoKey = obtenerFechaHoyKey();
  poblarSelectoresMesYAnio();
  renderizarGridMesCalendario();
  renderizarDetalleDiaSeleccionado();
}
window.irAHoyCalendario = irAHoyCalendario;

function renderizarVistaCalendarioCompleta() {
  actualizarContadorEstrenosUI();
  if (calModoSubvista === 'estrenos') {
    renderizarListaEstrenos();
  } else {
    renderizarGridMesCalendario();
    renderizarDetalleDiaSeleccionado();
  }
}
window.renderizarVistaCalendarioCompleta = renderizarVistaCalendarioCompleta;

function renderizarGridMesCalendario() {
  const gridEl = document.getElementById('cal-days-grid-cells');
  if (!gridEl) return;

  const y = Number(calAnioActivo);
  const m = Number(calMesActivo);
  const hoyKey = obtenerFechaHoyKey();

  const diasEnMes = new Date(y, m + 1, 0).getDate();
  const primerDiaSemana = (new Date(y, m, 1).getDay() + 6) % 7; // Lun=0 ... Dom=6

  const mapaRegs = agruparRegistrosPorDia();
  const mapaEsts = agruparEstrenosPorDia();

  let html = '';

  // Días previos de relleno (mes anterior)
  const diasMesAnterior = new Date(y, m, 0).getDate();
  const mesPrevIndex = m === 0 ? 11 : m - 1;
  const anioPrev = m === 0 ? y - 1 : y;

  for (let i = primerDiaSemana - 1; i >= 0; i--) {
    const diaNum = diasMesAnterior - i;
    const diaKey = `${anioPrev}-${String(mesPrevIndex + 1).padStart(2, '0')}-${String(diaNum).padStart(2, '0')}`;
    const itemsDia = mapaRegs[diaKey] || [];
    const estrenosDia = mapaEsts[diaKey] || [];
    const esHoy = diaKey === hoyKey;
    const esSel = diaKey === calDiaSeleccionadoKey;
    const tieneEstrenos = estrenosDia.length > 0;

    const dotsHtml = itemsDia.slice(0, 4).map(it => {
      const metaCol = (typeof obtenerMetaColorCategoria === 'function') ? obtenerMetaColorCategoria(it.categoria, it.subcategoria) : null;
      const color = metaCol ? metaCol.colorVar : 'var(--accent)';
      const nom = metaCol ? metaCol.nombre : it.categoria;
      return `<span class="cal-dot" style="background:${color};" title="${escapeHtmlCal(it.titulo)} (${nom})"></span>`;
    }).join('') + (itemsDia.length > 4 ? `<span class="cal-dot-more">+${itemsDia.length - 4}</span>` : '');

    html += `
      <div class="cal-day-cell cal-dia-otro-mes ${esHoy ? 'cal-dia-hoy' : ''} ${esSel ? 'cal-dia-seleccionado' : ''}" onclick="seleccionarDiaCalendario('${diaKey}')">
        <div class="cal-day-cell-top">
          <span class="cal-day-num">${diaNum}</span>
          ${tieneEstrenos ? renderizarEstrellasEstreno(estrenosDia) : ''}
        </div>
        <div class="cal-dots-container">
          ${dotsHtml}
        </div>
      </div>
    `;
  }

  // Días del mes activo
  for (let d = 1; d <= diasEnMes; d++) {
    const diaKey = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const itemsDia = mapaRegs[diaKey] || [];
    const estrenosDia = mapaEsts[diaKey] || [];
    const esHoy = diaKey === hoyKey;
    const esSel = diaKey === calDiaSeleccionadoKey;
    const tieneEstrenos = estrenosDia.length > 0;

    const dotsHtml = itemsDia.slice(0, 4).map(it => {
      const metaCol = (typeof obtenerMetaColorCategoria === 'function') ? obtenerMetaColorCategoria(it.categoria, it.subcategoria) : null;
      const color = metaCol ? metaCol.colorVar : 'var(--accent)';
      const nom = metaCol ? metaCol.nombre : it.categoria;
      return `<span class="cal-dot" style="background:${color};" title="${escapeHtmlCal(it.titulo)} (${nom})"></span>`;
    }).join('') + (itemsDia.length > 4 ? `<span class="cal-dot-more">+${itemsDia.length - 4}</span>` : '');

    html += `
      <div class="cal-day-cell ${esHoy ? 'cal-dia-hoy' : ''} ${esSel ? 'cal-dia-seleccionado' : ''}" onclick="seleccionarDiaCalendario('${diaKey}')">
        <div class="cal-day-cell-top">
          <span class="cal-day-num">${d}</span>
          ${tieneEstrenos ? renderizarEstrellasEstreno(estrenosDia) : ''}
        </div>
        <div class="cal-dots-container">
          ${dotsHtml}
        </div>
      </div>
    `;
  }

  // Días posteriores de relleno (mes siguiente) para completar múltiplos de 7
  const celdasUsadas = primerDiaSemana + diasEnMes;
  const celdasRestantes = (7 - (celdasUsadas % 7)) % 7;
  const mesPostIndex = m === 11 ? 0 : m + 1;
  const anioPost = m === 11 ? y + 1 : y;

  for (let d = 1; d <= celdasRestantes; d++) {
    const diaKey = `${anioPost}-${String(mesPostIndex + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const itemsDia = mapaRegs[diaKey] || [];
    const estrenosDia = mapaEsts[diaKey] || [];
    const esHoy = diaKey === hoyKey;
    const esSel = diaKey === calDiaSeleccionadoKey;
    const tieneEstrenos = estrenosDia.length > 0;

    const dotsHtml = itemsDia.slice(0, 4).map(it => {
      const metaCol = (typeof obtenerMetaColorCategoria === 'function') ? obtenerMetaColorCategoria(it.categoria, it.subcategoria) : null;
      const color = metaCol ? metaCol.colorVar : 'var(--accent)';
      const nom = metaCol ? metaCol.nombre : it.categoria;
      return `<span class="cal-dot" style="background:${color};" title="${escapeHtmlCal(it.titulo)} (${nom})"></span>`;
    }).join('') + (itemsDia.length > 4 ? `<span class="cal-dot-more">+${itemsDia.length - 4}</span>` : '');

    html += `
      <div class="cal-day-cell cal-dia-otro-mes ${esHoy ? 'cal-dia-hoy' : ''} ${esSel ? 'cal-dia-seleccionado' : ''}" onclick="seleccionarDiaCalendario('${diaKey}')">
        <div class="cal-day-cell-top">
          <span class="cal-day-num">${d}</span>
          ${tieneEstrenos ? renderizarEstrellasEstreno(estrenosDia) : ''}
        </div>
        <div class="cal-dots-container">
          ${dotsHtml}
        </div>
      </div>
    `;
  }

  gridEl.innerHTML = html;
}
window.renderizarGridMesCalendario = renderizarGridMesCalendario;

function seleccionarDiaCalendario(diaKey) {
  if (!diaKey || typeof diaKey !== 'string') return;
  calDiaSeleccionadoKey = diaKey;
  renderizarGridMesCalendario();
  renderizarDetalleDiaSeleccionado();
}
window.seleccionarDiaCalendario = seleccionarDiaCalendario;

function renderizarDetalleDiaSeleccionado() {
  const diaKey = calDiaSeleccionadoKey || obtenerFechaHoyKey();
  const labelEl = document.getElementById('cal-detail-date-label');
  const pillsWrap = document.getElementById('cal-detail-pills-wrap');
  const contentArea = document.getElementById('cal-detail-content-area');
  if (!contentArea) return;

  const [yStr, mStr, dStr] = diaKey.split('-');
  const y = parseInt(yStr, 10);
  const m = parseInt(mStr, 10);
  const d = parseInt(dStr, 10);
  const fechaObj = new Date(y, m - 1, d);

  const isEn = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en');
  const diasSemana = isEn
    ? ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    : ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const meses = isEn
    ? ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
    : ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  const nombreDia = diasSemana[fechaObj.getDay()] || '';
  const nombreMes = meses[m - 1] || '';
  const esHoy = diaKey === obtenerFechaHoyKey();
  const traducirCatCal = (nom) => {
    if (!isEn || !nom) return nom;
    const map = { 'Películas': 'Movies', 'Cortometrajes': 'Short Films', 'Series': 'TV Shows', 'Música': 'Music', 'Juegos': 'Games', 'Lecturas': 'Readings', 'Libros': 'Books', 'Cómics': 'Comics', 'Mangas': 'Manga', 'Documentales': 'Documentaries', 'Temporadas': 'Seasons', 'Series Completas': 'Completed Series', 'Series Documentales': 'Docuseries', 'Discos': 'Albums', 'Conciertos': 'Concerts', 'Artistas/Grupos': 'Artists/Bands', 'Videojuegos': 'Video Games', 'DLCs': 'DLCs' };
    return map[nom] || nom;
  };

  if (labelEl) {
    labelEl.textContent = isEn
      ? `${nombreDia}, ${nombreMes} ${d}, ${y}${esHoy ? ' (Today)' : ''}`
      : `${nombreDia}, ${d} de ${nombreMes} de ${y}${esHoy ? ' (Hoy)' : ''}`;
  }

  const mapaRegs = agruparRegistrosPorDia();
  const mapaEsts = agruparEstrenosPorDia();
  const regs = mapaRegs[diaKey] || [];
  const ests = mapaEsts[diaKey] || [];

  if (pillsWrap) {
    pillsWrap.innerHTML = '';
  }

  if (regs.length === 0 && ests.length === 0) {
    contentArea.innerHTML = `
      <div class="cal-empty-state">
        <p style="margin:0 0 10px 0;">${isEn ? 'No records or releases saved for this day.' : 'No hay registros ni estrenos guardados para este día.'}</p>
        <button type="button" class="btn-agregar-estreno" onclick="abrirModalAgregarEstrenoConFecha('${diaKey}')">
          <svg class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px;"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          <span>${isEn ? '+ Schedule Release for this day' : '+ Agendar Estreno para este día'}</span>
        </button>
      </div>
    `;
    return;
  }

  let html = '';

  // 1. Estrenos agendados en este día
  if (ests.length > 0) {
    html += `
      <div style="margin-bottom:14px;">
        <div style="font-size:0.82rem; font-weight:700; color:#fbbf24; margin-bottom:8px; display:flex; align-items:center; gap:6px;">
          <span>✦</span> <span>${isEn ? 'Scheduled Upcoming Releases' : 'Próximos Estrenos programados'}</span>
        </div>
        <div class="cal-cards-list">
    `;
    ests.forEach(e => {
      const metaCol = (typeof obtenerMetaColorCategoria === 'function') ? obtenerMetaColorCategoria(e.categoria, '') : null;
      const nomCat = traducirCatCal(metaCol ? metaCol.nombre : e.categoria);
      const bgCat = metaCol ? metaCol.bgVar : 'rgba(56,189,248,0.15)';
      const colCat = metaCol ? metaCol.colorVar : 'var(--accent)';
      const borCat = metaCol ? metaCol.borderVar : 'transparent';
      const countdown = calcularBadgeCountdownEstreno(e.fechaEstreno);

      html += `
        <div class="cal-work-card">
          ${e.poster ? `<img loading="lazy" decoding="async" class="cal-work-poster" src="${escapeHtmlCal(e.poster)}" alt="${escapeHtmlCal(e.titulo)}" onerror="this.style.display='none'">` : `<div class="cal-work-poster-placeholder">✦</div>`}
          <div class="cal-work-info">
            <div class="cal-work-title" title="${escapeHtmlCal(e.titulo)}">${escapeHtmlCal(e.titulo)}</div>
            <div class="cal-work-meta">
              <span class="cal-cat-badge" style="background:${bgCat}; color:${colCat}; border:1px solid ${borCat};">${nomCat}</span>
              <span class="cal-countdown-pill ${countdown.clase}">${countdown.texto}</span>
              ${e.creador ? `<span>${escapeHtmlCal(e.creador)}</span>` : ''}
            </div>
            ${e.notas ? `<div style="font-size:0.75rem; color:var(--muted); margin-top:4px; font-style:italic;">${escapeHtmlCal(e.notas)}</div>` : ''}
          </div>
          <div class="cal-work-actions">
            <button type="button" class="cal-btn-action cal-btn-action-danger" onclick="eliminarProximoEstreno('${e.id}', '${escapeHtmlCal(e.calendarioId || 'personal')}', '${escapeHtmlCal(e.ownerEmail || '')}')" title="${isEn ? 'Delete release' : 'Eliminar estreno'}">
              <svg class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px;"><path d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"/></svg>
            </button>
          </div>
        </div>
      `;
    });
    html += `
        </div>
      </div>
    `;
  }

  // 2. Registros guardados en este día
  if (regs.length > 0) {
    html += `
      <div style="margin-bottom:10px;">
        <div style="font-size:0.82rem; font-weight:700; color:var(--text); margin-bottom:8px; display:flex; align-items:center; gap:6px;">
          <svg class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px;color:var(--accent);"><path d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>
          <span>${isEn ? 'Saved records' : 'Registros guardados'}</span>
        </div>
        <div class="cal-cards-list">
    `;
    regs.forEach(r => {
      const metaCol = (typeof obtenerMetaColorCategoria === 'function') ? obtenerMetaColorCategoria(r.categoria, r.subcategoria) : null;
      const nomCat = traducirCatCal(metaCol ? metaCol.nombre : (r.subcategoria || r.categoria));
      const bgCat = metaCol ? metaCol.bgVar : 'rgba(56,189,248,0.15)';
      const colCat = metaCol ? metaCol.colorVar : 'var(--accent)';
      const borCat = metaCol ? metaCol.borderVar : 'transparent';
      const posterSrc = r.poster || '';

      const crVal = (typeof esCreadorValido === 'function' ? esCreadorValido(r.creador, r.categoria, r.subcategoria) : r.creador)
        ? String(r.creador).trim()
        : '';
      const anioVal = r.anio ? String(r.anio).trim() : '';
      const creadorYAnio = [crVal, anioVal].filter(Boolean).join(' · ');

      const ratingNum = Number(r.calificacion || 0);
      let starsHtml = '';
      if (ratingNum > 0) {
        const fullStars = Math.floor(ratingNum);
        const hasHalf = (ratingNum - fullStars) >= 0.5;
        const emptyStars = Math.max(0, 5 - fullStars - (hasHalf ? 1 : 0));
        const starIcons = '★'.repeat(Math.min(5, fullStars)) + (hasHalf ? '½' : '') + '☆'.repeat(emptyStars);
        starsHtml = `<span style="color:#fbbf24; font-weight:700; letter-spacing:1px;" title="${ratingNum}/5">${starIcons} <span style="font-size:0.74rem; color:var(--muted); letter-spacing:0;">(${ratingNum})</span></span>`;
      }

      html += `
        <div class="cal-work-card" style="cursor:pointer;" onclick="if(typeof abrirEditorRegistroCompleto==='function'){abrirEditorRegistroCompleto('${r.id}');}">
          ${posterSrc ? `<img loading="lazy" decoding="async" class="cal-work-poster" src="${escapeHtmlCal(posterSrc)}" alt="${escapeHtmlCal(r.titulo)}" onerror="this.style.display='none'">` : `<div class="cal-work-poster-placeholder">🎬</div>`}
          <div class="cal-work-info">
            <div class="cal-work-title" title="${escapeHtmlCal(r.titulo)}">${escapeHtmlCal(r.titulo)}</div>
            ${creadorYAnio ? `<div style="font-size:0.78rem; color:var(--muted); margin-top:2px;">${escapeHtmlCal(creadorYAnio)}</div>` : ''}
            <div class="cal-work-meta" style="margin-top:4px;">
              <span class="cal-cat-badge" style="background:${bgCat}; color:${colCat}; border:1px solid ${borCat};">${nomCat}</span>
              ${starsHtml}
            </div>
          </div>
        </div>
      `;
    });
    html += `
        </div>
      </div>
    `;
  }

  contentArea.innerHTML = html;
}
window.renderizarDetalleDiaSeleccionado = renderizarDetalleDiaSeleccionado;

function renderizarListaEstrenos() {
  const filterBox = document.getElementById('cal-estrenos-category-filters');
  const cardsBox = document.getElementById('cal-estrenos-cards-container');
  if (!cardsBox) return;

  const isEn = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en');
  const traducirCatCal = (nom) => {
    if (!isEn || !nom) return nom;
    const map = { 'Películas': 'Movies', 'Documentales': 'Documentaries', 'Series': 'TV Shows', 'Música': 'Music', 'Juegos': 'Games', 'Lecturas': 'Readings', 'Libros': 'Books', 'Cómics': 'Comics', 'Mangas': 'Manga' };
    return map[nom] || nom;
  };
  const cats = [
    { id: 'todas', label: isEn ? 'All' : 'Todas' },
    { id: 'Peliculas', label: isEn ? 'Movies' : 'Películas' },
    { id: 'Documentales', label: isEn ? 'Documentaries' : 'Documentales' },
    { id: 'Series', label: isEn ? 'TV Shows' : 'Series' },
    { id: 'Musica', label: isEn ? 'Music' : 'Música' },
    { id: 'Juegos', label: isEn ? 'Games' : 'Juegos' },
    { id: 'Libros', label: isEn ? 'Books' : 'Libros' },
    { id: 'Comics', label: isEn ? 'Comics' : 'Cómics' },
    { id: 'Mangas', label: isEn ? 'Manga' : 'Mangas' }
  ];

  if (filterBox) {
    filterBox.innerHTML = cats.map(c => `
      <button type="button" class="cal-estreno-filter-btn ${calFiltroEstrenosCat === c.id ? 'active' : ''}" onclick="filtrarEstrenosCategoria('${c.id}')">${c.label}</button>
    `).join('');
  }

  if (typeof renderizarBarraCalendariosEstrenos === 'function') {
    renderizarBarraCalendariosEstrenos();
  }

  let lista = obtenerTodosLosEstrenosVisibles();

  if (calCalendarioActivo && calCalendarioActivo !== 'todos') {
    lista = lista.filter(e => (e.calendarioId || 'personal') === calCalendarioActivo);
  }

  if (calFiltroEstrenosCat !== 'todas') {
    lista = lista.filter(e => {
      const cat = String(e.categoria || '').toLowerCase();
      const target = calFiltroEstrenosCat.toLowerCase();
      if (target === 'lecturas') return cat.includes('lectura') || cat.includes('libro') || cat.includes('comic') || cat.includes('manga');
      return cat.includes(target) || target.includes(cat);
    });
  }

  if (calBusquedaEstrenos) {
    const q = calBusquedaEstrenos.toLowerCase().trim();
    lista = lista.filter(e =>
      (e.titulo && e.titulo.toLowerCase().includes(q)) ||
      (e.creador && e.creador.toLowerCase().includes(q)) ||
      (e.notas && e.notas.toLowerCase().includes(q))
    );
  }

  lista.sort((a, b) => {
    const ka = normalizarFechaAKeyYYYYMMDD(a.fechaEstreno) || '9999-99-99';
    const kb = normalizarFechaAKeyYYYYMMDD(b.fechaEstreno) || '9999-99-99';
    return ka.localeCompare(kb);
  });

  if (lista.length === 0) {
    cardsBox.innerHTML = `
      <div class="cal-empty-state" style="padding:40px 16px;">
        <p style="margin:0 0 12px 0; font-size:0.92rem;">${isEn ? 'No upcoming releases match this category or search.' : 'No hay próximos estrenos en esta categoría o búsqueda.'}</p>
        <button type="button" class="btn-agregar-estreno" onclick="abrirModalAgregarEstreno()">
          <svg class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px;"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          <span>${isEn ? '+ Add Upcoming Release' : '+ Añadir Próximo Estreno'}</span>
        </button>
      </div>
    `;
    return;
  }

  cardsBox.innerHTML = `
    <div class="cal-estrenos-flat-list">
      ${lista.map(e => {
        const metaCol = (typeof obtenerMetaColorCategoria === 'function') ? obtenerMetaColorCategoria(e.categoria, '') : null;
        const nomCat = traducirCatCal(metaCol ? metaCol.nombre : e.categoria);
        const colCat = metaCol ? metaCol.colorVar : 'var(--accent)';
        const countdown = calcularBadgeCountdownEstreno(e.fechaEstreno);
        const fechaHumana = formatearFechaEstrenoHumana(e.fechaEstreno);
        const mostrarCal = (calCalendarioActivo === 'todos' || e.esCompartido) && e.calendarioNombre;
        const metaParts = [nomCat, fechaHumana, countdown.texto];
        if (e.creador) metaParts.push(e.creador);
        if (mostrarCal) metaParts.push(e.calendarioNombre);

        return `
          <div class="cal-estreno-row">
            <div class="cal-estreno-row-main">
              <span class="cal-estreno-row-dot" style="background:${colCat};"></span>
              <div class="cal-estreno-row-text">
                <div class="cal-estreno-row-title" title="${escapeHtmlCal(e.titulo)}">${escapeHtmlCal(e.titulo)}</div>
                <div class="cal-estreno-row-meta">${metaParts.map(p => escapeHtmlCal(p)).join(' · ')}</div>
                ${e.notas ? `<div class="cal-estreno-row-notes">${escapeHtmlCal(e.notas)}</div>` : ''}
              </div>
            </div>
            <button type="button" class="cal-estreno-row-del" onclick="eliminarProximoEstreno('${e.id}', '${escapeHtmlCal(e.calendarioId || 'personal')}', '${escapeHtmlCal(e.ownerEmail || '')}')" title="${isEn ? 'Delete release' : 'Eliminar estreno'}" aria-label="${isEn ? 'Delete release' : 'Eliminar estreno'}">
              <svg class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;"><path d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"/></svg>
            </button>
          </div>
        `;
      }).join('')}
    </div>
  `;
}
window.renderizarListaEstrenos = renderizarListaEstrenos;

function filtrarEstrenosCategoria(cat) {
  calFiltroEstrenosCat = cat;
  renderizarListaEstrenos();
}
window.filtrarEstrenosCategoria = filtrarEstrenosCategoria;

function filtrarEstrenosLista(query) {
  calBusquedaEstrenos = query || '';
  renderizarListaEstrenos();
}
window.filtrarEstrenosLista = filtrarEstrenosLista;

function calcularBadgeCountdownEstreno(fechaStr) {
  const isEn = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en');
  if (!fechaStr) return { texto: isEn ? 'TBD' : 'Fecha por definir', clase: 'cal-countdown-future' };
  const keyHoy = obtenerFechaHoyKey();
  const keyEstreno = normalizarFechaAKeyYYYYMMDD(fechaStr);
  if (!keyEstreno) return { texto: fechaStr, clase: 'cal-countdown-future' };

  const [y1, m1, d1] = keyHoy.split('-').map(Number);
  const [y2, m2, d2] = keyEstreno.split('-').map(Number);
  const tHoy = new Date(y1, m1 - 1, d1).getTime();
  const tEstreno = new Date(y2, m2 - 1, d2).getTime();
  const diffDays = Math.round((tEstreno - tHoy) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    const abs = Math.abs(diffDays);
    return {
      texto: isEn
        ? (abs === 1 ? 'Released yesterday' : `Released ${abs} days ago`)
        : (abs === 1 ? 'Estrenado ayer' : `Estrenado hace ${abs} días`),
      clase: 'cal-countdown-past'
    };
  } else if (diffDays === 0) {
    return {
      texto: isEn ? 'Out today!' : '¡Se estrena hoy!',
      clase: 'cal-countdown-today'
    };
  } else if (diffDays === 1) {
    return {
      texto: isEn ? 'Out tomorrow!' : '¡Se estrena mañana!',
      clase: 'cal-countdown-soon'
    };
  } else if (diffDays <= 7) {
    return {
      texto: isEn ? `In ${diffDays} days` : `En ${diffDays} días`,
      clase: 'cal-countdown-soon'
    };
  } else if (diffDays <= 30) {
    return {
      texto: isEn ? `In ${diffDays} days` : `En ${diffDays} días`,
      clase: 'cal-countdown-future'
    };
  } else {
    const mesesAprox = Math.round(diffDays / 30.4);
    return {
      texto: isEn
        ? (mesesAprox === 1 ? 'In 1 month' : `In ~${mesesAprox} months (${diffDays} days)`)
        : (mesesAprox === 1 ? 'En 1 mes' : `En ~${mesesAprox} meses (${diffDays} días)`),
      clase: 'cal-countdown-future'
    };
  }
}

function formatearFechaEstrenoHumana(fechaStr) {
  const isEn = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en');
  const key = normalizarFechaAKeyYYYYMMDD(fechaStr);
  if (!key) return fechaStr || (isEn ? 'No date' : 'Sin fecha');
  const [y, m, d] = key.split('-').map(Number);
  const meses = isEn
    ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    : ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  return isEn ? `${meses[m - 1]} ${d}, ${y}` : `${d} ${meses[m - 1]} ${y}`;
}

function cerrarDropdownCatEstreno() {
  const menu = document.getElementById('menu-estreno-cat');
  const btn = document.getElementById('btn-estreno-cat-dropdown');
  if (menu) menu.style.display = 'none';
  if (btn) {
    btn.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
  }
}

function toggleDropdownCatEstreno(e) {
  if (e) e.stopPropagation();
  const menu = document.getElementById('menu-estreno-cat');
  const btn = document.getElementById('btn-estreno-cat-dropdown');
  if (!menu || !btn) return;
  const open = menu.style.display !== 'none';
  if (open) {
    cerrarDropdownCatEstreno();
  } else {
    menu.style.display = 'block';
    btn.classList.add('open');
    btn.setAttribute('aria-expanded', 'true');
  }
}
window.toggleDropdownCatEstreno = toggleDropdownCatEstreno;

function seleccionarCatEstreno(cat, btnEl) {
  const hidden = document.getElementById('estreno-select-cat');
  if (hidden) hidden.value = cat;
  const menu = document.getElementById('menu-estreno-cat');
  let targetBtn = btnEl;
  if (menu) {
    menu.querySelectorAll('.cfg-dropdown-item').forEach(it => {
      const match = it.dataset.cat === cat;
      it.classList.toggle('active', match);
      if (match && !targetBtn) targetBtn = it;
    });
  }
  const lbl = document.getElementById('estreno-cat-selected-label');
  if (lbl && targetBtn) {
    const spanTxt = targetBtn.querySelector('span:first-child');
    lbl.textContent = spanTxt ? spanTxt.textContent : cat;
  }
  cerrarDropdownCatEstreno();
}
window.seleccionarCatEstreno = seleccionarCatEstreno;

document.addEventListener('click', (e) => {
  const wrap = document.getElementById('estreno-cat-dd-wrap');
  if (wrap && !wrap.contains(e.target)) cerrarDropdownCatEstreno();
});

function formatearKeyADmy(keyStr) {
  const key = normalizarFechaAKeyYYYYMMDD(keyStr);
  if (!key) return '';
  const [y, m, d] = key.split('-');
  return `${d}/${m}/${y}`;
}

function renderizarBannerInvitacionesCalendario() {
  const banner = document.getElementById('cal-pending-invites-banner');
  if (!banner) return;
  const invs = Array.isArray(calCalendariosInvitaciones) ? calCalendariosInvitaciones : [];
  if (!invs.length) {
    banner.style.display = 'none';
    banner.innerHTML = '';
    return;
  }
  const isEn = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en');
  banner.style.display = 'flex';
  banner.innerHTML = invs.map(inv => {
    const owner = inv.propietarioNombre || inv.propietarioEmail || '';
    return `
      <div class="cal-invite-row">
        <div class="cal-invite-info">
          <span class="cal-invite-ico">${getHeroIcon('users', '', 15)}</span>
          <span class="cal-invite-txt">
            <strong>${escapeHtmlCal(inv.nombre)}</strong> · ${escapeHtmlCal(owner)}
          </span>
        </div>
        <div class="cal-invite-actions">
          <button type="button" class="btn-modal-save cal-invite-btn-accept" onclick="responderInvitacionCalendario('${escapeHtmlCal(inv.propietarioEmail)}', '${escapeHtmlCal(inv.id)}', true)">
            ${getHeroIcon('check', '', 13)} <span>${isEn ? 'Accept' : 'Aceptar'}</span>
          </button>
          <button type="button" class="btn-modal-cancel cal-invite-btn-decline" onclick="responderInvitacionCalendario('${escapeHtmlCal(inv.propietarioEmail)}', '${escapeHtmlCal(inv.id)}', false)">
            ${getHeroIcon('x-mark', '', 13)}
          </button>
        </div>
      </div>
    `;
  }).join('');
}
window.renderizarBannerInvitacionesCalendario = renderizarBannerInvitacionesCalendario;

async function responderInvitacionCalendario(ownerEmail, calId, aceptar) {
  const isEn = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en');
  const myEmail = (estado && estado.userEmail) ? String(estado.userEmail).toLowerCase() : '';
  if (!myEmail || !ownerEmail || !calId) return;

  const invObj = (calCalendariosInvitaciones || []).find(c => String(c.id) === String(calId));
  calCalendariosInvitaciones = (calCalendariosInvitaciones || []).filter(c => String(c.id) !== String(calId));
  if (aceptar && invObj) {
    if (!calCalendariosCompartidos.some(c => String(c.id) === String(calId))) {
      calCalendariosCompartidos.push({ ...invObj, esCompartido: true });
    }
  }
  renderizarBannerInvitacionesCalendario();
  renderizarListaGestionCalendarios();
  renderizarVistaCalendarioCompleta();

  if (typeof SERVER_API !== 'undefined' && typeof SERVER_API.responderInvitacionCalendario === 'function') {
    try {
      await SERVER_API.responderInvitacionCalendario(ownerEmail, calId, aceptar, myEmail);
      await sincronizarCalendariosEstrenosServidor();
    } catch (e) {
      console.warn('Error respondiendo invitación calendario:', e);
    }
  }

  if (typeof mostrarToastPersonalizado === 'function') {
    mostrarToastPersonalizado(
      aceptar
        ? (isEn ? 'Calendar accepted and synced' : 'Calendario aceptado y sincronizado')
        : (isEn ? 'Invitation declined' : 'Invitación rechazada')
    );
  }
}
window.responderInvitacionCalendario = responderInvitacionCalendario;

function renderizarBarraCalendariosEstrenos() {
  renderizarBannerInvitacionesCalendario();
  const bar = document.getElementById('cal-calendars-bar');
  if (!bar) return;
  const isEn = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en');
  const totalTodos = obtenerTodosLosEstrenosVisibles().length;
  const totalPersonal = (Array.isArray(estado.proximosEstrenos) ? estado.proximosEstrenos : []).length;
  const personalLabel = obtenerNombreCalendarioPersonal();

  let html = `
    <button type="button" class="cal-calendar-pill ${calCalendarioActivo === 'todos' ? 'active' : ''}" onclick="seleccionarCalendarioEstreno('todos')">
      <span>${isEn ? 'All' : 'Todos'}</span>
      <span class="cal-calendar-pill-badge">${totalTodos}</span>
    </button>
    <button type="button" class="cal-calendar-pill ${calCalendarioActivo === 'personal' ? 'active' : ''}" onclick="seleccionarCalendarioEstreno('personal')">
      <span class="cal-pill-ico">${getHeroIcon('calendar', '', 13)}</span>
      <span>${escapeHtmlCal(personalLabel)}</span>
      <span class="cal-calendar-pill-badge">${totalPersonal}</span>
    </button>
  `;

  for (const cal of (calCalendariosLista || [])) {
    const count = Array.isArray(cal.items) ? cal.items.length : 0;
    const sharedCount = Array.isArray(cal.compartidoCon) ? cal.compartidoCon.length : 0;
    const ico = sharedCount > 0 ? getHeroIcon('users', '', 13) : getHeroIcon('calendar', '', 13);
    html += `
      <button type="button" class="cal-calendar-pill ${calCalendarioActivo === cal.id ? 'active' : ''}" onclick="seleccionarCalendarioEstreno('${escapeHtmlCal(cal.id)}')">
        <span class="cal-pill-ico">${ico}</span>
        <span>${escapeHtmlCal(cal.nombre)}</span>
        <span class="cal-calendar-pill-badge">${count}</span>
      </button>
    `;
  }

  for (const cal of (calCalendariosCompartidos || [])) {
    const count = Array.isArray(cal.items) ? cal.items.length : 0;
    html += `
      <button type="button" class="cal-calendar-pill ${calCalendarioActivo === cal.id ? 'active' : ''}" onclick="seleccionarCalendarioEstreno('${escapeHtmlCal(cal.id)}')" title="${escapeHtmlCal(cal.propietarioNombre || cal.propietarioEmail)}">
        <span class="cal-pill-ico">${getHeroIcon('users', '', 13)}</span>
        <span>${escapeHtmlCal(cal.nombre)}</span>
        <span class="cal-calendar-pill-badge">${count}</span>
      </button>
    `;
  }

  bar.innerHTML = html;
}
window.renderizarBarraCalendariosEstrenos = renderizarBarraCalendariosEstrenos;

function seleccionarCalendarioEstreno(calId) {
  calCalendarioActivo = calId || 'todos';
  renderizarListaEstrenos();
}
window.seleccionarCalendarioEstreno = seleccionarCalendarioEstreno;

function poblarSelectCalendariosEstreno(selectedId = null) {
  const hiddenInp = document.getElementById('estreno-select-calendario');
  const menu = document.getElementById('cal-menu-estreno-cal');
  const lbl = document.getElementById('cal-lbl-estreno-cal');
  if (!hiddenInp) return;

  const personalLabel = obtenerNombreCalendarioPersonal();
  const options = [
    { id: 'personal', label: personalLabel, icon: getHeroIcon('calendar', '', 14) }
  ];
  for (const cal of (calCalendariosLista || [])) {
    const sharedCount = Array.isArray(cal.compartidoCon) ? cal.compartidoCon.length : 0;
    options.push({
      id: cal.id,
      label: cal.nombre,
      icon: getHeroIcon(sharedCount > 0 ? 'users' : 'calendar', '', 14)
    });
  }
  for (const cal of (calCalendariosCompartidos || [])) {
    const owner = cal.propietarioNombre || cal.propietarioEmail || '';
    options.push({
      id: cal.id,
      label: owner ? `${cal.nombre} (${owner})` : cal.nombre,
      icon: getHeroIcon('users', '', 14)
    });
  }

  const target = selectedId || (calCalendarioActivo && calCalendarioActivo !== 'todos' ? calCalendarioActivo : 'personal');
  const chosen = options.find(o => o.id === target) || options[0];
  hiddenInp.value = chosen.id;

  if (lbl) {
    lbl.innerHTML = `${chosen.icon} <span>${escapeHtmlCal(chosen.label)}</span>`;
  }
  if (menu) {
    menu.innerHTML = options.map(o => `
      <button type="button" class="cal-dd-item ${o.id === chosen.id ? 'active' : ''}" onclick="event.stopPropagation(); seleccionarCalEstrenoDropdown('${escapeHtmlCal(o.id)}')">
        <span style="display:inline-flex; align-items:center; gap:7px; min-width:0; overflow:hidden; text-overflow:ellipsis;">
          ${o.icon}
          <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtmlCal(o.label)}</span>
        </span>
      </button>
    `).join('');
  }
}
window.poblarSelectCalendariosEstreno = poblarSelectCalendariosEstreno;

function toggleDropdownCalEstreno(ev) {
  if (ev && ev.stopPropagation) ev.stopPropagation();
  const dd = document.getElementById('cal-dd-estreno-cal');
  const trg = document.getElementById('cal-trigger-estreno-cal');
  if (!dd) return;
  const willOpen = !dd.classList.contains('open');
  if (typeof cerrarDropdownCatEstreno === 'function') cerrarDropdownCatEstreno();
  dd.classList.toggle('open', willOpen);
  if (trg) trg.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
}
window.toggleDropdownCalEstreno = toggleDropdownCalEstreno;

function cerrarDropdownCalEstreno() {
  const dd = document.getElementById('cal-dd-estreno-cal');
  const trg = document.getElementById('cal-trigger-estreno-cal');
  if (dd) dd.classList.remove('open');
  if (trg) trg.setAttribute('aria-expanded', 'false');
}
window.cerrarDropdownCalEstreno = cerrarDropdownCalEstreno;

function seleccionarCalEstrenoDropdown(calId) {
  poblarSelectCalendariosEstreno(calId);
  cerrarDropdownCalEstreno();
}
window.seleccionarCalEstrenoDropdown = seleccionarCalEstrenoDropdown;

function crearCalendarioObjeto(nombre) {
  const email = (estado && estado.userEmail) ? String(estado.userEmail).toLowerCase() : '';
  const userName = (typeof perfilUsuario !== 'undefined' && perfilUsuario && perfilUsuario.nickname)
    ? perfilUsuario.nickname
    : (email.split('@')[0] || 'Usuario');
  const nuevo = {
    id: 'cal_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    nombre: nombre.trim(),
    propietarioEmail: email,
    propietarioNombre: userName,
    compartidoCon: [],
    invitacionesPendientes: [],
    items: [],
    updatedAt: new Date().toISOString()
  };
  if (!Array.isArray(calCalendariosLista)) calCalendariosLista = [];
  calCalendariosLista.push(nuevo);
  guardarCalendariosEstrenosStorage(true);
  return nuevo;
}

function toggleInlineNuevoCalendarioEstreno() {
  const box = document.getElementById('cal-quick-create-inline');
  const inp = document.getElementById('input-quick-nuevo-cal-estreno');
  if (!box) return;
  const show = box.style.display === 'none' || !box.style.display;
  box.style.display = show ? 'flex' : 'none';
  if (show && inp) {
    inp.value = '';
    setTimeout(() => inp.focus(), 40);
  }
}
window.toggleInlineNuevoCalendarioEstreno = toggleInlineNuevoCalendarioEstreno;

function confirmarCrearCalendarioRapidoInline() {
  const isEn = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en');
  const inp = document.getElementById('input-quick-nuevo-cal-estreno');
  const box = document.getElementById('cal-quick-create-inline');
  const nombre = inp ? inp.value.trim() : '';
  if (!nombre) {
    if (typeof mostrarToastPersonalizado === 'function') {
      mostrarToastPersonalizado(isEn ? 'Enter a calendar name' : 'Ingresa un nombre para el calendario');
    }
    return;
  }
  const nuevo = crearCalendarioObjeto(nombre);
  if (inp) inp.value = '';
  if (box) box.style.display = 'none';
  poblarSelectCalendariosEstreno(nuevo.id);
  renderizarBarraCalendariosEstrenos();
  if (typeof mostrarToastPersonalizado === 'function') {
    mostrarToastPersonalizado(isEn ? `Calendar "${nuevo.nombre}" created` : `Calendario "${nuevo.nombre}" creado`);
  }
}
window.confirmarCrearCalendarioRapidoInline = confirmarCrearCalendarioRapidoInline;

function crearCalendarioEstrenoRapido() {
  toggleInlineNuevoCalendarioEstreno();
}
window.crearCalendarioEstrenoRapido = crearCalendarioEstrenoRapido;

function abrirModalGestionarCalendarios() {
  calRenamingId = null;
  calConfirmDeleteId = null;
  renderizarListaGestionCalendarios();
  const modal = document.getElementById('modal-gestionar-calendarios');
  if (modal) modal.style.display = 'flex';
  const inp = document.getElementById('input-nuevo-cal-estreno');
  if (inp) inp.value = '';
}
window.abrirModalGestionarCalendarios = abrirModalGestionarCalendarios;

function cerrarModalGestionarCalendarios() {
  calRenamingId = null;
  calConfirmDeleteId = null;
  const modal = document.getElementById('modal-gestionar-calendarios');
  if (modal) modal.style.display = 'none';
}
window.cerrarModalGestionarCalendarios = cerrarModalGestionarCalendarios;

function crearCalendarioEstrenoDesdeModal() {
  const inp = document.getElementById('input-nuevo-cal-estreno');
  const nombre = inp ? inp.value.trim() : '';
  const isEn = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en');
  if (!nombre) {
    if (typeof mostrarToastPersonalizado === 'function') {
      mostrarToastPersonalizado(isEn ? 'Enter a calendar name' : 'Ingresa un nombre para el calendario');
    }
    return;
  }
  crearCalendarioObjeto(nombre);
  if (inp) inp.value = '';
  renderizarListaGestionCalendarios();
  renderizarBarraCalendariosEstrenos();
  if (typeof mostrarToastPersonalizado === 'function') {
    mostrarToastPersonalizado(isEn ? `Calendar "${nombre}" created` : `Calendario "${nombre}" creado`);
  }
}
window.crearCalendarioEstrenoDesdeModal = crearCalendarioEstrenoDesdeModal;

function solicitarEliminarCalendarioEstreno(calId) {
  if (calConfirmDeleteId === calId) {
    calConfirmDeleteId = null;
    eliminarCalendarioEstreno(calId);
    return;
  }
  calConfirmDeleteId = calId;
  renderizarListaGestionCalendarios();
}
window.solicitarEliminarCalendarioEstreno = solicitarEliminarCalendarioEstreno;

function eliminarCalendarioEstreno(calId) {
  const isEn = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en');
  calCalendariosLista = (calCalendariosLista || []).filter(c => c.id !== calId);
  if (calCalendarioActivo === calId) calCalendarioActivo = 'todos';
  guardarCalendariosEstrenosStorage(true);
  renderizarListaGestionCalendarios();
  renderizarVistaCalendarioCompleta();
  if (typeof mostrarToastPersonalizado === 'function') {
    mostrarToastPersonalizado(isEn ? 'Calendar deleted' : 'Calendario eliminado');
  }
}
window.eliminarCalendarioEstreno = eliminarCalendarioEstreno;

function enviarInvitacionCalendarioAmigo(calId, friendEmail) {
  const cal = (calCalendariosLista || []).find(c => c.id === calId);
  if (!cal) return;
  const targetEmail = String(friendEmail || '').trim().toLowerCase();
  if (!targetEmail) return;
  if (!Array.isArray(cal.invitacionesPendientes)) cal.invitacionesPendientes = [];
  if (!Array.isArray(cal.compartidoCon)) cal.compartidoCon = [];
  if (!cal.invitacionesPendientes.includes(targetEmail) && !cal.compartidoCon.includes(targetEmail)) {
    cal.invitacionesPendientes.push(targetEmail);
  }
  cal.updatedAt = new Date().toISOString();
  guardarCalendariosEstrenosStorage(true);
  renderizarListaGestionCalendarios();
  renderizarBarraCalendariosEstrenos();
  const isEn = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en');
  if (typeof mostrarToastPersonalizado === 'function') {
    mostrarToastPersonalizado(isEn ? 'Invitation sent' : 'Invitación enviada');
  }
}
window.enviarInvitacionCalendarioAmigo = enviarInvitacionCalendarioAmigo;

function cancelarInvitacionCalendarioAmigo(calId, friendEmail) {
  const cal = (calCalendariosLista || []).find(c => c.id === calId);
  if (!cal) return;
  const targetEmail = String(friendEmail || '').trim().toLowerCase();
  cal.invitacionesPendientes = (cal.invitacionesPendientes || []).filter(e => String(e).toLowerCase() !== targetEmail);
  cal.updatedAt = new Date().toISOString();
  guardarCalendariosEstrenosStorage(true);
  renderizarListaGestionCalendarios();
  renderizarBarraCalendariosEstrenos();
}
window.cancelarInvitacionCalendarioAmigo = cancelarInvitacionCalendarioAmigo;

function quitarAccesoCalendarioAmigo(calId, friendEmail) {
  const cal = (calCalendariosLista || []).find(c => c.id === calId);
  if (!cal) return;
  const targetEmail = String(friendEmail || '').trim().toLowerCase();
  cal.compartidoCon = (cal.compartidoCon || []).filter(e => String(e).toLowerCase() !== targetEmail);
  cal.invitacionesPendientes = (cal.invitacionesPendientes || []).filter(e => String(e).toLowerCase() !== targetEmail);
  cal.updatedAt = new Date().toISOString();
  guardarCalendariosEstrenosStorage(true);
  renderizarListaGestionCalendarios();
  renderizarBarraCalendariosEstrenos();
  const isEn = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en');
  if (typeof mostrarToastPersonalizado === 'function') {
    mostrarToastPersonalizado(isEn ? 'Access removed' : 'Acceso retirado');
  }
}
window.quitarAccesoCalendarioAmigo = quitarAccesoCalendarioAmigo;

function toggleCompartirCalendarioAmigo(calId, friendEmail, checked) {
  if (checked) enviarInvitacionCalendarioAmigo(calId, friendEmail);
  else quitarAccesoCalendarioAmigo(calId, friendEmail);
}
window.toggleCompartirCalendarioAmigo = toggleCompartirCalendarioAmigo;

let calShareOpenIds = {};

function moverCalendarioEstreno(calId, dir) {
  if (!Array.isArray(calCalendariosLista)) return;
  const idx = calCalendariosLista.findIndex(c => c.id === calId);
  if (idx < 0) return;
  const targetIdx = idx + dir;
  if (targetIdx < 0 || targetIdx >= calCalendariosLista.length) return;
  const [moved] = calCalendariosLista.splice(idx, 1);
  calCalendariosLista.splice(targetIdx, 0, moved);
  guardarCalendariosEstrenosStorage(true);
  renderizarListaGestionCalendarios();
  renderizarBarraCalendariosEstrenos();
}
window.moverCalendarioEstreno = moverCalendarioEstreno;

function iniciarRenombrarCalendario(calId) {
  calRenamingId = calId;
  calConfirmDeleteId = null;
  renderizarListaGestionCalendarios();
  setTimeout(() => {
    const inp = document.getElementById('cal-rename-inline-input');
    if (inp) {
      inp.focus();
      inp.select();
    }
  }, 30);
}
window.iniciarRenombrarCalendario = iniciarRenombrarCalendario;

function cancelarRenombrarCalendario() {
  calRenamingId = null;
  renderizarListaGestionCalendarios();
}
window.cancelarRenombrarCalendario = cancelarRenombrarCalendario;

function confirmarRenombrarCalendario(calId) {
  const isEn = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en');
  const inp = document.getElementById('cal-rename-inline-input');
  const nuevoNombre = inp ? inp.value.trim() : '';
  if (!nuevoNombre) {
    calRenamingId = null;
    renderizarListaGestionCalendarios();
    return;
  }
  if (calId === 'personal') {
    guardarNombreCalendarioPersonalLocalYNube(nuevoNombre);
  } else {
    const cal = (calCalendariosLista || []).find(c => c.id === calId);
    if (cal) {
      cal.nombre = nuevoNombre;
      cal.updatedAt = new Date().toISOString();
      guardarCalendariosEstrenosStorage(true);
    }
  }
  calRenamingId = null;
  renderizarListaGestionCalendarios();
  renderizarVistaCalendarioCompleta();
  if (typeof mostrarToastPersonalizado === 'function') {
    mostrarToastPersonalizado(isEn ? 'Calendar renamed' : 'Calendario renombrado');
  }
}
window.confirmarRenombrarCalendario = confirmarRenombrarCalendario;

function renombrarCalendarioEstreno(calId) {
  iniciarRenombrarCalendario(calId);
}
window.renombrarCalendarioEstreno = renombrarCalendarioEstreno;

function togglePanelCompartirCalendario(calId) {
  calShareOpenIds[calId] = !calShareOpenIds[calId];
  renderizarListaGestionCalendarios();
}
window.togglePanelCompartirCalendario = togglePanelCompartirCalendario;

function renderizarListaGestionCalendarios() {
  const container = document.getElementById('lista-calendarios-estrenos-modal');
  if (!container) return;
  const isEn = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en');
  const amigos = Array.isArray(estado.amigos) ? estado.amigos : [];
  const personalCount = (Array.isArray(estado.proximosEstrenos) ? estado.proximosEstrenos : []).length;
  const personalName = obtenerNombreCalendarioPersonal();

  let html = '';

  // 1. Mi Calendario (predeterminado, editable)
  if (calRenamingId === 'personal') {
    html += `
      <div class="cal-manage-row">
        <div style="display:flex; gap:6px; align-items:center; width:100%;">
          <input type="text" id="cal-rename-inline-input" class="form-input" value="${escapeHtmlCal(personalName)}" style="flex:1; padding:6px 10px; font-size:0.84rem;" onkeydown="if(event.key==='Enter'){event.preventDefault(); confirmarRenombrarCalendario('personal');} if(event.key==='Escape'){cancelarRenombrarCalendario();}">
          <button type="button" class="cal-manage-icon-btn" onclick="confirmarRenombrarCalendario('personal')" title="${isEn ? 'Save' : 'Guardar'}">${getHeroIcon('check', '', 15)}</button>
          <button type="button" class="cal-manage-icon-btn" onclick="cancelarRenombrarCalendario()" title="${isEn ? 'Cancel' : 'Cancelar'}">${getHeroIcon('x-mark', '', 15)}</button>
        </div>
      </div>
    `;
  } else {
    html += `
      <div class="cal-manage-row">
        <div class="cal-manage-card-head">
          <div style="min-width:0; flex:1;">
            <div class="cal-manage-card-title">${getHeroIcon('calendar', '', 14)} <span>${escapeHtmlCal(personalName)}</span></div>
            <div class="cal-manage-card-meta">${personalCount} ${isEn ? 'releases' : 'estrenos'}</div>
          </div>
          <div class="cal-manage-actions">
            <button type="button" class="cal-manage-icon-btn" onclick="iniciarRenombrarCalendario('personal')" title="${isEn ? 'Rename' : 'Renombrar'}">${getHeroIcon('pencil-square', '', 14)}</button>
          </div>
        </div>
      </div>
    `;
  }

  // 2. Calendarios personalizados creados por el usuario
  (calCalendariosLista || []).forEach((cal, idx) => {
    const compartidos = Array.isArray(cal.compartidoCon) ? cal.compartidoCon.map(e => String(e).toLowerCase()) : [];
    const pendientes = Array.isArray(cal.invitacionesPendientes) ? cal.invitacionesPendientes.map(e => String(e).toLowerCase()) : [];
    const count = Array.isArray(cal.items) ? cal.items.length : 0;
    const shareOpen = !!calShareOpenIds[cal.id];
    const isRenaming = calRenamingId === cal.id;
    const isConfirmDel = calConfirmDeleteId === cal.id;

    const amigosHtml = amigos.length > 0
      ? `<div class="cal-share-friends-list">
          ${amigos.map(a => {
            const mail = String(a.email || a.correo || '').toLowerCase();
            const nom = a.nickname || a.nombre || mail;
            if (!mail) return '';
            const isShared = compartidos.includes(mail);
            const isPending = pendientes.includes(mail);
            let actionHtml = '';
            if (isShared) {
              actionHtml = `<button type="button" class="cal-share-status-btn is-shared" onclick="quitarAccesoCalendarioAmigo('${escapeHtmlCal(cal.id)}', '${escapeHtmlCal(mail)}')">${getHeroIcon('check', '', 12)} <span>${isEn ? 'Shared' : 'Compartido'}</span></button>`;
            } else if (isPending) {
              actionHtml = `<button type="button" class="cal-share-status-btn is-pending" onclick="cancelarInvitacionCalendarioAmigo('${escapeHtmlCal(cal.id)}', '${escapeHtmlCal(mail)}')"><span>${isEn ? 'Sent' : 'Enviada'}</span> ${getHeroIcon('x-mark', '', 12)}</button>`;
            } else {
              actionHtml = `<button type="button" class="cal-share-status-btn" onclick="enviarInvitacionCalendarioAmigo('${escapeHtmlCal(cal.id)}', '${escapeHtmlCal(mail)}')">${getHeroIcon('arrow-right', '', 12)} <span>${isEn ? 'Send' : 'Enviar'}</span></button>`;
            }
            return `
              <div class="cal-share-friend-row">
                <span class="cal-share-friend-name">${escapeHtmlCal(nom)}</span>
                ${actionHtml}
              </div>
            `;
          }).join('')}
        </div>`
      : `<div class="cal-manage-card-meta" style="margin-top:6px;">${isEn ? 'No friends added' : 'Sin amigos agregados'}</div>`;

    if (isRenaming) {
      html += `
        <div class="cal-manage-row">
          <div style="display:flex; gap:6px; align-items:center; width:100%;">
            <input type="text" id="cal-rename-inline-input" class="form-input" value="${escapeHtmlCal(cal.nombre)}" style="flex:1; padding:6px 10px; font-size:0.84rem;" onkeydown="if(event.key==='Enter'){event.preventDefault(); confirmarRenombrarCalendario('${escapeHtmlCal(cal.id)}');} if(event.key==='Escape'){cancelarRenombrarCalendario();}">
            <button type="button" class="cal-manage-icon-btn" onclick="confirmarRenombrarCalendario('${escapeHtmlCal(cal.id)}')" title="${isEn ? 'Save' : 'Guardar'}">${getHeroIcon('check', '', 15)}</button>
            <button type="button" class="cal-manage-icon-btn" onclick="cancelarRenombrarCalendario()" title="${isEn ? 'Cancel' : 'Cancelar'}">${getHeroIcon('x-mark', '', 15)}</button>
          </div>
        </div>
      `;
    } else {
      html += `
        <div class="cal-manage-row">
          <div class="cal-manage-card-head">
            <div style="min-width:0; flex:1;">
              <div class="cal-manage-card-title">${getHeroIcon(compartidos.length > 0 ? 'users' : 'calendar', '', 14)} <span>${escapeHtmlCal(cal.nombre)}</span></div>
              <div class="cal-manage-card-meta">${count} ${isEn ? 'releases' : 'estrenos'}${compartidos.length > 0 ? ` · ${compartidos.length} ${isEn ? 'shared' : 'compartidos'}` : ''}${pendientes.length > 0 ? ` · ${pendientes.length} ${isEn ? 'pending' : 'pendientes'}` : ''}</div>
            </div>
            <div class="cal-manage-actions">
              ${idx > 0 ? `<button type="button" class="cal-manage-icon-btn" onclick="moverCalendarioEstreno('${escapeHtmlCal(cal.id)}', -1)" title="${isEn ? 'Move up' : 'Subir'}">${getHeroIcon('chevron-up', '', 14)}</button>` : ''}
              ${idx < calCalendariosLista.length - 1 ? `<button type="button" class="cal-manage-icon-btn" onclick="moverCalendarioEstreno('${escapeHtmlCal(cal.id)}', 1)" title="${isEn ? 'Move down' : 'Bajar'}">${getHeroIcon('chevron-down', '', 14)}</button>` : ''}
              <button type="button" class="cal-manage-icon-btn" onclick="togglePanelCompartirCalendario('${escapeHtmlCal(cal.id)}')" title="${isEn ? 'Share with friend' : 'Compartir con amigo'}">${getHeroIcon('users', '', 14)}</button>
              <button type="button" class="cal-manage-icon-btn" onclick="iniciarRenombrarCalendario('${escapeHtmlCal(cal.id)}')" title="${isEn ? 'Rename' : 'Renombrar'}">${getHeroIcon('pencil-square', '', 14)}</button>
              <button type="button" class="cal-btn-action cal-btn-action-danger ${isConfirmDel ? 'is-confirming' : ''}" onclick="solicitarEliminarCalendarioEstreno('${escapeHtmlCal(cal.id)}')" title="${isConfirmDel ? (isEn ? 'Confirm delete' : 'Confirmar eliminar') : (isEn ? 'Delete' : 'Eliminar')}">${isConfirmDel ? (isEn ? 'Delete?' : '¿Borrar?') : getHeroIcon('trash', '', 14)}</button>
            </div>
          </div>
          ${shareOpen ? `<div style="margin-top:8px;">${amigosHtml}</div>` : ''}
        </div>
      `;
    }
  });

  // 3. Invitaciones pendientes recibidas
  if (calCalendariosInvitaciones && calCalendariosInvitaciones.length > 0) {
    html += `<div class="cal-manage-section-lbl">${isEn ? 'Pending invitations' : 'Invitaciones recibidas'}</div>`;
    for (const inv of calCalendariosInvitaciones) {
      const owner = inv.propietarioNombre || inv.propietarioEmail || '';
      html += `
        <div class="cal-manage-row">
          <div class="cal-manage-card-head">
            <div style="min-width:0; flex:1;">
              <div class="cal-manage-card-title">${getHeroIcon('users', '', 14)} <span>${escapeHtmlCal(inv.nombre)}</span></div>
              <div class="cal-manage-card-meta">${escapeHtmlCal(owner)}</div>
            </div>
            <div class="cal-manage-actions">
              <button type="button" class="cal-share-status-btn is-shared" onclick="responderInvitacionCalendario('${escapeHtmlCal(inv.propietarioEmail)}', '${escapeHtmlCal(inv.id)}', true)">${getHeroIcon('check', '', 12)} <span>${isEn ? 'Accept' : 'Aceptar'}</span></button>
              <button type="button" class="cal-manage-icon-btn" onclick="responderInvitacionCalendario('${escapeHtmlCal(inv.propietarioEmail)}', '${escapeHtmlCal(inv.id)}', false)" title="${isEn ? 'Decline' : 'Rechazar'}">${getHeroIcon('x-mark', '', 14)}</button>
            </div>
          </div>
        </div>
      `;
    }
  }

  // 4. Calendarios compartidos aceptados
  if (calCalendariosCompartidos && calCalendariosCompartidos.length > 0) {
    html += `<div class="cal-manage-section-lbl">${isEn ? 'Shared with you' : 'Compartidos contigo'}</div>`;
    for (const cal of calCalendariosCompartidos) {
      const count = Array.isArray(cal.items) ? cal.items.length : 0;
      html += `
        <div class="cal-manage-row">
          <div class="cal-manage-card-head">
            <div style="min-width:0; flex:1;">
              <div class="cal-manage-card-title">${getHeroIcon('users', '', 14)} <span>${escapeHtmlCal(cal.nombre)}</span></div>
              <div class="cal-manage-card-meta">${escapeHtmlCal(cal.propietarioNombre || cal.propietarioEmail)} · ${count} ${isEn ? 'releases' : 'estrenos'}</div>
            </div>
          </div>
        </div>
      `;
    }
  }

  container.innerHTML = html;
}
window.renderizarListaGestionCalendarios = renderizarListaGestionCalendarios;

function abrirModalAgregarEstreno(fechaPrefill = null) {
  const form = document.getElementById('form-agregar-estreno');
  if (form) form.reset();
  const qBox = document.getElementById('cal-quick-create-inline');
  if (qBox) qBox.style.display = 'none';
  cerrarDropdownCalEstreno();
  seleccionarCatEstreno('Peliculas');
  poblarSelectCalendariosEstreno();

  const dmy = formatearKeyADmy(fechaPrefill || obtenerFechaHoyKey());
  const inpFecha = document.getElementById('input-fecha-estreno');
  const txtFecha = document.getElementById('txt-fecha-estreno');
  if (inpFecha) inpFecha.value = dmy;
  if (txtFecha) {
    if (dmy) {
      txtFecha.removeAttribute('data-i18n');
      txtFecha.textContent = dmy;
      txtFecha.classList.remove('is-placeholder');
    } else {
      txtFecha.classList.add('is-placeholder');
    }
  }

  const modal = document.getElementById('modal-agregar-estreno');
  if (modal) modal.style.display = 'flex';
  const inpTit = document.getElementById('estreno-input-titulo');
  if (inpTit) setTimeout(() => inpTit.focus(), 80);
}
window.abrirModalAgregarEstreno = abrirModalAgregarEstreno;

function abrirModalAgregarEstrenoConFecha(diaKey) {
  abrirModalAgregarEstreno(diaKey);
}
window.abrirModalAgregarEstrenoConFecha = abrirModalAgregarEstrenoConFecha;

function cerrarModalAgregarEstreno() {
  cerrarDropdownCatEstreno();
  const modal = document.getElementById('modal-agregar-estreno');
  if (modal) modal.style.display = 'none';
}
window.cerrarModalAgregarEstreno = cerrarModalAgregarEstreno;

async function guardarEstrenoDesdeModal() {
  const titEl = document.getElementById('estreno-input-titulo');
  const catEl = document.getElementById('estreno-select-cat');
  const fecEl = document.getElementById('input-fecha-estreno');
  const calSelEl = document.getElementById('estreno-select-calendario');

  const titulo = titEl ? titEl.value.trim() : '';
  const categoria = catEl ? catEl.value : 'Peliculas';
  const fechaRaw = fecEl ? fecEl.value.trim() : '';
  const fechaEstreno = normalizarFechaAKeyYYYYMMDD(fechaRaw) || fechaRaw;
  const calIdSeleccionado = calSelEl ? calSelEl.value : 'personal';

  const isEn = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en');
  if (!titulo) {
    if (typeof mostrarToastPersonalizado === 'function') {
      mostrarToastPersonalizado(isEn ? 'Please enter the title' : 'Ingresa el título de la obra');
    }
    return;
  }
  if (!fechaEstreno) {
    if (typeof mostrarToastPersonalizado === 'function') {
      mostrarToastPersonalizado(isEn ? 'Please select a release date' : 'Selecciona la fecha de estreno');
    }
    return;
  }

  const nuevo = {
    id: 'estreno_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
    titulo,
    categoria,
    fechaEstreno,
    creador: '',
    poster: '',
    notas: '',
    calendarioId: calIdSeleccionado,
    creadoEl: new Date().toISOString()
  };

  if (calIdSeleccionado === 'personal') {
    if (!Array.isArray(estado.proximosEstrenos)) estado.proximosEstrenos = [];
    estado.proximosEstrenos.push(nuevo);
    guardarProximosEstrenosStorage();
  } else {
    const calPropio = (calCalendariosLista || []).find(c => c.id === calIdSeleccionado);
    if (calPropio) {
      if (!Array.isArray(calPropio.items)) calPropio.items = [];
      calPropio.items.push(nuevo);
      calPropio.updatedAt = new Date().toISOString();
      guardarCalendariosEstrenosStorage(true);
    } else {
      const calComp = (calCalendariosCompartidos || []).find(c => c.id === calIdSeleccionado);
      if (calComp) {
        if (!Array.isArray(calComp.items)) calComp.items = [];
        calComp.items.push(nuevo);
        actualizarContadorEstrenosUI();
        if (typeof SERVER_API !== 'undefined' && typeof SERVER_API.actualizarCalendarioCompartido === 'function') {
          SERVER_API.actualizarCalendarioCompartido(calComp.propietarioEmail, calComp.id, 'add', nuevo).catch(e => {
            console.warn('Error guardando estreno en calendario compartido:', e);
          });
        }
      } else {
        if (!Array.isArray(estado.proximosEstrenos)) estado.proximosEstrenos = [];
        estado.proximosEstrenos.push(nuevo);
        guardarProximosEstrenosStorage();
      }
    }
  }

  cerrarModalAgregarEstreno();

  const keyAgregada = normalizarFechaAKeyYYYYMMDD(fechaEstreno);
  if (keyAgregada) {
    const [y, m] = keyAgregada.split('-').map(Number);
    calAnioActivo = y;
    calMesActivo = m - 1;
    calDiaSeleccionadoKey = keyAgregada;
    poblarSelectoresMesYAnio();
  }

  renderizarVistaCalendarioCompleta();
  const l = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en') ? 'en' : 'es';
  if (typeof mostrarToastPersonalizado === 'function') {
    mostrarToastPersonalizado(l === 'en' ? `Release "${titulo}" scheduled!` : `¡Estreno "${titulo}" agendado con éxito!`);
  }
}
window.guardarEstrenoDesdeModal = guardarEstrenoDesdeModal;

function eliminarProximoEstreno(id, calendarioId = 'personal', ownerEmail = '') {
  const l = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en') ? 'en' : 'es';

  if (!calendarioId || calendarioId === 'personal') {
    estado.proximosEstrenos = (estado.proximosEstrenos || []).filter(e => e.id !== id);
    guardarProximosEstrenosStorage();
  } else {
    const calPropio = (calCalendariosLista || []).find(c => c.id === calendarioId);
    if (calPropio) {
      calPropio.items = (calPropio.items || []).filter(e => e.id !== id);
      calPropio.updatedAt = new Date().toISOString();
      guardarCalendariosEstrenosStorage(true);
    } else {
      const calComp = (calCalendariosCompartidos || []).find(c => c.id === calendarioId);
      if (calComp) {
        calComp.items = (calComp.items || []).filter(e => e.id !== id);
        actualizarContadorEstrenosUI();
        if (typeof SERVER_API !== 'undefined' && typeof SERVER_API.actualizarCalendarioCompartido === 'function') {
          SERVER_API.actualizarCalendarioCompartido(ownerEmail || calComp.propietarioEmail, calComp.id, 'remove', { id }).catch(e => {
            console.warn('Error eliminando estreno de calendario compartido:', e);
          });
        }
      } else {
        estado.proximosEstrenos = (estado.proximosEstrenos || []).filter(e => e.id !== id);
        guardarProximosEstrenosStorage();
      }
    }
  }

  renderizarVistaCalendarioCompleta();
  if (typeof mostrarToastPersonalizado === 'function') {
    mostrarToastPersonalizado(l === 'en' ? 'Release removed' : 'Estreno eliminado');
  }
}
window.eliminarProximoEstreno = eliminarProximoEstreno;

function registrarEstrenoEnMediary(id) {
  const estreno = obtenerTodosLosEstrenosVisibles().find(e => e.id === id);
  if (!estreno) return;

  let destCat = 'Peliculas';
  let destSub = 'Películas';

  const c = String(estreno.categoria || '').toLowerCase();
  if (c.includes('peli') || c.includes('movie')) {
    destCat = 'Peliculas';
    destSub = 'Películas';
  } else if (c.includes('serie') || c.includes('show')) {
    destCat = 'Series';
    destSub = 'Temporadas';
  } else if (c.includes('music') || c.includes('musica')) {
    destCat = 'Musica';
    destSub = 'Discos';
  } else if (c.includes('juego') || c.includes('game')) {
    destCat = 'Juegos';
    destSub = 'Juegos';
  } else if (c.includes('comic')) {
    destCat = 'Lecturas';
    destSub = 'Cómics';
  } else if (c.includes('manga')) {
    destCat = 'Lecturas';
    destSub = 'Mangas';
  } else if (c.includes('libro') || c.includes('lectura')) {
    destCat = 'Lecturas';
    destSub = 'Libros';
  }

  cambiarCat(destCat, destSub);

  setTimeout(() => {
    if (typeof seleccionarItem === 'function') {
      seleccionarItem({
        tituloOriginal: estreno.titulo,
        tituloIngles: '',
        creador: estreno.creador || 'Desconocido',
        anio: estreno.fechaEstreno ? estreno.fechaEstreno.slice(0, 4) : '',
        sinopsis: estreno.notas || '',
        poster: estreno.poster || ''
      });
      if (typeof establecerFechaHoy === 'function') {
        establecerFechaHoy();
      }
    }
  }, 160);

  const l = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en') ? 'en' : 'es';
  if (typeof mostrarToastPersonalizado === 'function') {
    mostrarToastPersonalizado(l === 'en' ? `Opening registration for "${estreno.titulo}"...` : `Abriendo registro para "${estreno.titulo}"...`);
  }
}
window.registrarEstrenoEnMediary = registrarEstrenoEnMediary;

