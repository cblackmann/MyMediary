/* Mediary — js/features/auth.js */
function abrirModalAuthSupabase(modoInicial = 'login') { cambiarModoModalAuth(modoInicial); const errBox = document.getElementById('auth-error-msg'); if (errBox) errBox.style.display = 'none'; document.getElementById('auth-input-email').value = estado.userEmail || '';
document.getElementById('auth-input-pass').value = ''; document.getElementById('auth-input-nick').value = ''; const btnLogout = document.getElementById('btn-auth-logout'); if (btnLogout) btnLogout.style.display = estado.userEmail ? 'inline-block' : 'none';
const savedBox = document.getElementById('auth-saved-accounts-box'); const savedList = document.getElementById('auth-saved-accounts-list'); try { const cuentas = JSON.parse((localStorage.getItem('Mediary_saved_accounts_v1') || localStorage.getItem('MyMediary_saved_accounts_v1')) || '[]'); if (cuentas.length && savedBox && savedList) {
savedBox.style.display = 'block'; savedList.innerHTML = ''; cuentas.forEach(c => { const b = document.createElement('button'); b.type = 'button'; b.className = `subtab-btn ${c.email === estado.userEmail ? 'active' : ''}`;
b.style.cssText = 'padding:5px 10px; font-size:0.76rem; display:inline-flex; align-items:center; gap:5px;';
b.innerHTML = `<span>${c.avatar && !c.avatar.startsWith('data:') && !c.avatar.startsWith('http') ? c.avatar : ''}</span><span>${c.nickname}</span><span style="opacity:0.7; font-size:0.7rem;">(${c.email})</span>`; b.onclick = () => { document.getElementById('auth-input-email').value = c.email;
document.getElementById('auth-input-pass').focus(); }; savedList.appendChild(b); }); } else if (savedBox) { savedBox.style.display = 'none'; }
} catch (e) {}
document.getElementById('modal-auth-supabase').style.display = 'flex'; }
function cerrarModalAuthSupabase() { const p = document.getElementById('auth-input-pass'); if (p) p.value = ''; document.getElementById('modal-auth-supabase').style.display = 'none'; }
function cambiarModoModalAuth(modo) { estado.modoAuthModal = modo; document.getElementById('btn-auth-tab-login')?.classList.toggle('active', modo === 'login'); document.getElementById('btn-auth-tab-registro')?.classList.toggle('active', modo === 'registro');
const grpNick = document.getElementById('auth-group-nick'); if (grpNick) grpNick.style.display = modo === 'registro' ? 'block' : 'none'; const btnSub = document.getElementById('btn-auth-submit');
const isEn = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en');
if (btnSub) btnSub.textContent = modo === 'registro' ? (isEn ? 'Create Supabase account' : 'Crear cuenta en Supabase') : (isEn ? 'Sign in to my account' : 'Entrar a mi cuenta'); const errBox = document.getElementById('auth-error-msg'); if (errBox) errBox.style.display = 'none'; }
function mostrarErrorAuth(msg) { const errBox = document.getElementById('auth-error-msg'); if (errBox) { errBox.textContent = msg; errBox.style.display = 'block'; }
}
function abrirModalConectarGoogle() {
  const m = document.getElementById('modal-conectar-google');
  if (!m) return;
  const err = document.getElementById('google-direct-error-msg');
  if (err) err.style.display = 'none';

  const emInput = document.getElementById('google-direct-input-email');
  const emPadre = document.getElementById('auth-input-email');
  if (emInput) {
    emInput.value = (emPadre && emPadre.value.trim()) ? emPadre.value.trim() : '';
  }

  const boxSaved = document.getElementById('google-saved-accounts-box');
  const listSaved = document.getElementById('google-saved-accounts-list');
  const isEn = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en');
  try {
    const raw = (localStorage.getItem('Mediary_saved_accounts_v1') || localStorage.getItem('MyMediary_saved_accounts_v1')) || '[]';
    const cuentas = JSON.parse(raw);
    if (cuentas && cuentas.length && boxSaved && listSaved) {
      boxSaved.style.display = 'block';
      listSaved.innerHTML = '';
      cuentas.forEach(c => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'subtab-btn';
        b.style.cssText = 'padding:7px 12px; font-size:0.8rem; display:flex; align-items:center; justify-content:space-between; width:100%; text-align:left; border-radius:3px; margin-bottom:4px;';
        const txtConectar = isEn ? 'Connect ›' : 'Conectar ›';
        b.innerHTML = `
          <span style="display:flex; align-items:center; gap:8px;">
            <span>${c.avatar && !c.avatar.startsWith('data:') && !c.avatar.startsWith('http') ? c.avatar : '🦊'}</span>
            <strong>${c.nickname || c.email}</strong>
            <span style="opacity:0.65; font-size:0.74rem;">(${c.email})</span>
          </span>
          <span style="font-size:0.72rem; color:var(--accent); font-weight:700;">${txtConectar}</span>
        `;
        b.onclick = () => {
          if (emInput) emInput.value = c.email;
          ejecutarConexionDirectaGoogle(c.email);
        };
        listSaved.appendChild(b);
      });
    } else if (boxSaved) {
      boxSaved.style.display = 'none';
    }
  } catch (_) {
    if (boxSaved) boxSaved.style.display = 'none';
  }

  m.style.display = 'flex';
  setTimeout(() => {
    if (emInput) emInput.focus();
  }, 100);
}
window.abrirModalConectarGoogle = abrirModalConectarGoogle;

