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

  function handleNativeBackButton() {
    // 1. Cerrar dropdowns de calendario abiertos
    const ddsAbiertos = Array.from(
      document.querySelectorAll('.cal-dd-menu.open, .cal-dd-menu.show, .custom-year-menu.show')
    );
    if (ddsAbiertos.length > 0) {
      if (typeof window.cerrarDropdownsCalendario === 'function') window.cerrarDropdownsCalendario();
      ddsAbiertos.forEach(d => {
        d.classList.remove('open');
        d.classList.remove('show');
      });
      return;
    }

    // 2. Cerrar modal/overlay superior visible
    const overlaysAbiertos = Array.from(
      document.querySelectorAll('.modal-overlay, .crop-modal-overlay, .modal')
    ).filter(m => {
      if (!m) return false;
      const s = window.getComputedStyle(m);
      return s.display !== 'none' && s.visibility !== 'hidden' && s.opacity !== '0';
    });
    if (overlaysAbiertos.length > 0) {
      overlaysAbiertos.sort((a, b) => {
        const za = parseInt(window.getComputedStyle(a).zIndex, 10) || 0;
        const zb = parseInt(window.getComputedStyle(b).zIndex, 10) || 0;
        return zb - za;
      });
      const topOverlay = overlaysAbiertos[0];
      if (typeof window.cerrarModalGenerico === 'function') {
        window.cerrarModalGenerico(topOverlay);
      } else {
        topOverlay.style.display = 'none';
      }
      return;
    }

    // 3. Si no estamos en inicio, volver atrás en navegación
    const catActual = (typeof window.estado !== 'undefined' && window.estado && window.estado.categoria)
      ? window.estado.categoria
      : 'inicio';

    if (catActual !== 'inicio') {
      const principales = ['inicio', 'discover', 'listas', 'amigos', 'perfil'];
      if (principales.includes(catActual) && typeof window.irInicio === 'function') {
        window.irInicio(false);
      } else if (Array.isArray(window.appNavHistory) && window.appNavHistory.length > 1) {
        window.appNavHistory.pop();
        const prev = window.appNavHistory[window.appNavHistory.length - 1] || 'inicio';
        if (typeof window.ejecutarCambioVista === 'function') window.ejecutarCambioVista(prev);
        else if (typeof window.irInicio === 'function') window.irInicio(false);
      } else if (typeof window.irInicio === 'function') {
        window.irInicio(false);
      }
      return;
    }

    // 4. Doble toque en inicio para salir
    const now = Date.now();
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

  function bindAppListeners() {
    if (!isNative()) return;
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

    // Ocultar SplashScreen cuando la UI haya renderizado
    requestAnimationFrame(() => {
      setTimeout(hideSplashScreen, 150);
    });
  }

  window.MediaryNative = {
    isNative,
    getPlatform,
    getPlugin,
    syncStatusBar,
    hideSplashScreen,
    openExternal,
    init: initNative
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initNative);
  } else {
    initNative();
  }
})();
