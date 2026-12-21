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