function cerrarModalConectarGoogle() {
  const m = document.getElementById('modal-conectar-google');
  if (m) m.style.display = 'none';
}
window.cerrarModalConectarGoogle = cerrarModalConectarGoogle;

function ejecutarConexionDirectaGoogle(emailForzado = null) {
  const isEn = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en');
  let email = emailForzado;
  if (!email) {
    const inp = document.getElementById('google-direct-input-email');
    email = inp ? inp.value.trim().toLowerCase() : '';
  }
  const errBox = document.getElementById('google-direct-error-msg');
  if (errBox) errBox.style.display = 'none';

  if (!email) {
    if (errBox) {
      errBox.textContent = isEn ? 'Please enter your Google email (@gmail.com).' : 'Por favor ingresa tu correo de Google (@gmail.com).';
      errBox.style.display = 'block';
    }
    return;
  }
  if (!email.includes('@')) {
    email += '@gmail.com';
    const inp = document.getElementById('google-direct-input-email');
    if (inp) inp.value = email;
  }

  const btn = document.getElementById('btn-submit-google-directo');
  const txtOrig = btn ? btn.innerHTML : '';
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = `<span>${isEn ? 'Connecting...' : 'Conectando...'}</span>`;
  }

  const passEscrita = document.getElementById('auth-input-pass')?.value || '';
  google.script.run
    .withSuccessHandler(res => {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = txtOrig;
      }
      if (res && res.exito) {
        cerrarModalConectarGoogle();
        cerrarModalAuthSupabase();
        aplicarSesionExitosa(res, true);
        if (typeof mostrarToastPersonalizado === 'function') {
          mostrarToastPersonalizado(isEn ? 'Google account connected!' : '¡Cuenta de Google conectada!');
        }
      } else {
        if (errBox) {
          errBox.textContent = res?.error || (isEn ? 'Could not connect with Google account.' : 'No se pudo conectar con la cuenta de Google.');
          errBox.style.display = 'block';
        }
      }
    })
    .withFailureHandler(err => {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = txtOrig;
      }
      if (errBox) {
        errBox.textContent = (isEn ? 'Connection error: ' : 'Error de conexión: ') + (err?.message || err);
        errBox.style.display = 'block';
      }
    })
    .iniciarSesionConGoogle(email, passEscrita);
}
window.ejecutarConexionDirectaGoogle = ejecutarConexionDirectaGoogle;

