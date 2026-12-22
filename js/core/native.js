/* Mediary — js/core/native.js */
// === PUENTE NATIVO CAPACITOR (Android / iOS) CON DEGRADACIÓN SEGURA EN WEB ===
(function () {
  function getCap() {
    return (typeof window !== 'undefined' && window.Capacitor) ? window.Capacitor : null;
  }

  function isNative() {
    try {
      const cap = getCap();
      if (!cap) return false;
      if (typeof cap.isNativePlatform === 'function') return !!cap.isNativePlatform();
      if (typeof cap.getPlatform === 'function') {
        const p = cap.getPlatform();
        return p === 'android' || p === 'ios';
      }
    } catch (_) {}
    return false;
  }

  function getPlatform() {
    try {
      const cap = getCap();
      if (cap && typeof cap.getPlatform === 'function') return cap.getPlatform();
    } catch (_) {}
    return 'web';
  }

  function getPlugin(name) {
    try {
      const cap = getCap();
      if (cap && cap.Plugins && cap.Plugins[name]) return cap.Plugins[name];
    } catch (_) {}
    return null;
  }

  let _lastBackToastTs = 0;

  async function syncStatusBar(isLight, bgColor) {
    if (!isNative()) return;
    const StatusBar = getPlugin('StatusBar');
    if (!StatusBar) return;
    try {
      // Style enum: 'DARK' = light text on dark background; 'LIGHT' = dark text on light background
      await StatusBar.setStyle({ style: isLight ? 'LIGHT' : 'DARK' });
    } catch (_) {}
    if (bgColor && getPlatform() === 'android') {
      try {
        await StatusBar.setBackgroundColor({ color: bgColor });
      } catch (_) {}
    }
  }

  async function hideSplashScreen() {
    if (!isNative()) return;
    const SplashScreen = getPlugin('SplashScreen');
    if (!SplashScreen || typeof SplashScreen.hide !== 'function') return;
    try {
      await SplashScreen.hide({ fadeOutDuration: 200 });
    } catch (_) {}
  }

  async function openExternal(url) {
    if (!url || typeof url !== 'string') return;
    if (isNative()) {
      const Browser = getPlugin('Browser');
      if (Browser && typeof Browser.open === 'function') {
        try {
          await Browser.open({ url });
          return;
        } catch (_) {}
      }
    }
    try {
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (_) {}
  }

  let _lastBackHandledTs = 0;

  function handleNativeBackButton() {
    const now = Date.now();
    if (now - _lastBackHandledTs < 120) return;
    _lastBackHandledTs = now;

    if (typeof window.manejarBotonAtrasApp === 'function') {
      const result = window.manejarBotonAtrasApp({ fromNative: true });
      if (result && result.handled) return;
      if (result && result.atRoot) {
        const App = getPlugin('App');
        if (now - _lastBackToastTs < 2200) {
          if (App && typeof App.exitApp === 'function') {
            try { App.exitApp(); } catch (_) {}
          }
          return;
        }
        _lastBackToastTs = now;
        const isEn = (typeof window.userPrefs !== 'undefined' && window.userPrefs && window.userPrefs.lang === 'en');
        if (typeof window.mostrarToastPersonalizado === 'function') {
          window.mostrarToastPersonalizado(isEn ? 'Press back again to exit' : 'Presiona atrás nuevamente para salir');
        }
      }
      return;
    }

    // Fallback mínimo si navigation.js aún no cargó
    const overlays = Array.from(document.querySelectorAll('.modal-overlay, .crop-modal-overlay, .modal')).filter(m => {
      const s = window.getComputedStyle(m);
      return s.display !== 'none' && s.visibility !== 'hidden' && s.opacity !== '0';
    });
    if (overlays.length > 0) {
      overlays[overlays.length - 1].style.display = 'none';
      return;
    }
  }

  function bindKeyboardListeners() {
    if (!isNative()) return;
    const Keyboard = getPlugin('Keyboard');
    if (!Keyboard || typeof Keyboard.addListener !== 'function') return;
    try {
      Keyboard.addListener('keyboardWillShow', () => {
        document.body.classList.add('keyboard-open');
      });
      Keyboard.addListener('keyboardDidShow', () => {
        document.body.classList.add('keyboard-open');
      });
      Keyboard.addListener('keyboardWillHide', () => {
        document.body.classList.remove('keyboard-open');
      });
      Keyboard.addListener('keyboardDidHide', () => {
        document.body.classList.remove('keyboard-open');
      });
    } catch (_) {}
  }

  let _appListenersBound = false;
  function bindAppListeners() {
    if (!isNative() || _appListenersBound) return;
    _appListenersBound = true;
    document.addEventListener('backbutton', () => {
      handleNativeBackButton();
    });
    const App = getPlugin('App');
    if (!App || typeof App.addListener !== 'function') return;
    try {
      App.addListener('backButton', () => {
        handleNativeBackButton();
      });
      App.addListener('appStateChange', ({ isActive }) => {
        if (isActive && window.MediaryOffline && typeof window.MediaryOffline.onResume === 'function') {
          window.MediaryOffline.onResume();
        }
      });
      App.addListener('appUrlOpen', ({ url }) => {
        if (url && url.startsWith('io.github.cblackmann.mediary://auth-callback')) {
          const Browser = getPlugin('Browser');
          if (Browser && typeof Browser.close === 'function') {
            Browser.close().catch(() => {});
          }
          if (typeof window.procesarRetornoGoogleOAuth === 'function') {
            window.procesarRetornoGoogleOAuth(url);
          }
        }
      });
    } catch (_) {}
  }

  function bindNetworkListeners() {
    const Network = getPlugin('Network');
    if (!isNative() || !Network) return;
    try {
      if (typeof Network.getStatus === 'function') {
        Network.getStatus().then(status => {
          if (window.MediaryOffline && typeof window.MediaryOffline.setOnlineState === 'function') {
            window.MediaryOffline.setOnlineState(!!status.connected, true);
          }
        }).catch(() => {});
      }
      if (typeof Network.addListener === 'function') {
        Network.addListener('networkStatusChange', status => {
          if (window.MediaryOffline && typeof window.MediaryOffline.setOnlineState === 'function') {
            window.MediaryOffline.setOnlineState(!!status.connected, false);
          }
        });
      }
    } catch (_) {}
  }

  let _notifIdSeq = 1000;
  const DAILY_STREAK_NOTIF_ID = 90021;

  function normPermState(display) {
    if (display === 'granted') return 'granted';
    if (display === 'denied') return 'denied';
    return 'default';
  }

  async function checkNotificationPermission() {
    if (!isNative()) return 'unsupported';
    const LN = getPlugin('LocalNotifications');
    if (!LN || typeof LN.checkPermissions !== 'function') return 'unsupported';
    try {
      const res = await LN.checkPermissions();
      return normPermState(res && res.display);
    } catch (_) {
      return 'default';
    }
  }

  async function requestNotificationPermission() {
    if (!isNative()) return false;
    const LN = getPlugin('LocalNotifications');
    if (!LN || typeof LN.requestPermissions !== 'function') return false;
    try {
      const res = await LN.requestPermissions();
      return (res && res.display === 'granted');
    } catch (_) {
      return false;
    }
  }

  async function showLocalNotification({ title, body, data, id }) {
    if (!isNative()) return false;
    const LN = getPlugin('LocalNotifications');
    if (!LN || typeof LN.schedule !== 'function') return false;
    try {
      const numericId = (typeof id === 'number' && Number.isFinite(id))
        ? Math.abs(Math.floor(id))
        : (_notifIdSeq++ % 2000000);
      await LN.schedule({
        notifications: [{
          id: numericId,
          title: String(title || 'Mediary'),
          body: String(body || ''),
          schedule: { at: new Date(Date.now() + 250) },
          extra: data || {}
        }]
      });
      return true;
    } catch (_) {
      return false;
    }
  }

  async function scheduleDailyStreakReminder(enabled) {
    if (!isNative()) return false;
    const LN = getPlugin('LocalNotifications');
    if (!LN) return false;
    try {
      if (typeof LN.cancel === 'function') {
        await LN.cancel({ notifications: [{ id: DAILY_STREAK_NOTIF_ID }] });
      }
      if (!enabled) return true;
      const perm = await checkNotificationPermission();
      if (perm !== 'granted') return false;
      const isEn = (typeof window.userPrefs !== 'undefined' && window.userPrefs && window.userPrefs.lang === 'en');
      await LN.schedule({
        notifications: [{
          id: DAILY_STREAK_NOTIF_ID,
          title: isEn ? 'Keep your Mediary streak alive' : 'Mantén tu racha en Mediary',
          body: isEn
            ? "Log today's reading, music, movie, or game before the day ends!"
            : '¡Registra tu lectura, disco, película o juego de hoy antes de que termine el día!',
          schedule: {
            on: { hour: 21, minute: 0 },
            repeats: true,
            allowWhileIdle: true
          },
          extra: { tipo: 'racha' }
        }]
      });
      return true;
    } catch (_) {
      return false;
    }
  }

  function bindNotificationListeners() {
    if (!isNative()) return;
    const LN = getPlugin('LocalNotifications');
    if (!LN || typeof LN.addListener !== 'function') return;
    try {
      LN.addListener('localNotificationActionPerformed', () => {
        if (typeof window.abrirModalNotificaciones === 'function') {
          window.abrirModalNotificaciones();
        }
      });
    } catch (_) {}
  }

  function initNative() {
    if (!isNative()) return;
    document.documentElement.classList.add('is-capacitor', 'is-platform-' + getPlatform());

    // Ocultar UI de instalación PWA cuando ya estamos en app nativa
    const wrapPwa = document.getElementById('cfg-install-pwa-wrap');
    if (wrapPwa) wrapPwa.style.display = 'none';

    // Sincronizar barra de estado con el tema actual
    const t = document.documentElement.getAttribute('data-theme') || '';
    const isLight = t.endsWith('-light');
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || (isLight ? '#F7F9FA' : '#090C0F');
    syncStatusBar(isLight, bg);

    bindAppListeners();
    bindKeyboardListeners();
    bindNetworkListeners();
    bindNotificationListeners();

    // Ocultar SplashScreen cuando la UI haya renderizado
    requestAnimationFrame(() => {
      setTimeout(hideSplashScreen, 150);
    });
  }

  function stripDataUrlPrefix(dataUrl) {
    const s = String(dataUrl || '');
    const idx = s.indexOf(',');
    return idx !== -1 ? s.slice(idx + 1) : s;
  }

  async function saveImageFile(filename, dataUrl) {
    if (!isNative()) return { ok: false, unsupported: true };
    const Filesystem = getPlugin('Filesystem');
    if (!Filesystem || typeof Filesystem.writeFile !== 'function') {
      return { ok: false, unsupported: true };
    }
    const cleanName = String(filename || 'mediary-rewatch.png').replace(/[^a-zA-Z0-9._-]/g, '_');
    const base64Data = stripDataUrlPrefix(dataUrl);
    if (!base64Data) return { ok: false, error: 'empty_data' };

    try {
      const res = await Filesystem.writeFile({
        path: cleanName,
        data: base64Data,
        directory: 'DOCUMENTS',
        recursive: true
      });
      return { ok: true, uri: res && res.uri ? res.uri : '', path: cleanName, directory: 'DOCUMENTS' };
    } catch (err) {
      // Fallback: guardar en CACHE y abrir selector nativo para que el usuario la guarde
      try {
        const cacheRes = await Filesystem.writeFile({
          path: cleanName,
          data: base64Data,
          directory: 'CACHE',
          recursive: true
        });
        return { ok: true, uri: cacheRes && cacheRes.uri ? cacheRes.uri : '', path: cleanName, directory: 'CACHE', needsShare: true };
      } catch (err2) {
        return { ok: false, error: String(err2 || err) };
      }
    }
  }

  async function shareImageFile(filename, dataUrl, title) {
    if (!isNative()) return { ok: false, unsupported: true };
    const Filesystem = getPlugin('Filesystem');
    const Share = getPlugin('Share');
    if (!Filesystem || !Share || typeof Filesystem.writeFile !== 'function' || typeof Share.share !== 'function') {
      return { ok: false, unsupported: true };
    }
    const cleanName = String(filename || 'mediary-rewatch.png').replace(/[^a-zA-Z0-9._-]/g, '_');
    const base64Data = stripDataUrlPrefix(dataUrl);
    if (!base64Data) return { ok: false, error: 'empty_data' };

    try {
      const res = await Filesystem.writeFile({
        path: cleanName,
        data: base64Data,
        directory: 'CACHE',
        recursive: true
      });
      const uri = res && res.uri ? res.uri : '';
      if (!uri) return { ok: false, error: 'no_uri' };
      await Share.share({
        title: title || 'Mediary Rewatch',
        files: [uri],
        dialogTitle: title || 'Mediary Rewatch'
      });
      return { ok: true, uri };
    } catch (err) {
      const msg = String(err && (err.message || err) || '').toLowerCase();
      if (msg.includes('cancel') || msg.includes('dismiss') || msg.includes('abort')) {
        return { ok: false, cancelled: true };
      }
      return { ok: false, error: String(err) };
    }
  }

  window.MediaryNative = {
    isNative,
    getPlatform,
    getPlugin,
    syncStatusBar,
    hideSplashScreen,
    openExternal,
    checkNotificationPermission,
    requestNotificationPermission,
    showLocalNotification,
    scheduleDailyStreakReminder,
    saveImageFile,
    shareImageFile,
    init: initNative
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initNative);
  } else {
    initNative();
  }
})();
