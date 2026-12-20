/* Mediary — js/core/offline.js */
// === SOPORTE OFFLINE MÍNIMO: DETECCIÓN DE RED, BANNER Y COLA DE SINCRONIZACIÓN ===
(function () {
  const QUEUE_KEY = 'mediary_offline_queue_v1';
  const BANNER_ID = 'mediary-offline-banner';

  let _isOnline = (typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean') ? navigator.onLine : true;
  let _flushing = false;
  let _bannerTimer = null;

  function isEn() {
    try {
      return typeof window.userPrefs !== 'undefined' && window.userPrefs && window.userPrefs.lang === 'en';
    } catch (_) {
      return false;
    }
  }

  function tKey(key, fallbackEs, fallbackEn) {
    try {
      const lang = isEn() ? 'en' : 'es';
      const dict = lang === 'en' ? window.MEDIARY_I18N_EN : window.MEDIARY_I18N_ES;
      if (dict && typeof dict[key] === 'string') return dict[key];
    } catch (_) {}
    return isEn() ? fallbackEn : fallbackEs;
  }

  function readQueue() {
    try {
      const raw = localStorage.getItem(QUEUE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function writeQueue(queue) {
    try {
      localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
    } catch (_) {}
  }

  function isNetworkError(err) {
    if (!_isOnline) return true;
    const msg = String(err && (err.message || err) || '').toLowerCase();
    return (
      msg.includes('failed to fetch') ||
      msg.includes('networkerror') ||
      msg.includes('network request failed') ||
      msg.includes('load failed') ||
      msg.includes('timeout') ||
      msg.includes('offline') ||
      msg.includes('err_internet_disconnected')
    );
  }

  function enqueue(op, args) {
    const queue = readQueue();
    queue.push({
      id: 'q_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
      op,
      args,
      createdAt: Date.now()
    });
    writeQueue(queue);
    updateBanner();
  }

  function genTempId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function saveCachesLocal(email) {
    const em = String(email || (window.estado && window.estado.userEmail) || '').trim().toLowerCase();
    if (!em || !window.estado) return;
    try {
      if (Array.isArray(window.estado.registros)) {
        localStorage.setItem('mediary_cache_regs_' + em, JSON.stringify(window.estado.registros));
      }
      if (Array.isArray(window.estado.watchlist)) {
        localStorage.setItem('mediary_cache_wl_' + em, JSON.stringify(window.estado.watchlist));
      }
    } catch (_) {}
  }

  function applyOptimistic(op, args) {
    if (!window.estado) return null;
    try {
      if (op === 'guardarRegistro') {
        const d = Object.assign({}, args[0] || {});
        const email = args[1] || d.userEmail || window.estado.userEmail;
        if (!d.id || String(d.id).length <= 5) {
          d.id = genTempId('offline_reg');
        }
        const entry = {
          id: String(d.id),
          categoria: d.categoria || '',
          subcategoria: d.subcategoria || '',
          titulo: d.titulo || (isEn() ? 'Untitled' : 'Sin título'),
          subtitulo: d.subtitulo || '',
          creador: d.creador || '',
          anio: String(d.anio || ''),
          fechaInicio: d.fechaInicio || 'Sin fecha',
          fechaFin: d.fechaFin || d.fechaInicio || 'Sin fecha',
          calificacion: Number(d.calificacion) || 0,
          comentario: d.comentario || '',
          poster: d.poster || '',
          horas: d.horas || '',
          esRewatch: !!d.esRewatch,
          _offlinePending: true
        };
        if (!Array.isArray(window.estado.registros)) window.estado.registros = [];
        window.estado.registros.push(entry);
        saveCachesLocal(email);
        return { exito: true, id: entry.id, offlineQueued: true };
      }

      if (op === 'actualizarRegistro') {
        const [id, patch, email] = args;
        if (Array.isArray(window.estado.registros)) {
          const idx = window.estado.registros.findIndex(r => String(r.id) === String(id));
          if (idx >= 0) {
            window.estado.registros[idx] = Object.assign({}, window.estado.registros[idx], patch, { _offlinePending: true });
          }
          saveCachesLocal(email);
        }
        return { exito: true, offlineQueued: true };
      }

      if (op === 'eliminarRegistro') {
        const [id, , email] = args;
        if (Array.isArray(window.estado.registros)) {
          window.estado.registros = window.estado.registros.filter(r => String(r.id) !== String(id));
          saveCachesLocal(email);
        }
        return { exito: true, offlineQueued: true };
      }

      if (op === 'guardarEnWatchlist') {
        const item = Object.assign({}, args[0] || {});
        const email = args[1] || item.userEmail || window.estado.userEmail;
        const hoy = new Date();
        const fechaTxt = `${String(hoy.getDate()).padStart(2, '0')}/${String(hoy.getMonth() + 1).padStart(2, '0')}/${hoy.getFullYear()}`;
        const entry = {
          id: genTempId('offline_wl'),
          categoria: item.categoria || '',
          subcategoria: item.subcategoria || '',
          titulo: item.titulo || (isEn() ? 'Untitled' : 'Sin título'),
          subtitulo: item.subtitulo || '',
          creador: item.creador || '',
          anio: String(item.anio || ''),
          poster: item.poster || '',
          fechaAgregado: fechaTxt,
          _offlinePending: true
        };
        if (!Array.isArray(window.estado.watchlist)) window.estado.watchlist = [];
        window.estado.watchlist.push(entry);
        saveCachesLocal(email);
        return { exito: true, id: entry.id, offlineQueued: true };
      }

      if (op === 'eliminarDeWatchlist') {
        const [id, email] = args;
        if (Array.isArray(window.estado.watchlist)) {
          window.estado.watchlist = window.estado.watchlist.filter(w => String(w.id) !== String(id));
          saveCachesLocal(email);
        }
        return { exito: true, offlineQueued: true };
      }
    } catch (_) {}
    return null;
  }

  function ensureBanner() {
    let el = document.getElementById(BANNER_ID);
    if (!el && document.body) {
      el = document.createElement('div');
      el.id = BANNER_ID;
      el.className = 'mediary-offline-banner';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.prepend(el);
    }
    return el;
  }

  function updateBanner(transientOnlineMsg) {
    const el = ensureBanner();
    if (!el) return;
    if (_bannerTimer) {
      clearTimeout(_bannerTimer);
      _bannerTimer = null;
    }

    const qCount = readQueue().length;
    if (!_isOnline) {
      const base = tKey('offline_banner_msg', 'Sin conexión · Usando datos guardados', 'Offline · Showing cached data');
      const pend = qCount > 0
        ? ` (${qCount} ${tKey('offline_pending_changes', 'pend.', 'pending')})`
        : '';
      el.innerHTML = `<span class="offline-dot" aria-hidden="true"></span><span>${base}${pend}</span>`;
      el.classList.remove('is-synced');
      el.classList.add('is-visible');
      document.body.classList.add('is-offline');
    } else if (_flushing) {
      const syncTxt = tKey('offline_syncing_msg', 'Sincronizando cambios pendientes...', 'Syncing pending changes...');
      el.innerHTML = `<span class="offline-dot syncing" aria-hidden="true"></span><span>${syncTxt} (${qCount})</span>`;
      el.classList.add('is-synced', 'is-visible');
      document.body.classList.remove('is-offline');
    } else if (transientOnlineMsg) {
      el.innerHTML = `<span class="offline-dot online" aria-hidden="true"></span><span>${transientOnlineMsg}</span>`;
      el.classList.add('is-synced', 'is-visible');
      document.body.classList.remove('is-offline');
      _bannerTimer = setTimeout(() => {
        el.classList.remove('is-visible', 'is-synced');
      }, 2800);
    } else if (qCount > 0) {
      const pendTxt = tKey('offline_pending_retry', 'Cambios por sincronizar', 'Changes waiting to sync');
      el.innerHTML = `<span class="offline-dot syncing" aria-hidden="true"></span><span>${pendTxt} (${qCount})</span>`;
      el.classList.add('is-synced', 'is-visible');
      document.body.classList.remove('is-offline');
    } else {
      el.classList.remove('is-visible', 'is-synced');
      document.body.classList.remove('is-offline');
    }
  }

  async function flushQueue() {
    if (_flushing || !_isOnline) return { flushed: 0, remaining: readQueue().length };
    if (!window.SERVER_API) return { flushed: 0, remaining: readQueue().length };

    const queue = readQueue();
    if (!queue.length) return { flushed: 0, remaining: 0 };

    _flushing = true;
    updateBanner();

    const remaining = [];
    let flushed = 0;

    for (let i = 0; i < queue.length; i++) {
      const item = queue[i];
      const fn = window.SERVER_API[item.op];
      if (typeof fn !== 'function') continue;

      try {
        const res = await fn.apply(window.SERVER_API, item.args || []);
        if (res && res.exito === false && isNetworkError(res.error)) {
          remaining.push(item, ...queue.slice(i + 1));
          break;
        }
        flushed++;
      } catch (err) {
        if (isNetworkError(err)) {
          remaining.push(item, ...queue.slice(i + 1));
          break;
        }
      }
    }

    writeQueue(remaining);
    _flushing = false;

    if (flushed > 0) {
      const msg = tKey(
        'offline_synced_done',
        `Conexión restaurada · ${flushed} cambio(s) sincronizado(s)`,
        `Back online · ${flushed} change(s) synced`
      ).replace('{count}', String(flushed));
      updateBanner(msg);
      if (typeof window.cargarRegistros === 'function' && window.estado && window.estado.userEmail) {
        window.cargarRegistros();
      }
      if (typeof window.cargarWatchlist === 'function' && window.estado && window.estado.userEmail) {
        window.cargarWatchlist();
      }
    } else {
      updateBanner();
    }

    return { flushed, remaining: remaining.length };
  }

  function setOnlineState(connected, silentInit) {
    const next = !!connected;
    const changed = next !== _isOnline;
    _isOnline = next;
    window.MEDIARY_ONLINE = _isOnline;

    if (!_isOnline) {
      updateBanner();
      if (!silentInit && changed && typeof window.mostrarToastPersonalizado === 'function') {
        window.mostrarToastPersonalizado(
          tKey('offline_toast_lost', 'Sin conexión. Puedes seguir consultando tu biblioteca.', 'Offline. You can still browse your library.')
        );
      }
    } else if (changed && !silentInit) {
      const pending = readQueue().length;
      if (pending > 0) {
        flushQueue();
      } else {
        updateBanner(tKey('offline_back_online', 'Conexión restaurada', 'Back online'));
        if (typeof window.recargarYSincronizarApp === 'function' && window.estado && window.estado.userEmail) {
          window.recargarYSincronizarApp(false);
        }
      }
    } else {
      updateBanner();
    }
  }

  function onResume() {
    const onlineNow = (typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean') ? navigator.onLine : _isOnline;
    _isOnline = onlineNow;
    window.MEDIARY_ONLINE = _isOnline;
    if (_isOnline && readQueue().length > 0) {
      flushQueue();
    } else {
      updateBanner();
    }
  }

  const QUEUEABLE_OPS = new Set([
    'guardarRegistro',
    'actualizarRegistro',
    'eliminarRegistro',
    'guardarEnWatchlist',
    'eliminarDeWatchlist'
  ]);

  function queueIfOffline(op, args) {
    if (!QUEUEABLE_OPS.has(op)) return null;
    if (_isOnline) return null;
    const safeArgs = (args || []).map(a => {
      try { return JSON.parse(JSON.stringify(a)); } catch (_) { return a; }
    });
    const optimisticRes = applyOptimistic(op, safeArgs);
    if (op === 'guardarRegistro' && optimisticRes && optimisticRes.id && safeArgs[0] && typeof safeArgs[0] === 'object') {
      safeArgs[0].id = optimisticRes.id;
    }
    enqueue(op, safeArgs);
    if (typeof window.mostrarToastPersonalizado === 'function') {
      window.mostrarToastPersonalizado(
        tKey('offline_saved_queued', 'Guardado sin conexión · se sincronizará al volver internet', 'Saved offline · will sync when back online')
      );
    }
    return optimisticRes || { exito: true, offlineQueued: true };
  }

  function init() {
    window.MEDIARY_ONLINE = _isOnline;
    window.addEventListener('online', () => setOnlineState(true, false));
    window.addEventListener('offline', () => setOnlineState(false, false));
    updateBanner();
    if (_isOnline && readQueue().length > 0) {
      setTimeout(() => { flushQueue(); }, 1800);
    }
  }

  window.MediaryOffline = {
    isOnline: () => _isOnline,
    isNetworkError,
    getPendingCount: () => readQueue().length,
    queueIfOffline,
    flushQueue,
    setOnlineState,
    onResume,
    updateBanner
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