const MEDIARY_SB_AUTH_URL = 'https://cpksupowjteqilsiklde.supabase.co/auth/v1';
const MEDIARY_SB_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNwa3N1cG93anRlcWlsc2lrbGRlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM0NzIxMTUsImV4cCI6MjEwOTA0ODExNX0.-ojqwNdX7wXkCUGDU6wHComRNi2Uy-XrWket6zeEAVU';
const MEDIARY_NATIVE_OAUTH_CALLBACK = 'io.github.cblackmann.mediary://auth-callback';

function obtenerGoogleOAuthRedirectUri() {
  if (window.MediaryNative && typeof window.MediaryNative.isNative === 'function' && window.MediaryNative.isNative()) {
    return MEDIARY_NATIVE_OAUTH_CALLBACK;
  }
  let base = window.location.origin + window.location.pathname;
  if (base.endsWith('index.html')) base = base.slice(0, -10);
  if (!base.endsWith('/')) base += '/';
  return base;
}

async function iniciarFlujoGoogleOAuthOficial() {
  const isEn = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en');
  const errBox = document.getElementById('auth-error-msg');
  if (errBox) errBox.style.display = 'none';

  const btn = document.getElementById('btn-auth-google-oauth');
  const txtEl = document.getElementById('txt-auth-google-btn');
  const origTxt = txtEl ? txtEl.textContent : '';
  if (btn) btn.disabled = true;
  if (txtEl) txtEl.textContent = isEn ? 'Opening Google...' : 'Abriendo Google...';

  try {
    // Verificar primero si el proveedor Google está habilitado en Supabase Auth
    const settingsRes = await fetch(`${MEDIARY_SB_AUTH_URL}/settings`, {
      headers: { apikey: MEDIARY_SB_ANON_KEY }
    });
    if (settingsRes.ok) {
      const settings = await settingsRes.json();
      if (!settings?.external?.google) {
        mostrarErrorAuth(
          isEn
            ? 'Official Google Sign-In is not enabled yet in Supabase (Authentication → Providers → Google).'
            : 'El inicio de sesión oficial con Google aún no está activado en Supabase (Authentication → Providers → Google).'
        );
        return;
      }
    }

    const redirectTo = obtenerGoogleOAuthRedirectUri();
    const authUrl = `${MEDIARY_SB_AUTH_URL}/authorize?provider=google&redirect_to=${encodeURIComponent(redirectTo)}&prompt=select_account`;

    if (window.MediaryNative && typeof window.MediaryNative.isNative === 'function' && window.MediaryNative.isNative()) {
      const Browser = window.MediaryNative.getPlugin && window.MediaryNative.getPlugin('Browser');
      if (Browser && typeof Browser.open === 'function') {
        await Browser.open({ url: authUrl });
        return;
      }
    }
    window.location.href = authUrl;
  } catch (err) {
    mostrarErrorAuth(
      (isEn ? 'Could not start Google Sign-In: ' : 'No se pudo iniciar sesión con Google: ') + (err?.message || err)
    );
  } finally {
    if (btn) btn.disabled = false;
    if (txtEl) txtEl.textContent = origTxt || (isEn ? 'Continue with Google account' : 'Continuar con cuenta de Google');
  }
}
window.iniciarFlujoGoogleOAuthOficial = iniciarFlujoGoogleOAuthOficial;

async function procesarRetornoGoogleOAuth(rawUrl = null) {
  const isEn = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en');
  try {
    const sourceUrl = rawUrl || window.location.href;
    if (!sourceUrl) return false;

    let hashStr = '';
    let searchStr = '';
    try {
      const parsed = new URL(sourceUrl);
      hashStr = (parsed.hash || '').replace(/^#/, '');
      searchStr = (parsed.search || '').replace(/^\?/, '');
    } catch (_) {
      const hashIdx = sourceUrl.indexOf('#');
      if (hashIdx >= 0) hashStr = sourceUrl.slice(hashIdx + 1);
      const qIdx = sourceUrl.indexOf('?');
      if (qIdx >= 0) searchStr = sourceUrl.slice(qIdx + 1, hashIdx >= 0 ? hashIdx : undefined);
    }

    const hashParams = new URLSearchParams(hashStr);
    const searchParams = new URLSearchParams(searchStr);
    const accessToken = hashParams.get('access_token') || searchParams.get('access_token');
    const oauthErr = hashParams.get('error_description') || searchParams.get('error_description') || hashParams.get('error') || searchParams.get('error');

    if (oauthErr && !accessToken) {
      if (!rawUrl && window.history && window.history.replaceState) {
        window.history.replaceState({}, document.title, window.location.origin + window.location.pathname);
      }
      if (typeof mostrarToastPersonalizado === 'function') {
        mostrarToastPersonalizado((isEn ? 'Google sign-in error: ' : 'Error al iniciar con Google: ') + decodeURIComponent(oauthErr));
      }
      return false;
    }

    if (!accessToken) return false;

    // Verificar el token directamente con Supabase Auth
    const userRes = await fetch(`${MEDIARY_SB_AUTH_URL}/user`, {
      headers: {
        apikey: MEDIARY_SB_ANON_KEY,
        Authorization: `Bearer ${accessToken}`
      }
    });
    if (!userRes.ok) return false;
    const authUser = await userRes.json();
    const verifiedEmail = String(authUser?.email || '').trim().toLowerCase();
    if (!verifiedEmail) return false;

    const meta = authUser?.user_metadata || {};
    const verifiedNick = meta.full_name || meta.name || verifiedEmail.split('@')[0];
    const verifiedAvatar = meta.avatar_url || meta.picture || '🦊';

    // Limpiar tokens de la URL en web
    if (!rawUrl && window.history && window.history.replaceState) {
      window.history.replaceState({}, document.title, window.location.origin + window.location.pathname);
    }

    google.script.run
      .withSuccessHandler(res => {
        if (res && res.exito) {
          cerrarModalConectarGoogle();
          cerrarModalAuthSupabase();
          aplicarSesionExitosa(res, true);
        } else {
          mostrarErrorAuth(res?.error || (isEn ? 'Could not load profile.' : 'No se pudo cargar tu perfil.'));
        }
      })
      .withFailureHandler(err => {
        mostrarErrorAuth((isEn ? 'Connection error: ' : 'Error de conexión: ') + (err?.message || err));
      })
      .autenticarUsuarioSupabase({
        modo: 'google',
        email: verifiedEmail,
        nickname: verifiedNick,
        avatar: verifiedAvatar
      });

    return true;
  } catch (err) {
    console.error('Error procesando retorno Google OAuth:', err);
    return false;
  }
}
window.procesarRetornoGoogleOAuth = procesarRetornoGoogleOAuth;

function iniciarFlujoGoogleAuth() {
  iniciarFlujoGoogleOAuthOficial();
}
function enviarFormularioAuthSupabase() { const isEn = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en'); const email = document.getElementById('auth-input-email').value.trim().toLowerCase(); const password = document.getElementById('auth-input-pass').value; const nickname = document.getElementById('auth-input-nick').value.trim();
if (!email) return mostrarErrorAuth(isEn ? 'Please enter your email (e.g. user@gmail.com) or username.' : 'Por favor escribe tu correo (ej. usuario@gmail.com) o nombre de usuario.'); const btn = document.getElementById('btn-auth-submit'); const txtOrig = btn.textContent; btn.textContent = isEn ? 'Verifying on Supabase...' : 'Verificando en Supabase... '; btn.disabled = true;
google.script.run.withSuccessHandler(res => { btn.textContent = txtOrig; btn.disabled = false; if (res && res.exito) { aplicarSesionExitosa(res, true); } else { mostrarErrorAuth(res?.error || (isEn ? 'Error authenticating with Supabase.' : 'Error al autenticar con Supabase.')); }
}).withFailureHandler(err => { btn.textContent = txtOrig; btn.disabled = false; mostrarErrorAuth((isEn ? 'Network error: ' : 'Error de red: ') + (err?.message || err)); }).autenticarUsuarioSupabase({ modo: estado.modoAuthModal, email, password, nickname }); }
function cerrarSesionUsuarioActual() { const isEn = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en'); estado.userEmail = ''; estado.registros = []; estado.watchlist = [];
perfilUsuario = { nickname: isEn ? 'Guest' : 'Invitado', bio: isEn ? 'Sign in to view your collections in Supabase' : 'Inicia sesión para ver tus colecciones en Supabase ', avatar: '', emailGoogle: '', logueadoGoogle: false, favoritos: {}, favoritosOcultos: {}, portada: 'predeterminada', personajeFavorito: null, cancionFavorita: null };
try { localStorage.removeItem('Mediary_active_user_v1'); localStorage.removeItem('MyMediary_active_user_v1'); localStorage.removeItem('Mediary_perfil_v1'); localStorage.removeItem('MyMediary_perfil_v1'); } catch (e) {}
if (typeof limpiarDatosCuentaEnDispositivo_ === 'function') limpiarDatosCuentaEnDispositivo_();
if (typeof actualizarUISpotify === 'function') actualizarUISpotify();
if (typeof actualizarUILastFm === 'function') actualizarUILastFm();
if (typeof actualizarUIPlayStation === 'function') actualizarUIPlayStation();
if (typeof actualizarUISteam === 'function') actualizarUISteam();
if (typeof renderizarAppsVinculadasConfig === 'function') renderizarAppsVinculadasConfig();
if (typeof renderizarEscuchandoAhoraInicio === 'function') renderizarEscuchandoAhoraInicio(false);
if (typeof renderizarPlayStationNowPlayingInicio === 'function') renderizarPlayStationNowPlayingInicio(false);
renderizarCabeceraPerfil(); if (estado.categoria === 'inicio') renderizarStats(); else if (estado.categoria === 'perfil') { renderizarFavoritosPerfil(); calcularYMostrarEstadisticasPerfil(); }
else if (CONFIG[estado.categoria]) { if (esSubcategoriaWatchlist(estado.subcategoria)) renderizarWatchlist(); else filtrarYMostrarHistorial(); }
document.getElementById('auth-input-email').value = ''; document.getElementById('auth-input-pass').value = ''; document.getElementById('btn-auth-logout').style.display = 'none'; mostrarToastPersonalizado(isEn ? 'Signed out. You can log in with another account.' : 'Sesión cerrada. Puedes ingresar con otra cuenta.'); }
function conectarCuentaGoogle() { abrirModalAuthSupabase('login'); }
function ejecutarMigracionSheetsASupabase() { const isEn = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en'); if (!estado.userEmail) { abrirModalAuthSupabase('login'); return alert(isEn ? 'Please sign in first to migrate your Google Sheets data.' : 'Primero inicia sesión en tu cuenta para migrar tus datos de Google Sheets a ella.'); }
const btn = document.getElementById('btn-migrar-sheets'); const txtOrig = btn ? btn.textContent : ''; if (btn) { btn.textContent = isEn ? 'Migrating from Google Sheets to Supabase...' : ' Migrando desde Google Sheets a Supabase...'; btn.disabled = true; }
google.script.run.withSuccessHandler(res => { if (btn) { btn.textContent = txtOrig; btn.disabled = false; }
if (res && res.exito) { sincronizarPerfilDesdeServidor(); cargarRegistros(); cargarWatchlist(); mostrarToastPersonalizado(isEn ? `Migration successful! ${res.registrosMigrados} records and ${res.watchlistMigrados} watchlist items copied to Supabase.` : ` ¡Migración exitosa! ${res.registrosMigrados} registros y ${res.watchlistMigrados} pendientes copiados a Supabase.`); } else {
alert((isEn ? 'Migration error: ' : 'Error en la migración: ') + (res?.error || (isEn ? 'Unknown' : 'Desconocido'))); }
}).withFailureHandler(err => { if (btn) { btn.textContent = txtOrig; btn.disabled = false; }
alert((userPrefs.lang === 'en' ? 'Error migrating: ' : 'Error al migrar: ') + (err?.message || err)); }).migrarDatosSheetsASupabase(estado.userEmail); }
