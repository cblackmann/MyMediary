/* Mediary — js/features/catalog.js */

// [Unificado] obtenerFechaHoyStr() se encuentra disponible globalmente
let regPrecisionInicio = 'dia';
let regPrecisionFin = 'dia';
let regPrecisionActual = 'dia';

// --- CALENDARIO INTERACTIVO MEDIARY ---
let calSeccionActiva = 'inicio'; // 'inicio' | 'fin'
let calModoActivo = 'dia'; // 'dia' | 'mes' | 'anio'
let calAnioVisual = new Date().getFullYear();
let calMesVisual = new Date().getMonth(); // 0-11
let calDiaVisual = new Date().getDate();
let calValorPendiente = '';

const ICONS_CAL_MODO = {
  dia: `<svg class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px;"><path d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 9v7.5"/></svg>`,
  mes: `<svg class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px;"><path d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 9v7.5M8.25 12h1.5m3 0h1.5m3 0h1.5m-9 3.75h1.5m3 0h1.5m3 0h1.5"/></svg>`,
  anio: `<svg class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px;"><path d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>`
};

function abrirCalendarioMediary(seccion = 'inicio') {
  calSeccionActiva = seccion;
  cerrarMenuModoCalendario();

  const chkNoId = seccion === 'inicio' ? 'chk-no-fecha' : (seccion === 'fin' ? 'chk-no-fecha-fin' : (seccion === 'edit-inicio' ? 'chk-no-fecha-edit-inicio' : (seccion === 'edit-fin' ? 'chk-no-fecha-edit-fin' : (seccion === 'swipe-reg' ? 'chk-no-fecha-swipe-reg' : (seccion === 'spotify-disco' ? 'chk-no-fecha-spotify-disco' : '')))));
  const chkNo = chkNoId ? document.getElementById(chkNoId) : null;
  if (chkNo && chkNo.checked) {
    chkNo.checked = false;
  }
  const btnTrigger = document.getElementById(`btn-trigger-fecha-${seccion}`);
  if (btnTrigger) {
    btnTrigger.classList.remove('disabled');
  }

  const inp = document.getElementById(`input-fecha-${seccion}`);
  const valActual = (inp?.value || '').trim();
  const hoy = new Date();

  // Deducir modo y fecha visual a partir del valor actual
  const mesesEsList = (typeof NOMBRES_MESES_ES !== 'undefined') ? NOMBRES_MESES_ES : ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
  const mesesEnList = (typeof NOMBRES_MESES_EN !== 'undefined') ? NOMBRES_MESES_EN : ['January','February','March','April','May','June','July','August','September','October','November','December'];

  if (!valActual || valActual === 'Sin fecha' || esEnProgresoTexto(valActual)) {
    calAnioVisual = hoy.getFullYear();
    calMesVisual = hoy.getMonth();
    calDiaVisual = hoy.getDate();
    calModoActivo = 'dia';
  } else if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(valActual)) {
    const parts = valActual.split('/');
    calDiaVisual = parseInt(parts[0], 10) || hoy.getDate();
    calMesVisual = (parseInt(parts[1], 10) - 1);
    if (isNaN(calMesVisual) || calMesVisual < 0 || calMesVisual > 11) calMesVisual = hoy.getMonth();
    calAnioVisual = parseInt(parts[2], 10) || hoy.getFullYear();
    calModoActivo = 'dia';
  } else if (/^\d{4}$/.test(valActual)) {
    calAnioVisual = parseInt(valActual, 10) || hoy.getFullYear();
    calModoActivo = 'anio';
  } else {
    // Posible "Mes YYYY"
    const mAnio = valActual.match(/\b(20\d{2}|19\d{2})\b/);
    if (mAnio) calAnioVisual = parseInt(mAnio[1], 10);
    const lLower = valActual.toLowerCase();
    let mesDetectado = -1;
    for (let i = 0; i < 12; i++) {
      if (lLower.includes(mesesEsList[i].toLowerCase()) || lLower.includes(mesesEnList[i].toLowerCase())) {
        mesDetectado = i;
        break;
      }
    }
    calMesVisual = mesDetectado !== -1 ? mesDetectado : hoy.getMonth();
    calModoActivo = 'mes';
  }

  const l = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en') ? 'en' : 'es';
  calValorPendiente = (!valActual || valActual === 'Sin fecha' || esEnProgresoTexto(valActual)) ? '' : valActual;
  const btnNoReg = document.getElementById('btn-cal-no-reg');
  const btnHoy = document.getElementById('btn-cal-hoy');
  const btnSave = document.getElementById('btn-cal-guardar');
  if (btnNoReg) btnNoReg.textContent = l === 'en' ? 'Skip' : 'No registrar';
  if (btnHoy) btnHoy.textContent = l === 'en' ? 'Today' : 'Hoy';
  if (btnSave) btnSave.textContent = l === 'en' ? 'Save' : 'Guardar';

  actualizarBotonModoCalendario();
  renderizarCalendarioMediary();

  const modal = document.getElementById('modal-calendario-mediary');
  if (modal) {
    modal.classList.add('is-open');
    modal.style.display = 'flex';
  }
}
window.abrirCalendarioMediary = abrirCalendarioMediary;

function cerrarCalendarioMediary(e) {
  if (e && e.stopPropagation) e.stopPropagation();
  cerrarMenuModoCalendario();
  const modal = document.getElementById('modal-calendario-mediary');
  if (modal) {
    modal.classList.remove('is-open');
    modal.style.display = 'none';
  }
}
window.cerrarCalendarioMediary = cerrarCalendarioMediary;

function toggleMenuModoPickerCalendario(e) {
  if (e) {
    if (e.preventDefault) e.preventDefault();
    if (e.stopPropagation) e.stopPropagation();
  }
  const dd = document.getElementById('cal-mode-dropdown');
  const btn = document.getElementById('btn-cal-mode');
  const chev = document.getElementById('cal-mode-chevron');
  if (!dd) return;

  const isOpen = (dd.style.display === 'flex');
  if (isOpen) {
    cerrarMenuModoPickerCalendario();
  } else {
    dd.style.display = 'flex';
    if (btn) btn.setAttribute('aria-expanded', 'true');
    if (chev) chev.style.transform = 'rotate(180deg)';
  }
}
window.toggleMenuModoPickerCalendario = toggleMenuModoPickerCalendario;
window.toggleMenuModoCalendario = toggleMenuModoPickerCalendario;
window.abrirMenuModoCalendario = toggleMenuModoPickerCalendario;

function cerrarMenuModoPickerCalendario() {
  const dd = document.getElementById('cal-mode-dropdown');
  const btn = document.getElementById('btn-cal-mode');
  const chev = document.getElementById('cal-mode-chevron');
  if (dd) dd.style.display = 'none';
  if (btn) btn.setAttribute('aria-expanded', 'false');
  if (chev) chev.style.transform = 'rotate(0deg)';
}
window.cerrarMenuModoPickerCalendario = cerrarMenuModoPickerCalendario;
window.cerrarMenuModoCalendario = cerrarMenuModoPickerCalendario;
window.ocultarDropdownModoCalendario = cerrarMenuModoPickerCalendario;

function seleccionarModoPickerCalendario(modo, e) {
  if (e) {
    if (e.preventDefault) e.preventDefault();
    if (e.stopPropagation) e.stopPropagation();
  }
  calModoActivo = modo;
  cerrarMenuModoPickerCalendario();
  actualizarBotonModoCalendario();
  renderizarCalendarioMediary();
}
window.seleccionarModoPickerCalendario = seleccionarModoPickerCalendario;
window.seleccionarModoCalendario = seleccionarModoPickerCalendario;

function alternarModoCalendario(e) {
  toggleMenuModoPickerCalendario(e);
}
window.alternarModoCalendario = alternarModoCalendario;

function actualizarBotonModoCalendario() {
  const txt = document.getElementById('txt-cal-mode');
  const ico = document.getElementById('ico-cal-mode');
  const l = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en') ? 'en' : 'es';

  if (ico) {
    ico.innerHTML = ICONS_CAL_MODO[calModoActivo] || ICONS_CAL_MODO.dia;
  }

  const modeLabels = {
    dia: (typeof t === 'function' && t('cal_mode_exact')) ? t('cal_mode_exact') : (l === 'en' ? 'Date' : 'Fecha'),
    mes: (typeof t === 'function' && t('cal_mode_month')) ? t('cal_mode_month') : (l === 'en' ? 'Month and year' : 'Mes y año'),
    anio: (typeof t === 'function' && t('cal_mode_year')) ? t('cal_mode_year') : (l === 'en' ? 'Year only' : 'Solo año')
  };

  if (txt) {
    txt.textContent = modeLabels[calModoActivo] || modeLabels.dia;
  }

  ['dia', 'mes', 'anio'].forEach(m => {
    const opt = document.getElementById(`opt-cal-${m}`);
    if (opt) {
      opt.classList.toggle('active', calModoActivo === m);
    }
  });
}

function navegarPickerCalendario(dir) {
  if (calModoActivo === 'dia') {
    calMesVisual += dir;
    if (calMesVisual < 0) {
      calMesVisual = 11;
      calAnioVisual--;
    } else if (calMesVisual > 11) {
      calMesVisual = 0;
      calAnioVisual++;
    }
  } else if (calModoActivo === 'mes') {
    calAnioVisual += dir;
  } else if (calModoActivo === 'anio') {
    calAnioVisual += (dir * 12);
  }
  renderizarCalendarioMediary();
}
window.navegarPickerCalendario = navegarPickerCalendario;
window.navegarCalendario = navegarPickerCalendario;

function getMesesCalendario() {
  const l = (typeof userPrefs !== 'undefined' && userPrefs.lang === 'en') ? 'en' : 'es';
  if (l === 'en') {
    return (typeof NOMBRES_MESES_EN !== 'undefined' && Array.isArray(NOMBRES_MESES_EN))
      ? NOMBRES_MESES_EN
      : ['January','February','March','April','May','June','July','August','September','October','November','December'];
  }
  return (typeof NOMBRES_MESES_ES !== 'undefined' && Array.isArray(NOMBRES_MESES_ES))
    ? NOMBRES_MESES_ES
    : ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
}

function renderizarCalendarioMediary() {
  const l = (typeof userPrefs !== 'undefined' && userPrefs.lang === 'en') ? 'en' : 'es';
  const meses = getMesesCalendario();
  const hoy = new Date();
  const hoyDia = hoy.getDate(), hoyMes = hoy.getMonth(), hoyAnio = hoy.getFullYear();

  const titleEl = document.getElementById('cal-nav-title');
  const viewDia = document.getElementById('cal-view-dia');
  const viewMes = document.getElementById('cal-view-mes');
  const viewAnio = document.getElementById('cal-view-anio');

  if (viewDia) viewDia.style.display = (calModoActivo === 'dia') ? 'block' : 'none';
  if (viewMes) viewMes.style.display = (calModoActivo === 'mes') ? 'block' : 'none';
  if (viewAnio) viewAnio.style.display = (calModoActivo === 'anio') ? 'block' : 'none';

  const inpVal = (calValorPendiente || '').trim();

  if (calModoActivo === 'dia') {
    if (titleEl) titleEl.textContent = `${meses[calMesVisual]} ${calAnioVisual}`;

    const wkRow = document.getElementById('cal-weekdays-row');
    if (wkRow) {
      const diasSemana = (l === 'en') ? ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'] : ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];
      wkRow.innerHTML = diasSemana.map(d => `<div>${d}</div>`).join('');
    }

    const daysGrid = document.getElementById('cal-days-grid');
    if (daysGrid) {
      daysGrid.innerHTML = '';
      let primerDiaSemana = new Date(calAnioVisual, calMesVisual, 1).getDay();
      primerDiaSemana = (primerDiaSemana === 0) ? 6 : primerDiaSemana - 1;

      const totalDiasMes = new Date(calAnioVisual, calMesVisual + 1, 0).getDate();

      for (let b = 0; b < primerDiaSemana; b++) {
        const blank = document.createElement('div');
        blank.className = 'cal-day-cell is-empty';
        daysGrid.appendChild(blank);
      }

      for (let d = 1; d <= totalDiasMes; d++) {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'cal-day-cell';
        cell.textContent = d;

        const isToday = (calAnioVisual === hoyAnio && calMesVisual === hoyMes && d === hoyDia);
        if (isToday) cell.classList.add('is-today');

        const dStr = `${String(d).padStart(2, '0')}/${String(calMesVisual + 1).padStart(2, '0')}/${calAnioVisual}`;
        if (inpVal === dStr) {
          cell.classList.add('is-selected');
        }

        cell.onclick = (e) => {
          if (e) {
            if (e.stopPropagation) e.stopPropagation();
            if (e.preventDefault) e.preventDefault();
          }
          seleccionarDiaPickerCalendario(d);
        };
        daysGrid.appendChild(cell);
      }
    }
  } else if (calModoActivo === 'mes') {
    if (titleEl) titleEl.textContent = `${calAnioVisual}`;

    const mesesGrid = document.getElementById('cal-months-grid');
    if (mesesGrid) {
      mesesGrid.innerHTML = '';
      const mesesAbrev = (l === 'en')
        ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
        : ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

      for (let m = 0; m < 12; m++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cal-month-cell';
        btn.textContent = mesesAbrev[m];

        const isCurrent = (calAnioVisual === hoyAnio && m === hoyMes);
        if (isCurrent) btn.classList.add('is-current');

        const valMesFull = `${meses[m]} ${calAnioVisual}`;
        if (inpVal.toLowerCase() === valMesFull.toLowerCase()) {
          btn.classList.add('is-selected');
        }

        btn.onclick = (e) => {
          if (e) {
            if (e.stopPropagation) e.stopPropagation();
            if (e.preventDefault) e.preventDefault();
          }
          seleccionarMesPickerCalendario(m);
        };
        mesesGrid.appendChild(btn);
      }
    }
  } else if (calModoActivo === 'anio') {
    const baseYear = Math.floor(calAnioVisual / 12) * 12;
    if (titleEl) titleEl.textContent = `${baseYear} - ${baseYear + 11}`;

    const yearsGrid = document.getElementById('cal-years-grid');
    if (yearsGrid) {
      yearsGrid.innerHTML = '';
      for (let y = baseYear; y < baseYear + 12; y++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cal-year-cell';
        btn.textContent = y;

        if (y === hoyAnio) btn.classList.add('is-current');
        if (inpVal === String(y)) btn.classList.add('is-selected');

        btn.onclick = (e) => {
          if (e) {
            if (e.stopPropagation) e.stopPropagation();
            if (e.preventDefault) e.preventDefault();
          }
          seleccionarAnioPickerCalendario(y);
        };
        yearsGrid.appendChild(btn);
      }
    }
  }
}
window.renderizarCalendarioMediary = renderizarCalendarioMediary;

function seleccionarDiaPickerCalendario(dia) {
  calValorPendiente = `${String(dia).padStart(2, '0')}/${String(calMesVisual + 1).padStart(2, '0')}/${calAnioVisual}`;
  renderizarCalendarioMediary();
}
window.seleccionarDiaPickerCalendario = seleccionarDiaPickerCalendario;

function seleccionarMesPickerCalendario(mesIdx) {
  const meses = getMesesCalendario();
  calValorPendiente = `${meses[mesIdx]} ${calAnioVisual}`;
  renderizarCalendarioMediary();
}
window.seleccionarMesPickerCalendario = seleccionarMesPickerCalendario;

function seleccionarAnioPickerCalendario(anio) {
  calValorPendiente = String(anio);
  renderizarCalendarioMediary();
}
window.seleccionarAnioPickerCalendario = seleccionarAnioPickerCalendario;

function seleccionarHoyPickerCalendario(e) {
  if (e) {
    if (e.preventDefault) e.preventDefault();
    if (e.stopPropagation) e.stopPropagation();
  }
  const hoy = new Date();
  const meses = getMesesCalendario();
  calAnioVisual = hoy.getFullYear();
  calMesVisual = hoy.getMonth();
  calDiaVisual = hoy.getDate();

  if (calModoActivo === 'dia') {
    calValorPendiente = `${String(hoy.getDate()).padStart(2, '0')}/${String(hoy.getMonth() + 1).padStart(2, '0')}/${hoy.getFullYear()}`;
  } else if (calModoActivo === 'mes') {
    calValorPendiente = `${meses[hoy.getMonth()]} ${hoy.getFullYear()}`;
  } else if (calModoActivo === 'anio') {
    calValorPendiente = String(hoy.getFullYear());
  } else {
    calValorPendiente = `${String(hoy.getDate()).padStart(2, '0')}/${String(hoy.getMonth() + 1).padStart(2, '0')}/${hoy.getFullYear()}`;
  }

  renderizarCalendarioMediary();
}
window.seleccionarHoyPickerCalendario = seleccionarHoyPickerCalendario;
window.seleccionarHoyCalendario = seleccionarHoyPickerCalendario;

function confirmarFechaPickerCalendario(e) {
  if (e) {
    if (e.preventDefault) e.preventDefault();
    if (e.stopPropagation) e.stopPropagation();
  }
  let valFinal = (calValorPendiente || '').trim();
  if (!valFinal) {
    const hoy = new Date();
    const meses = getMesesCalendario();
    if (calModoActivo === 'mes') valFinal = `${meses[hoy.getMonth()]} ${hoy.getFullYear()}`;
    else if (calModoActivo === 'anio') valFinal = String(hoy.getFullYear());
    else valFinal = `${String(hoy.getDate()).padStart(2, '0')}/${String(hoy.getMonth() + 1).padStart(2, '0')}/${hoy.getFullYear()}`;
  }
  aplicarFechaCalendario(calSeccionActiva, valFinal);
}
window.confirmarFechaPickerCalendario = confirmarFechaPickerCalendario;

function limpiarFechaPickerCalendario(e) {
  if (e) {
    if (e.preventDefault) e.preventDefault();
    if (e.stopPropagation) e.stopPropagation();
  }
  const targetSeccion = calSeccionActiva || 'inicio';
  const l = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang === 'en') ? 'en' : 'es';
  const sinFechaTxt = l === 'en' ? 'No date' : 'Sin fecha';

  calValorPendiente = '';
  const inp = document.getElementById(`input-fecha-${targetSeccion}`);
  if (inp) {
    inp.value = '';
    try { inp.dispatchEvent(new Event('input', { bubbles: true })); } catch (_) {}
    try { inp.dispatchEvent(new Event('change', { bubbles: true })); } catch (_) {}
  }

  const txt = document.getElementById(`txt-fecha-${targetSeccion}`);
  if (txt) {
    txt.removeAttribute('data-i18n');
    txt.textContent = sinFechaTxt;
    txt.classList.add('is-placeholder');
  }

  if (targetSeccion === 'inicio') {
    const chkNo = document.getElementById('chk-no-fecha');
    if (chkNo) chkNo.checked = true;
    const btn = document.getElementById('btn-trigger-fecha-inicio');
    if (btn) btn.classList.add('disabled');
  } else if (targetSeccion === 'fin') {
    const chkNo = document.getElementById('chk-no-fecha-fin');
    if (chkNo) chkNo.checked = true;
    const btn = document.getElementById('btn-trigger-fecha-fin');
    if (btn) btn.classList.add('disabled');
    const chkProg = document.getElementById('chk-en-progreso');
    if (chkProg) chkProg.checked = false;
    const btnProg = document.getElementById('btn-quick-en-progreso');
    if (btnProg) btnProg.classList.remove('active');
  } else if (targetSeccion === 'edit-inicio' || targetSeccion === 'edit-fin' || targetSeccion === 'swipe-reg' || targetSeccion === 'spotify-disco') {
    const chkNo = document.getElementById(`chk-no-fecha-${targetSeccion}`);
    if (chkNo) chkNo.checked = true;
    const btn = document.getElementById(`btn-trigger-fecha-${targetSeccion}`);
    if (btn) btn.classList.add('disabled');
    if (targetSeccion === 'edit-fin') {
      const chkProg = document.getElementById('chk-en-progreso-edit');
      if (chkProg) chkProg.checked = false;
      const btnProg = document.getElementById('btn-quick-en-progreso-edit');
      if (btnProg) btnProg.classList.remove('active');
    }
  }

  cerrarCalendarioMediary();
}
window.limpiarFechaPickerCalendario = limpiarFechaPickerCalendario;

function aplicarFechaCalendario(seccion, valor) {
  const targetSeccion = seccion || calSeccionActiva || 'inicio';
  const inp = document.getElementById(`input-fecha-${targetSeccion}`);
  if (inp) {
    inp.value = valor;
    try { inp.dispatchEvent(new Event('input', { bubbles: true })); } catch (_) {}
    try { inp.dispatchEvent(new Event('change', { bubbles: true })); } catch (_) {}
  }

  const txt = document.getElementById(`txt-fecha-${targetSeccion}`);
  if (txt) {
    txt.removeAttribute('data-i18n');
    txt.textContent = valor;
    txt.classList.remove('is-placeholder');
  }

  if (targetSeccion === 'inicio') {
    const chkNo = document.getElementById('chk-no-fecha');
    if (chkNo && chkNo.checked) {
      chkNo.checked = false;
    }
    const btn = document.getElementById('btn-trigger-fecha-inicio');
    if (btn) btn.classList.remove('disabled');
  } else if (targetSeccion === 'fin') {
    const chkNo = document.getElementById('chk-no-fecha-fin');
    if (chkNo && chkNo.checked) {
      chkNo.checked = false;
    }
    const btn = document.getElementById('btn-trigger-fecha-fin');
    if (btn) btn.classList.remove('disabled');
    const chkProg = document.getElementById('chk-en-progreso');
    if (chkProg && chkProg.checked) {
      chkProg.checked = false;
    }
  } else if (targetSeccion === 'edit-inicio' || targetSeccion === 'edit-fin' || targetSeccion === 'swipe-reg' || targetSeccion === 'spotify-disco') {
    const chkNo = document.getElementById(`chk-no-fecha-${targetSeccion}`);
    if (chkNo && chkNo.checked) chkNo.checked = false;
    const btn = document.getElementById(`btn-trigger-fecha-${targetSeccion}`);
    if (btn) btn.classList.remove('disabled');
    if (targetSeccion === 'edit-fin') {
      const chkProg = document.getElementById('chk-en-progreso-edit');
      if (chkProg && chkProg.checked) {
        chkProg.checked = false;
        const btnProg = document.getElementById('btn-quick-en-progreso-edit');
        if (btnProg) btnProg.classList.remove('active');
      }
    }
  }

  cerrarCalendarioMediary();
}
window.aplicarFechaCalendario = aplicarFechaCalendario;

function limpiarFechaCalendario(seccion) {
  const inp = document.getElementById(`input-fecha-${seccion}`);
  if (inp) inp.value = '';

  const txt = document.getElementById(`txt-fecha-${seccion}`);
  if (txt) {
    txt.setAttribute('data-i18n', 'ph_select_date');
    const l = (typeof userPrefs !== 'undefined' && userPrefs.lang === 'en') ? 'en' : 'es';
    txt.textContent = l === 'en' ? 'Select date...' : 'Seleccionar fecha...';
    txt.classList.add('is-placeholder');
  }
}
window.limpiarFechaCalendario = limpiarFechaCalendario;

function establecerFechaHoyInicio(e) {
  if (e) { e.preventDefault(); e.stopPropagation(); }
  const hoy = new Date();
  const dStr = `${String(hoy.getDate()).padStart(2, '0')}/${String(hoy.getMonth() + 1).padStart(2, '0')}/${hoy.getFullYear()}`;
  aplicarFechaCalendario('inicio', dStr);
}
window.establecerFechaHoyInicio = establecerFechaHoyInicio;

function establecerFechaHoyFin(e) {
  if (e) { e.preventDefault(); e.stopPropagation(); }
  const hoy = new Date();
  const dStr = `${String(hoy.getDate()).padStart(2, '0')}/${String(hoy.getMonth() + 1).padStart(2, '0')}/${hoy.getFullYear()}`;
  aplicarFechaCalendario('fin', dStr);
}
window.establecerFechaHoyFin = establecerFechaHoyFin;

function establecerFechaHoy() {
  establecerFechaHoyInicio();
  const rango = subTieneRango(estado.categoria, estado.subcategoria);
  if (rango) establecerFechaHoyFin();
}
window.establecerFechaHoy = establecerFechaHoy;

function toggleRewatchFormulario() {
  const chk = document.getElementById('chk-es-rewatch');
  if (!chk) return;
  chk.checked = !chk.checked;
  document.querySelectorAll('.btn-rewatch-toggle').forEach(btn => {
    btn.classList.toggle('active', chk.checked);
  });
}
window.toggleRewatchFormulario = toggleRewatchFormulario;
function manejarEnterComentario(e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); guardarNuevoElemento(); }
}
function configurarFormularioFechas() {
  const rango = subTieneRango(estado.categoria, estado.subcategoria);
  const colFin = document.getElementById('col-fecha-fin');
  const arrowEl = document.getElementById('fecha-range-arrow');
  const gridEl = document.getElementById('fecha-pair-grid');
  if (colFin) {
    colFin.style.display = rango ? 'flex' : 'none';
  }
  if (arrowEl) {
    arrowEl.style.display = rango ? 'flex' : 'none';
  }
  if (gridEl) {
    gridEl.classList.toggle('is-range', !!rango);
  }
  const lblIni = document.getElementById('lbl-fecha-ini');
  if (lblIni) lblIni.textContent = rango ? (t('lbl_fecha_ini') || 'Fecha de inicio:') : (t('lbl_fecha_vis') || 'Fecha:');
  const lblFin = document.getElementById('lbl-fecha-fin');
  if (lblFin) lblFin.textContent = t('lbl_fecha_fin') || 'Fecha de término:';
}
function normalizarCatSubDocumentales(it) {
  if (!it) return it;
  let cat = it.categoria || '';
  const sub = it.subcategoria || '';
  const subLow = String(sub).toLowerCase();
  if (cat === 'Peliculas' && (sub === 'Documentales' || subLow === 'watchlist: documentales')) {
    cat = 'Documentales';
  } else if (cat === 'Series' && (sub === 'Series Documentales' || subLow.includes('docuserie'))) {
    cat = 'Documentales';
  }
  return cat !== (it.categoria || '') ? { ...it, categoria: cat } : it;
}
function sanitizarRegistroFechasFrontend(r) {
  r = normalizarCatSubDocumentales(r);
  let fI = sanitizarFechaFrontend(r.fechaInicio || r.fecha_inicio);
  let fF = sanitizarFechaFrontend(r.fechaFin || r.fecha_fin);
  const cat = r.categoria || '';
  const sub = r.subcategoria || '';
  const tieneRango = subTieneRango(cat, sub);
  if (!tieneRango) {
    let fUnica = 'Sin fecha';
    if (fI && fI !== 'Sin fecha' && !esEnProgresoTexto(fI)) fUnica = fI;
    else if (fF && fF !== 'Sin fecha' && !esEnProgresoTexto(fF)) fUnica = fF;
    fI = fUnica;
    fF = fUnica;
  } else {
    const fFinLower = String(fF || '').trim().toLowerCase();
    const fIniLower = String(fI || '').trim().toLowerCase();
    const esSinFechaFin = (!fF || fFinLower === 'sin fecha' || fFinLower === '');
    const fIniValida = (fI && fIniLower !== 'sin fecha');
    const tieneProgTexto = esEnProgresoTexto(r.fechaFin || r.fecha_fin || fF);
    if ((esSinFechaFin && fIniValida) || tieneProgTexto) {
      fF = obtenerTextoEnProgreso(cat, sub) || 'Aún viendo';
    }
  }
  return { ...r, fechaInicio: fI, fechaFin: fF, poster: optimizarUrlPoster(r.poster || '', 'thumb') };
}
function cargarRegistros() { if (!estado.registros?.length && estado.userEmail) { try { const c = localStorage.getItem('mediary_cache_regs_' + estado.userEmail.toLowerCase()) || localStorage.getItem('mymediary_cache_regs_' + estado.userEmail.toLowerCase()); if (c) { estado.registros = JSON.parse(c).map(sanitizarRegistroFechasFrontend); if (estado.categoria === 'inicio') { renderizarResumenInicio(); renderizarFeedAmigosResumidoInicio(); renderizarDiscoverVista(); } else if (estado.categoria === 'listas') renderizarStats(); else if (estado.categoria === 'calendario' && typeof renderizarVistaCalendarioCompleta === 'function') renderizarVistaCalendarioCompleta(); } } catch(e) {} } google.script.run.withSuccessHandler(d => { if (d === null || d === undefined) return; estado.registros = (d || []).map(sanitizarRegistroFechasFrontend); if (estado.userEmail) { try { localStorage.setItem('mediary_cache_regs_' + estado.userEmail.toLowerCase(), JSON.stringify(estado.registros)); } catch(e) {} }
if (estado.categoria === 'inicio') { renderizarResumenInicio(); renderizarFeedAmigosResumidoInicio(); renderizarDiscoverVista(); } else if (estado.categoria === 'listas') renderizarStats(); else if (estado.categoria === 'discover') renderizarDiscoverVista(); else if (estado.categoria === 'calendario' && typeof renderizarVistaCalendarioCompleta === 'function') renderizarVistaCalendarioCompleta(); else if (estado.categoria === 'perfil') { renderizarFavoritosPerfil(); calcularYMostrarEstadisticasPerfil(); }
else { if (esSubcategoriaWatchlist(estado.subcategoria)) renderizarWatchlist(); else filtrarYMostrarHistorial(); }
}).obtenerRegistros(estado.userEmail); }
function cargarWatchlist() { if (!estado.watchlist?.length && estado.userEmail) { try { const c = localStorage.getItem('mediary_cache_wl_' + estado.userEmail.toLowerCase()) || localStorage.getItem('mymediary_cache_wl_' + estado.userEmail.toLowerCase()); if (c) estado.watchlist = JSON.parse(c).map(normalizarCatSubDocumentales); } catch(e) {} } google.script.run.withSuccessHandler(w => { if (w === null || w === undefined) return; estado.watchlist = (w || []).map(it => { const n = normalizarCatSubDocumentales(it); return { ...n, poster: optimizarUrlPoster(n.poster || '', 'thumb') }; }); if (estado.userEmail) { try { localStorage.setItem('mediary_cache_wl_' + estado.userEmail.toLowerCase(), JSON.stringify(estado.watchlist)); } catch(e) {} } if (CONFIG[estado.categoria]) renderizarSubtabs(); if (esSubcategoriaWatchlist(estado.subcategoria)) renderizarWatchlist(); if (estado.categoria === 'watchlists') renderizarVistaWatchlistsDedicada(); const modalR = document.getElementById('modal-ruleta-amigo'); if (modalR && modalR.style.display === 'flex' && typeof actualizarVistaCandidatasRuleta === 'function') { actualizarVistaCandidatasRuleta(); } }).obtenerWatchlist(estado.userEmail); }
// --- AGREGADO RÁPIDO (+) EN MÓVIL ---
function abrirModalAgregadoRapido() { if (typeof renderizarOpcionesAgregadoRapido === 'function') renderizarOpcionesAgregadoRapido(); document.getElementById('modal-agregado-rapido').style.display = 'flex'; }
function cerrarModalAgregadoRapido() { document.getElementById('modal-agregado-rapido').style.display = 'none'; }
function ejecutarAgregadoRapido(cat, sub) { cerrarModalAgregadoRapido(); cambiarCat(cat, sub); setTimeout(() => { const isCon = cat === 'Musica' && (sub === 'Conciertos' || sub === 'Concierto'); const inp = document.getElementById(isCon ? 'concierto-gira' : 'input-search'); if (inp) { inp.focus(); inp.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }, 250); }
function ejecutarAgregadoRapidoWatchlists(cat = null) {
  const catPrevia = cat || (CONFIG[estado.categoria] ? estado.categoria : null);
  cerrarModalAgregadoRapido();
  abrirMenuWatchlistGlobal();
  if (catPrevia && typeof seleccionarCategoriaWl === 'function') {
    seleccionarCategoriaWl(catPrevia);
  }
  setTimeout(() => {
    const inp = document.getElementById('input-search-wl');
    if (inp) {
      inp.focus();
      inp.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, 250);
}
window.ejecutarAgregadoRapidoWatchlists = ejecutarAgregadoRapidoWatchlists;
// --- ACCESO A WATCHLISTS DEDICADAS DESDE MÓVIL Y WEB ---
function abrirMenuWatchlistGlobal(pushNav = true, catInicial = null, subInicial = null) {
  if (pushNav) registrarNavegacionApp('watchlists');
  guardarEstadoNavegacionActual('watchlists', '');
  resetearBuscadoresYFormularios();
  const catPrevia = estado.categoria;
  if (catPrevia === 'listas') {
    estado.vistaPreviaWatchlists = 'listas';
  } else if (catPrevia === 'discover') {
    estado.vistaPreviaWatchlists = 'discover';
  } else if (CONFIG[catPrevia] && catPrevia !== 'watchlists' && catPrevia !== 'inicio') {
    estado.vistaPreviaWatchlists = 'categoria';
    estado.categoriaPreviaWatchlist = catPrevia;
  } else if (catPrevia !== 'watchlists') {
    estado.vistaPreviaWatchlists = 'inicio';
  }
  estado.categoria = 'watchlists';
  estado.subcategoria = '';

  const catTarget = catInicial || (estado.vistaPreviaWatchlists === 'categoria' ? estado.categoriaPreviaWatchlist : 'Peliculas');
  if (catTarget && WATCHLIST_ESTRUCTURA.some(x => x.cat === catTarget)) {
    estado.wlCategoria = catTarget;
    const cfg = WATCHLIST_ESTRUCTURA.find(x => x.cat === catTarget);
    if (subInicial && cfg?.subs.some(s => s.id === subInicial)) {
      estado.wlSubcategoria = subInicial;
    } else {
      estado.wlSubcategoria = cfg?.subs[0]?.id || 'Películas';
    }
  } else {
    estado.wlCategoria = 'Peliculas';
    estado.wlSubcategoria = 'Películas';
  }
  actualizarBarraNavegacionMovil(null);
  actualizarNavWebActiva();
  if (typeof actualizarVisibilidadMenuInferior === 'function') {
    actualizarVisibilidadMenuInferior(false);
  }
  document.getElementById('vista-inicio').style.display = 'none';
  document.getElementById('vista-categoria').style.display = 'none';
  document.getElementById('vista-discover').style.display = 'none';
  const vPerf = document.getElementById('vista-perfil'); if (vPerf) vPerf.style.display = 'none';
  const vAm = document.getElementById('vista-amigos'); if (vAm) vAm.style.display = 'none';
  const vList = document.getElementById('vista-listas-extendida'); if (vList) vList.style.display = 'none';
  const vCal = document.getElementById('vista-calendario'); if (vCal) vCal.style.display = 'none';
  const vAmPerf = document.getElementById('vista-perfil-amigo'); if (vAmPerf) vAmPerf.style.display = 'none';
  const vAmRegs = document.getElementById('vista-registros-amigo'); if (vAmRegs) vAmRegs.style.display = 'none';
  const vProd = document.getElementById('vista-detalle-producto'); if (vProd) vProd.style.display = 'none';
  const vWl = document.getElementById('vista-watchlists');
  if (vWl) {
    vWl.style.display = 'block';
    if (typeof animarEntradaSubtab === 'function') animarEntradaSubtab(vWl);
  }
  renderizarVistaWatchlistsDedicada();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function abrirWatchlistDesdeDiscover() {
  const cat = estado.discoverIndiceCat || 'Peliculas';
  const sub = estado.discoverIndiceSub || 'Películas';
  abrirMenuWatchlistGlobal(true, cat, sub);
}
window.abrirWatchlistDesdeDiscover = abrirWatchlistDesdeDiscover;
function volverDesdeWatchlists() {
  if (window.history && window.history.length > 1 && typeof appNavHistory !== 'undefined' && appNavHistory.length > 1) {
    history.back();
    return;
  }
  const vWl = document.getElementById('vista-watchlists');
  const destino = estado.vistaPreviaWatchlists || 'inicio';
  let elDestino = document.getElementById('vista-inicio');
  if (destino === 'listas') {
    elDestino = document.getElementById('vista-listas-extendida');
  } else if (destino === 'discover') {
    elDestino = document.getElementById('vista-discover');
  } else if (destino === 'categoria') {
    elDestino = document.getElementById('vista-categoria');
  }

  const fnVolver = () => {
    if (typeof actualizarVisibilidadMenuInferior === 'function') {
      actualizarVisibilidadMenuInferior(destino === 'inicio' || destino === 'discover');
    }
    if (destino === 'listas') {
      if (typeof abrirVistaDashboardListas === 'function') abrirVistaDashboardListas(false);
      if (typeof actualizarBarraNavegacionMovil === 'function') actualizarBarraNavegacionMovil('m-btn-listas-ext');
    } else if (destino === 'discover') {
      if (typeof abrirVistaDiscover === 'function') abrirVistaDiscover(false);
      if (typeof actualizarBarraNavegacionMovil === 'function') actualizarBarraNavegacionMovil('m-btn-discover');
    } else if (destino === 'categoria') {
      const catAtras = estado.categoriaPreviaWatchlist || 'Peliculas';
      if (typeof cambiarCat === 'function') cambiarCat(catAtras, null, false);
      if (typeof actualizarBarraNavegacionMovil === 'function') actualizarBarraNavegacionMovil(null);
    } else {
      if (typeof irInicio === 'function') irInicio(false);
      if (typeof actualizarBarraNavegacionMovil === 'function') actualizarBarraNavegacionMovil('m-btn-inicio');
    }
  };

  if (typeof animarSalidaVistaAtras === 'function' && vWl && elDestino) {
    animarSalidaVistaAtras(vWl, fnVolver, elDestino);
  } else {
    fnVolver();
  }
}
window.volverDesdeWatchlists = volverDesdeWatchlists;
function abrirMenuWatchlistMovil() { actualizarBarraNavegacionMovil(null); abrirMenuWatchlistGlobal(); }

function seleccionarCategoriaWl(cat) {
  estado.wlCategoria = cat;
  const cfg = WATCHLIST_ESTRUCTURA.find(x => x.cat === cat);
  estado.wlSubcategoria = cfg?.subs[0]?.id || 'Películas';
  const inSearch = document.getElementById('input-search-wl');
  if (inSearch) inSearch.value = '';
  const resBox = document.getElementById('search-results-wl');
  if (resBox) { resBox.innerHTML = ''; resBox.style.display = 'none'; }
  renderizarVistaWatchlistsDedicada();
  if (typeof animarEntradaSubtab === 'function') {
    animarEntradaSubtab(document.getElementById('grid-watchlist-dedicada'));
  }
}

function seleccionarSubcategoriaWl(subId, dirHint) {
  const prevSub = estado.wlSubcategoria;
  let dir = dirHint;
  if (!dir && Array.isArray(window._wlSubItemsNavActivos)) {
    const oldIdx = window._wlSubItemsNavActivos.indexOf(prevSub);
    const newIdx = window._wlSubItemsNavActivos.indexOf(subId);
    if (oldIdx !== -1 && newIdx !== -1 && oldIdx !== newIdx) {
      dir = newIdx > oldIdx ? 'next' : 'prev';
    }
  }
  estado.wlSubcategoria = subId;
  const inSearch = document.getElementById('input-search-wl');
  if (inSearch) inSearch.value = '';
  const resBox = document.getElementById('search-results-wl');
  if (resBox) { resBox.innerHTML = ''; resBox.style.display = 'none'; }
  renderizarVistaWatchlistsDedicada();
  if (typeof animarEntradaSubtab === 'function') {
    animarEntradaSubtab(document.getElementById('grid-watchlist-dedicada'), dir);
  }
}

(function initSwipeVistaWatchlists() {
  const vWlSwipe = document.getElementById('vista-watchlists');
  if (!vWlSwipe || vWlSwipe.dataset.swipeWlInit) return;
  vWlSwipe.dataset.swipeWlInit = '1';
  let touchStartX = 0, touchStartY = 0, touchLastX = 0, touchLastY = 0, touchStartTime = 0, touchIgnored = false;
  let lastSubWheel = 0;

  const procesarFinSwipeWl = (endX, endY) => {
    if (touchIgnored) return;
    touchIgnored = true;
    if (Date.now() - touchStartTime > 750) return;
    const modalAbierto = document.querySelector('.modal-overlay[style*="display: flex"], .modal-overlay[style*="display:flex"]');
    if (modalAbierto) return;
    const dx = endX - touchStartX;
    const dy = endY - touchStartY;
    if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy) * 1.15) {
      const lista = Array.isArray(window._wlSubItemsNavActivos) ? window._wlSubItemsNavActivos : [];
      if (lista.length <= 1) return;
      const idx = lista.indexOf(estado.wlSubcategoria);
      if (idx < 0) return;
      if (dx < 0 && idx < lista.length - 1) {
        seleccionarSubcategoriaWl(lista[idx + 1], 'next');
      } else if (dx > 0 && idx > 0) {
        seleccionarSubcategoriaWl(lista[idx - 1], 'prev');
      }
    }
  };

  vWlSwipe.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) { touchIgnored = true; return; }
    const tgt = e.target;
    if (tgt && tgt.closest && tgt.closest('input, textarea, select, .modal-overlay')) {
      touchIgnored = true;
      return;
    }
    const barEl = tgt && tgt.closest ? tgt.closest('.subtabs, .all-watchlists-bar') : null;
    if (barEl && barEl.scrollWidth > barEl.clientWidth + 4) {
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

  vWlSwipe.addEventListener('touchmove', (e) => {
    if (touchIgnored || !e.touches || !e.touches.length) return;
    touchLastX = e.touches[0].clientX;
    touchLastY = e.touches[0].clientY;
  }, { passive: true });

  vWlSwipe.addEventListener('touchend', (e) => {
    const t = e.changedTouches && e.changedTouches[0];
    procesarFinSwipeWl(t ? t.clientX : touchLastX, t ? t.clientY : touchLastY);
  }, { passive: true });

  vWlSwipe.addEventListener('touchcancel', () => {
    procesarFinSwipeWl(touchLastX, touchLastY);
  }, { passive: true });

  vWlSwipe.addEventListener('wheel', (e) => {
    const tgt = e.target;
    if (tgt && tgt.closest && tgt.closest('input, textarea, select, .subtabs, .all-watchlists-bar, .modal-overlay')) return;
    if (Math.abs(e.deltaX) > 40 && Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.3) {
      if (Date.now() - lastSubWheel < 380) return;
      const lista = Array.isArray(window._wlSubItemsNavActivos) ? window._wlSubItemsNavActivos : [];
      if (lista.length <= 1) return;
      const idx = lista.indexOf(estado.wlSubcategoria);
      if (idx < 0) return;
      if (e.deltaX > 0 && idx < lista.length - 1) {
        lastSubWheel = Date.now();
        seleccionarSubcategoriaWl(lista[idx + 1], 'next');
      } else if (e.deltaX < 0 && idx > 0) {
        lastSubWheel = Date.now();
        seleccionarSubcategoriaWl(lista[idx - 1], 'prev');
      }
    }
  }, { passive: true });
})();

function renderizarVistaWatchlistsDedicada() {
  const catBar = document.getElementById('wl-categorias-bar');
  const subBar = document.getElementById('wl-subtabs-bar');
  const grid = document.getElementById('grid-watchlist-dedicada');
  const inSearch = document.getElementById('input-search-wl');
  if (!catBar || !subBar || !grid) return;

  const l = userPrefs.lang || 'es';
  const catActual = estado.wlCategoria || 'Peliculas';
  const subActualId = estado.wlSubcategoria || 'Películas';

  // 1. Renderizar Barra de Categorías (ordenadas similar al índice, cuadradas, solo icono, con scroll horizontal)
  catBar.innerHTML = '';
  const ordenCats = (typeof obtenerCategoriasOrdenadas === 'function')
    ? obtenerCategoriasOrdenadas(true)
    : ['Peliculas', 'Documentales', 'Series', 'Musica', 'Juegos', 'Lecturas'];

  const listaCats = [...WATCHLIST_ESTRUCTURA].sort((a, b) => {
    const idxA = ordenCats.indexOf(a.cat);
    const idxB = ordenCats.indexOf(b.cat);
    return (idxA === -1 ? 999 : idxA) - (idxB === -1 ? 999 : idxB);
  });

  listaCats.forEach(c => {
    const btn = document.createElement('button');
    btn.type = 'button';
    const catKey = c.cat.toLowerCase();
    btn.className = `wl-cat-pill wl-pill-${catKey} ${c.cat === catActual ? 'active' : ''}`;
    btn.dataset.cat = c.cat;
    const catNom = I18N[l]?.cats?.[c.cat] || c.nombre;
    btn.title = catNom;
    btn.setAttribute('aria-label', catNom);
    btn.innerHTML = `<span class="emoji-dyn">${c.emoji}</span><span class="wl-cat-label">${catNom}</span>`;
    btn.onclick = () => seleccionarCategoriaWl(c.cat);
    catBar.appendChild(btn);
  });

  // 2. Renderizar Subpestañas de la Categoría Activa (debajo de las categorías, sin su icono, solo el título + conteo en activa)
  subBar.innerHTML = '';
  const cfgCat = WATCHLIST_ESTRUCTURA.find(x => x.cat === catActual) || WATCHLIST_ESTRUCTURA[0];
  let subObjActual = cfgCat.subs.find(s => s.id === subActualId);
  if (!subObjActual) {
    subObjActual = cfgCat.subs[0];
    estado.wlSubcategoria = subObjActual.id;
  }

  const items = obtenerItemsWatchlistActuales();
  window._wlSubItemsNavActivos = cfgCat.subs.map(s => s.id);

  cfgCat.subs.forEach(s => {
    const btn = document.createElement('button');
    btn.type = 'button';
    const metaSub = (typeof obtenerMetaColorCategoria === 'function') ? obtenerMetaColorCategoria(catActual, s.id) : null;
    const subColClass = metaSub ? `subtab-cat-${metaSub.key}` : '';
    const isAct = s.id === estado.wlSubcategoria;
    btn.className = `subtab-btn ${isAct ? 'active' : ''} ${subColClass}`;
    const nomSubBtn = I18N[l]?.subs?.[s.id] || s.nombre;
    btn.innerHTML = `<span>${nomSubBtn}</span>${isAct ? ` <span class="wl-count-badge">(${items.length})</span>` : ''}`;
    btn.onclick = () => seleccionarSubcategoriaWl(s.id);
    subBar.appendChild(btn);
  });

  const activeBtn = subBar.querySelector('.subtab-btn.active');
  if (activeBtn && typeof activeBtn.scrollIntoView === 'function') {
    requestAnimationFrame(() => {
      try { activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); } catch (e) {}
    });
  }
  if (!subBar.dataset.wheelScrollBound) {
    subBar.dataset.wheelScrollBound = '1';
    subBar.addEventListener('wheel', (e) => {
      if (subBar.scrollWidth > subBar.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        subBar.scrollLeft += e.deltaY;
        e.preventDefault();
      }
    }, { passive: false });
  }

  // 3. Actualizar Placeholder del buscador
  const nomSub = I18N[l]?.subs?.[subObjActual.id] || subObjActual.nombre;
  if (inSearch) {
    const esArt = String(subObjActual.id).toLowerCase().includes('artista');
    if (userPrefs.lang === 'en') {
      inSearch.placeholder = esArt
        ? 'Search artist or band to add to To Listen...'
        : `Search and add to Watchlist: ${nomSub}...`;
    } else {
      inSearch.placeholder = esArt
        ? 'Buscar artista o grupo para agregar a To Listen...'
        : `Buscar título para agregar a Watchlist de ${nomSub}...`;
    }
  }

  // 4. Renderizar Items de la subcategoría seleccionada
  grid.innerHTML = '';
  if (!items.length) {
    grid.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:36px 20px; color:var(--muted); background:var(--card); border-radius:2px; border:1px solid var(--border); line-height:1.6;">${l === 'en' ? `No pending items in <strong>Watchlist: ${nomSub}</strong>.<br><span style="font-size:0.85rem;">Use the search bar above to add one to this list or explore Discover!</span>` : `No tienes elementos pendientes en <strong>Watchlist: ${nomSub}</strong>.<br><span style="font-size:0.85rem;">¡Usa el buscador de arriba para agregar uno a esta lista o explora Discover!</span>`}</div>`;
    aplicarEstilosGlobales();
    return;
  }

  const frag = document.createDocumentFragment();
  if (typeof crearTarjetaRuletaWatchlist === 'function') {
    frag.appendChild(crearTarjetaRuletaWatchlist(catActual));
  }
  const posterFallbackWl = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='170' height='255' fill='%23334155'><rect width='100%' height='100%'/></svg>";
  items.forEach(it => {
    const card = document.createElement('div');
    card.className = 'watchlist-card';
    const creadorLimpio = (it.creador && it.creador !== 'Desconocido') ? String(it.creador).trim() : '';
    const metaTexto = [creadorLimpio, it.anio].filter(Boolean).join(', ');
    const admiteLib = typeof admiteLibreriaItem === 'function' && admiteLibreriaItem(it);
    const enLib = admiteLib && typeof estaEnLibreria === 'function' && estaEnLibreria(it);
    const btnLibTitle = enLib ? tLang('Quitar de mi librería', 'Remove from my library') : tLang('Tengo este título (fijar en Watchlist)', 'In my library (pin in Watchlist)');
    card.innerHTML = `
      <div class="discover-poster-wrap">
        <img class="watchlist-poster" loading="lazy" src="${it.poster || posterFallbackWl}" onerror="this.onerror=null;this.src='${posterFallbackWl}';" onclick="abrirFichaTecnica('${it.id}')" title="${tLang('Ver ficha técnica', 'View details')}">
        <div class="discover-poster-actions">
          <button type="button" class="btn-discover-poster-icon btn-discover-wl-icon added" title="${tLang('Quitar de Watchlist', 'Remove from Watchlist')}" aria-label="${tLang('Quitar de Watchlist', 'Remove from Watchlist')}" onclick="event.stopPropagation(); borrarItemWatchlist('${it.id}')">
            <svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0 1 11.186 0Z"/></svg>
          </button>
          ${admiteLib ? `
          <button type="button" class="btn-discover-poster-icon btn-discover-library-icon ${enLib ? 'owned' : ''}" title="${btnLibTitle}" aria-label="${btnLibTitle}" onclick="event.stopPropagation(); toggleEnLibreriaPorId('${it.id}', this)">
            ${getHeroIcon('library-shelf', '', 19)}
          </button>
          ` : ''}
          <button type="button" class="btn-discover-poster-icon btn-discover-quick-icon" title="${tLang('Registro rápido', 'Quick log')}" aria-label="${tLang('Registro rápido', 'Quick log')}" onclick="event.stopPropagation(); consumirDesdeWatchlist('${it.id}')">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12.75 11.25 15 15 9.75"/><circle cx="12" cy="12" r="9"/></svg>
          </button>
        </div>
      </div>
      <div class="watchlist-body">
        <div>
          <div class="watchlist-item-title" onclick="abrirFichaTecnica('${it.id}')" style="cursor:pointer;">${it.titulo}</div>
          ${metaTexto ? `<div class="watchlist-item-meta">${metaTexto}</div>` : ''}
          ${obtenerBadgeAmigoActividad(it.titulo, it.categoria)}
        </div>
      </div>
    `;
    frag.appendChild(card);
  });
  grid.appendChild(frag);
  aplicarEstilosGlobales();
}

function buscarEnVivoWl(q) {
  clearTimeout(timerDebounce);
  const res = document.getElementById('search-results-wl');
  if (!res) return;
  estado.ultimoTerminoBuscado = q;
  if (!q || q.trim().length < 2) { res.style.display = 'none'; return; }
  const qClean = q.trim().toLowerCase();
  const cat = estado.wlCategoria || 'Peliculas';
  const sub = estado.wlSubcategoria || 'Películas';
  const cacheKey = `${cat}_${sub}_${qClean}`;
  if (_CLIENT_SEARCH_CACHE.has(cacheKey)) {
    mostrarResultadosBuscadorWl(_CLIENT_SEARCH_CACHE.get(cacheKey));
    return;
  }
  if (qClean.length >= 3) {
    for (let len = qClean.length - 1; len >= 2; len--) {
      const pKey = `${cat}_${sub}_${qClean.slice(0, len)}`;
      if (_CLIENT_SEARCH_CACHE.has(pKey)) {
        const match = (_CLIENT_SEARCH_CACHE.get(pKey) || []).filter(it => (it.tituloOriginal || it.titulo || '').toLowerCase().includes(qClean) || (it.creador || '').toLowerCase().includes(qClean));
        if (match.length) {
          mostrarResultadosBuscadorWl(match);
          break;
        }
      }
    }
  }
  if (res.style.display !== 'block') {
    res.innerHTML = `<div style="padding:14px; color:var(--muted); font-size:.9rem;">${tLang('Buscando...', 'Searching...')}</div>`;
    res.style.display = 'block';
  }
  const currentReqId = ++_searchRequestId;
  timerDebounce = setTimeout(() => {
    google.script.run.withSuccessHandler(items => {
      if (currentReqId === _searchRequestId) {
        if (items && items.length && _CLIENT_SEARCH_CACHE.size < 400) _CLIENT_SEARCH_CACHE.set(cacheKey, items);
        mostrarResultadosBuscadorWl(items);
      }
    }).buscarEnServidor(q.trim(), cat, sub);
  }, 90);
}

function mostrarResultadosBuscadorWl(items) {
  const res = document.getElementById('search-results-wl');
  if (!res) return;
  res.innerHTML = '';
  if (!items?.length) {
    res.innerHTML = `<div style="padding:14px; color:var(--muted); font-size:.9rem; text-align:center;">${tLang('No se encontraron coincidencias.', 'No matches found.')}<br><button type="button" class="btn-action-manual" style="margin-top:8px;" onclick="abrirModalIngresoManual(estado.ultimoTerminoBuscado)">${getHeroIcon('pencil-square', '', 14)} ${t('btn_manual')}</button></div>`;
    res.style.display = 'block';
    return;
  }
  const cat = estado.wlCategoria || 'Peliculas';
  const sub = estado.wlSubcategoria || 'Películas';
  const frag = document.createDocumentFragment();
  items.forEach(it => {
    const itemConCat = { ...it, categoria: cat, subcategoria: sub };
    const d = document.createElement('div');
    d.className = 'result-item';
    const crValWl = (typeof esCreadorValido === 'function' ? esCreadorValido(it.creador, cat, sub) : it.creador) ? String(it.creador).trim() : '';
    const metaCrWl = [crValWl, it.anio ? '(' + it.anio + ')' : ''].filter(Boolean).join(' ');
    d.innerHTML = `<img class="result-thumb" loading="lazy" src="${it.poster||'data:image/svg+xml,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'45\' height=\'65\' fill=\'%23334155\'><rect width=\'100%\' height=\'100%\'/></svg>'}" onerror="this.onerror=null;this.src='data:image/svg+xml,<svg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'45\\' height=\\'65\\' fill=\\'%23334155\\'><rect width=\\'100%\\' height=\\'100%\\'/></svg>'"><div style="flex:1;"><div style="font-weight:600;">${it.tituloOriginal || it.titulo || ''}</div>${it.tituloIngles ? `<div style="font-size:.78rem; color:var(--muted); font-style:italic;">(${it.tituloIngles})</div>` : ''}<div style="font-size:.8rem; color:var(--muted);">${metaCrWl}</div>${obtenerBadgeAmigoActividad(it.tituloOriginal || it.titulo, cat)}</div><button type="button" class="btn-wl-play btn-item-add-wl" style="max-width:90px;">${tLang('+ Lista', '+ List')}</button>`;
    const btn = d.querySelector('.btn-item-add-wl');
    if (btn) {
      btn.onclick = e => {
        e.stopPropagation();
        agregarAWatchlistDirecto(itemConCat, btn);
      };
    }
    d.onclick = e => {
      e.stopPropagation();
      agregarAWatchlistDirecto(itemConCat, btn);
    };
    frag.appendChild(d);
  });
  res.appendChild(frag);
  res.style.display = 'block';
}
// --- VISTA DISCOVER MEJORADA Y RÁPIDA ---
function obtenerResumenGustosUsuario() {
  const gustos = { peliculas: [], series: [], musica: [], libros: [], comics: [], juegos: [] };
  const regs = Array.isArray(estado.registros) ? estado.registros : [];
  const wl = Array.isArray(estado.watchlist) ? estado.watchlist : [];
  const buenos = [
    ...regs.filter(r => (Number(r.calificacion) >= 4) || (Number(r.mi_calificacion) >= 4)),
    ...wl.slice(0, 20)
  ];
  buenos.forEach(r => {
    const c = r.categoria || '';
    const sub = (r.subcategoria || '').toLowerCase();
    const cr = (r.creador && r.creador !== 'Desconocido') ? r.creador.trim() : '';
    const tit = (r.titulo || r.tituloOriginal || '').trim();
    if (c === 'Peliculas' && (cr || tit)) gustos.peliculas.push({ cr, tit });
    else if (c === 'Documentales' && (cr || tit)) {
      if (sub.includes('serie') || sub.includes('docuserie')) gustos.series.push({ cr, tit });
      else if (cr || tit) gustos.peliculas.push({ cr, tit });
    }
    else if (c === 'Series' && (cr || tit)) gustos.series.push({ cr, tit });
    else if (c === 'Musica' && cr) gustos.musica.push({ cr, tit });
    else if (c === 'Lecturas' && (sub.includes('comic') || sub.includes('cómic')) && (cr || tit)) gustos.comics.push({ cr, tit });
    else if (c === 'Lecturas' && cr) gustos.libros.push({ cr, tit });
    else if (c === 'Juegos' && (cr || tit)) gustos.juegos.push({ cr, tit });
  });
  try {
    const swpRaw = localStorage.getItem('mediary_swipe_prefs_v1');
    const swp = swpRaw ? JSON.parse(swpRaw) : null;
    if (swp?.likedCreators) {
      Object.entries(swp.likedCreators)
        .filter(([, score]) => Number(score) > 0)
        .sort((a, b) => Number(b[1]) - Number(a[1]))
        .slice(0, 6)
        .forEach(([cr]) => {
          gustos.peliculas.push({ cr, tit: '' });
          gustos.libros.push({ cr, tit: '' });
        });
    }
  } catch (e) {}
  const favs = perfilUsuario?.favoritos || {};
  if (favs.pelicula?.creador) gustos.peliculas.unshift({ cr: favs.pelicula.creador, tit: favs.pelicula.titulo || '' });
  if (favs.serie?.titulo) gustos.series.unshift({ cr: favs.serie.creador || '', tit: favs.serie.titulo });
  if (favs.album?.creador) gustos.musica.unshift({ cr: favs.album.creador, tit: favs.album.titulo || '' });
  if (favs.libro?.creador) gustos.libros.unshift({ cr: favs.libro.creador, tit: favs.libro.titulo || '' });
  if (favs.juego?.titulo) gustos.juegos.unshift({ cr: favs.juego.creador || '', tit: favs.juego.titulo });
  return gustos;
}

function formatearCreadorConRol(cat, sub, creador) {
  if (typeof esCreadorValido === 'function') {
    if (!esCreadorValido(creador, cat, sub)) return '';
  } else if (!creador || creador === 'Desconocido') {
    return '';
  }
  const cLow = String(cat).toLowerCase();
  const sLow = String(sub).toLowerCase();
  if (cLow === 'peliculas') {
    return `${getHeroIcon('film', '', 12)} Dir: ${creador}`;
  }
  if (cLow === 'series') {
    if (sLow.includes('docu')) return `${getHeroIcon('video-camera', '', 12)} ${tLang('Docuserie:', 'Docuseries:')} ${creador}`;
    return `${getHeroIcon('tv', '', 12)} ${tLang('Showrunner:', 'Showrunner:')} ${creador}`;
  }
  if (cLow === 'juegos') {
    return `${getHeroIcon('gamepad', '', 12)} Dev: ${creador}`;
  }
  if (cLow === 'musica') {
    return `${getHeroIcon('musical-note', '', 12)} ${tLang('Artista:', 'Artist:')} ${creador}`;
  }
  if (cLow === 'lecturas') {
    if (sLow.includes('comic') || sLow.includes('cómic')) return `${getHeroIcon('comic-boom', '', 12)} ${creador}`;
    if (sLow.includes('manga')) return `${getHeroIcon('manga', '', 12)} Mangaka: ${creador}`;
    return `${getHeroIcon('book', '', 12)} ${tLang('Autor:', 'Author:')} ${creador}`;
  }
  return creador;
}

function estaEnWatchlist(it) {
  if (!Array.isArray(estado.watchlist) || !it) return false;
  const t1 = (it.tituloOriginal || it.titulo || '').toLowerCase().trim();
  const c1 = (it.categoria || '').toLowerCase().trim();
  return estado.watchlist.some(w => {
    const t2 = (w.titulo || '').toLowerCase().trim();
    const c2 = (w.categoria || '').toLowerCase().trim();
    return t1 === t2 && (!c1 || !c2 || c1 === c2);
  });
}

function admiteLibreriaItem(it) {
  if (!it) return false;
  const cat = String(it.categoria || '').trim();
  return cat === 'Juegos' || cat === 'Lecturas';
}
window.admiteLibreriaItem = admiteLibreriaItem;

function _normClaveLibreria(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s*\(\d{4}\)$/, '')
    .replace(/[^a-z0-9]/g, '');
}

function _clavesLibreriaItem(it) {
  if (!it) return [];
  const cat = String(it.categoria || '').trim() || 'Lecturas';
  const titles = [it.tituloOriginal, it.titulo, it.tituloIngles, it.subtitulo]
    .map(_normClaveLibreria)
    .filter(Boolean);
  const keys = [];
  titles.forEach(t => {
    const k = `${cat}::${t}`;
    if (!keys.includes(k)) keys.push(k);
  });
  return keys;
}

function estaEnLibreria(it) {
  if (!admiteLibreriaItem(it)) return false;
  const lista = (typeof userPrefs !== 'undefined' && userPrefs && Array.isArray(userPrefs.libreriaPendiente))
    ? userPrefs.libreriaPendiente
    : [];
  if (!lista.length) return false;
  const set = new Set(lista);
  return _clavesLibreriaItem(it).some(k => set.has(k));
}
window.estaEnLibreria = estaEnLibreria;

function _actualizarBotonLibreriaVisual(btnEl, owned) {
  if (!btnEl) return;
  btnEl.classList.toggle('owned', Boolean(owned));
  const lbl = owned
    ? tLang('Quitar de mi librería', 'Remove from my library')
    : tLang('Tengo este título (fijar en Watchlist)', 'In my library (pin in Watchlist)');
  btnEl.title = lbl;
  btnEl.setAttribute('aria-label', lbl);
}

function quitarDeLibreriaSilencioso(it) {
  if (!it || typeof userPrefs === 'undefined' || !userPrefs || !Array.isArray(userPrefs.libreriaPendiente)) return;
  const claves = new Set(_clavesLibreriaItem(it));
  if (!claves.size) return;
  const antes = userPrefs.libreriaPendiente.length;
  userPrefs.libreriaPendiente = userPrefs.libreriaPendiente.filter(k => !claves.has(k));
  if (userPrefs.libreriaPendiente.length !== antes && typeof guardarPreferenciasLocales === 'function') {
    guardarPreferenciasLocales();
  }
}

function toggleEnLibreria(it, btnLib = null, btnWl = null) {
  if (!it || !admiteLibreriaItem(it)) return;
  if (!estado.userEmail) {
    _actualizarBotonLibreriaVisual(btnLib, false);
    abrirModalAuthSupabase('login');
    return alert(userPrefs.lang === 'en' ? 'Sign in first to save to your Library.' : 'Inicia sesión en tu cuenta primero para guardar en tu Librería.');
  }
  if (typeof userPrefs === 'undefined' || !userPrefs) userPrefs = {};
  if (!Array.isArray(userPrefs.libreriaPendiente)) userPrefs.libreriaPendiente = [];

  const tituloDisplay = it.tituloOriginal || it.titulo || tLang('Sin título', 'Untitled');
  const claves = _clavesLibreriaItem(it);
  const yaEsta = claves.some(k => userPrefs.libreriaPendiente.includes(k));

  if (yaEsta) {
    const setClaves = new Set(claves);
    userPrefs.libreriaPendiente = userPrefs.libreriaPendiente.filter(k => !setClaves.has(k));
    if (typeof guardarPreferenciasLocales === 'function') guardarPreferenciasLocales();
    _actualizarBotonLibreriaVisual(btnLib, false);
    if (typeof renderizarWatchlist === 'function' && document.getElementById('grid-watchlist-items')) renderizarWatchlist();
    if (typeof renderizarWatchlistDedicada === 'function' && document.getElementById('grid-watchlist-dedicada')) renderizarWatchlistDedicada();
    mostrarToastPersonalizado(userPrefs.lang === 'en' ? `"${tituloDisplay}" removed from your library` : `"${tituloDisplay}" quitado de tu librería`);
    return;
  }

  if (claves.length) {
    userPrefs.libreriaPendiente.push(claves[0]);
    if (typeof guardarPreferenciasLocales === 'function') guardarPreferenciasLocales();
  }
  _actualizarBotonLibreriaVisual(btnLib, true);

  if (!estaEnWatchlist(it)) {
    agregarAWatchlistDirecto(it, btnWl, { silentToast: true });
    mostrarToastPersonalizado(userPrefs.lang === 'en' ? `"${tituloDisplay}" marked in your library & pinned in Watchlist` : `"${tituloDisplay}" marcado en tu librería y fijado en Watchlist`);
  } else {
    if (typeof renderizarWatchlist === 'function' && document.getElementById('grid-watchlist-items')) renderizarWatchlist();
    if (typeof renderizarWatchlistDedicada === 'function' && document.getElementById('grid-watchlist-dedicada')) renderizarWatchlistDedicada();
    mostrarToastPersonalizado(userPrefs.lang === 'en' ? `"${tituloDisplay}" pinned to top of Watchlist` : `"${tituloDisplay}" fijado arriba en tu Watchlist`);
  }
}
window.toggleEnLibreria = toggleEnLibreria;

function toggleEnLibreriaPorId(id, btnLib = null) {
  const it = (estado.watchlist || []).find(w => String(w.id) === String(id));
  if (!it) return;
  toggleEnLibreria(it, btnLib, null);
}
window.toggleEnLibreriaPorId = toggleEnLibreriaPorId;

const COMICS_FALLBACK_DEFAULT = [
  { categoria: 'Lecturas', subcategoria: 'Cómics', titulo: 'Absolute Batman Vol. 1', tituloOriginal: 'Absolute Batman Vol. 1', tituloIngles: '', creador: 'Scott Snyder, Nick Dragotta', anio: '2025', poster: 'https://covers.openlibrary.org/b/id/15113626-M.jpg', motivo: 'DC Comics • Novedad' },
  { categoria: 'Lecturas', subcategoria: 'Cómics', titulo: 'Thunderbolts', tituloOriginal: 'Thunderbolts', tituloIngles: '', creador: 'Collin Kelly, Jackson Lanzing', anio: '2024', poster: 'https://covers.openlibrary.org/b/id/15203284-M.jpg', motivo: 'Marvel Comics • Tendencia' },
  { categoria: 'Lecturas', subcategoria: 'Cómics', titulo: 'Absolute Superman, Vol. 1', tituloOriginal: 'Absolute Superman, Vol. 1', tituloIngles: '', creador: 'Jason Aaron, Rafa Sandoval', anio: '2025', poster: 'https://covers.openlibrary.org/b/id/15138771-M.jpg', motivo: 'DC Comics • Novedad' },
  { categoria: 'Lecturas', subcategoria: 'Cómics', titulo: 'Daredevil by Chip Zdarsky Omnibus, Vol. 1', tituloOriginal: 'Daredevil by Chip Zdarsky Omnibus, Vol. 1', tituloIngles: '', creador: 'Chip Zdarsky, Marco Checchetto', anio: '2024', poster: 'https://covers.openlibrary.org/b/id/15249017-M.jpg', motivo: 'Marvel Comics • Aclamado' },
  { categoria: 'Lecturas', subcategoria: 'Cómics', titulo: 'Absolute Wonder Woman, Vol. 1', tituloOriginal: 'Absolute Wonder Woman, Vol. 1', tituloIngles: '', creador: 'Kelly Thompson, Hayden Sherman', anio: '2025', poster: 'https://covers.openlibrary.org/b/id/15108588-M.jpg', motivo: 'DC Comics • Novedad' },
  { categoria: 'Lecturas', subcategoria: 'Cómics', titulo: 'King in Black', tituloOriginal: 'King in Black', tituloIngles: '', creador: 'Donny Cates, Ryan Stegman', anio: '2021', poster: 'https://covers.openlibrary.org/b/id/12381210-M.jpg', motivo: 'Marvel Comics • Tendencia' },
  { categoria: 'Lecturas', subcategoria: 'Cómics', titulo: 'Supergirl: Woman of Tomorrow', tituloOriginal: 'Supergirl: Woman of Tomorrow', tituloIngles: '', creador: 'Tom King, Bilquis Evely', anio: '2022', poster: 'https://covers.openlibrary.org/b/id/13195853-M.jpg', motivo: 'DC Comics • Aclamado' },
  { categoria: 'Lecturas', subcategoria: 'Cómics', titulo: 'House of X / Powers of X', tituloOriginal: 'House of X / Powers of X', tituloIngles: '', creador: 'Jonathan Hickman, Pepe Larraz', anio: '2020', poster: 'https://covers.openlibrary.org/b/id/9409849-M.jpg', motivo: 'Marvel Comics • Hito' },
  { categoria: 'Lecturas', subcategoria: 'Cómics', titulo: 'Nightwing Vol. 1: Leaping into the Light', tituloOriginal: 'Nightwing Vol. 1: Leaping into the Light', tituloIngles: '', creador: 'Tom Taylor, Bruno Redondo', anio: '2021', poster: 'https://covers.openlibrary.org/b/id/12649586-M.jpg', motivo: 'DC Comics • Top Ventas' },
  { categoria: 'Lecturas', subcategoria: 'Cómics', titulo: 'Moon Knight Vol. 1: Midnight Mission', tituloOriginal: 'Moon Knight Vol. 1: Midnight Mission', tituloIngles: '', creador: 'Jed MacKay, Alessandro Cappuccio', anio: '2022', poster: 'https://covers.openlibrary.org/b/id/12780721-M.jpg', motivo: 'Marvel Comics • Novedad' },
  { categoria: 'Lecturas', subcategoria: 'Cómics', titulo: 'Dark Nights: Death Metal', tituloOriginal: 'Dark Nights: Death Metal', tituloIngles: '', creador: 'Scott Snyder, Greg Capullo', anio: '2022', poster: 'https://covers.openlibrary.org/b/id/13167440-M.jpg', motivo: 'DC Comics • Evento' },
  { categoria: 'Lecturas', subcategoria: 'Cómics', titulo: 'Immortal Hulk Vol. 1', tituloOriginal: 'Immortal Hulk Vol. 1', tituloIngles: '', creador: 'Al Ewing, Joe Bennett', anio: '2019', poster: 'https://covers.openlibrary.org/b/id/8813267-M.jpg', motivo: 'Marvel Comics • Aclamado' }
];

const DISCOVER_SEEN_KEY = 'mediary_discover_seen_v1';
function _normDiscoverKey(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s*\[s\d+\].*$/i, '').replace(/[^a-z0-9]/g, '');
}
function esObraYaVistaOEnLista(it) {
  if (!it) return true;
  const k1 = _normDiscoverKey(it.tituloOriginal || it.titulo);
  const k2 = _normDiscoverKey(it.tituloIngles || '');
  if (!k1 && !k2) return false;
  const match = arr => Array.isArray(arr) && arr.some(r => {
    const rk = _normDiscoverKey(r?.tituloBase || r?.titulo || r?.tituloOriginal);
    return rk && (rk === k1 || (k2 && rk === k2));
  });
  if (match(estado.registros) || match(estado.watchlist)) return true;
  try {
    const swp = JSON.parse(localStorage.getItem('mediary_swipe_prefs_v1') || 'null');
    if (Array.isArray(swp?.dislikedTitles) && (swp.dislikedTitles.includes(k1) || (k2 && swp.dislikedTitles.includes(k2)))) return true;
  } catch (e) {}
  return false;
}
function leerDiscoverVistos(secKey) {
  try {
    const raw = JSON.parse(localStorage.getItem(DISCOVER_SEEN_KEY) || '{}');
    return Array.isArray(raw?.[secKey]) ? raw[secKey] : [];
  } catch (e) { return []; }
}
function registrarDiscoverVistos(secKey, items) {
  if (!secKey || !Array.isArray(items) || !items.length) return;
  try {
    const raw = JSON.parse(localStorage.getItem(DISCOVER_SEEN_KEY) || '{}');
    const prev = Array.isArray(raw[secKey]) ? raw[secKey] : [];
    const set = new Set(prev);
    items.forEach(it => {
      const k = _normDiscoverKey(it?.tituloOriginal || it?.titulo);
      if (k) set.add(k);
    });
    raw[secKey] = Array.from(set).slice(-250);
    localStorage.setItem(DISCOVER_SEEN_KEY, JSON.stringify(raw));
  } catch (e) {}
}

function precargarDiscoverEnSegundoPlano(seed, resetearLimites = false) {
  const btnRef = document.getElementById('btn-discover-refresh');
  if (btnRef) btnRef.classList.add('is-spinning');
  if (!estado.discoverData && !resetearLimites) {
    try {
      const c = localStorage.getItem('mediary_cache_disc_v3') || localStorage.getItem('mediary_cache_disc_v2');
      if (c) {
        estado.discoverData = JSON.parse(c);
        if (estado.discoverData?.comics) {
          estado.discoverData.comics = estado.discoverData.comics.filter(it => {
            if (!it || !it.titulo || !it.poster) return false;
            const y = parseInt(it.anio, 10);
            if (y && y < 2018) return false;
            const t = (it.titulo || '').toLowerCase();
            if (t.includes('sensibility') || t.includes('treasure island') || t.includes('land of oz') || t.includes('war of the worlds') || t.includes('screwtape') || t.includes('coloring book')) return false;
            return true;
          });
        }
        if (!estado.discoverData?.comics || !estado.discoverData.comics.length) {
          if (estado.discoverData) estado.discoverData.comics = [...COMICS_FALLBACK_DEFAULT];
        }
        if (estado.categoria === 'discover') renderizarDiscoverVista();
      }
    } catch(e) {}
  }
  const gustos = obtenerResumenGustosUsuario();
  google.script.run.withSuccessHandler(d => {
    if (btnRef) btnRef.classList.remove('is-spinning');
    if (!d) return;
    if (d.comics) {
      d.comics = d.comics.filter(it => {
        if (!it || !it.titulo || !it.poster) return false;
        const y = parseInt(it.anio, 10);
        if (y && y < 2018) return false;
        const t = (it.titulo || '').toLowerCase();
        if (t.includes('sensibility') || t.includes('treasure island') || t.includes('land of oz') || t.includes('war of the worlds') || t.includes('screwtape') || t.includes('coloring book')) return false;
        return true;
      });
    }
    if (!d.comics || !d.comics.length) {
      d.comics = [...COMICS_FALLBACK_DEFAULT];
    }
    const hadDiscoverData = Boolean(estado.discoverData);
    estado.discoverData = d;
    try { localStorage.setItem('mediary_cache_disc_v3', JSON.stringify(d)); } catch(e) {}
    if (resetearLimites) estado.discoverLimites = {};
    if (estado.categoria === 'discover' && (!hadDiscoverData || resetearLimites)) {
      renderizarDiscoverVista(true);
    }
  }).obtenerDescubrimientos(seed || estado.discoverSeed, gustos);
}
function iniciarLoopAutoActualizacionDiscover() {
  if (timerAutoDiscover) {
    clearInterval(timerAutoDiscover);
    timerAutoDiscover = null;
  }
}
function toggleAutoRefreshDiscover() {
  estado.discoverAutoRefresh = false;
  iniciarLoopAutoActualizacionDiscover();
}
function recargarDiscoverManual() {
  estado.discoverSeed = ((Number(estado.discoverSeed) || 1) % 20) + 1;
  estado.discoverLimites = {};
  try { localStorage.setItem('mediary_discover_boot_seed', String(estado.discoverSeed)); } catch (e) {}
  precargarDiscoverEnSegundoPlano(estado.discoverSeed, true);
}
function actualizarBotonesFiltroDiscoverUI() { const activas = estado.discoverCatsActivas || TODAS_CATS_DISCOVER; const todasActivas = activas.length === TODAS_CATS_DISCOVER.length; document.querySelectorAll('#discover-category-filters .subtab-btn').forEach(btn => {
const k = btn.dataset.dcat; if (k === 'todos') { btn.classList.toggle('active', todasActivas); } else { btn.classList.toggle('active', !todasActivas && activas.includes(k)); }
}); }
function toggleFiltroCategoriaDiscover(catKey) { if (catKey === 'todos') { estado.discoverCatsActivas = [...TODAS_CATS_DISCOVER]; } else { const todasEstabanActivas = estado.discoverCatsActivas.length === TODAS_CATS_DISCOVER.length; if (todasEstabanActivas) {
// Al pulsar una categoría estando en "Todas", seleccionamos esa categoría para empezar a elegir
estado.discoverCatsActivas = [catKey]; } else { if (estado.discoverCatsActivas.includes(catKey)) { estado.discoverCatsActivas = estado.discoverCatsActivas.filter(x => x !== catKey); if (!estado.discoverCatsActivas.length) { estado.discoverCatsActivas = [...TODAS_CATS_DISCOVER]; }
} else { estado.discoverCatsActivas.push(catKey); }
}
}
actualizarBotonesFiltroDiscoverUI(); renderizarDiscoverVista(true); }
function desplazarCarruselDiscover(secKey, dir) {
  const el = document.getElementById('carousel-track-' + secKey);
  if (!el) return;
  const amt = Math.max(340, el.clientWidth * 0.75);
  el.scrollBy({ left: amt * dir, behavior: 'smooth' });
}
window.desplazarCarruselDiscover = desplazarCarruselDiscover;

function abrirVistaDiscover(pushNav = true) {
  if (pushNav) registrarNavegacionApp('discover');
  guardarEstadoNavegacionActual('discover', '');
  resetearBuscadoresYFormularios();
  estado.categoria = 'discover';
  estado.subcategoria = '';
  if (typeof actualizarBarraNavegacionMovil === 'function') actualizarBarraNavegacionMovil('m-btn-discover');
  if (typeof actualizarNavWebActiva === 'function') actualizarNavWebActiva();
  if (typeof actualizarVisibilidadMenuInferior === 'function') actualizarVisibilidadMenuInferior(true);
  const vIni = document.getElementById('vista-inicio'); if (vIni) vIni.style.display = 'none';
  const vCat = document.getElementById('vista-categoria'); if (vCat) vCat.style.display = 'none';
  const vList = document.getElementById('vista-listas-extendida'); if (vList) vList.style.display = 'none';
  const vPerf = document.getElementById('vista-perfil'); if (vPerf) vPerf.style.display = 'none';
  const vAm = document.getElementById('vista-amigos'); if (vAm) vAm.style.display = 'none';
  const vWl = document.getElementById('vista-watchlists'); if (vWl) vWl.style.display = 'none';
  const vCal = document.getElementById('vista-calendario'); if (vCal) vCal.style.display = 'none';
  const vAmPerf = document.getElementById('vista-perfil-amigo'); if (vAmPerf) vAmPerf.style.display = 'none';
  const vAmRegs = document.getElementById('vista-registros-amigo'); if (vAmRegs) vAmRegs.style.display = 'none';
  const vProd = document.getElementById('vista-detalle-producto'); if (vProd) vProd.style.display = 'none';
  const vColIdx = document.getElementById('vista-discover-colecciones'); if (vColIdx) vColIdx.style.display = 'none';
  const vCol = document.getElementById('vista-discover-coleccion'); if (vCol) vCol.style.display = 'none';
  const vSwp = document.getElementById('vista-discover-swipe'); if (vSwp) vSwp.style.display = 'none';
  const vDis = document.getElementById('vista-discover'); if (vDis) vDis.style.display = 'block';
  if (typeof animarCambioTabVista === 'function') animarCambioTabVista('discover');
  if (typeof renderizarSubcategoriasResumenInicio === 'function') renderizarSubcategoriasResumenInicio();
  actualizarBotonesFiltroDiscoverUI();
  actualizarPlaceholderBuscadorDiscover();
  if (estado.userEmail && !estado.amigosActividadCargada && (!estado.amigosActividad || !Object.keys(estado.amigosActividad).length)) {
    cargarActividadAmigos();
  }
  if (!estado.discoverData) {
    precargarDiscoverEnSegundoPlano(estado.discoverSeed);
  } else {
    renderizarDiscoverVista();
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function registrarDirectoDesdeDiscover(it) { let destCat = it.categoria || 'Peliculas'; let destSub = it.subcategoria || 'Películas'; if (destCat === 'Series' && destSub === 'Series Completas') destSub = 'Temporadas'; cambiarCat(destCat, destSub); setTimeout(() => { seleccionarItem({
tituloOriginal: it.tituloOriginal || it.titulo, tituloIngles: it.tituloIngles || '', creador: it.creador || 'Desconocido', anio: it.anio || '', sinopsis: it.sinopsis || '', poster: it.poster || ''
}); establecerFechaHoy(); }, 150); }
function formatearMotivoHeroicon(motivo) {
  if (!motivo) return '';
  let txt = String(motivo).replace(/^[\p{Extended_Pictographic}\u2600-\u27bf\u2300-\u23ff\u2b50-\u2b55★☆✓✕✖➔➕➖✅🔐☁✂🎯👑🗑🏷📋⭐💬]+\s*/u, '').trim();
  let iconName = 'sparkles';
  const mLower = txt.toLowerCase();
  if (mLower.includes('tenden') || mLower.includes('emisión') || mLower.includes('fuego')) iconName = 'fire';
  else if (mLower.includes('popular') || mLower.includes('aclamad') || mLower.includes('bestseller') || mLower.includes('gusta')) iconName = 'star';
  else if (mLower.includes('docu') || mLower.includes('reciente')) iconName = 'video-camera';
  else if (mLower.includes('álbum') || mLower.includes('disco')) iconName = 'disc';
  else if (mLower.includes('artista')) iconName = 'microphone';
  else if (mLower.includes('comic') || mLower.includes('cómic')) iconName = 'comic-boom';
  else if (mLower.includes('manga')) iconName = 'manga';
  else if (mLower.includes('libro')) iconName = 'book';
  else if (mLower.includes('juego')) iconName = 'gamepad';
  const iconSvg = (typeof getHeroIcon === 'function') ? getHeroIcon(iconName, '', 12) : '';
  return `${iconSvg} ${txt}`;
}
function actualizarPlaceholderBuscadorDiscover() {
  const inp = document.getElementById('input-search-discover');
  if (!inp) return;
  const l = userPrefs.lang || 'es';
  const cat = estado.discoverIndiceCat || 'Peliculas';
  const sub = estado.discoverIndiceSub || 'Películas';
  let subLabel = I18N[l]?.subs?.[sub] || sub || (I18N[l]?.cats?.[cat] || cat);
  if (cat === 'Musica') {
    subLabel = l === 'en' ? 'Artists' : 'Artistas';
  } else if (cat === 'Series') {
    subLabel = 'Series';
  }
  inp.placeholder = l === 'en' ? `Search ${subLabel}...` : `Buscar ${subLabel}...`;
}
function seleccionarIndiceDiscover(cat, sub) {
  estado.discoverIndiceCat = cat;
  estado.discoverIndiceSub = sub;
  document.querySelectorAll('#discover-subcats-summary-pills .home-indice-btn').forEach(btn => {
    const match = btn.dataset.dcat === cat && btn.dataset.dsub === sub;
    btn.classList.toggle('active', match);
  });
  actualizarPlaceholderBuscadorDiscover();
  const inp = document.getElementById('input-search-discover');
  if (inp) {
    if (inp.value && inp.value.trim().length >= 2) {
      buscarEnVivoDiscover(inp.value);
    } else {
      const resEl = document.getElementById('search-results-discover');
      if (resEl) { resEl.innerHTML = ''; resEl.style.display = 'none'; }
    }
  }
  renderizarDiscoverVista(true);
}
window.seleccionarIndiceDiscover = seleccionarIndiceDiscover;

function buscarEnVivoDiscover(q) {
  clearTimeout(timerDebounce);
  const res = document.getElementById('search-results-discover');
  if (!res) return;
  estado.ultimoTerminoBuscado = q;
  if (!q || q.trim().length < 2) { res.style.display = 'none'; return; }
  const qClean = q.trim().toLowerCase();
  const cat = estado.discoverIndiceCat || 'Peliculas';
  const sub = cat === 'Musica' ? 'Artistas' : (estado.discoverIndiceSub || 'Películas');
  const cacheKey = `${cat}_${sub}_${qClean}`;
  if (_CLIENT_SEARCH_CACHE.has(cacheKey)) {
    mostrarResultadosBuscadorDiscover(_CLIENT_SEARCH_CACHE.get(cacheKey));
    return;
  }
  if (qClean.length >= 3) {
    for (let len = qClean.length - 1; len >= 2; len--) {
      const pKey = `${cat}_${sub}_${qClean.slice(0, len)}`;
      if (_CLIENT_SEARCH_CACHE.has(pKey)) {
        const match = (_CLIENT_SEARCH_CACHE.get(pKey) || []).filter(it => (it.tituloOriginal || it.titulo || '').toLowerCase().includes(qClean) || (it.creador || '').toLowerCase().includes(qClean));
        if (match.length) {
          mostrarResultadosBuscadorDiscover(match);
          break;
        }
      }
    }
  }
  if (res.style.display !== 'block') {
    res.innerHTML = `<div style="padding:14px; color:var(--muted); font-size:.9rem;">${tLang('Buscando...', 'Searching...')}</div>`;
    res.style.display = 'block';
  }
  const currentReqId = ++_searchRequestId;
  timerDebounce = setTimeout(() => {
    google.script.run.withSuccessHandler(items => {
      if (currentReqId === _searchRequestId) {
        if (items && items.length && _CLIENT_SEARCH_CACHE.size < 400) _CLIENT_SEARCH_CACHE.set(cacheKey, items);
        mostrarResultadosBuscadorDiscover(items);
      }
    }).buscarEnServidor(q.trim(), cat, sub);
  }, 90);
}
window.buscarEnVivoDiscover = buscarEnVivoDiscover;

function mostrarResultadosBuscadorDiscover(items) {
  const res = document.getElementById('search-results-discover');
  if (!res) return;
  res.innerHTML = '';
  if (!items?.length) {
    res.innerHTML = `<div style="padding:14px; color:var(--muted); font-size:.9rem; text-align:center;">${tLang('No se encontraron coincidencias.', 'No matches found.')}</div>`;
    res.style.display = 'block';
    return;
  }
  const cat = estado.discoverIndiceCat || 'Peliculas';
  const sub = cat === 'Musica' ? 'Artistas' : (estado.discoverIndiceSub || 'Películas');
  const frag = document.createDocumentFragment();
  items.forEach(it => {
    const itemConCat = { ...it, categoria: cat, subcategoria: sub };
    const d = document.createElement('div');
    d.className = 'result-item';
    const crVal = (typeof esCreadorValido === 'function' ? esCreadorValido(it.creador, cat, sub) : it.creador) ? String(it.creador).trim() : '';
    const metaCr = [crVal, it.anio ? '(' + it.anio + ')' : ''].filter(Boolean).join(' ');
    d.innerHTML = `<img class="result-thumb" loading="lazy" src="${it.poster||'data:image/svg+xml,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'45\' height=\'65\' fill=\'%23334155\'><rect width=\'100%\' height=\'100%\'/></svg>'}" onerror="this.onerror=null;this.src='data:image/svg+xml,<svg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'45\\' height=\\'65\\' fill=\\'%23334155\\'><rect width=\\'100%\\' height=\\'100%\\'/></svg>'"><div style="flex:1;"><div style="font-weight:600;">${it.tituloOriginal || it.titulo || ''}</div>${it.tituloIngles ? `<div style="font-size:.78rem; color:var(--muted); font-style:italic;">(${it.tituloIngles})</div>` : ''}<div style="font-size:.8rem; color:var(--muted);">${metaCr}</div>${obtenerBadgeAmigoActividad(it.tituloOriginal || it.titulo, cat)}</div>`;
    d.onclick = e => {
      e.stopPropagation();
      res.style.display = 'none';
      abrirDetalleProductoDiscover(itemConCat);
    };
    frag.appendChild(d);
  });
  res.appendChild(frag);
  res.style.display = 'block';
}

function cerrarDetalleProductoDiscover() {
  const vProd = document.getElementById('vista-detalle-producto');
  if (vProd) vProd.style.display = 'none';
  if (window.history && window.history.length > 1 && typeof appNavHistory !== 'undefined' && appNavHistory.length > 1 && appNavHistory[appNavHistory.length - 1] === 'producto') {
    history.back();
    return;
  }
  const retCat = window._prodDetailReturnCat || 'discover';
  const retSub = window._prodDetailReturnSub || null;
  if (retCat === 'inicio') irInicio(false);
  else if (retCat === 'discover') abrirVistaDiscover(false);
  else if (retCat === 'listas' && typeof abrirVistaDashboardListas === 'function') abrirVistaDashboardListas(false);
  else if (retCat === 'watchlists' && typeof abrirMenuWatchlistGlobal === 'function') abrirMenuWatchlistGlobal(false);
  else if (retCat === 'amigos' && typeof abrirVistaAmigos === 'function') abrirVistaAmigos(false);
  else if (retCat === 'perfil' && typeof abrirVistaPerfil === 'function') abrirVistaPerfil(false);
  else if (retCat === 'calendario' && typeof abrirVistaCalendario === 'function') abrirVistaCalendario(false);
  else if (typeof cambiarCat === 'function') cambiarCat(retCat, retSub, false);
  else abrirVistaDiscover(false);
}

function formatearFechaDetalle(raw) {
  if (!raw) return '';
  let s = String(raw).trim();
  if (!s || s === 'Sin fecha' || s === 'undefined' || (typeof esEnProgresoTexto === 'function' && esEnProgresoTexto(s))) return '';
  if (/^\d{4}-\d{2}-\d{2}T/.test(s)) s = s.slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split('-');
    return `${d}/${m}/${y}`;
  }
  if (/^\d{4}-\d{2}$/.test(s)) {
    const [y, m] = s.split('-');
    const isEn = (typeof getLang_ === 'function' && getLang_() === 'en');
    const meses = isEn ? (window.NOMBRES_MESES_EN || []) : (window.NOMBRES_MESES_ES || []);
    const nom = meses[parseInt(m, 10) - 1];
    return nom ? `${nom} ${y}` : s;
  }
  return s;
}

function _parseFechaSortTs(raw) {
  if (!raw) return 0;
  let s = String(raw).trim();
  if (!s || s === 'Sin fecha' || s === 'undefined' || (typeof esEnProgresoTexto === 'function' && esEnProgresoTexto(s))) return 0;
  if (/^\d{4}-\d{2}-\d{2}T/.test(s)) {
    const t = Date.parse(s);
    return Number.isFinite(t) ? t : 0;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  }
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(s)) {
    const [d, m, y] = s.split('/').map(Number);
    return Date.UTC(y, m - 1, d);
  }
  if (/^\d{4}-\d{2}$/.test(s)) {
    const [y, m] = s.split('-').map(Number);
    return Date.UTC(y, m - 1, 1);
  }
  if (/^\d{4}$/.test(s)) {
    return Date.UTC(Number(s), 0, 1);
  }
  const t = Date.parse(s);
  return Number.isFinite(t) ? t : 0;
}

function buscarRegistrosUsuarioParaProducto(item) {
  const regs = estado.registros || [];
  if (!regs.length || !item) return [];
  const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s*\(\d{4}\)$/, '').replace(/[^a-z0-9]/g, '');
  const candKeys = new Set([norm(item.tituloOriginal), norm(item.titulo), norm(item.tituloIngles)].filter(Boolean));
  const itemCat = item.categoria || '';
  const encontrados = regs.filter(r => {
    if (item.registroId && String(r.id) === String(item.registroId)) return true;
    if (!candKeys.size) return false;
    if (itemCat && r.categoria && r.categoria !== itemCat) return false;
    return candKeys.has(norm(r.titulo)) || (r.tituloBase && candKeys.has(norm(r.tituloBase))) || (r.subtitulo && candKeys.has(norm(r.subtitulo)));
  });
  return encontrados.sort((a, b) => {
    const ta = _parseFechaSortTs(a.fechaFin || a.fechaInicio || a.createdAt);
    const tb = _parseFechaSortTs(b.fechaFin || b.fechaInicio || b.createdAt);
    return tb - ta;
  });
}

function buscarRegistroUsuarioParaProducto(item) {
  return buscarRegistrosUsuarioParaProducto(item)[0] || null;
}

function renderEstrellasPromedioHtml(rating5) {
  const val = Math.max(0, Math.min(5, Number(rating5) || 0));
  if (!val) return '';
  const full = Math.floor(val);
  const half = (val - full) >= 0.4 ? 1 : 0;
  const empty = Math.max(0, 5 - full - half);
  const starSvg = (fillType) => {
    if (fillType === 'full') {
      return '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5l2.93 5.94 6.56.95-4.74 4.62 1.12 6.53L12 17.45l-5.87 3.09 1.12-6.53L2.51 9.39l6.56-.95L12 2.5z"/></svg>';
    }
    if (fillType === 'half') {
      return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><defs><linearGradient id="halfStarGrad"><stop offset="50%" stop-color="currentColor"/><stop offset="50%" stop-color="transparent"/></linearGradient></defs><path fill="url(#halfStarGrad)" d="M12 2.5l2.93 5.94 6.56.95-4.74 4.62 1.12 6.53L12 17.45l-5.87 3.09 1.12-6.53L2.51 9.39l6.56-.95L12 2.5z"/></svg>';
    }
    return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" opacity="0.35" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5l2.93 5.94 6.56.95-4.74 4.62 1.12 6.53L12 17.45l-5.87 3.09 1.12-6.53L2.51 9.39l6.56-.95L12 2.5z"/></svg>';
  };
  let stars = '';
  for (let i = 0; i < full; i++) stars += starSvg('full');
  if (half) stars += starSvg('half');
  for (let i = 0; i < empty; i++) stars += starSvg('empty');
  return `<span class="prod-detail-rating-row"><span class="prod-detail-stars">${stars}</span><span class="prod-detail-rating-num">${val.toFixed(1)}</span></span>`;
}

function abrirDetalleProductoDiscover(item, pushNav = true) {
  if (!item) return;
  const vProd = document.getElementById('vista-detalle-producto');
  if (!vProd) {
    registrarDirectoDesdeDiscover(item);
    return;
  }
  if (estado.categoria && estado.categoria !== 'producto') {
    window._prodDetailReturnCat = estado.categoria;
    window._prodDetailReturnSub = estado.subcategoria || '';
  }
  estado.categoria = 'producto';
  estado.subcategoria = '';
  if (pushNav && typeof registrarNavegacionApp === 'function') {
    registrarNavegacionApp('producto');
  }
  if (typeof actualizarVisibilidadMenuInferior === 'function') {
    actualizarVisibilidadMenuInferior(false);
  }
  ['vista-inicio', 'vista-categoria', 'vista-discover', 'vista-discover-colecciones', 'vista-discover-coleccion', 'vista-discover-swipe', 'vista-listas-extendida', 'vista-perfil', 'vista-amigos', 'vista-watchlists', 'vista-calendario', 'vista-perfil-amigo', 'vista-registros-amigo'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });

  const cat = item.categoria || 'Peliculas';
  const sub = item.subcategoria || '';
  const titulo = item.tituloOriginal || item.titulo || '';
  const subtitulo = item.tituloIngles || '';
  const poster = item.poster || '';
  const anio = item.anio || '';
  const creadorInicial = item.creador || '';
  const sinopsisInicial = item.sinopsis || '';
  const misRegs = buscarRegistrosUsuarioParaProducto(item);
  const enWl = typeof estaEnWatchlist === 'function' ? estaEnWatchlist(item) : false;

  const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const normTxt = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s*\(\d{4}\)$/, '').replace(/[^a-z0-9]/g, '');
  const fallbackPosterSvg = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='108' height='160' fill='%23334155'><rect width='100%' height='100%'/></svg>";

  const token = (window._prodDetailToken = (window._prodDetailToken || 0) + 1);
  window._prodDetailCurrentItem = item;

  const isValidVal = v => {
    if (!v) return false;
    const s = String(v).trim().toLowerCase();
    return s && !['no especificado', 'no especificada', 'no especificados', 'not specified', 'no registrada', 'not recorded', 'desconocido', 'unknown'].includes(s);
  };

  const renderCreditsHtml = (det) => {
    const rows = [];
    const addRow = (label, val) => {
      if (Array.isArray(val)) {
        const clean = val.filter(Boolean).slice(0, 6).join(', ');
        if (clean) rows.push(`<div class="prod-detail-credit-row"><span class="prod-detail-credit-label">${esc(label)}</span><span class="prod-detail-credit-value">${esc(clean)}</span></div>`);
      } else if (isValidVal(val)) {
        rows.push(`<div class="prod-detail-credit-row"><span class="prod-detail-credit-label">${esc(label)}</span><span class="prod-detail-credit-value">${esc(val)}</span></div>`);
      }
    };

    const relDate = det?.estreno || det?.fechaSalida || anio;
    addRow(tLang('Estreno', 'Release'), relDate);

    if (cat === 'Peliculas' || (cat === 'Documentales' && !sub.toLowerCase().includes('serie'))) {
      addRow(tLang('Director', 'Director'), det?.director || creadorInicial);
      addRow(tLang('Reparto', 'Cast'), det?.protagonista);
      addRow(tLang('Guion', 'Screenplay'), det?.escritor);
      addRow(tLang('Música', 'Music'), det?.compositor);
      addRow(tLang('Fotografía', 'Cinematography'), det?.fotografia);
      if (det?.duracionHoras) addRow(tLang('Duración', 'Runtime'), (typeof formatearDuracionHm === 'function' ? formatearDuracionHm(det.duracionHoras) : `${det.duracionHoras} h`));
    } else if (cat === 'Series' || cat === 'Documentales') {
      addRow(tLang('Showrunner', 'Showrunner'), det?.showrunner || creadorInicial);
      addRow(tLang('Reparto', 'Cast'), det?.protagonistas);
      addRow(tLang('Guion', 'Writers'), det?.escritores);
      addRow(tLang('Música', 'Music'), det?.compositor);
    } else if (cat === 'Musica') {
      addRow(tLang('Artista', 'Artist'), det?.artista || creadorInicial);
      addRow(tLang('Productor', 'Producer'), det?.productor);
      addRow(tLang('Sello', 'Label'), det?.sello);
      if (det?.integrantes?.length) addRow(tLang('Integrantes', 'Members'), det.integrantes);
      if (det?.canciones?.length) addRow(tLang('Canciones', 'Tracks'), det.canciones);
    } else if (cat === 'Juegos') {
      if (typeof esSubDlcJuegos === 'function' && esSubDlcJuegos(sub)) {
        addRow(tLang('Juego base', 'Base game'), det?.juegoBase || item.subtitulo || item.juegoBase || '');
      }
      addRow(tLang('Desarrolladora', 'Developer'), det?.desarrolladora || creadorInicial);
      addRow(tLang('Distribuidora', 'Publisher'), det?.distribuidora);
      addRow(tLang('Director', 'Director'), det?.director);
      addRow(tLang('Compositor', 'Composer'), det?.compositor);
      addRow(tLang('Guion', 'Writer'), det?.escritor);
    } else {
      const subL = sub.toLowerCase();
      if (subL.includes('manga')) {
        addRow(tLang('Mangaka', 'Mangaka'), det?.mangaka || creadorInicial);
      } else if (subL.includes('cómic') || subL.includes('comic')) {
        addRow(tLang('Guion', 'Writers'), det?.escritores || creadorInicial);
        addRow(tLang('Dibujantes', 'Artists'), det?.dibujantes);
        addRow(tLang('Editorial', 'Publisher'), det?.editorial);
      } else {
        addRow(tLang('Autor', 'Author'), det?.escritor || creadorInicial);
        addRow(tLang('Editorial', 'Publisher'), det?.editorial);
        if (det?.paginas) addRow(tLang('Páginas', 'Pages'), det.paginas);
      }
    }
    return rows.join('');
  };

  const renderAvatarHtml = (av, altName) => {
    if (av && (String(av).startsWith('http') || String(av).startsWith('data:'))) {
      return `<img loading="lazy" decoding="async" src="${esc(av)}" alt="${esc(altName)}" class="prod-detail-friend-avatar-img">`;
    }
    return `<span>${esc(av || '🦊')}</span>`;
  };

  const renderUnifiedReviewsListHtml = (myList, friendList, emptyMessage) => {
    const miAv = (typeof perfilUsuario !== 'undefined' && (perfilUsuario?.fotoPerfil || perfilUsuario?.avatar)) || '🦊';
    const combined = [];

    (myList || []).forEach(r => {
      const rawF = r.fechaFin || r.fechaInicio || '';
      combined.push({
        isMine: true,
        id: r.id,
        user: tLang('Tú', 'You'),
        avatar: miAv,
        calificacion: Number(r.calificacion) || 0,
        comentario: r.comentario || '',
        fechaFmt: formatearFechaDetalle(r.fechaFin) || formatearFechaDetalle(r.fechaInicio) || '',
        sortTs: _parseFechaSortTs(rawF || r.createdAt || '')
      });
    });

    (friendList || []).forEach(a => {
      if (a.tipo !== 'visto') return;
      const rawF = a.fechaFin || a.fechaInicio || '';
      combined.push({
        isMine: false,
        id: a.recordId || '',
        user: a.amigo || '',
        avatar: a.amigoAvatar || '🦊',
        calificacion: Number(a.calificacion) || 0,
        comentario: a.comentario || '',
        fechaFmt: formatearFechaDetalle(a.fechaFin) || formatearFechaDetalle(a.fechaInicio) || '',
        sortTs: _parseFechaSortTs(rawF || a.createdAt || '')
      });
    });

    combined.sort((a, b) => (b.sortTs || 0) - (a.sortTs || 0));

    if (!combined.length) {
      return `<p class="prod-detail-reviews-empty">${esc(emptyMessage)}</p>`;
    }

    return `
      <div class="prod-detail-friends-list">
        ${combined.map(rev => {
          const starsHtml = rev.calificacion > 0
            ? `<div class="prod-detail-friend-stars">${renderEstrellasVisuales(rev.calificacion)}</div>`
            : '';
          const commHtml = rev.comentario ? `<p class="prod-detail-friend-comment">"${esc(rev.comentario)}"</p>` : '';
          const editBtnHtml = (rev.isMine && rev.id)
            ? `<button type="button" class="btn-icon-edit prod-detail-review-edit" data-reg-id="${esc(rev.id)}" title="${tLang('Editar registro', 'Edit entry')}" aria-label="${tLang('Editar registro', 'Edit entry')}"><svg class="h-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10"/></svg></button>`
            : '';
          return `
            <div class="prod-detail-friend-item ${rev.isMine ? 'is-mine' : ''}">
              <div class="prod-detail-friend-avatar">${renderAvatarHtml(rev.avatar, rev.user)}</div>
              <div class="prod-detail-friend-body">
                <div class="prod-detail-friend-head">
                  <span class="prod-detail-friend-user">${esc(rev.user)}</span>
                  <span class="prod-detail-friend-head-right">
                    ${rev.fechaFmt ? `<span class="prod-detail-friend-date">${esc(rev.fechaFmt)}</span>` : ''}
                    ${editBtnHtml}
                  </span>
                </div>
                ${starsHtml}
                ${commHtml}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  };

  const renderWatchlistBubblesHtml = () => {
    if (typeof obtenerAmigosActividadItem !== 'function') return '';
    const acts = obtenerAmigosActividadItem(item, cat);
    if (!acts.length) return '';
    const porAmigo = new Map();
    acts.forEach(a => {
      const key = String(a.amigoEmail || a.amigo || '').toLowerCase();
      if (!key) return;
      const prev = porAmigo.get(key);
      if (!prev || a.tipo === 'visto') {
        porAmigo.set(key, a);
      }
    });
    const lista = Array.from(porAmigo.values());
    if (!lista.length) return '';

    return `
      <div class="prod-detail-section prod-detail-wl-bubbles-section">
        <div class="prod-detail-section-title">${tLang('Actividad de amigos', "Friends' activity")}</div>
        <div class="prod-detail-wl-bubbles-row">
          ${lista.map(a => {
            const isVisto = a.tipo === 'visto';
            const estadoTxt = isVisto ? tLang('Registrado', 'Logged') : tLang('En Watchlist', 'In Watchlist');
            const badgeCls = isVisto ? 'is-logged' : 'is-wl';
            const iconSvg = isVisto
              ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 12.75 6 6 9-13.5"/></svg>`
              : `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0 1 11.186 0Z"/></svg>`;
            return `
              <div class="prod-detail-wl-bubble" title="${esc(`${a.amigo} (${estadoTxt})`)}">
                <div class="prod-detail-wl-bubble-img">${renderAvatarHtml(a.amigoAvatar, a.amigo)}</div>
                <span class="prod-detail-wl-bubble-badge ${badgeCls}" aria-hidden="true">
                  ${iconSvg}
                </span>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  };

  const renderReviewsSectionHtml = () => {
    const friendsActs = typeof obtenerAmigosActividadItem === 'function' ? obtenerAmigosActividadItem(item, cat) : [];
    const emptyMsg = tLang('Nadie en tu círculo la ha visto aún', 'No one in your circle has seen this yet');
    return `
      <div class="prod-detail-section prod-detail-reviews-section">
        <div class="prod-detail-section-title">${tLang('Reseñas y Comentarios', 'Reviews & Comments')}</div>
        ${renderUnifiedReviewsListHtml(misRegs, friendsActs, emptyMsg)}
      </div>
    `;
  };

  const matchSeasonNumber = (regOrAct, seasonNum) => {
    const num = Number(seasonNum);
    if (!num) return false;
    if (Number(regOrAct.numTempActual) === num) return true;
    const texto = `${regOrAct.subtitulo || ''} ${regOrAct.titulo || ''}`.toLowerCase();
    const re = new RegExp(`(?:temporada|season|temp\\.?|t|s)\\s*0*${num}(?!\\d)`, 'i');
    return re.test(texto);
  };

  const renderSeasonsSectionHtml = (det) => {
    const seasons = det?.seasons || [];
    if (!seasons.length) return '';
    const friendsAll = typeof obtenerAmigosActividadItem === 'function' ? obtenerAmigosActividadItem(item, cat) : [];
    const baseRegs = buscarRegistrosUsuarioParaProducto({ ...item, categoria: cat });
    return `
      <div class="prod-detail-section">
        <div class="prod-detail-section-title">${tLang('Temporadas', 'Seasons')}</div>
        <div class="prod-detail-season-tabs" role="tablist">
          ${seasons.map((s, idx) => `
            <button type="button" class="prod-detail-season-tab ${idx === 0 ? 'active' : ''}" data-season-tab="${s.seasonNumber}" role="tab">
              <span>${tLang('T', 'S')}${s.seasonNumber}</span>
            </button>
          `).join('')}
        </div>
        <div class="prod-detail-season-panels">
          ${seasons.map((s, idx) => {
            const sYear = s.airDate ? s.airDate.substring(0, 4) : '';
            const mySeasonRegs = baseRegs.filter(r => matchSeasonNumber(r, s.seasonNumber));
            const friendSeasonActs = friendsAll.filter(a => a.tipo === 'visto' && matchSeasonNumber(a, s.seasonNumber));
            const seasonLabel = s.name && !new RegExp(`^(temporada|season)\\s*${s.seasonNumber}$`, 'i').test(s.name.trim())
              ? `${tLang('Temporada', 'Season')} ${s.seasonNumber} · ${s.name}`
              : `${tLang('Temporada', 'Season')} ${s.seasonNumber}`;
            const seasonReviewsHtml = renderUnifiedReviewsListHtml(
              mySeasonRegs,
              friendSeasonActs,
              tLang('Sin reseñas para esta temporada aún', 'No reviews for this season yet')
            );
            return `
              <div class="prod-detail-season-panel" data-season-panel="${s.seasonNumber}" style="display:${idx === 0 ? 'block' : 'none'};">
                <div class="prod-detail-season-head">
                  ${s.poster ? `<img loading="lazy" src="${esc(s.poster)}" alt="${esc(seasonLabel)}" class="prod-detail-season-poster">` : ''}
                  <div class="prod-detail-season-info">
                    <div class="prod-detail-season-title">${esc(seasonLabel)}</div>
                    <div class="prod-detail-season-meta">
                      ${sYear ? `<span>${esc(sYear)}</span>` : ''}
                      ${s.episodeCount ? `<span>· ${s.episodeCount} ${tLang('episodios', 'episodes')}</span>` : ''}
                      ${s.rating5 ? `<span>· ${renderEstrellasPromedioHtml(s.rating5)}</span>` : ''}
                    </div>
                  </div>
                  <button type="button" class="btn-prod-mini-log" data-season-log="${s.seasonNumber}" title="${tLang('Registrar temporada', 'Log season')}" aria-label="${tLang('Registrar temporada', 'Log season')}">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12.75 11.25 15 15 9.75"/><circle cx="12" cy="12" r="9"/></svg>
                  </button>
                </div>
                <div class="prod-detail-season-episodes" data-episodes-box="${s.seasonNumber}">
                  <div class="prod-detail-season-ep-loading">${tLang('Cargando episodios...', 'Loading episodes...')}</div>
                </div>
                <div class="prod-detail-season-reviews">
                  <div class="prod-detail-season-subttl">${tLang('Reseñas y Comentarios', 'Reviews & Comments')}</div>
                  ${seasonReviewsHtml}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  };

  const renderStudioAlbumsHtml = (det) => {
    const albums = det?.studioAlbums || [];
    if (!albums.length) return '';
    return `
      <div class="prod-detail-section">
        <div class="prod-detail-section-title">${tLang('Álbumes de estudio', 'Studio Albums')}</div>
        <div class="prod-detail-albums-list">
          ${albums.map((alb, idx) => {
            const albItem = { categoria: 'Musica', subcategoria: 'Discos', titulo: alb.titulo, tituloOriginal: alb.titulo, creador: det?.artista || creadorInicial, anio: alb.anio, poster: alb.poster };
            const myAlbRegs = buscarRegistrosUsuarioParaProducto(albItem);
            const friendAlbActs = typeof obtenerAmigosActividadItem === 'function' ? obtenerAmigosActividadItem(albItem, 'Musica') : [];
            const allRatings = [
              ...myAlbRegs.map(r => Number(r.calificacion)).filter(n => n > 0),
              ...friendAlbActs.filter(a => a.tipo === 'visto').map(a => Number(a.calificacion)).filter(n => n > 0)
            ];
            const avgR = allRatings.length ? (allRatings.reduce((s, n) => s + n, 0) / allRatings.length) : (alb.rating5 || 0);
            const albReviewsHtml = renderUnifiedReviewsListHtml(
              myAlbRegs,
              friendAlbActs,
              tLang('Sin reseñas para este disco aún', 'No reviews for this album yet')
            );
            return `
              <div class="prod-detail-album-card" data-album-idx="${idx}">
                <div class="prod-detail-album-row">
                  <img loading="lazy" src="${esc(alb.poster || fallbackPosterSvg)}" onerror="this.onerror=null;this.src='${fallbackPosterSvg}';" alt="${esc(alb.titulo)}" class="prod-detail-album-cover">
                  <div class="prod-detail-album-info">
                    <div class="prod-detail-album-title">${esc(alb.titulo)}</div>
                    <div class="prod-detail-album-meta">
                      ${alb.anio ? `<span>${esc(alb.anio)}</span>` : ''}
                      ${avgR ? `<span>${alb.anio ? '· ' : ''}${renderEstrellasPromedioHtml(avgR)}</span>` : ''}
                    </div>
                    <div class="prod-detail-album-btns">
                      <a href="${esc(alb.spotifyUrl)}" target="_blank" rel="noopener noreferrer" class="btn-prod-spotify" onclick="event.stopPropagation()">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/></svg>
                        <span>Spotify</span>
                      </a>
                      <button type="button" class="btn-prod-mini-log" data-album-log="${idx}" title="${tLang('Registrar disco', 'Log album')}" aria-label="${tLang('Registrar disco', 'Log album')}">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12.75 11.25 15 15 9.75"/><circle cx="12" cy="12" r="9"/></svg>
                      </button>
                      <button type="button" class="btn-prod-album-toggle" data-album-toggle="${idx}" title="${tLang('Ver reseñas', 'View reviews')}">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                      </button>
                    </div>
                  </div>
                </div>
                <div class="prod-detail-album-reviews" data-album-reviews="${idx}" style="display:${(myAlbRegs.length || friendAlbActs.length) ? 'block' : 'none'};">
                  ${albReviewsHtml}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  };

  const renderGameDlcsHtml = (det) => {
    const dlcs = det?.dlcs || [];
    if (!dlcs.length) return '';
    return `
      <div class="prod-detail-section">
        <div class="prod-detail-section-title">${tLang('DLCs y Expansiones', 'DLCs & Expansions')}</div>
        <div class="prod-detail-albums-list">
          ${dlcs.map((dlc, idx) => {
            const parentName = dlc.juegoBase || titulo;
            const dlcTitleDisplay = (typeof formatearTituloDlcConJuego === 'function')
              ? formatearTituloDlcConJuego(dlc.titulo, parentName)
              : dlc.titulo;
            const dlcItem = {
              categoria: 'Juegos',
              subcategoria: 'DLCs',
              titulo: dlcTitleDisplay,
              tituloOriginal: dlcTitleDisplay,
              subtitulo: parentName,
              creador: dlc.creador || det?.desarrolladora || creadorInicial,
              anio: dlc.anio || '',
              poster: dlc.poster || ''
            };
            const rawDlcItem = { ...dlcItem, titulo: dlc.titulo, tituloOriginal: dlc.titulo };
            const myDlcRegs = buscarRegistrosUsuarioParaProducto(dlcItem);
            const _rawActs = [
              ...(typeof obtenerAmigosActividadItem === 'function' ? obtenerAmigosActividadItem(dlcItem, 'Juegos') : []),
              ...(dlc.titulo && dlc.titulo !== dlcTitleDisplay && typeof obtenerAmigosActividadItem === 'function' ? obtenerAmigosActividadItem(rawDlcItem, 'Juegos') : [])
            ];
            const _seenActKeys = new Set();
            const friendDlcActs = [];
            _rawActs.forEach(a => {
              if (!a) return;
              const uKey = a.tipo === 'visto'
                ? `${a.amigoEmail || a.amigo}_visto_${a.recordId || a.fechaFin || ''}`
                : `${a.amigoEmail || a.amigo}_${a.tipo}`;
              if (!_seenActKeys.has(uKey)) {
                _seenActKeys.add(uKey);
                friendDlcActs.push(a);
              }
            });
            const _playedMap = new Map();
            friendDlcActs.filter(a => a.tipo === 'visto').forEach(a => {
              const fKey = a.amigoEmail || a.amigo || '';
              if (fKey && !_playedMap.has(fKey)) _playedMap.set(fKey, a);
            });
            const friendPlayed = Array.from(_playedMap.values());
            const friendVisibles = friendPlayed.slice(0, 3);
            const friendExtra = friendPlayed.length - friendVisibles.length;
            const friendBubblesHtml = friendVisibles.length ? `
              <div class="prod-detail-dlc-friends-bubbles" onclick="event.stopPropagation()">
                ${friendVisibles.map(act => {
                  const av = act.amigoAvatar;
                  const avHtml = av && (String(av).startsWith('http') || String(av).startsWith('data:'))
                    ? `<img loading="lazy" decoding="async" src="${esc(av)}" alt="${esc(act.amigo)}">`
                    : `<span>${esc(av || '🦊')}</span>`;
                  const califTxt = act.calificacion ? ` (${act.calificacion})` : '';
                  const tooltip = `${act.amigo} ${tLang('ya lo jugó', 'played this')}${califTxt}`;
                  const actEncoded = encodeURIComponent(JSON.stringify(act));
                  return `<span class="prod-detail-dlc-friend-bubble" data-act="${actEncoded}" onclick="event.stopPropagation(); if (typeof abrirModalDetalleActividadAmigo === 'function') abrirModalDetalleActividadAmigo(this);" title="${esc(tooltip)}" aria-label="${esc(tooltip)}">${avHtml}</span>`;
                }).join('')}
                ${friendExtra > 0 ? `<span class="prod-detail-dlc-friend-more">+${friendExtra}</span>` : ''}
              </div>
            ` : '';
            const allRatings = [
              ...myDlcRegs.map(r => Number(r.calificacion)).filter(n => n > 0),
              ...friendDlcActs.filter(a => a.tipo === 'visto').map(a => Number(a.calificacion)).filter(n => n > 0)
            ];
            const avgR = allRatings.length ? (allRatings.reduce((s, n) => s + n, 0) / allRatings.length) : 0;
            const dateLbl = dlc.fechaSalida || dlc.anio || '';
            return `
              <div class="prod-detail-album-card" data-dlc-idx="${idx}">
                <div class="prod-detail-album-row">
                  <img loading="lazy" src="${esc(dlc.poster || fallbackPosterSvg)}" onerror="this.onerror=null;this.src='${fallbackPosterSvg}';" alt="${esc(dlcTitleDisplay)}" class="prod-detail-album-cover" style="object-fit:cover;">
                  <div class="prod-detail-album-info">
                    <div class="prod-detail-album-title">${esc(dlcTitleDisplay)}</div>
                    <div class="prod-detail-album-meta">
                      ${dateLbl ? `<span>${esc(dateLbl)}</span>` : ''}
                      ${avgR ? `<span>${dateLbl ? '· ' : ''}${renderEstrellasPromedioHtml(avgR)}</span>` : ''}
                    </div>
                    <div class="prod-detail-album-btns">
                      <button type="button" class="btn-prod-mini-log btn-prod-mini-log-plain" data-dlc-log="${idx}" title="${tLang('Registrar DLC', 'Log DLC')}" aria-label="${tLang('Registrar DLC', 'Log DLC')}">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12.75 11.25 15 15 9.75"/><circle cx="12" cy="12" r="9"/></svg>
                      </button>
                      ${friendBubblesHtml}
                    </div>
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  };

  const btnWlTitle = enWl ? tLang('En tu Watchlist', 'In your Watchlist') : tLang('Agregar a Watchlist', 'Add to Watchlist');
  const btnQuickTitle = tLang('Registro rápido', 'Quick log');

  vProd.innerHTML = `
    <div class="prod-detail-hero">
      <button type="button" class="prod-detail-back-btn" id="btn-prod-detail-back" title="${tLang('Volver', 'Back')}" aria-label="${tLang('Volver', 'Back')}">
        <svg class="h-icon" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18"/></svg>
      </button>
      <div class="prod-detail-hero-actions">
        <button type="button" class="btn-discover-poster-icon btn-discover-wl-icon ${enWl ? 'added' : ''}" id="prod-detail-btn-wl" title="${esc(btnWlTitle)}" aria-label="${esc(btnWlTitle)}">
          <svg viewBox="0 0 24 24" fill="${enWl ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0 1 11.186 0Z"/></svg>
        </button>
        <button type="button" class="btn-discover-poster-icon btn-discover-quick-icon ${misRegs.length ? 'logged' : ''}" id="prod-detail-btn-log" title="${esc(btnQuickTitle)}" aria-label="${esc(btnQuickTitle)}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12.75 11.25 15 15 9.75"/><circle cx="12" cy="12" r="9"/></svg>
        </button>
      </div>
      ${poster ? `<img id="prod-detail-backdrop" class="prod-detail-backdrop is-blurred-fallback" src="${esc(poster)}" alt="">` : `<div id="prod-detail-backdrop-empty" style="width:100%;height:100%;background:linear-gradient(135deg, var(--card), var(--bg));"></div>`}
      <div class="prod-detail-hero-gradient"></div>
    </div>

    <div class="prod-detail-main-row">
      <img class="prod-detail-poster" src="${esc(poster || fallbackPosterSvg)}" onerror="this.onerror=null;this.src='${fallbackPosterSvg}';" alt="${esc(titulo)}">
      <div class="prod-detail-title-col">
        <h2 class="prod-detail-title">${esc(titulo)}</h2>
        ${subtitulo && subtitulo !== titulo ? `<div class="prod-detail-subtitle">${esc(subtitulo)}</div>` : ''}
        <div class="prod-detail-meta-line" id="prod-detail-meta-line">
          ${anio ? `<span>${esc(anio)}</span>` : ''}
          ${creadorInicial ? `<span>· ${esc(creadorInicial)}</span>` : ''}
          <span id="prod-detail-rating-wrap"></span>
        </div>
      </div>
    </div>

    <div class="prod-detail-genres-line" id="prod-detail-genres"></div>

    <div id="prod-detail-dlc-parent-wrap"></div>

    <div id="prod-detail-collections-wrap"></div>

    <div class="prod-detail-section">
      <div class="prod-detail-section-title">${tLang('Sinopsis', 'Synopsis')}</div>
      <p class="prod-detail-synopsis-text" id="prod-detail-synopsis">${esc(sinopsisInicial || tLang('Cargando sinopsis...', 'Loading synopsis...'))}</p>
    </div>

    <div class="prod-detail-section">
      <div class="prod-detail-section-title">${tLang('Créditos y detalles', 'Credits & details')}</div>
      <div class="prod-detail-credits-list" id="prod-detail-credits">
        ${renderCreditsHtml(null)}
      </div>
    </div>

    <div id="prod-detail-watch-providers-wrap"></div>
    <div id="prod-detail-seasons-wrap"></div>
    <div id="prod-detail-albums-wrap"></div>
    <div id="prod-detail-dlcs-wrap"></div>

    <div id="prod-detail-wl-friends-wrap">${renderWatchlistBubblesHtml()}</div>
    <div id="prod-detail-reviews-wrap">${renderReviewsSectionHtml()}</div>
  `;

  vProd.style.display = 'block';
  if (typeof animarEntradaSubtab === 'function') animarEntradaSubtab(vProd);
  window.scrollTo({ top: 0, behavior: 'smooth' });

  const bindReviewEditButtons = (rootEl) => {
    (rootEl || vProd).querySelectorAll('.prod-detail-review-edit').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const rid = btn.getAttribute('data-reg-id');
        if (rid && typeof abrirEditorRegistroCompleto === 'function') {
          abrirEditorRegistroCompleto(rid);
        }
      };
    });
  };
  bindReviewEditButtons(vProd);

  const btnBack = document.getElementById('btn-prod-detail-back');
  if (btnBack) btnBack.onclick = () => cerrarDetalleProductoDiscover();

  const btnLog = document.getElementById('prod-detail-btn-log');
  if (btnLog) {
    btnLog.onclick = () => {
      if (typeof abrirModalRegistroRapidoSwipe === 'function') {
        abrirModalRegistroRapidoSwipe({ ...item, categoria: cat, subcategoria: sub }, () => {
          btnLog.classList.add('logged');
          if (window._prodDetailToken === token && vProd.style.display !== 'none') {
            abrirDetalleProductoDiscover(item, false);
          }
        });
      } else {
        registrarDirectoDesdeDiscover(item);
      }
    };
  }

  const btnWl = document.getElementById('prod-detail-btn-wl');
  if (btnWl) {
    btnWl.onclick = () => {
      agregarAWatchlistDirecto(item, btnWl);
    };
  }

  vProd.style.setProperty('--prod-hero-opacity', '1');
  vProd.style.setProperty('--prod-hero-blur', '0px');
  if (window._prodDetailScrollHandler) {
    window.removeEventListener('scroll', window._prodDetailScrollHandler);
  }
  window._prodDetailScrollHandler = () => {
    if (!vProd || vProd.style.display === 'none') {
      window.removeEventListener('scroll', window._prodDetailScrollHandler);
      return;
    }
    const y = Math.max(0, window.scrollY || window.pageYOffset || 0);
    const ratio = Math.min(1, y / 210);
    vProd.style.setProperty('--prod-hero-opacity', String(Math.max(0, 1 - ratio * 1.05).toFixed(3)));
    vProd.style.setProperty('--prod-hero-blur', `${(ratio * 14).toFixed(1)}px`);
  };
  window.addEventListener('scroll', window._prodDetailScrollHandler, { passive: true });

  if (typeof buscarColeccionesDeProducto === 'function') {
    buscarColeccionesDeProducto(item, cat, sub).then(cols => {
      if (window._prodDetailToken !== token || vProd.style.display === 'none' || !cols?.length) return;
      const colWrap = document.getElementById('prod-detail-collections-wrap');
      if (!colWrap) return;
      colWrap.innerHTML = `
        <div class="prod-detail-collections-row">
          ${cols.map((col, idx) => `
            <button type="button" class="prod-detail-collection-btn" data-col-idx="${idx}">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><g transform="rotate(90 12 12)"><path d="M6 6.878V6a2.25 2.25 0 0 1 2.25-2.25h7.5A2.25 2.25 0 0 1 18 6v.878m-12 0c.235-.083.487-.128.75-.128h10.5c.263 0 .515.045.75.128m-12 0A2.25 2.25 0 0 0 4.5 9v.878m13.5-3A2.25 2.25 0 0 1 19.5 9v.878m-15 0a2.246 2.246 0 0 0 .75-.128m13.5 0c.235-.083.487-.128.75-.128m-15 0A2.25 2.25 0 0 0 3 12v6a2.25 2.25 0 0 0 2.25 2.25h13.5A2.25 2.25 0 0 0 21 18v-6a2.25 2.25 0 0 0-2.25-2.25m-15 0h15"/></g></svg>
              <span>${esc(col.titulo)}</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>
            </button>
          `).join('')}
        </div>
      `;
      colWrap.querySelectorAll('.prod-detail-collection-btn').forEach(btn => {
        btn.onclick = () => {
          const cIdx = Number(btn.getAttribute('data-col-idx'));
          const colObj = cols[cIdx];
          if (colObj && typeof abrirColeccionDiscover === 'function') {
            abrirColeccionDiscover(colObj);
          }
        };
      });
    }).catch(() => {});
  }

  const isDlcView = cat === 'Juegos' && (((typeof esSubDlcJuegos === 'function') && esSubDlcJuegos(sub)) || item.esDlc === true);
  let dlcBaseGame = String(item.juegoBase || item.subtitulo || '').trim();
  if (isDlcView && !dlcBaseGame && String(titulo).includes(':')) {
    dlcBaseGame = (typeof extraerJuegoBaseDeTituloDlc === 'function')
      ? extraerJuegoBaseDeTituloDlc(titulo)
      : String(titulo).slice(0, String(titulo).lastIndexOf(':')).trim();
  }
  const renderDlcParentLink = (baseName) => {
    const wrap = document.getElementById('prod-detail-dlc-parent-wrap');
    const cleanBase = String(baseName || '').trim();
    if (!wrap || !isDlcView || !cleanBase || normTxt(cleanBase) === normTxt(titulo)) return;
    wrap.innerHTML = `
      <button type="button" class="prod-detail-dlc-parent-link" id="btn-prod-dlc-base-game" aria-label="${esc(tLang(`Ver juego base: ${cleanBase}`, `View base game: ${cleanBase}`))}">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 12h4m-2-2v4m7-1h.01M18 11h.01M5.5 6.5h13A3.5 3.5 0 0 1 22 10v4.2a3.8 3.8 0 0 1-3.8 3.8c-1.3 0-2.5-.6-3.2-1.7L14 15h-4l-1 1.3A3.8 3.8 0 0 1 5.8 18 3.8 3.8 0 0 1 2 14.2V10a3.5 3.5 0 0 1 3.5-3.5Z"/></svg>
        <span>${esc(tLang('Juego base:', 'Base game:'))} ${esc(cleanBase)}</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>
      </button>
    `;
    const btnBase = document.getElementById('btn-prod-dlc-base-game');
    if (btnBase) {
      btnBase.onclick = () => {
        abrirDetalleProductoDiscover({
          categoria: 'Juegos',
          subcategoria: 'Videojuegos',
          titulo: cleanBase,
          tituloOriginal: cleanBase,
          creador: creadorInicial,
          poster: ''
        });
      };
    }
  };
  if (isDlcView && dlcBaseGame) renderDlcParentLink(dlcBaseGame);

  if (typeof SERVER_API !== 'undefined' && typeof SERVER_API.obtenerDetalleTecnicoModal === 'function') {
    const _dlcExtraOpts = isDlcView ? {
      juegoBase: dlcBaseGame,
      idRef: item.idRef || '',
      poster: poster || '',
      fechaSalida: item.fechaSalida || '',
      sinopsis: sinopsisInicial || ''
    } : null;
    SERVER_API.obtenerDetalleTecnicoModal(titulo, creadorInicial, cat, sub, anio, _dlcExtraOpts).then(det => {
      if (window._prodDetailToken !== token || !det || vProd.style.display === 'none') return;
      if (isDlcView && det.juegoBase) renderDlcParentLink(det.juegoBase);

      if (det.backdrop) {
        const hero = vProd.querySelector('.prod-detail-hero');
        if (hero) {
          let img = document.getElementById('prod-detail-backdrop');
          if (!img) {
            const empty = document.getElementById('prod-detail-backdrop-empty');
            if (empty) empty.remove();
            img = document.createElement('img');
            img.id = 'prod-detail-backdrop';
            img.alt = '';
            hero.insertBefore(img, hero.firstChild);
          }
          img.className = 'prod-detail-backdrop';
          img.src = det.backdrop;
        }
      }

      const ratingWrap = document.getElementById('prod-detail-rating-wrap');
      if (ratingWrap && (det.rating5 || det.rating)) {
        const r5 = det.rating5 || parseFloat(det.rating) || 0;
        ratingWrap.innerHTML = renderEstrellasPromedioHtml(r5);
      }

      const genresEl = document.getElementById('prod-detail-genres');
      if (genresEl && det.genero) {
        const parts = String(det.genero).split(',').map(g => g.trim()).filter(Boolean);
        genresEl.textContent = parts.join(' · ');
      }

      const synEl = document.getElementById('prod-detail-synopsis');
      if (synEl && det.sinopsis) {
        synEl.textContent = det.sinopsis;
        item.sinopsis = det.sinopsis;
      }

      const creditsEl = document.getElementById('prod-detail-credits');
      if (creditsEl) {
        creditsEl.innerHTML = renderCreditsHtml(det);
      }

      const resolvedCreator = det.director || det.showrunner || det.desarrolladora || det.artista || det.escritores || det.escritor || det.mangaka;
      if (isValidVal(resolvedCreator)) {
        item.creador = resolvedCreator;
      }

      const wpWrap = document.getElementById('prod-detail-watch-providers-wrap');
      if (wpWrap && (det.watchProviders || det.releaseDatesByCountry || det.releaseDateIso) && (cat === 'Peliculas' || cat === 'Series' || cat === 'Documentales')) {
        const PAISES_WP = [
          ['CL', 'Chile'], ['AR', 'Argentina'], ['MX', 'México'], ['ES', 'España'],
          ['CO', 'Colombia'], ['PE', 'Perú'], ['UY', 'Uruguay'], ['EC', 'Ecuador'],
          ['VE', 'Venezuela'], ['BO', 'Bolivia'], ['PY', 'Paraguay'], ['US', 'USA'],
          ['GB', 'UK'], ['BR', 'Brasil'], ['FR', 'Francia'], ['DE', 'Alemania']
        ];
        const esPeliculaEnCinesEnPais = (countryCode) => {
          if (cat !== 'Peliculas') return false;
          const nowMs = Date.now();
          const maxDaysMs = 110 * 24 * 60 * 60 * 1000;
          const list = Array.isArray(det.releaseDatesByCountry) ? det.releaseDatesByCountry : [];
          const countryEntry = list.find(x => x && x.iso_3166_1 === countryCode) || list.find(x => x && x.iso_3166_1 === 'US');
          const releases = countryEntry?.release_dates || [];
          const theatricalDates = releases
            .filter(r => r && (r.type === 3 || r.type === 2) && r.release_date)
            .map(r => Date.parse(r.release_date))
            .filter(ms => !isNaN(ms) && ms <= nowMs && (nowMs - ms) <= maxDaysMs);
          if (theatricalDates.length > 0) {
            const hasDigital = releases.some(r => r && r.type === 4 && r.release_date && Date.parse(r.release_date) <= nowMs);
            if (!hasDigital) return true;
          }
          if (det.releaseDateIso) {
            const rMs = Date.parse(det.releaseDateIso);
            if (!isNaN(rMs) && rMs <= nowMs && (nowMs - rMs) <= 95 * 24 * 60 * 60 * 1000) {
              return true;
            }
          }
          return false;
        };

        const renderWpForCountry = (countryCode) => {
          if (window._prodDetailToken !== token || vProd.style.display === 'none') return;
          const allResults = det.watchProviders || {};
          const entry = allResults[countryCode] || null;
          const streamList = [];
          const seenProv = new Set();
          [...(entry?.flatrate || []), ...(entry?.free || []), ...(entry?.ads || [])].forEach(p => {
            if (!p?.provider_name || seenProv.has(p.provider_id)) return;
            seenProv.add(p.provider_id);
            streamList.push(p);
          });
          const rentBuyList = [];
          if (!streamList.length) {
            [...(entry?.rent || []), ...(entry?.buy || [])].forEach(p => {
              if (!p?.provider_name || seenProv.has(p.provider_id)) return;
              seenProv.add(p.provider_id);
              rentBuyList.push(p);
            });
          }
          const paisKnown = PAISES_WP.some(([c]) => c === countryCode);
          const opts = paisKnown ? PAISES_WP : [[countryCode, countryCode], ...PAISES_WP];
          const countryLabel = opts.find(([c]) => c === countryCode)?.[1] || countryCode;
          const listToShow = streamList.length ? streamList : rentBuyList;
          const subKind = streamList.length ? '' : (rentBuyList.length ? tLang('Alquiler / Compra', 'Rent / Buy') : '');
          const enCines = !streamList.length && esPeliculaEnCinesEnPais(countryCode);

          wpWrap.innerHTML = `
            <div class="prod-detail-section">
              <div class="prod-detail-wp-header">
                <div class="prod-detail-section-title" style="margin:0;">${tLang('Dónde ver', 'Where to watch')}</div>
                <div class="cfg-dropdown-wrap prod-detail-wp-dd-wrap" id="prod-detail-wp-dd-wrap">
                  <button type="button" class="cfg-dropdown-trigger prod-detail-wp-dd-btn" id="btn-prod-wp-country" aria-haspopup="listbox" aria-expanded="false">
                    <span>${esc(countryLabel)}</span>
                    <svg class="h-icon cfg-dd-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px;"><path d="m19.5 8.25-7.5 7.5-7.5-7.5"/></svg>
                  </button>
                  <div class="cfg-dropdown-menu prod-detail-wp-dd-menu" id="menu-prod-wp-country" role="listbox" style="display:none;">
                    ${opts.map(([code, name]) => `<button type="button" class="cfg-dropdown-item ${code === countryCode ? 'active' : ''}" data-country="${esc(code)}"><span>${esc(name)}</span><span class="cfg-dd-check">✓</span></button>`).join('')}
                  </div>
                </div>
              </div>
              ${enCines ? `<div class="prod-detail-wp-theaters">${tLang('Actualmente en cines', 'Currently in theaters')}</div>` : ''}
              ${subKind ? `<div class="prod-detail-wp-subkind">${esc(subKind)}</div>` : ''}
              ${listToShow.length ? `
                <div class="prod-detail-wp-row">
                  ${listToShow.map(p => `
                    <a href="${esc(entry?.link || '#')}" target="_blank" rel="noopener noreferrer" class="prod-detail-wp-item" title="${esc(p.provider_name)}">
                      ${p.logo_path ? `<img loading="lazy" src="https://image.tmdb.org/t/p/w92${esc(p.logo_path)}" alt="${esc(p.provider_name)}" class="prod-detail-wp-logo">` : ''}
                      <span class="prod-detail-wp-name">${esc(p.provider_name)}</span>
                    </a>
                  `).join('')}
                </div>
                <div class="prod-detail-wp-attr">JustWatch</div>
              ` : (!enCines ? `
                <p class="prod-detail-wp-empty">${tLang(`No disponible en plataformas en ${countryLabel}`, `Not available on streaming in ${countryLabel}`)}</p>
              ` : '')}
            </div>
          `;
          const btnTrig = document.getElementById('btn-prod-wp-country');
          const menuEl = document.getElementById('menu-prod-wp-country');
          if (btnTrig && menuEl) {
            btnTrig.onclick = (e) => {
              e.stopPropagation();
              const isOpen = menuEl.style.display === 'block';
              menuEl.style.display = isOpen ? 'none' : 'block';
              btnTrig.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
            };
            menuEl.querySelectorAll('.cfg-dropdown-item').forEach(optBtn => {
              optBtn.onclick = (e) => {
                e.stopPropagation();
                const code = optBtn.getAttribute('data-country');
                if (code) {
                  try { localStorage.setItem('mediary_user_country_manual', code); } catch (_) {}
                  renderWpForCountry(code);
                }
              };
            });
            if (!window._prodWpOutsideClickBound) {
              document.addEventListener('click', () => {
                const m = document.getElementById('menu-prod-wp-country');
                const b = document.getElementById('btn-prod-wp-country');
                if (m) m.style.display = 'none';
                if (b) b.setAttribute('aria-expanded', 'false');
              });
              window._prodWpOutsideClickBound = true;
            }
          }
        };
        const getPaisPromise = typeof SERVER_API.detectarPaisUsuario === 'function'
          ? SERVER_API.detectarPaisUsuario()
          : Promise.resolve('CL');
        getPaisPromise.then(code => renderWpForCountry(code || 'CL')).catch(() => renderWpForCountry('CL'));
      }

      const seasonsWrap = document.getElementById('prod-detail-seasons-wrap');
      if (seasonsWrap && det.seasons?.length) {
        seasonsWrap.innerHTML = renderSeasonsSectionHtml(det);
        bindReviewEditButtons(seasonsWrap);
        const loadEpisodesForSeason = (sNum) => {
          const panelEl = seasonsWrap.querySelector(`[data-season-panel="${sNum}"]`);
          if (!panelEl || panelEl.dataset.epsLoaded || !det.tmdbId || typeof SERVER_API.obtenerEpisodiosTemporada !== 'function') return;
          panelEl.dataset.epsLoaded = '1';
          const epBox = panelEl.querySelector(`[data-episodes-box="${sNum}"]`);
          SERVER_API.obtenerEpisodiosTemporada(det.tmdbId, sNum).then(eps => {
            if (!epBox || window._prodDetailToken !== token) return;
            if (!eps?.length) {
              epBox.innerHTML = `<div class="prod-detail-season-ep-loading">${tLang('Episodios no disponibles', 'Episodes unavailable')}</div>`;
              return;
            }
            epBox.innerHTML = `
              <div class="prod-detail-season-subttl">${tLang('Episodios', 'Episodes')}</div>
              <div class="prod-detail-episodes-list">
                ${eps.map(ep => `
                  <div class="prod-detail-episode-row">
                    <span class="prod-detail-episode-num">${ep.episodeNumber}</span>
                    <span class="prod-detail-episode-name">${esc(ep.name)}</span>
                    ${ep.rating5 ? `<span class="prod-detail-episode-rate">★ ${ep.rating5.toFixed(1)}</span>` : ''}
                  </div>
                `).join('')}
              </div>
            `;
          }).catch(() => {});
        };
        seasonsWrap.querySelectorAll('[data-season-tab]').forEach(tabBtn => {
          tabBtn.onclick = () => {
            const sNum = Number(tabBtn.getAttribute('data-season-tab'));
            seasonsWrap.querySelectorAll('[data-season-tab]').forEach(b => b.classList.toggle('active', b === tabBtn));
            seasonsWrap.querySelectorAll('[data-season-panel]').forEach(p => {
              p.style.display = Number(p.getAttribute('data-season-panel')) === sNum ? 'block' : 'none';
            });
            loadEpisodesForSeason(sNum);
          };
        });
        seasonsWrap.querySelectorAll('[data-season-log]').forEach(logBtn => {
          logBtn.onclick = (e) => {
            e.stopPropagation();
            const sNum = Number(logBtn.getAttribute('data-season-log'));
            if (typeof abrirModalRegistroRapidoSwipe === 'function') {
              abrirModalRegistroRapidoSwipe({
                ...item,
                categoria: cat,
                subcategoria: 'Temporadas',
                esTemporadaUnica: true,
                numTempActual: String(sNum),
                totalTempOficiales: String(det.seasons.length),
                subtitulo: `${tLang('Temporada', 'Season')} ${sNum}`
              }, () => {
                if (window._prodDetailToken === token && vProd.style.display !== 'none') {
                  abrirDetalleProductoDiscover(item, false);
                }
              });
            }
          };
        });
        if (det.seasons[0]?.seasonNumber) {
          loadEpisodesForSeason(det.seasons[0].seasonNumber);
        }
      }

      const albumsWrap = document.getElementById('prod-detail-albums-wrap');
      if (albumsWrap && det.studioAlbums?.length) {
        albumsWrap.innerHTML = renderStudioAlbumsHtml(det);
        bindReviewEditButtons(albumsWrap);
        albumsWrap.querySelectorAll('.prod-detail-album-card').forEach(cardEl => {
          const idx = Number(cardEl.getAttribute('data-album-idx'));
          const alb = det.studioAlbums[idx];
          const rowEl = cardEl.querySelector('.prod-detail-album-row');
          if (rowEl && alb) {
            rowEl.onclick = (e) => {
              if (e.target.closest('button, a')) return;
              abrirDetalleProductoDiscover({
                categoria: 'Musica',
                subcategoria: 'Discos',
                titulo: alb.titulo,
                tituloOriginal: alb.titulo,
                creador: det.artista || creadorInicial,
                anio: alb.anio,
                poster: alb.poster
              });
            };
          }
          const spBtn = cardEl.querySelector('.btn-prod-spotify');
          if (spBtn && alb && !alb.hasDirectSpotify && typeof obtenerTokenSpotifyValido === 'function') {
            spBtn.onclick = async (e) => {
              e.stopPropagation();
              e.preventDefault();
              try {
                const tok = await obtenerTokenSpotifyValido().catch(() => null);
                if (tok) {
                  const qSp = encodeURIComponent(`album:${alb.titulo} artist:${det.artista || creadorInicial}`);
                  const r = await fetch(`https://api.spotify.com/v1/search?q=${qSp}&type=album&limit=3`, {
                    headers: { Authorization: `Bearer ${tok}` }
                  });
                  if (r.ok) {
                    const data = await r.json();
                    const direct = data?.albums?.items?.[0]?.external_urls?.spotify;
                    if (direct) {
                      alb.spotifyUrl = direct;
                      alb.hasDirectSpotify = true;
                      spBtn.href = direct;
                      window.open(direct, '_blank', 'noopener,noreferrer');
                      return;
                    }
                  }
                }
              } catch (_) {}
              window.open(alb.spotifyUrl, '_blank', 'noopener,noreferrer');
            };
          }
        });
        albumsWrap.querySelectorAll('[data-album-log]').forEach(btn => {
          btn.onclick = (e) => {
            e.stopPropagation();
            const idx = Number(btn.getAttribute('data-album-log'));
            const alb = det.studioAlbums[idx];
            if (alb && typeof abrirModalRegistroRapidoSwipe === 'function') {
              abrirModalRegistroRapidoSwipe({
                categoria: 'Musica',
                subcategoria: 'Discos',
                titulo: alb.titulo,
                tituloOriginal: alb.titulo,
                creador: det.artista || creadorInicial,
                anio: alb.anio,
                poster: alb.poster
              }, () => {
                if (window._prodDetailToken === token && vProd.style.display !== 'none') {
                  abrirDetalleProductoDiscover(item, false);
                }
              });
            }
          };
        });
        albumsWrap.querySelectorAll('[data-album-toggle]').forEach(btn => {
          btn.onclick = (e) => {
            e.stopPropagation();
            const idx = btn.getAttribute('data-album-toggle');
            const box = albumsWrap.querySelector(`[data-album-reviews="${idx}"]`);
            if (box) {
              const isOpen = box.style.display !== 'none';
              box.style.display = isOpen ? 'none' : 'block';
              btn.classList.toggle('is-open', !isOpen);
            }
          };
        });
      }

      const dlcsWrap = document.getElementById('prod-detail-dlcs-wrap');
      if (dlcsWrap && cat === 'Juegos' && det.dlcs?.length) {
        dlcsWrap.innerHTML = renderGameDlcsHtml(det);
        dlcsWrap.querySelectorAll('.prod-detail-album-card[data-dlc-idx]').forEach(cardEl => {
          const idx = Number(cardEl.getAttribute('data-dlc-idx'));
          const dlc = det.dlcs[idx];
          const rowEl = cardEl.querySelector('.prod-detail-album-row');
          if (rowEl && dlc) {
            rowEl.onclick = (e) => {
              if (e.target.closest('button, a, .prod-detail-dlc-friend-bubble')) return;
              const parentName = dlc.juegoBase || titulo;
              const formattedDlcTitle = (typeof formatearTituloDlcConJuego === 'function')
                ? formatearTituloDlcConJuego(dlc.titulo, parentName)
                : dlc.titulo;
              abrirDetalleProductoDiscover({
                categoria: 'Juegos',
                subcategoria: 'DLCs',
                esDlc: true,
                idRef: dlc.idRef || '',
                titulo: formattedDlcTitle,
                tituloOriginal: formattedDlcTitle,
                subtitulo: parentName,
                juegoBase: parentName,
                creador: dlc.creador || det.desarrolladora || creadorInicial,
                anio: dlc.anio || '',
                fechaSalida: dlc.fechaSalida || '',
                sinopsis: dlc.sinopsis || '',
                poster: dlc.poster || ''
              });
            };
          }
        });
        dlcsWrap.querySelectorAll('[data-dlc-log]').forEach(btn => {
          btn.onclick = (e) => {
            e.stopPropagation();
            const idx = Number(btn.getAttribute('data-dlc-log'));
            const dlc = det.dlcs[idx];
            if (dlc && typeof abrirModalRegistroRapidoSwipe === 'function') {
              const parentName = dlc.juegoBase || titulo;
              const formattedDlcTitle = (typeof formatearTituloDlcConJuego === 'function')
                ? formatearTituloDlcConJuego(dlc.titulo, parentName)
                : dlc.titulo;
              abrirModalRegistroRapidoSwipe({
                categoria: 'Juegos',
                subcategoria: 'DLCs',
                titulo: formattedDlcTitle,
                tituloOriginal: formattedDlcTitle,
                subtitulo: parentName,
                juegoBase: parentName,
                creador: dlc.creador || det.desarrolladora || creadorInicial,
                anio: dlc.anio || '',
                poster: dlc.poster || ''
              }, () => {
                if (window._prodDetailToken === token && vProd.style.display !== 'none') {
                  abrirDetalleProductoDiscover(item, false);
                }
              });
            }
          };
        });
      }
    }).catch(() => {});
  }
}

let _discoverRenderSig = '';
function renderizarDiscoverVista(forzar = false) {
  if (estado.categoria !== 'discover') return;
  const box = document.getElementById('contenedor-discover-secciones');
  if (!box || !estado.discoverData) return;
  const l = userPrefs.lang || 'es';
  const sig = `${estado.discoverSeed || 1}|${estado.discoverIndiceCat || 'Peliculas'}|${estado.discoverIndiceSub || ''}|${(estado.discoverCatsActivas || []).join(',')}|${l}|${estado.discoverData.timestamp || ''}`;
  if (!forzar && _discoverRenderSig === sig && box.children.length > 0) return;
  _discoverRenderSig = sig;
  if (typeof renderizarColeccionesDiscover === 'function') renderizarColeccionesDiscover();
  box.innerHTML = '';
  const secTitulos = {
    peliculas: l === 'en' ? 'Trending & Popular Movies' : 'Películas en Tendencia y Populares',
    documentales: l === 'en' ? 'Featured & Acclaimed Documentaries' : 'Documentales Destacados y Aclamados',
    series: l === 'en' ? 'Trending & Acclaimed Series' : 'Series en Tendencia y Aclamadas',
    docuseries: l === 'en' ? 'Acclaimed & Popular Docuseries' : 'Docuseries Aclamadas y Populares',
    musica: l === 'en' ? 'Trending Music & Modern Classics' : 'Música en Tendencia y Álbumes Destacados',
    juegos: l === 'en' ? 'Trending & Acclaimed Games' : 'Juegos en Tendencia y Aclamados',
    libros: l === 'en' ? 'Bestsellers & Featured Books' : 'Libros Más Leídos y Novedades',
    comics: l === 'en' ? 'Graphic Novels & Comics (Marvel & DC)' : 'Cómics y Novelas Gráficas (Marvel & DC)',
    mangas: l === 'en' ? 'Popular & Trending Manga' : 'Mangas Más Leídos y Populares'
  };
  const secciones = [
    { key: 'peliculas', titulo: secTitulos.peliculas, cat: 'Peliculas', sub: 'Películas' },
    { key: 'documentales', titulo: secTitulos.documentales, cat: 'Documentales', sub: 'Documentales' },
    { key: 'series', titulo: secTitulos.series, cat: 'Series', sub: 'Series Completas' },
    { key: 'docuseries', titulo: secTitulos.docuseries, cat: 'Documentales', sub: 'Series Documentales' },
    { key: 'musica', titulo: secTitulos.musica, cat: 'Musica', sub: 'Discos' },
    { key: 'juegos', titulo: secTitulos.juegos, cat: 'Juegos', sub: 'Videojuegos' },
    { key: 'libros', titulo: secTitulos.libros, cat: 'Lecturas', sub: 'Libros' },
    { key: 'comics', titulo: secTitulos.comics, cat: 'Lecturas', sub: 'Cómics' },
    { key: 'mangas', titulo: secTitulos.mangas, cat: 'Lecturas', sub: 'Mangas' }
  ];
  const selCat = estado.discoverIndiceCat || 'Peliculas';
  const selSub = estado.discoverIndiceSub || 'Películas';
  let keysPermitidas = ['peliculas'];
  if (selCat === 'Peliculas') keysPermitidas = ['peliculas'];
  else if (selCat === 'Documentales') keysPermitidas = ['documentales', 'docuseries'];
  else if (selCat === 'Series') keysPermitidas = ['series'];
  else if (selCat === 'Musica') keysPermitidas = ['musica'];
  else if (selCat === 'Juegos') keysPermitidas = ['juegos'];
  else if (selCat === 'Lecturas') {
    if (selSub === 'Cómics') keysPermitidas = ['comics'];
    else if (selSub === 'Mangas') keysPermitidas = ['mangas'];
    else keysPermitidas = ['libros'];
  }
  const discFrag = document.createDocumentFragment();
  let primeraSeccionRenderizada = false;
  secciones.forEach(sec => {
    if (!keysPermitidas.includes(sec.key)) return;
    let items = estado.discoverData[sec.key] || [];
    if (sec.key === 'musica' && !items.length && (estado.discoverData.discos || estado.discoverData.artistas)) {
      items = [...(estado.discoverData.discos || []), ...(estado.discoverData.artistas || [])];
    }
    if (sec.key === 'comics') {
      items = (items || []).filter(it => {
        if (!it || !it.titulo || !it.poster) return false;
        const anio = parseInt(it.anio, 10);
        if (anio && anio < 2018) return false;
        const t = (it.titulo || '').toLowerCase();
        if (t.includes('sensibility') || t.includes('treasure island') || t.includes('land of oz') || t.includes('war of the worlds') || t.includes('screwtape') || t.includes('coloring book')) return false;
        return true;
      });
      if (!items.length) {
        items = [...COMICS_FALLBACK_DEFAULT];
      }
    }
    if (!items.length) return;

    const filtrados = items.filter(it => !esObraYaVistaOEnLista(it));
    const vistosSet = new Set(leerDiscoverVistos(sec.key));
    const noVistos = filtrados.filter(it => !vistosSet.has(_normDiscoverKey(it.tituloOriginal || it.titulo)));
    const yaVistos = filtrados.filter(it => vistosSet.has(_normDiscoverKey(it.tituloOriginal || it.titulo)));
    const ordenados = [...noVistos, ...yaVistos];
    const poolFinal = ordenados.length ? ordenados : items;

    if (!estado.discoverLimites || typeof estado.discoverLimites !== 'object') estado.discoverLimites = {};
    const limite = Math.min(96, estado.discoverLimites[sec.key] || 24);
    const incluirColecciones = !primeraSeccionRenderizada;
    primeraSeccionRenderizada = true;
    const cantProductos = incluirColecciones ? Math.max(1, limite - 1) : limite;
    const itemsVisibles = poolFinal.slice(0, cantProductos);
    registrarDiscoverVistos(sec.key, itemsVisibles);

    const secWrapper = document.createElement('div');
    secWrapper.className = 'discover-carousel-wrapper';

    if (incluirColecciones) {
      const mainTitleEl = document.getElementById('discover-main-section-title');
      if (mainTitleEl) mainTitleEl.textContent = sec.titulo;
    } else {
      const header = document.createElement('div');
      header.className = 'home-clean-section-header';
      header.style.marginTop = '18px';
      header.innerHTML = `<div class="home-clean-title" style="margin:0;">${sec.titulo}</div>`;
      secWrapper.appendChild(header);
    }

    const grid = document.createElement('div');
    grid.className = 'discover-grid-3col';
    grid.id = `discover-grid-${sec.key}`;

    const dGridFrag = document.createDocumentFragment();
    if (incluirColecciones) {
      const splitCard = document.createElement('div');
      splitCard.className = 'discover-feature-split-card';
      splitCard.id = 'btn-discover-feature-split';
      splitCard.innerHTML = `
        <button type="button" class="discover-feature-half-btn" id="btn-discover-swipe-open" onclick="if(typeof abrirModoSwipeDiscover==='function')abrirModoSwipeDiscover()">
          <span class="discover-feature-half-icon">
            <svg class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7.5 21 3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5"/></svg>
          </span>
          <span class="discover-feature-half-label" data-i18n="btn_discover_swipe">Swipe</span>
        </button>
        <button type="button" class="discover-feature-half-btn" id="btn-discover-colecciones-open" onclick="if(typeof abrirIndiceColeccionesDiscover==='function')abrirIndiceColeccionesDiscover()">
          <span class="discover-feature-half-icon">
            <svg class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><g transform="rotate(90 12 12)"><path d="M6 6.878V6a2.25 2.25 0 0 1 2.25-2.25h7.5A2.25 2.25 0 0 1 18 6v.878m-12 0c.235-.083.487-.128.75-.128h10.5c.263 0 .515.045.75.128m-12 0A2.25 2.25 0 0 0 4.5 9v.878m13.5-3A2.25 2.25 0 0 1 19.5 9v.878m-15 0a2.246 2.246 0 0 0 .75-.128m13.5 0c.235-.083.487-.128.75-.128m-15 0A2.25 2.25 0 0 0 3 12v6a2.25 2.25 0 0 0 2.25 2.25h13.5A2.25 2.25 0 0 0 21 18v-6a2.25 2.25 0 0 0-2.25-2.25m-15 0h15"/></g></svg>
          </span>
          <span class="discover-feature-half-label" data-i18n="btn_discover_collections">${typeof tLang === 'function' ? tLang('Colecciones', 'Collections') : 'Colecciones'}</span>
        </button>
      `;
      dGridFrag.appendChild(splitCard);
    }
    itemsVisibles.forEach(it => {
      const card = document.createElement('div');
      card.className = 'discover-card';
      const titOrig = it.tituloOriginal || it.titulo || tLang('Sin título', 'Untitled');
      const titEn = (it.tituloIngles && it.tituloIngles.toLowerCase() !== titOrig.toLowerCase()) ? it.tituloIngles : '';
      const posterFallback = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='240' fill='%23334155'><rect width='100%' height='100%'/></svg>";
      const yaEnLista = estaEnWatchlist(it);
      const itemConCat = { ...it, categoria: it.categoria || sec.cat, subcategoria: it.subcategoria || sec.sub };
      const admiteLib = typeof admiteLibreriaItem === 'function' && admiteLibreriaItem(itemConCat);
      const yaEnLib = admiteLib && typeof estaEnLibreria === 'function' && estaEnLibreria(itemConCat);
      const yaRegistrada = typeof buscarRegistroUsuarioParaProducto === 'function' && Boolean(buscarRegistroUsuarioParaProducto(itemConCat));
      const creadorLimpio = (it.creador && it.creador !== 'Desconocido') ? String(it.creador).trim() : '';
      const metaTexto = [creadorLimpio, it.anio].filter(Boolean).join(', ');
      const btnWlTitle = yaEnLista ? tLang('En tu Watchlist', 'In your Watchlist') : tLang('Agregar a Watchlist', 'Add to Watchlist');
      const btnLibTitle = yaEnLib ? tLang('Quitar de mi librería', 'Remove from my library') : tLang('Tengo este título (fijar en Watchlist)', 'In my library (pin in Watchlist)');
      const btnQuickTitle = tLang('Registro rápido', 'Quick log');
      const friendsBubblesHtml = typeof renderizarBurbujasAmigosPoster === 'function'
        ? renderizarBurbujasAmigosPoster(itemConCat, sec.cat)
        : '';

      card.innerHTML = `
        <div class="discover-poster-wrap">
          <div class="poster-loading-placeholder">${titOrig}</div>
          ${it.poster ? `<img class="discover-poster" loading="lazy" src="${it.poster}" alt="${titOrig}" onload="this.classList.add('is-loaded')" onerror="this.style.display='none'">` : ''}
          ${friendsBubblesHtml}
          <div class="discover-poster-actions">
            <button type="button" class="btn-discover-poster-icon btn-discover-wl-icon ${yaEnLista ? 'added' : ''}" title="${btnWlTitle}" aria-label="${btnWlTitle}">
              <svg viewBox="0 0 24 24" fill="${yaEnLista ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0 1 11.186 0Z"/></svg>
            </button>
            ${admiteLib ? `
            <button type="button" class="btn-discover-poster-icon btn-discover-library-icon ${yaEnLib ? 'owned' : ''}" title="${btnLibTitle}" aria-label="${btnLibTitle}">
              ${getHeroIcon('library-shelf', '', 19)}
            </button>
            ` : ''}
          </div>
          <button type="button" class="btn-discover-poster-icon btn-discover-quick-icon ${yaRegistrada ? 'logged' : ''}" title="${btnQuickTitle}" aria-label="${btnQuickTitle}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12.75 11.25 15 15 9.75"/><circle cx="12" cy="12" r="9"/></svg>
          </button>
        </div>
        <div class="discover-body">
          <div>
            <div class="discover-item-title">${titOrig}</div>
            ${titEn ? `<div class="discover-item-en-sub">(${titEn})</div>` : ''}
            ${metaTexto ? `<div class="discover-item-meta">${metaTexto}</div>` : ''}
          </div>
        </div>
      `;
      const btnWl = card.querySelector('.btn-discover-wl-icon');
      const btnLib = card.querySelector('.btn-discover-library-icon');
      btnWl.onclick = e => {
        e.stopPropagation();
        agregarAWatchlistDirecto(itemConCat, btnWl);
        if (btnLib && !btnWl.classList.contains('added')) {
          btnLib.classList.remove('owned');
        }
      };
      if (btnLib) {
        btnLib.onclick = e => {
          e.stopPropagation();
          toggleEnLibreria(itemConCat, btnLib, btnWl);
        };
      }
      const btnQuick = card.querySelector('.btn-discover-quick-icon');
      btnQuick.onclick = e => {
        e.stopPropagation();
        if (typeof abrirModalRegistroRapidoSwipe === 'function') {
          abrirModalRegistroRapidoSwipe({ ...it, categoria: it.categoria || sec.cat, subcategoria: it.subcategoria || sec.sub }, () => {
            btnQuick.classList.add('logged');
          });
        } else {
          registrarDirectoDesdeDiscover(it);
        }
      };
      card.style.cursor = 'pointer';
      card.onclick = e => {
        if (e.target.closest('.btn-discover-poster-icon, .discover-friend-avatar-btn, .discover-poster-friends-bubbles')) return;
        abrirDetalleProductoDiscover(it);
      };
      dGridFrag.appendChild(card);
    });

    grid.appendChild(dGridFrag);
    secWrapper.appendChild(grid);

    if (limite < 96) {
      const showMoreWrap = document.createElement('div');
      showMoreWrap.className = 'discover-show-more-wrap';
      const sentinel = document.createElement('div');
      sentinel.className = 'discover-infinite-sentinel';
      sentinel.dataset.secKey = sec.key;
      sentinel.style.cssText = 'min-height:28px; display:flex; align-items:center; justify-content:center; color:var(--muted); font-size:0.78rem;';
      sentinel.textContent = estado._discoverLoadingMore?.[sec.key]
        ? (l === 'en' ? 'Loading more...' : 'Cargando más...')
        : '';
      showMoreWrap.appendChild(sentinel);
      secWrapper.appendChild(showMoreWrap);
    }

    discFrag.appendChild(secWrapper);
  });
  box.appendChild(discFrag);
  aplicarEstilosGlobales();

  if (window._discoverInfiniteObserver) {
    try { window._discoverInfiniteObserver.disconnect(); } catch (e) {}
  }
  const sentinels = box.querySelectorAll('.discover-infinite-sentinel');
  if (sentinels.length && typeof IntersectionObserver === 'function') {
    window._discoverInfiniteObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const sk = entry.target.dataset.secKey;
          if (sk) mostrarMasDiscover(sk, entry.target);
        }
      });
    }, { rootMargin: '260px 0px' });
    sentinels.forEach(s => window._discoverInfiniteObserver.observe(s));
  }
}

function mostrarMasDiscover(secKey, el) {
  if (!estado.discoverLimites || typeof estado.discoverLimites !== 'object') estado.discoverLimites = {};
  if (!estado._discoverLoadingMore || typeof estado._discoverLoadingMore !== 'object') estado._discoverLoadingMore = {};
  const actual = Math.min(96, estado.discoverLimites[secKey] || 24);
  if (actual >= 96 || estado._discoverLoadingMore[secKey]) return;
  const siguiente = Math.min(96, actual + 24);

  const curItems = (estado.discoverData?.[secKey] || []).filter(it => !esObraYaVistaOEnLista(it));
  if (curItems.length >= siguiente) {
    estado.discoverLimites[secKey] = siguiente;
    renderizarDiscoverVista(true);
    return;
  }

  estado._discoverLoadingMore[secKey] = true;
  const l = (typeof userPrefs !== 'undefined' && userPrefs.lang) || 'es';
  if (el) {
    el.textContent = l === 'en' ? 'Loading more...' : 'Cargando más...';
  }
  estado.discoverSeed = ((Number(estado.discoverSeed) || 1) % 20) + 1;
  const gustos = obtenerResumenGustosUsuario();
  google.script.run.withSuccessHandler(d => {
    estado._discoverLoadingMore[secKey] = false;
    estado.discoverLimites[secKey] = siguiente;
    if (d && estado.discoverData) {
      Object.keys(d).forEach(k => {
        if (!Array.isArray(d[k])) return;
        const prev = Array.isArray(estado.discoverData[k]) ? estado.discoverData[k] : [];
        const seenKeys = new Set(prev.map(x => _normDiscoverKey(x?.tituloOriginal || x?.titulo)));
        const extras = d[k].filter(x => {
          const nk = _normDiscoverKey(x?.tituloOriginal || x?.titulo);
          if (!nk || seenKeys.has(nk)) return false;
          seenKeys.add(nk);
          return true;
        });
        estado.discoverData[k] = [...prev, ...extras];
      });
      estado.discoverData.timestamp = d.timestamp || estado.discoverData.timestamp;
    }
    renderizarDiscoverVista(true);
  }).obtenerDescubrimientos(estado.discoverSeed, gustos);
}
window.mostrarMasDiscover = mostrarMasDiscover;

function renderizarDiscoverEnCategoria(cat) {
  const box = document.getElementById('categoria-discover-dedicado');
  if (!box) return;
  box.style.display = 'none';
  box.innerHTML = '';
  return;
  const catMap = {
    Peliculas: ['peliculas'],
    Documentales: ['documentales', 'docuseries'],
    Series: ['series'],
    Musica: ['musica'],
    Juegos: ['juegos'],
    Lecturas: ['libros', 'comics', 'mangas']
  };
  const keys = catMap[cat];
  if (!keys || (typeof esSubcategoriaWatchlist === 'function' && esSubcategoriaWatchlist(estado.subcategoria))) {
    box.style.display = 'none';
    box.innerHTML = '';
    return;
  }
  box.style.display = 'block';
  if (!estado.discoverData) {
    box.innerHTML = '';
    if (typeof precargarDiscoverEnSegundoPlano === 'function') {
      precargarDiscoverEnSegundoPlano(estado.discoverSeed || 1);
    }
    return;
  }

  const l = userPrefs.lang || 'es';
  const secTitulos = {
    peliculas: l === 'en' ? 'Trending & Popular Movies' : 'Películas en Tendencia y Populares',
    documentales: l === 'en' ? 'Featured Documentaries' : 'Documentales Destacados',
    series: l === 'en' ? 'Trending & Acclaimed Series' : 'Series en Tendencia y Aclamadas',
    docuseries: l === 'en' ? 'Acclaimed Docuseries' : 'Docuseries Aclamadas',
    musica: l === 'en' ? 'Trending Music & Albums' : 'Música en Tendencia y Álbumes',
    juegos: l === 'en' ? 'Trending & Acclaimed Games' : 'Juegos en Tendencia y Aclamados',
    libros: l === 'en' ? 'Bestsellers & Featured Books' : 'Libros Más Leídos y Novedades',
    comics: l === 'en' ? 'Graphic Novels & Comics' : 'Cómics y Novelas Gráficas',
    mangas: l === 'en' ? 'Popular & Trending Manga' : 'Mangas Más Leídos y Populares'
  };
  const subMap = {
    peliculas: 'Películas',
    documentales: 'Documentales',
    series: 'Series Completas',
    docuseries: 'Series Documentales',
    musica: 'Discos',
    juegos: 'Videojuegos',
    libros: 'Libros',
    comics: 'Cómics',
    mangas: 'Mangas'
  };

  box.innerHTML = `
    <hr class="home-section-divider">
    <div class="home-clean-section-header" style="justify-content:space-between;">
      <div class="home-clean-title">
        <span class="emoji-dyn"><svg class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"/></svg></span>
        <span data-i18n="nav_discover">Discover</span>
      </div>
    </div>
    <div id="categoria-discover-tracks"></div>
  `;

  const tracksCont = box.querySelector('#categoria-discover-tracks');
  const frag = document.createDocumentFragment();
  let totalRendered = 0;

  keys.forEach(key => {
    let items = estado.discoverData[key] || [];
    if (key === 'musica' && !items.length && (estado.discoverData.discos || estado.discoverData.artistas)) {
      items = [...(estado.discoverData.discos || []), ...(estado.discoverData.artistas || [])];
    }
    if (key === 'comics') {
      items = (items || []).filter(it => {
        if (!it || !it.titulo || !it.poster) return false;
        const anio = parseInt(it.anio, 10);
        if (anio && anio < 2018) return false;
        const t = (it.titulo || '').toLowerCase();
        if (t.includes('sensibility') || t.includes('treasure island') || t.includes('land of oz') || t.includes('war of the worlds') || t.includes('screwtape') || t.includes('coloring book')) return false;
        return true;
      });
      if (!items.length) items = [...COMICS_FALLBACK_DEFAULT];
    }
    if (!items.length) return;
    totalRendered++;

    const sub = subMap[key] || '';
    const secWrapper = document.createElement('div');
    secWrapper.className = 'discover-carousel-wrapper';

    const header = document.createElement('div');
    header.className = 'discover-carousel-header';
    header.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;">
        <span class="discover-section-title" style="margin:0;padding:0;">${secTitulos[key] || key}</span>
      </div>
      <div class="discover-carousel-controls">
        <button type="button" class="btn-carousel-nav" title="${l === 'en' ? 'Previous' : 'Anterior'}">‹</button>
        <button type="button" class="btn-carousel-nav" title="${l === 'en' ? 'Next' : 'Siguiente'}">›</button>
      </div>
    `;
    const [btnPrev, btnNext] = header.querySelectorAll('.btn-carousel-nav');
    secWrapper.appendChild(header);

    const track = document.createElement('div');
    track.className = 'discover-carousel-track';
    btnPrev.onclick = () => track.scrollBy({ left: -Math.max(280, track.clientWidth * 0.8), behavior: 'smooth' });
    btnNext.onclick = () => track.scrollBy({ left: Math.max(280, track.clientWidth * 0.8), behavior: 'smooth' });

    const dGridFrag = document.createDocumentFragment();
    items.slice(0, 20).forEach(it => {
      const card = document.createElement('div');
      card.className = 'discover-card';
      const titOrig = it.tituloOriginal || it.titulo || tLang('Sin título', 'Untitled');
      const titEn = (it.tituloIngles && it.tituloIngles.toLowerCase() !== titOrig.toLowerCase()) ? it.tituloIngles : '';
      const posterFallback = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='240' fill='%23334155'><rect width='100%' height='100%'/></svg>";
      const yaEnLista = estaEnWatchlist(it);
      const creadorConRol = formatearCreadorConRol(cat, sub, it.creador);
      const btnAddTxt = yaEnLista ? (l === 'en' ? `${getHeroIcon('check', '', 13)} In List` : `${getHeroIcon('check', '', 13)} En Lista`) : (l === 'en' ? `${getHeroIcon('plus', '', 13)} Watchlist` : `${getHeroIcon('plus', '', 13)} Lista`);
      const btnLogTitle = l === 'en' ? 'Log in my history now' : 'Registrar ahora en mi historial';

      card.innerHTML = `
        ${it.motivo ? `<div class="discover-rec-badge">${formatearMotivoHeroicon(it.motivo)}</div>` : ''}
        ${it.anio ? `<div class="discover-year-badge">${it.anio}</div>` : ''}
        <div class="discover-poster-wrap">
          <div class="poster-loading-placeholder">${titOrig}</div>
          ${it.poster ? `<img class="discover-poster" loading="lazy" src="${it.poster}" alt="${titOrig}" onload="this.classList.add('is-loaded')" onerror="this.style.display='none'">` : ''}
        </div>
        <div class="discover-body">
          <div>
            <div class="discover-item-title">${titOrig}</div>
            ${titEn ? `<div class="discover-item-en-sub">(${titEn})</div>` : ''}
            <div class="discover-item-meta">
              ${creadorConRol ? `<span class="discover-creator-tag">${creadorConRol}</span>` : ''}
              ${it.anio ? `<span class="discover-year-sub">(${it.anio})</span>` : ''}
            </div>
            ${renderizarInsigniasAmigosDiscover(it, cat)}
          </div>
          <div class="discover-actions">
            <button type="button" class="btn-add-discover ${yaEnLista ? 'added' : ''}">${btnAddTxt}</button>
            <button type="button" class="btn-log-discover" title="${btnLogTitle}"><svg style="width:15px;height:15px;" class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 12.75 6 6 9-13.5"/></svg></button>
          </div>
        </div>
      `;
      const btnAdd = card.querySelector('.btn-add-discover');
      btnAdd.onclick = () => {
        if (btnAdd.classList.contains('added')) return;
        btnAdd.classList.add('added');
        btnAdd.innerHTML = l === 'en' ? '<svg style="width:13px;height:13px;" class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 12.75 6 6 9-13.5"/></svg> Added' : '<svg style="width:13px;height:13px;" class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 12.75 6 6 9-13.5"/></svg> Agregado';
        agregarAWatchlistDirecto(it, btnAdd);
      };
      card.querySelector('.btn-log-discover').onclick = () => registrarDirectoDesdeDiscover(it);
      card.style.cursor = 'pointer';
      card.onclick = e => {
        if (e.target.closest('.btn-add-discover, .btn-log-discover')) return;
        abrirDetalleProductoDiscover(it);
      };
      dGridFrag.appendChild(card);
    });

    track.appendChild(dGridFrag);
    secWrapper.appendChild(track);
    frag.appendChild(secWrapper);
  });

  if (!totalRendered) {
    box.style.display = 'none';
    box.innerHTML = '';
    return;
  }
  tracksCont.appendChild(frag);
  aplicarEstilosGlobales();
}
window.renderizarDiscoverEnCategoria = renderizarDiscoverEnCategoria;
// --- FUNCIONES WATCHLIST ---
function obtenerItemsWatchlistActuales() {
  const sortAlpha = (arr) => [...arr].sort((a, b) => {
    const libA = (typeof estaEnLibreria === 'function' && estaEnLibreria(a)) ? 0 : 1;
    const libB = (typeof estaEnLibreria === 'function' && estaEnLibreria(b)) ? 0 : 1;
    if (libA !== libB) return libA - libB;
    return String(a.titulo || '').localeCompare(String(b.titulo || ''), undefined, { sensitivity: 'base' });
  });
  if (estado.categoria === 'watchlists') {
    const cat = estado.wlCategoria || 'Peliculas';
    const sub = estado.wlSubcategoria || 'Películas';
    return sortAlpha((estado.watchlist || []).filter(w => itemPerteneceAWatchlist(w, cat, sub)));
  }
  const c = estado.categoria, s = estado.subcategoria;
  return sortAlpha((estado.watchlist || []).filter(w => itemPerteneceAWatchlist(w, c, s)));
}
function renderizarWatchlist() { const c = estado.categoria, s = estado.subcategoria; const grid = document.getElementById('grid-watchlist-items'); if (!grid) return; grid.innerHTML = ''; const items = obtenerItemsWatchlistActuales(); const l = userPrefs.lang || 'es';
const catNom = I18N[l]?.cats?.[c] || CONFIG[c]?.nombre || c; let titNombre = I18N[l]?.subs?.[s] || s; if (s === 'Watchlist') titNombre = `Watchlist: ${catNom}`; const titEl = document.getElementById('titulo-watchlist-nombre'); if (titEl) titEl.textContent = `${titNombre} (${items.length})`; if (!items.length) {
grid.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:32px; color:var(--muted); background:var(--card); border-radius:4px; border:1px solid var(--border);">${l === 'en' ? `No pending items in <strong>${titNombre}</strong>. Use the search bar above or explore Discover to add one!` : `No tienes elementos pendientes en <strong>${titNombre}</strong>. ¡Usa el buscador de arriba o explora Discover para agregar uno!`}</div>`; aplicarEstilosGlobales(); return; }
const wlFrag = document.createDocumentFragment();
if (typeof crearTarjetaRuletaWatchlist === 'function') {
  wlFrag.appendChild(crearTarjetaRuletaWatchlist(c));
}
const posterFallbackWl2 = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='170' height='255' fill='%23334155'><rect width='100%' height='100%'/></svg>";
items.forEach(it => {
  const card = document.createElement('div');
  card.className = 'watchlist-card';
  const creadorLimpio = (it.creador && it.creador !== 'Desconocido') ? String(it.creador).trim() : '';
  const metaTexto = [creadorLimpio, it.anio].filter(Boolean).join(', ');
  const admiteLib = typeof admiteLibreriaItem === 'function' && admiteLibreriaItem(it);
  const enLib = admiteLib && typeof estaEnLibreria === 'function' && estaEnLibreria(it);
  const btnLibTitle = enLib ? tLang('Quitar de mi librería', 'Remove from my library') : tLang('Tengo este título (fijar en Watchlist)', 'In my library (pin in Watchlist)');
  card.innerHTML = `
    <div class="discover-poster-wrap">
      <img class="watchlist-poster" loading="lazy" src="${it.poster || posterFallbackWl2}" onerror="this.onerror=null;this.src='${posterFallbackWl2}';" onclick="abrirFichaTecnica('${it.id}')" title="${tLang('Ver ficha técnica', 'View details')}">
      <div class="discover-poster-actions">
        <button type="button" class="btn-discover-poster-icon btn-discover-wl-icon added" title="${tLang('Quitar de Watchlist', 'Remove from Watchlist')}" aria-label="${tLang('Quitar de Watchlist', 'Remove from Watchlist')}" onclick="event.stopPropagation(); borrarItemWatchlist('${it.id}')">
          <svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0 1 11.186 0Z"/></svg>
        </button>
        ${admiteLib ? `
        <button type="button" class="btn-discover-poster-icon btn-discover-library-icon ${enLib ? 'owned' : ''}" title="${btnLibTitle}" aria-label="${btnLibTitle}" onclick="event.stopPropagation(); toggleEnLibreriaPorId('${it.id}', this)">
          ${getHeroIcon('library-shelf', '', 19)}
        </button>
        ` : ''}
        <button type="button" class="btn-discover-poster-icon btn-discover-quick-icon" title="${tLang('Registro rápido', 'Quick log')}" aria-label="${tLang('Registro rápido', 'Quick log')}" onclick="event.stopPropagation(); consumirDesdeWatchlist('${it.id}')">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12.75 11.25 15 15 9.75"/><circle cx="12" cy="12" r="9"/></svg>
        </button>
      </div>
    </div>
    <div class="watchlist-body">
      <div>
        <div class="watchlist-item-title" onclick="abrirFichaTecnica('${it.id}')" style="cursor:pointer;">${it.titulo}</div>
        ${metaTexto ? `<div class="watchlist-item-meta">${metaTexto}</div>` : ''}
        ${obtenerBadgeAmigoActividad(it.titulo, it.categoria)}
      </div>
    </div>
  `;
  wlFrag.appendChild(card);
});
grid.appendChild(wlFrag);
aplicarEstilosGlobales();
}
function buscarItemEnWatchlist(it) {
  if (!it || !Array.isArray(estado.watchlist) || !estado.watchlist.length) return null;
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s*\(\d{4}\)$/, '').replace(/[^a-z0-9]/g, '');
  const candKeys = new Set([norm(it.tituloOriginal), norm(it.titulo), norm(it.tituloIngles), norm(it.subtitulo)].filter(Boolean));
  if (!candKeys.size) return null;
  const targetCat = it.categoria || '';
  return estado.watchlist.find(w => {
    if (targetCat && w.categoria && targetCat !== 'discover' && targetCat !== 'inicio' && w.categoria !== targetCat) return false;
    return candKeys.has(norm(w.titulo)) || (w.subtitulo && candKeys.has(norm(w.subtitulo)));
  }) || null;
}

function _actualizarBotonWatchlistVisual(btnEl, added) {
  if (!btnEl) return;
  const isIconBtn = btnEl.classList.contains('btn-discover-poster-icon') || btnEl.classList.contains('btn-discover-wl-icon');
  btnEl.classList.toggle('added', added);
  if (isIconBtn) {
    const svgEl = btnEl.querySelector('svg');
    if (svgEl) svgEl.setAttribute('fill', added ? 'currentColor' : 'none');
    const lbl = added ? tLang('Quitar de Watchlist', 'Remove from Watchlist') : tLang('Agregar a Watchlist', 'Add to Watchlist');
    btnEl.title = lbl;
    btnEl.setAttribute('aria-label', lbl);
  } else if (added) {
    btnEl.innerHTML = `<svg style="width:13px;height:13px;" class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 12.75 6 6 9-13.5"/></svg> ${tLang('En Lista', 'In List')}`;
  } else {
    btnEl.innerHTML = (typeof getHeroIcon === 'function' ? getHeroIcon('plus', '', 13) : '+') + ` ${tLang('Lista', 'List')}`;
  }
}

function agregarAWatchlistDirecto(it, btnEl = null, opts = {}) {
  if (!estado.userEmail) {
    _actualizarBotonWatchlistVisual(btnEl, false);
    abrirModalAuthSupabase('login');
    return alert(userPrefs.lang === 'en' ? 'Sign in first to save to your Watchlist.' : 'Inicia sesión en tu cuenta primero para guardar en tu Watchlist.');
  }

  const existente = buscarItemEnWatchlist(it);
  if (existente) {
    _actualizarBotonWatchlistVisual(btnEl, false);
    quitarDeLibreriaSilencioso(existente);
    estado.watchlist = (estado.watchlist || []).filter(w => String(w.id) !== String(existente.id));
    if (typeof renderizarWatchlist === 'function' && estado.categoria === 'watchlists') renderizarWatchlist();
    if (typeof renderizarWatchlistDedicada === 'function' && document.getElementById('grid-watchlist-dedicada')) renderizarWatchlistDedicada();
    google.script.run.withSuccessHandler(() => {
      if (!opts.silentToast) {
        mostrarToastPersonalizado(userPrefs.lang === 'en' ? `"${existente.titulo}" removed from Watchlist` : `"${existente.titulo}" quitado de tu Watchlist`);
      }
      cargarWatchlist();
    }).eliminarDeWatchlist(existente.id, estado.userEmail);
    return;
  }

  let targetCat = it.categoria || (estado.categoria === 'watchlists' ? estado.wlCategoria : estado.categoria);
  if (!targetCat || targetCat === 'inicio' || targetCat === 'watchlists' || targetCat === 'todas_watchlists' || targetCat === 'discover') {
    targetCat = 'Peliculas';
  }
  let targetSub = it.subcategoria || (estado.categoria === 'watchlists' ? estado.wlSubcategoria : estado.subcategoria);
  if (targetCat === 'Peliculas') {
    if (String(targetSub).toLowerCase().includes('cortometraje')) targetSub = 'Cortometrajes';
    else targetSub = 'Películas';
  } else if (targetCat === 'Documentales') {
    const sLow = String(targetSub).toLowerCase();
    if (sLow.includes('docuserie') || sLow.includes('serie')) targetSub = 'Series Documentales';
    else targetSub = 'Documentales';
  } else if (targetCat === 'Series') {
    targetSub = 'Temporadas';
  } else if (targetCat === 'Musica') {
    if (String(targetSub).toLowerCase().includes('artista')) targetSub = 'Artistas/Grupos';
    else targetSub = 'Discos';
  } else if (targetCat === 'Juegos') {
    targetSub = 'Videojuegos';
  } else if (targetCat === 'Lecturas') {
    const sLow = String(targetSub).toLowerCase();
    if (sLow.includes('comic') || sLow.includes('cómic')) targetSub = 'Cómics';
    else if (sLow.includes('manga')) targetSub = 'Mangas';
    else targetSub = 'Libros';
  }
  const payload = {
    categoria: targetCat,
    subcategoria: targetSub,
    titulo: it.tituloOriginal || it.titulo,
    subtitulo: it.tituloIngles || it.subtitulo || '',
    creador: it.creador || 'Desconocido',
    anio: it.anio || '',
    poster: it.poster || ''
  };
  ['search-results', 'search-results-wl'].forEach(id => {
    const resBox = document.getElementById(id);
    if (resBox) { resBox.innerHTML = ''; resBox.style.display = 'none'; }
  });
  ['input-search', 'input-search-wl'].forEach(id => {
    const inSearch = document.getElementById(id);
    if (inSearch) inSearch.value = '';
  });
  _actualizarBotonWatchlistVisual(btnEl, true);
  google.script.run.withSuccessHandler(res => {
    if (res?.exito) {
      if (!opts.silentToast) {
        mostrarToastPersonalizado(userPrefs.lang === 'en' ? `"${payload.titulo}" added to pending watchlist! ` : `¡"${payload.titulo}" añadido a pendientes en Supabase! `);
      }
      cargarWatchlist();
      _actualizarBotonWatchlistVisual(btnEl, true);
    } else {
      _actualizarBotonWatchlistVisual(btnEl, false);
      alert('Error: ' + res?.error);
    }
  }).guardarEnWatchlist(payload, estado.userEmail);
}
function borrarItemWatchlist(id) {
  const item = (estado.watchlist || []).find(w => String(w.id) === String(id));
  if (item) quitarDeLibreriaSilencioso(item);
  estado.watchlist = (estado.watchlist || []).filter(w => String(w.id) !== String(id));
  if (typeof renderizarWatchlist === 'function' && document.getElementById('grid-watchlist-items')) renderizarWatchlist();
  if (typeof renderizarWatchlistDedicada === 'function' && document.getElementById('grid-watchlist-dedicada')) renderizarWatchlistDedicada();
  google.script.run.withSuccessHandler(() => {
    mostrarToastPersonalizado(userPrefs.lang === 'en' ? 'Removed from list' : 'Eliminado de la lista');
    cargarWatchlist();
  }).eliminarDeWatchlist(id, estado.userEmail);
}
function consumirDesdeWatchlist(id) { const item = estado.watchlist.find(w => w.id === id); if (!item) return; let destCat = item.categoria || 'Peliculas'; let destSub = item.subcategoria;
if (destCat === 'Peliculas') {
  destSub = (String(destSub).toLowerCase().includes('cortometraje')) ? 'Cortometrajes' : 'Películas';
} else if (destCat === 'Documentales') {
  const sLow = String(destSub).toLowerCase();
  destSub = (sLow.includes('docuserie') || sLow.includes('serie')) ? 'Series Documentales' : 'Documentales';
} else if (destCat === 'Series') {
  destSub = 'Temporadas';
} else if (destCat === 'Musica') {
  destSub = (String(destSub).toLowerCase().includes('artista')) ? 'Artistas/Grupos' : 'Discos';
} else if (destCat === 'Juegos') {
  destSub = 'Videojuegos';
} else if (destCat === 'Lecturas') {
  const sLow = String(destSub).toLowerCase();
  if (sLow.includes('comic') || sLow.includes('cómic')) destSub = 'Cómics';
  else if (sLow.includes('manga')) destSub = 'Mangas';
  else destSub = 'Libros';
}
cambiarCat(destCat, destSub); setTimeout(() => { seleccionarItem({ tituloOriginal: item.titulo, tituloIngles: item.subtitulo, creador: item.creador, anio: item.anio, sinopsis: '', poster: item.poster
}); establecerFechaHoy(); }, 200); }
function cerrarModalFelicitacionWatchlist() { document.getElementById('modal-felicitaciones-watchlist').style.display = 'none'; }
function abrirMenuRuletaWl() {
  const cat = (typeof estado !== 'undefined' && estado.wlCategoria) ? estado.wlCategoria : 'Peliculas';
  const permiteAmigos = ['Peliculas', 'Documentales', 'Series', 'Juegos'].includes(cat);

  if (!permiteAmigos) {
    iniciarRecomendacionAzar();
    return;
  }

  const m = document.getElementById('modal-menu-ruleta-wl');
  if (m) m.style.display = 'flex';
}
function cerrarMenuRuletaWl() {
  const m = document.getElementById('modal-menu-ruleta-wl');
  if (m) m.style.display = 'none';
}
function ejecutarRuletaWl(tipo, catOverride = null) {
  cerrarMenuRuletaWl();
  if (tipo === 'individual') {
    iniciarRecomendacionAzar();
  } else if (tipo === 'amigos') {
    const rawCat = catOverride || (typeof estado !== 'undefined' && estado.wlCategoria) || 'Peliculas';
    const cat = ['Peliculas', 'Documentales', 'Series', 'Juegos'].includes(rawCat) ? rawCat : 'Peliculas';
    if (typeof abrirModalRuleta === 'function') {
      abrirModalRuleta(cat);
    } else if (typeof abrirModalRuletaPeliculas === 'function') {
      abrirModalRuletaPeliculas();
    }
  }
}
function crearTarjetaRuletaWatchlist(catActual) {
  const cat = catActual || (typeof estado !== 'undefined' && estado.wlCategoria) || 'Peliculas';
  const permiteAmigos = ['Peliculas', 'Documentales', 'Series', 'Juegos'].includes(cat);
  const rouletteSvg = '<svg class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19.5 12c0-1.232-.046-2.453-.138-3.662a4.006 4.006 0 0 0-3.7-3.7 48.678 48.678 0 0 0-7.324 0 4.006 4.006 0 0 0-3.7 3.7c-.017.22-.032.441-.046.662M19.5 12l3-3m-3 3-3-3m-12 3c0 1.232.046 2.453.138 3.662a4.006 4.006 0 0 0 3.7 3.7 48.656 48.656 0 0 0 7.324 0 4.006 4.006 0 0 0 3.7-3.7c.017-.22.032-.441.046-.662M4.5 12l3 3m-3-3-3 3"/></svg>';
  const friendsSvg = '<svg class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z"/></svg>';

  if (permiteAmigos) {
    const splitCard = document.createElement('div');
    splitCard.className = 'discover-feature-split-card';
    splitCard.innerHTML = `
      <button type="button" class="discover-feature-half-btn" onclick="iniciarRecomendacionAzar()" title="${tLang('Ruleta Individual', 'Solo Roulette')}">
        <span class="discover-feature-half-icon">${rouletteSvg}</span>
        <span class="discover-feature-half-label">${tLang('Ruleta Individual', 'Solo Roulette')}</span>
      </button>
      <button type="button" class="discover-feature-half-btn" onclick="ejecutarRuletaWl('amigos', '${cat}')" title="${tLang('Ruleta con Amigos', 'Friends Roulette')}">
        <span class="discover-feature-half-icon">${friendsSvg}</span>
        <span class="discover-feature-half-label">${tLang('Ruleta con Amigos', 'Friends Roulette')}</span>
      </button>
    `;
    return splitCard;
  }

  const singleBtn = document.createElement('button');
  singleBtn.type = 'button';
  singleBtn.className = 'discover-feature-sq-btn';
  singleBtn.onclick = () => iniciarRecomendacionAzar();
  singleBtn.innerHTML = `
    <span class="discover-feature-sq-icon">
      <svg class="h-icon" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19.5 12c0-1.232-.046-2.453-.138-3.662a4.006 4.006 0 0 0-3.7-3.7 48.678 48.678 0 0 0-7.324 0 4.006 4.006 0 0 0-3.7 3.7c-.017.22-.032.441-.046.662M19.5 12l3-3m-3 3-3-3m-12 3c0 1.232.046 2.453.138 3.662a4.006 4.006 0 0 0 3.7 3.7 48.656 48.656 0 0 0 7.324 0 4.006 4.006 0 0 0 3.7-3.7c.017-.22.032-.441.046-.662M4.5 12l3 3m-3-3-3 3"/></svg>
    </span>
    <span class="discover-feature-sq-label">${tLang('Ruleta', 'Roulette')}</span>
  `;
  return singleBtn;
}
window.crearTarjetaRuletaWatchlist = crearTarjetaRuletaWatchlist;
window.abrirMenuRuletaWl = abrirMenuRuletaWl;
window.cerrarMenuRuletaWl = cerrarMenuRuletaWl;
window.ejecutarRuletaWl = ejecutarRuletaWl;
function iniciarRecomendacionAzar() { const items = obtenerItemsWatchlistActuales(); if (!items.length) return alert(userPrefs.lang === 'en' ? 'You have no items in this list to recommend.' : 'No tienes elementos en esta lista para recomendar.'); document.getElementById('modal-shuffle-recomendar').style.display = 'flex'; ejecutarShuffleAnimado(); }
function ejecutarShuffleAnimado() { const items = obtenerItemsWatchlistActuales(); const pImg = document.getElementById('shuffle-img');
const pTit = document.getElementById('shuffle-title'); const pSub = document.getElementById('shuffle-sub'); const btnOtro = document.getElementById('btn-shuffle-otro');
const btnListo = document.getElementById('btn-shuffle-listo'); btnOtro.style.display = 'none'; btnListo.style.display = 'none'; pTit.textContent = tLang('Mezclando...', 'Shuffling...');
pSub.textContent = tLang('Escogiendo lo mejor para hoy...', 'Picking the best for today...'); let count = 0; let delay = 60; const maxSpins = 25 + Math.floor(Math.random() * 10); const winnerIndex = Math.floor(Math.random() * items.length); function step() { const randItem = items[count % items.length];
pImg.src = randItem.poster || 'data:image/svg+xml,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'160\' height=\'240\' fill=\'%23334155\'><rect width=\'100%\' height=\'100%\'/></svg>'; pImg.style.transform = `scale(${1 + Math.random() * 0.08})`;
count++; if (count >= maxSpins) { const winner = items[winnerIndex]; pImg.src = winner.poster || 'data:image/svg+xml,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'160\' height=\'240\' fill=\'%23334155\'><rect width=\'100%\' height=\'100%\'/></svg>'; pImg.style.transform = 'scale(1)';
pTit.innerHTML = `${getHeroIcon('sparkles', '', 16)} <strong>${winner.titulo}</strong>`; pSub.textContent = `${winner.creador} (${winner.anio || tLang('N/D', 'N/A')})`; btnOtro.style.display = 'inline-block'; btnListo.style.display = 'inline-block'; } else { delay += 10; setTimeout(step, delay); }
}
step(); }
function cerrarModalShuffle() { document.getElementById('modal-shuffle-recomendar').style.display = 'none'; }
function renderCarruselDotsHtml(total, activeIdx = 0) {
  if (!total || total <= 1) return '';
  const maxDots = Math.min(total, 5);
  let start = 0;
  if (total > maxDots) {
    start = Math.max(0, Math.min(activeIdx - Math.floor(maxDots / 2), total - maxDots));
  }
  let dots = '';
  for (let i = start; i < start + maxDots; i++) {
    const isAct = i === activeIdx;
    const isEdge = total > maxDots && ((i === start && start > 0) || (i === start + maxDots - 1 && start + maxDots < total));
    dots += `<span class="cat-hl-dot${isAct ? ' is-active' : ''}${isEdge ? ' is-edge' : ''}"></span>`;
  }
  return dots;
}

function iniciarRotacionEmpates(elementId, items, catDestino, subDestino) { if (!items || items.length <= 1) return; let currentIndex = 0; const timer = setInterval(() => {
if (document.hidden) return;
currentIndex = (currentIndex + 1) % items.length; const cur = items[currentIndex]; const cardEl = document.getElementById(elementId); const tEl = document.getElementById(`${elementId}-title`), sEl = document.getElementById(`${elementId}-sub`), indEl = document.getElementById(`${elementId}-ind`);
if (tEl && sEl) { tEl.style.opacity = '0'; sEl.style.opacity = '0'; setTimeout(() => { const f = (cur.fechaFin && cur.fechaFin !== 'Sin fecha') ? cur.fechaFin : cur.fechaInicio; tEl.textContent = cur.titulo;
const rotCalifHtml = (Number(cur.calificacion) > 0) ? renderEstrellasVisuales(cur.calificacion) : '';
const rotDateHtml = (f && f !== 'Sin fecha') ? `<span class="cat-hl-date">${f}</span>` : '';
sEl.innerHTML = (rotCalifHtml || rotDateHtml) ? `${rotCalifHtml}${rotDateHtml}` : `<span class="cat-hl-date">${t('stat_sin_fecha')}</span>`; if (indEl) indEl.innerHTML = renderCarruselDotsHtml(items.length, currentIndex);
if (cardEl) cardEl.setAttribute('onclick', `navegarARegistroDesdeInicio('${cur.id}', '${catDestino}', '${subDestino}')`); tEl.style.opacity = '1'; sEl.style.opacity = '1'; }, 200); }
}, 3000); carruselIntervalos.push(timer); }
function renderizarStats() {
  limpiarCarruselTimers();
  const box = document.getElementById('grid-stats');
  if (!box) return;
  box.innerHTML = '';
  const l = (typeof userPrefs !== 'undefined' && userPrefs && userPrefs.lang) || 'es';
  const regsAnio = obtenerRegistrosFiltradosPorAnio();
  box.className = 'dashboard-vertical-list';

  const catsAMostrar = obtenerCategoriasOrdenadas(false);
  if (!catsAMostrar.length) {
    box.innerHTML = `
      <div style="text-align:center; padding:36px 16px; color:var(--muted); font-size:0.9rem; background:var(--card); border:1px dashed var(--border); border-radius:4px;">
        <span class="emoji-dyn" style="display:block; margin-bottom:8px;"><svg style="width:32px;height:32px;" class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2.25 12.75V12A2.25 2.25 0 0 1 4.5 9.75h15A2.25 2.25 0 0 1 21.75 12v.75m-8.69-6.44-2.12-2.12a1.5 1.5 0 0 0-1.061-.44H4.5A2.25 2.25 0 0 0 2.25 6v12a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9a2.25 2.25 0 0 0-2.25-2.25h-5.379a1.5 1.5 0 0 1-1.06-.44Z"/></svg></span>
        ${l === 'en' ? 'All categories are hidden. Tap the button above to organize categories.' : 'Todas las categorías están ocultas. Toca el botón de arriba para organizarlas.'}
      </div>
    `;
    return;
  }

  catsAMostrar.forEach(cat => {
    const cfg = CONFIG[cat];
    if (!cfg) return;
    let tot = 0;
    if (cat === 'Series') {
      tot = regsAnio.filter(r => r.categoria === 'Series' && (r.subcategoria === 'Temporadas' || r.subcategoria.includes('Temporada'))).length;
    } else if (cat === 'Musica') {
      tot = regsAnio.filter(r => r.categoria === 'Musica' && (r.subcategoria === 'Discos' || r.subcategoria === 'Disco')).length;
    } else {
      tot = regsAnio.filter(r => r.categoria === cat).length;
    }

    const itemsConCalif = regsAnio.filter(r => r.categoria === cat && Number(r.calificacion) > 0);
    const promCat = itemsConCalif.length ? (itemsConCalif.reduce((acc, x) => acc + Number(x.calificacion), 0) / itemsConCalif.length).toFixed(1) : '0.0';
    const catNombre = (typeof I18N !== 'undefined' && I18N[l] && I18N[l].cats && I18N[l].cats[cat]) || cfg.nombre;

    let subsParaRender = cfg.subs.filter(s => !s.esWatchlist);
    if (cat === 'Lecturas' && typeof obtenerSubcategoriasLecturasOrdenadas === 'function') {
      const ordenLecturas = obtenerSubcategoriasLecturasOrdenadas(false);
      subsParaRender = subsParaRender.filter(s => ordenLecturas.includes(s.id));
      subsParaRender.sort((a, b) => ordenLecturas.indexOf(a.id) - ordenLecturas.indexOf(b.id));
    }

    let bodyContent = '';
    if (cat === 'Lecturas') {
      const lecturasBlocks = subsParaRender.map(s => {
        const sNombre = (typeof I18N !== 'undefined' && I18N[l] && I18N[l].subs && I18N[l].subs[s.id]) || s.nombre;
        const regsSub = obtenerRegistrosDeSubcategoria('Lecturas', s.id);
        const countTotal = regsSub.length;
        const metaSub = (typeof obtenerMetaColorCategoria === 'function') ? obtenerMetaColorCategoria('Lecturas', s.id) : null;
        const subColor = metaSub ? metaSub.colorVar : 'var(--muted)';
        const subKey = metaSub ? metaSub.key : '';

        let rewatchHtml = '';
        if (s.admiteRewatch) {
          const countRewatches = regsSub.filter(r => r.esRewatch).length;
          if (countRewatches > 0) {
            rewatchHtml = `<span class="cat-subcat-row-rewatch">${countRewatches} ${getHeroIcon('rewatch', '', 10)}</span>`;
          }
        }

        const uTerminados = regsSub.filter(r => esObraTerminada(r));
        const ult = uTerminados.length ? [...uTerminados].sort((a,b) => (timestampDeFecha(b.fechaFin || b.fechaInicio) || 0) - (timestampDeFecha(a.fechaFin || a.fechaInicio) || 0))[0] : null;
        let mejores = regsSub.length ? regsSub.filter(x => Number(x.calificacion) === Math.max(...regsSub.map(y => Number(y.calificacion)))) : [];
        const mej = mejores[0] || null, cId = `lectura-${s.id.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')}-mej`;
        const uF = ult ? ((ult.fechaFin && ult.fechaFin !== 'Sin fecha') ? ult.fechaFin : ult.fechaInicio) : '';
        const mF = mej ? ((mej.fechaFin && mej.fechaFin !== 'Sin fecha') ? mej.fechaFin : mej.fechaInicio) : '';

        if (mejores.length > 1) setTimeout(() => iniciarRotacionEmpates(cId, mejores, 'Lecturas', s.id), 50);

        const ultCalifHtml = (ult && Number(ult.calificacion) > 0) ? renderEstrellasVisuales(ult.calificacion) : '';
        const ultDateHtml = (uF && uF !== 'Sin fecha') ? `<span class="cat-hl-date">${uF}</span>` : '';
        const ultSubTxt = (ultCalifHtml || ultDateHtml) ? `${ultCalifHtml}${ultDateHtml}` : (ult ? `<span class="cat-hl-date">${t('stat_sin_fecha')}</span>` : '');

        const mejCalifHtml = mej ? renderEstrellasVisuales(mej.calificacion) : '';
        const mejDateHtml = (mej && mF && mF !== 'Sin fecha') ? `<span class="cat-hl-date">${mF}</span>` : '';
        const mejSubTxt = (mejCalifHtml || mejDateHtml) ? `${mejCalifHtml}${mejDateHtml}` : (mej ? `<span class="cat-hl-date">${t('stat_sin_fecha')}</span>` : '');

        return `
          <div class="cat-lectura-subcat-block">
            <div class="cat-subcat-row cat-subcat-row-${subKey}" onclick="event.stopPropagation(); cambiarCat('Lecturas', '${s.id}')" title="${sNombre}">
              <div class="cat-subcat-row-main">
                <span class="cat-subcat-row-icon" style="color:${subColor};">${s.emoji}</span>
                <span class="cat-subcat-row-name">${sNombre}</span>
              </div>
              <div class="cat-subcat-row-stats">
                ${rewatchHtml}
                <span class="cat-subcat-row-count">${countTotal}</span>
              </div>
            </div>
            <div class="cat-lectura-subcat-highlights">
              <div class="cat-highlights-grid-two">
                <div class="cat-highlight-box ${ult ? 'is-clickable' : ''}" ${ult ? `onclick="navegarARegistroDesdeInicio('${ult.id}', 'Lecturas', '${s.id}')"` : ''} style="${ult ? 'cursor:pointer;' : ''}">
                  <div class="cat-hl-tag">
                    <span class="emoji-dyn">${getHeroIcon('clock', '', 12)}</span>
                    <span>${t('stat_ultimo')}</span>
                  </div>
                  <div class="cat-hl-title ${!ult ? 'is-empty' : ''}" title="${ult ? ult.titulo : ''}">${ult ? ult.titulo : t('stat_sin_reg')}</div>
                  <div class="cat-hl-meta">${ultSubTxt}</div>
                </div>
                <div class="cat-highlight-box ${mej ? 'is-clickable' : ''}" id="${cId}" ${mej ? `onclick="navegarARegistroDesdeInicio('${mej.id}', 'Lecturas', '${s.id}')"` : ''} style="${mej ? 'cursor:pointer;' : ''}">
                  <div class="cat-hl-tag">
                    <span class="emoji-dyn">${getHeroIcon('star', '', 12)}</span>
                    <span>${t('stat_mejor')}</span>
                  </div>
                  <div class="cat-hl-title ${!mej ? 'is-empty' : ''}" id="${cId}-title" title="${mej ? mej.titulo : ''}">${mej ? mej.titulo : t('stat_sin_reg')}</div>
                  <div class="cat-hl-footer">
                    <div class="cat-hl-meta" id="${cId}-sub">${mejSubTxt}</div>
                    ${mejores.length > 1 ? `<span id="${cId}-ind" class="cat-hl-dots">${renderCarruselDotsHtml(mejores.length, 0)}</span>` : ''}
                  </div>
                </div>
              </div>
            </div>
          </div>
        `;
      }).join('');

      bodyContent = `
        <div class="cat-wide-body cat-wide-body-lecturas">
          <div class="cat-lecturas-unified-list">${lecturasBlocks}</div>
        </div>
      `;
    } else {
      const pills = subsParaRender.map(s => {
        const sNombre = (typeof I18N !== 'undefined' && I18N[l] && I18N[l].subs && I18N[l].subs[s.id]) || s.nombre;
        const regsSub = obtenerRegistrosDeSubcategoria(cat, s.id);
        const countTotal = regsSub.length;
        const metaSub = (typeof obtenerMetaColorCategoria === 'function') ? obtenerMetaColorCategoria(cat, s.id) : null;
        const subColor = metaSub ? metaSub.colorVar : 'var(--muted)';
        const subKey = metaSub ? metaSub.key : '';

        let rewatchHtml = '';
        if (s.admiteRewatch) {
          const countRewatches = regsSub.filter(r => r.esRewatch).length;
          if (countRewatches > 0) {
            rewatchHtml = `<span class="cat-subcat-row-rewatch">${countRewatches} ${getHeroIcon('rewatch', '', 10)}</span>`;
          }
        }
        return `
          <div class="cat-subcat-row cat-subcat-row-${subKey}" onclick="event.stopPropagation(); cambiarCat('${cat}', '${s.id}')" title="${sNombre}">
            <div class="cat-subcat-row-main">
              <span class="cat-subcat-row-icon" style="color:${subColor};">${s.emoji}</span>
              <span class="cat-subcat-row-name">${sNombre}</span>
            </div>
            <div class="cat-subcat-row-stats">
              ${rewatchHtml}
              <span class="cat-subcat-row-count">${countTotal}</span>
            </div>
          </div>
        `;
      }).join('');

      let uUltimo = [], uMejores = [], subDestino = CONFIG[cat].subs[0].id;
      if (cat === 'Peliculas') {
        subDestino = 'Películas';
        uUltimo = regsAnio.filter(r => r.categoria === 'Peliculas' && !r.esRewatch && r.subcategoria !== 'Rewatches' && esObraTerminada(r));
        uMejores = regsAnio.filter(r => r.categoria === 'Peliculas' && !r.esRewatch && r.subcategoria !== 'Rewatches');
      } else if (cat === 'Documentales') {
        subDestino = 'Documentales';
        uUltimo = regsAnio.filter(r => r.categoria === 'Documentales' && !r.esRewatch && esObraTerminada(r));
        uMejores = regsAnio.filter(r => r.categoria === 'Documentales' && !r.esRewatch);
      } else if (cat === 'Series') {
        subDestino = 'Temporadas';
        uUltimo = regsAnio.filter(r => r.categoria === 'Series' && !r.esRewatch && (r.subcategoria === 'Temporadas' || r.subcategoria.includes('Temporada')) && esObraTerminada(r));
        uMejores = regsAnio.filter(r => r.categoria === 'Series' && !r.esRewatch && (r.subcategoria === 'Temporadas' || r.subcategoria.includes('Temporada')));
      } else if (cat === 'Musica') {
        subDestino = 'Discos';
        uUltimo = regsAnio.filter(r => r.categoria === 'Musica' && (r.subcategoria === 'Discos' || r.subcategoria === 'Disco') && esObraTerminada(r));
        uMejores = regsAnio.filter(r => r.categoria === 'Musica' && (r.subcategoria === 'Discos' || r.subcategoria === 'Disco'));
      } else {
        subDestino = 'Videojuegos';
        uUltimo = regsAnio.filter(r => r.categoria === 'Juegos' && esObraTerminada(r));
        uMejores = regsAnio.filter(r => r.categoria === 'Juegos');
      }

      const ult = uUltimo.length ? [...uUltimo].sort((a,b) => (timestampDeFecha(b.fechaFin || b.fechaInicio) || 0) - (timestampDeFecha(a.fechaFin || a.fechaInicio) || 0))[0] : null;
      let mejores = uMejores.length ? uMejores.filter(x => Number(x.calificacion) === Math.max(...uMejores.map(y => Number(y.calificacion)))) : [];
      const mej = mejores[0] || null, cId = `cat-${cat.toLowerCase()}-mej`;
      const uF = ult ? ((ult.fechaFin && ult.fechaFin !== 'Sin fecha') ? ult.fechaFin : ult.fechaInicio) : '';
      const mF = mej ? ((mej.fechaFin && mej.fechaFin !== 'Sin fecha') ? mej.fechaFin : mej.fechaInicio) : '';

      if (mejores.length > 1) setTimeout(() => iniciarRotacionEmpates(cId, mejores, cat, subDestino), 50);

      const ultCalifHtml = (ult && Number(ult.calificacion) > 0) ? renderEstrellasVisuales(ult.calificacion) : '';
      const ultDateHtml = (uF && uF !== 'Sin fecha') ? `<span class="cat-hl-date">${uF}</span>` : '';
      const ultSubTxt = (ultCalifHtml || ultDateHtml) ? `${ultCalifHtml}${ultDateHtml}` : (ult ? `<span class="cat-hl-date">${t('stat_sin_fecha')}</span>` : '');

      const mejCalifHtml = mej ? renderEstrellasVisuales(mej.calificacion) : '';
      const mejDateHtml = (mej && mF && mF !== 'Sin fecha') ? `<span class="cat-hl-date">${mF}</span>` : '';
      const mejSubTxt = (mejCalifHtml || mejDateHtml) ? `${mejCalifHtml}${mejDateHtml}` : (mej ? `<span class="cat-hl-date">${t('stat_sin_fecha')}</span>` : '');

      const destacados = `
        <div class="cat-highlights-col">
          <div class="cat-highlights-grid-two">
            <div class="cat-highlight-box ${ult ? 'is-clickable' : ''}" ${ult ? `onclick="navegarARegistroDesdeInicio('${ult.id}', '${cat}', '${subDestino}')"` : ''} style="${ult ? 'cursor:pointer;' : ''}">
              <div class="cat-hl-tag">
                <span class="emoji-dyn">${getHeroIcon('clock', '', 12)}</span>
                <span>${t('stat_ultimo')}</span>
              </div>
              <div class="cat-hl-title ${!ult ? 'is-empty' : ''}" title="${ult ? ult.titulo : ''}">${ult ? ult.titulo : t('stat_sin_reg')}</div>
              <div class="cat-hl-meta">${ultSubTxt}</div>
            </div>
            <div class="cat-highlight-box ${mej ? 'is-clickable' : ''}" id="${cId}" ${mej ? `onclick="navegarARegistroDesdeInicio('${mej.id}', '${cat}', '${subDestino}')"` : ''} style="${mej ? 'cursor:pointer;' : ''}">
              <div class="cat-hl-tag">
                <span class="emoji-dyn">${getHeroIcon('star', '', 12)}</span>
                <span>${t('stat_mejor')}</span>
              </div>
              <div class="cat-hl-title ${!mej ? 'is-empty' : ''}" id="${cId}-title" title="${mej ? mej.titulo : ''}">${mej ? mej.titulo : t('stat_sin_reg')}</div>
              <div class="cat-hl-footer">
                <div class="cat-hl-meta" id="${cId}-sub">${mejSubTxt}</div>
                ${mejores.length > 1 ? `<span id="${cId}-ind" class="cat-hl-dots">${renderCarruselDotsHtml(mejores.length, 0)}</span>` : ''}
              </div>
            </div>
          </div>
        </div>
      `;

      bodyContent = `
        <div class="cat-wide-body">
          <div class="cat-subcats-col">
            <div class="cat-subcat-list">${pills}</div>
          </div>
          ${destacados}
        </div>
      `;
    }

    const metaCat = (typeof obtenerMetaColorCategoria === 'function') ? obtenerMetaColorCategoria(cat, '') : null;
    const catCardClass = metaCat ? `cat-wide-${metaCat.key}` : '';
    const c = document.createElement('div');
    c.className = `cat-wide-card ${catCardClass}`;
    c.innerHTML = `
      <div class="cat-wide-header" onclick="cambiarCat('${cat}')" title="${tLang('Ir a ', 'Go to ')}${catNombre}">
        <div class="cat-wide-title"><span class="emoji-dyn">${cfg.emoji} </span>${catNombre}</div>
        <div class="cat-wide-stats-plain">
          <span class="cat-stat-score">${getHeroIcon("star", "", 13)} ${promCat}</span>
          <span class="cat-stat-sep">·</span>
          <span class="cat-stat-total">${t('total_prefix')} ${tot}</span>
        </div>
      </div>
      ${bodyContent}
    `;
    box.appendChild(c);
  });
  aplicarEstilosGlobales();
}
function seleccionarTipoEvento(tVal) { estado.tipoEventoConcierto = tVal; document.getElementById('btn-tipo-concierto').classList.toggle('active', tVal === 'Concierto'); document.getElementById('btn-tipo-festival').classList.toggle('active', tVal === 'Festival'); }
function limpiarModuloConcierto() { document.getElementById('concierto-gira').value = ''; document.getElementById('input-buscar-artista-concierto').value = '';
document.getElementById('search-results-artistas').style.display = 'none'; estado.artistasConciertoSeleccionados = []; renderizarEtiquetasArtistas(); }
function buscarArtistaEnVivoConcierto(q) {
  clearTimeout(timerDebounceArtista);
  const res = document.getElementById('search-results-artistas');
  if (!q || q.trim().length < 2) { res.style.display = 'none'; return; }
  const qClean = q.trim().toLowerCase();
  if (_CLIENT_ARTISTA_CACHE.has(qClean)) {
    renderizarResultadosArtistasConcierto(_CLIENT_ARTISTA_CACHE.get(qClean), q);
    return;
  }
  res.innerHTML = `<div style="padding:12px; color:var(--muted); font-size:.85rem;">${tLang('Buscando...', 'Searching...')}</div>`;
  res.style.display = 'block';
  timerDebounceArtista = setTimeout(() => {
    google.script.run.withSuccessHandler(items => {
      if (items && items.length && _CLIENT_ARTISTA_CACHE.size < 300) _CLIENT_ARTISTA_CACHE.set(qClean, items);
      renderizarResultadosArtistasConcierto(items, q);
    }).buscarEnServidor(q.trim(), 'Musica', 'Artistas/Grupos');
  }, 120);
}
function renderizarResultadosArtistasConcierto(items, q) {
  const res = document.getElementById('search-results-artistas');
  if (!res) return;
  res.innerHTML = '';
  if (!items?.length) {
    res.innerHTML = `<div style="padding:12px; color:var(--muted); font-size:.85rem;">${tLang('No encontrado.', 'Not found.')} <button type="button" class="btn-manual" onclick="agregarArtistaManualConcierto('${encodeURIComponent(q.trim())}')">${tLang('+ Agregar', '+ Add')} "${q.trim()}"</button></div>`;
    res.style.display = 'block';
    return;
  }
  const frag = document.createDocumentFragment();
  items.forEach(a => {
    const d = document.createElement('div');
    d.className = 'result-item';
    d.innerHTML = `<img loading="lazy" decoding="async" class="result-thumb" style="width:36px; height:36px; border-radius:50%;" src="${a.poster||'data:image/svg+xml,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'36\' height=\'36\' fill=\'%23334155\'><circle cx=\'18\' cy=\'18\' r=\'18\'/></svg>'}"><div><div style="font-weight:600; font-size:.9rem;">${a.tituloOriginal}</div><div style="font-size:.75rem; color:var(--muted);">${a.sinopsis || tLang('Artista', 'Artist')}</div></div>`;
    d.onclick = e => {
      e.stopPropagation();
      agregarArtistaConcierto(a.tituloOriginal, a.poster);
      res.style.display = 'none';
      document.getElementById('input-buscar-artista-concierto').value = '';
    };
    frag.appendChild(d);
  });
  res.appendChild(frag);
  res.style.display = 'block';
}
const cerrarModuloConcierto = () => { document.getElementById('modulo-concierto-manual').style.display = 'none'; limpiarModuloConcierto(); };
const agregarArtistaManualConcierto = qEnc => { agregarArtistaConcierto(decodeURIComponent(qEnc), ''); document.getElementById('search-results-artistas').style.display = 'none'; document.getElementById('input-buscar-artista-concierto').value = ''; };
function agregarArtistaConcierto(n, f) { if (!estado.artistasConciertoSeleccionados.some(x => x.nombre.toLowerCase() === n.toLowerCase())) { estado.artistasConciertoSeleccionados.push({ nombre: n, foto: f }); renderizarEtiquetasArtistas(); }
}
function quitarArtistaConcierto(i) { estado.artistasConciertoSeleccionados.splice(i, 1); renderizarEtiquetasArtistas(); }
function renderizarEtiquetasArtistas() { const w = document.getElementById('contenedor-artistas-etiquetas'); w.innerHTML = estado.artistasConciertoSeleccionados.length ? '' : `<span style="color:var(--muted); font-size:.85rem; font-style:italic;">${t('concierto_vacio')}</span>`;
estado.artistasConciertoSeleccionados.forEach((a, i) => { const d = document.createElement('div'); d.className = 'tag-artista';
d.innerHTML = `${a.foto ? `<img loading="lazy" decoding="async" src="${a.foto}">` : `<span class="emoji-dyn">${getHeroIcon("microphone")}</span>`}<span>${a.nombre}</span><span class="tag-artista-remove" onclick="quitarArtistaConcierto(${i})">${getHeroIcon('x-mark', '', 12)}</span>`; w.appendChild(d); }); aplicarEstilosGlobales(); }
function prepararFormularioConcierto() { const g = document.getElementById('concierto-gira').value.trim(); if (!g) return alert(userPrefs.lang === 'en' ? 'Please enter the tour or festival name.' : 'Por favor ingresa el nombre de la gira o festival.');
if (!estado.artistasConciertoSeleccionados.length) return alert(userPrefs.lang === 'en' ? 'Please add at least one artist using search.' : 'Por favor agrega al menos un artista usando el buscador.'); const cStr = estado.artistasConciertoSeleccionados.map(a => a.nombre).join(', ');
const evLbl = estado.tipoEventoConcierto === 'Festival' ? 'Festival' : tLang('Concierto', 'Concert');
seleccionarItem({ tituloOriginal: g, tituloIngles: '', creador: cStr, anio: '2026', sinopsis: tLang(`Evento: ${evLbl} | Artistas: ${cStr}`, `Event: ${evLbl} | Artists: ${cStr}`), poster: estado.artistasConciertoSeleccionados[0].foto || '' }); }
let modoBuscadorLista = 'add'; // 'add' | 'filter'
let filtroTextoHistorial = '';

function cambiarModoBuscadorLista(modo = 'add') {
  modoBuscadorLista = (modo === 'filter') ? 'filter' : 'add';
  const btnAdd = document.getElementById('btn-search-mode-add');
  const btnFilter = document.getElementById('btn-search-mode-filter');
  const inp = document.getElementById('input-search');
  const res = document.getElementById('search-results');
  const isEn = (typeof userPrefs !== 'undefined' && userPrefs?.lang === 'en');

  if (btnAdd) {
    btnAdd.classList.toggle('active', modoBuscadorLista === 'add');
    btnAdd.setAttribute('aria-pressed', modoBuscadorLista === 'add' ? 'true' : 'false');
  }
  if (btnFilter) {
    btnFilter.classList.toggle('active', modoBuscadorLista === 'filter');
    btnFilter.setAttribute('aria-pressed', modoBuscadorLista === 'filter' ? 'true' : 'false');
  }

  if (inp) {
    if (modoBuscadorLista === 'filter') {
      inp.placeholder = isEn ? 'Search in your records...' : 'Buscar en tu registro...';
      if (res) res.style.display = 'none';
      filtroTextoHistorial = (inp.value || '').trim();
      filtrarYMostrarHistorial();
    } else {
      inp.placeholder = (typeof t === 'function' && t('ph_search_realtime')) ? t('ph_search_realtime') : (isEn ? 'Search title to add...' : 'Buscar título para agregar...');
      if (filtroTextoHistorial) {
        filtroTextoHistorial = '';
        filtrarYMostrarHistorial();
      }
      if ((inp.value || '').trim().length >= 2) {
        buscarEnVivo(inp.value);
      }
    }
  }
}
window.cambiarModoBuscadorLista = cambiarModoBuscadorLista;

function buscarEnVivo(q) {
  clearTimeout(timerDebounce);
  const res = document.getElementById('search-results');
  if (modoBuscadorLista === 'filter') {
    if (res) res.style.display = 'none';
    filtroTextoHistorial = String(q || '').trim();
    filtrarYMostrarHistorial();
    return;
  }
  estado.ultimoTerminoBuscado = q;
  if (!q || q.trim().length < 2) { res.style.display = 'none'; return; }
  const qClean = q.trim().toLowerCase();
  const cacheKey = `${estado.categoria}_${estado.subcategoria || ''}_${qClean}`;
  if (_CLIENT_SEARCH_CACHE.has(cacheKey)) {
    mostrarResultadosBuscador(_CLIENT_SEARCH_CACHE.get(cacheKey));
    return;
  }
  if (qClean.length >= 3) {
    for (let len = qClean.length - 1; len >= 2; len--) {
      const pKey = `${estado.categoria}_${estado.subcategoria || ''}_${qClean.slice(0, len)}`;
      if (_CLIENT_SEARCH_CACHE.has(pKey)) {
        const match = (_CLIENT_SEARCH_CACHE.get(pKey) || []).filter(it => (it.tituloOriginal || it.titulo || '').toLowerCase().includes(qClean) || (it.creador || '').toLowerCase().includes(qClean));
        if (match.length) {
          mostrarResultadosBuscador(match);
          break;
        }
      }
    }
  }
  if (res.style.display !== 'block') {
    res.innerHTML = `<div style="padding:14px; color:var(--muted); font-size:.9rem;">${tLang('Buscando...', 'Searching...')}</div>`;
    res.style.display = 'block';
  }
  const currentReqId = ++_searchRequestId;
  timerDebounce = setTimeout(() => {
    google.script.run.withSuccessHandler(items => {
      if (currentReqId === _searchRequestId) {
        if (items && items.length && _CLIENT_SEARCH_CACHE.size < 400) _CLIENT_SEARCH_CACHE.set(cacheKey, items);
        mostrarResultadosBuscador(items);
      }
    }).buscarEnServidor(q.trim(), estado.categoria, estado.subcategoria);
  }, 90);
}
function mostrarResultadosBuscador(items) {
  const res = document.getElementById('search-results');
  if (!res) return;
  res.innerHTML = '';
  const esWl = esSubcategoriaWatchlist(estado.subcategoria);
  if (!items?.length) {
    res.innerHTML = `<div style="padding:14px; color:var(--muted); font-size:.9rem; text-align:center;">${tLang('No se encontraron coincidencias.', 'No matches found.')}<br><button type="button" class="btn-action-manual" style="margin-top:8px;" onclick="abrirModalIngresoManual(estado.ultimoTerminoBuscado)">${getHeroIcon('pencil-square', '', 14)} ${t('btn_manual')}</button></div>`;
    res.style.display = 'block';
    return;
  }
  const frag = document.createDocumentFragment();
  items.forEach(it => {
    const d = document.createElement('div');
    d.className = 'result-item';
    const crValGen = (typeof esCreadorValido === 'function' ? esCreadorValido(it.creador, estado.categoria, estado.subcategoria) : it.creador) ? String(it.creador).trim() : '';
    const metaCrGen = [crValGen, it.anio ? '(' + it.anio + ')' : ''].filter(Boolean).join(' ');
    d.innerHTML = `<img class="result-thumb" loading="lazy" src="${it.poster||'data:image/svg+xml,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'45\' height=\'65\' fill=\'%23334155\'><rect width=\'100%\' height=\'100%\'/></svg>'}" onerror="this.onerror=null;this.src='data:image/svg+xml,<svg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'45\\' height=\\'65\\' fill=\\'%23334155\\'><rect width=\\'100%\\' height=\\'100%\\'/></svg>'"><div style="flex:1;"><div style="font-weight:600;">${it.tituloOriginal || it.titulo || ''}</div>${it.tituloIngles ? `<div style="font-size:.78rem; color:var(--muted); font-style:italic;">(${it.tituloIngles})</div>` : ''}<div style="font-size:.8rem; color:var(--muted);">${metaCrGen}</div>${obtenerBadgeAmigoActividad(it.tituloOriginal || it.titulo, estado.categoria)}</div>${esWl ? `<button type="button" class="btn-wl-play btn-item-add-wl" style="max-width:90px;">${tLang('+ Lista', '+ List')}</button>` : ''}`;
    const btn = d.querySelector('.btn-item-add-wl');
    if (btn) {
      btn.onclick = e => {
        e.stopPropagation();
        agregarAWatchlistDirecto(it, btn);
      };
    }
    d.onclick = e => {
      e.stopPropagation();
      if (esWl) agregarAWatchlistDirecto(it, btn);
      else seleccionarItem(it);
    };
    frag.appendChild(d);
  });
  res.appendChild(frag);
  res.style.display = 'block';
}
function abrirModalIngresoManual(tIni = '') { const c = estado.categoria, s = estado.subcategoria; let lbl = t('manual_lbl_creador'); if (c === 'Peliculas' || (c === 'Documentales' && !String(s || '').toLowerCase().includes('serie'))) lbl = tLang('Director(es):', 'Director(s):'); else if (c === 'Series' || c === 'Documentales') lbl = tLang('Showrunner(s) / Creador(es):', 'Showrunner(s) / Creator(s):');
else if (c === 'Musica') lbl = (s === 'Discos' || s === 'Disco') ? tLang('Artista / Banda:', 'Artist / Band:') : tLang('Artista / Grupo:', 'Artist / Group:'); else if (c === 'Juegos') lbl = tLang('Estudio(s) desarrollador(es):', 'Developer Studio(s):');
else if (c === 'Lecturas') lbl = (s === 'Mangas' || s === 'Manga' || s === 'To Read: Mangas') ? 'Mangaka(s):' : ((s === 'Cómics' || s === 'Cómic' || s === 'To Read: Cómics') ? tLang('Guionista(s) / Dibujante(s):', 'Writer(s) / Artist(s):') : tLang('Autor(es):', 'Author(s):'));
document.getElementById('manual-label-creador').textContent = lbl; document.getElementById('manual-input-titulo').value = tIni || ''; ['manual-input-subtitulo','manual-input-creador','manual-input-anio'].forEach(id => document.getElementById(id).value = '');
document.getElementById('modal-ingreso-manual').style.display = 'flex'; setTimeout(() => document.getElementById('manual-input-titulo').focus(), 100); }
const cerrarModalManual = () => document.getElementById('modal-ingreso-manual').style.display = 'none'; function procesarIngresoManual() { const tit = document.getElementById('manual-input-titulo').value.trim(); if (!tit) return alert(userPrefs.lang === 'en' ? 'Please enter at least the title.' : 'Por favor ingresa al menos el título.');
const sub = document.getElementById('manual-input-subtitulo').value.trim(); const cr = document.getElementById('manual-input-creador').value.trim() || tLang('Desconocido', 'Unknown');
const anio = document.getElementById('manual-input-anio').value.trim(); const btn = document.getElementById('btn-manual-confirmar'), txt = btn.textContent;
btn.innerHTML = `${tLang('Buscando portada...', 'Searching cover...')} <svg style="width:14px;height:14px;" class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z"/></svg>`; btn.disabled = true; const finish = p => { btn.textContent = txt; btn.disabled = false; cerrarModalManual(); const obj = { tituloOriginal: tit, tituloIngles: sub, creador: cr, anio: anio, sinopsis: tLang('Registro manual.', 'Manual entry.'), poster: p || '' };
if (esSubcategoriaWatchlist(estado.subcategoria)) { agregarAWatchlistDirecto(obj); } else { seleccionarItem(obj); }
}; google.script.run .withSuccessHandler(p => finish(p)) .withFailureHandler(() => finish('')) .buscarPortadaGenerica(tit, cr, estado.categoria); }
function seleccionarItem(it) {
  if (!it) return;
  try {
    estado.seleccionado = it;
    const resBox = document.getElementById('search-results');
    if (resBox) resBox.style.display = 'none';
    const inSearch = document.getElementById('input-search');
    if (inSearch) inSearch.value = '';
    const formTit = document.getElementById('form-titulo');
    if (formTit) formTit.innerHTML = `<strong>${it.tituloOriginal || it.titulo || ''}</strong>`;
    const sEl = document.getElementById('form-subtitulo');
    if (sEl) {
      sEl.textContent = (it.tituloIngles && it.tituloIngles !== it.tituloOriginal) ? `(${it.tituloIngles})` : '';
      sEl.style.display = sEl.textContent ? 'block' : 'none';
    }
    const crAnio = document.getElementById('form-creador-anio');
    if (crAnio) {
      const crValSel = (typeof esCreadorValido === 'function' ? esCreadorValido(it.creador, estado.categoria, estado.subcategoria) : it.creador) ? String(it.creador).trim() : '';
      const partes = [crValSel, it.anio ? String(it.anio).trim() : ''].filter(Boolean);
      crAnio.textContent = partes.length ? `(${partes.join(', ')})` : '';
    }
    const sinEl = document.getElementById('form-sinopsis');
    if (sinEl) sinEl.textContent = it.sinopsis || '';
    const fAmAct = document.getElementById('form-amigos-actividad');
    if (fAmAct) {
      const b = obtenerBadgeAmigoActividad(it.tituloOriginal || it.titulo, estado.categoria);
      fAmAct.innerHTML = b;
      fAmAct.style.display = b ? 'block' : 'none';
    }
    const formPost = document.getElementById('form-poster');
    if (formPost) formPost.src = it.poster || 'data:image/svg+xml,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'110\' height=\'160\' fill=\'%23334155\'><rect width=\'100%\' height=\'100%\'/></svg>';
    const chkNoF = document.getElementById('chk-no-fecha');
    if (chkNoF) chkNoF.checked = false;
    toggleSinFechaInicio(false);
    const chkNoFFin = document.getElementById('chk-no-fecha-fin');
    if (chkNoFFin) chkNoFFin.checked = false;
    toggleSinFechaFin(false);
    limpiarFechaCalendario('inicio');
    limpiarFechaCalendario('fin');
    ['input-comentario','input-temporada-num','input-arco','input-numeros-abarcados','input-horas-jugadas'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    const chkTempU = document.getElementById('chk-temporada-unica');
    if (chkTempU) {
      chkTempU.checked = (it.totalSeasons === 1 || (Array.isArray(it.seasonsList) && it.seasonsList.length === 1));
      if (chkTempU.checked) {
        const inTempNum = document.getElementById('input-temporada-num');
        if (inTempNum && !inTempNum.value) inTempNum.value = '1';
      }
    }
    const chkRw = document.getElementById('chk-es-rewatch');
    if (chkRw) chkRw.checked = false;
    document.querySelectorAll('.btn-rewatch-toggle').forEach(btn => btn.classList.remove('active'));
    const chkProg = document.getElementById('chk-en-progreso');
    if (chkProg) {
      chkProg.checked = false;
      toggleEnProgresoFormulario();
    }
    actualizarVisibilidadCamposEspeciales();
    configurarFormularioFechas();
    crearEstrellasInteractivas();
    const dForm = document.getElementById('detail-form');
    if (dForm) {
      dForm.style.display = 'block';
      if (window.innerWidth <= 768) dForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  } catch (err) {
    console.error('Error al seleccionar item:', err);
    const dForm = document.getElementById('detail-form');
    if (dForm) dForm.style.display = 'block';
  }
}
function ocultarFormulario() { document.getElementById('detail-form').style.display = 'none'; estado.seleccionado = null; }
function crearEstrellasInteractivas() { estado.calificacion = 0; actualizarDisplayEstrellas(0); }
function actualizarDisplayEstrellas(val) {
  const num = typeof val === 'number' ? val : (parseFloat(String(val || '').replace(',', '.')) || 0);
  const rounded = Math.round(num * 2) / 2;
  const box = document.getElementById('rating-stars');
  box.innerHTML = '';
  for (let i = 1; i <= 5; i++) {
    const isFull = rounded >= i;
    const isHalf = !isFull && (rounded >= i - 0.5);
    const s = document.createElement('span');
    s.className = `star-box ${isFull ? 'full' : (isHalf ? 'half' : '')}`;
    s.innerHTML = isHalf ? getHeroIcon('star-half', '', 22) : getHeroIcon('star', '', 22);
    s.onmousemove = e => {
      const isH = (e.clientX - s.getBoundingClientRect().left < s.getBoundingClientRect().width / 2);
      dibujarHoverEstrellas(isH ? i - 0.5 : i);
    };
    s.onclick = e => {
      const isH = (e.clientX - s.getBoundingClientRect().left < s.getBoundingClientRect().width / 2);
      estado.calificacion = isH ? i - 0.5 : i;
      actualizarDisplayEstrellas(estado.calificacion);
    };
    box.appendChild(s);
  }
  document.getElementById('rating-label').textContent = `${num.toFixed(1)} / 5`;
}
function dibujarHoverEstrellas(val) {
  const num = typeof val === 'number' ? val : (parseFloat(String(val || '').replace(',', '.')) || 0);
  const rounded = Math.round(num * 2) / 2;
  document.querySelectorAll('#rating-stars .star-box').forEach((s, idx) => {
    const isFull = rounded >= idx + 1;
    const isHalf = !isFull && (rounded >= idx + 0.5);
    s.className = `star-box ${isFull ? 'full' : (isHalf ? 'half' : '')}`;
    s.innerHTML = isHalf ? getHeroIcon('star-half', '', 22) : getHeroIcon('star', '', 22);
  });
  document.getElementById('rating-label').textContent = `${num.toFixed(1)} / 5`;
}
function inicializarSelectoresFechasAproximadas() {
  const l = userPrefs.lang || 'es';
  const anios = obtenerListaAniosFechaAproximada();
  const meses = I18N[l]?.meses || ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  const selSemAnio = document.getElementById('sel-semana-anio');
  const selSemMes = document.getElementById('sel-semana-mes');
  if (selSemAnio && selSemMes) {
    const curValAnio = selSemAnio.value;
    const curValMes = selSemMes.value;
    selSemAnio.innerHTML = anios.map(a => `<option value="${a}">${a}</option>`).join('');
    selSemMes.innerHTML = meses.map((m, idx) => `<option value="${idx}">${m}</option>`).join('');
    const hoy = new Date();
    selSemMes.value = (curValMes !== '' && curValMes !== null && curValMes !== undefined) ? curValMes : String(hoy.getMonth());
    if (curValAnio) selSemAnio.value = curValAnio;
    poblarSemanasDelMes();
    actualizarFechaDesdeSemana();
  }
  ['inicio', 'fin'].forEach(pref => {
    const selMesNom = document.getElementById(`sel-mes-nombre-${pref}`) || (pref === 'inicio' ? document.getElementById('sel-mes-nombre') : null);
    const selMesAnio = document.getElementById(`sel-mes-anio-${pref}`) || (pref === 'inicio' ? document.getElementById('sel-mes-anio') : null);
    if (selMesNom && selMesAnio) {
      const curValMesNom = selMesNom.value;
      const curValMesAnio = selMesAnio.value;
      selMesNom.innerHTML = meses.map(m => `<option value="${m}">${m}</option>`).join('');
      selMesAnio.innerHTML = anios.map(a => `<option value="${a}">${a}</option>`).join('');
      const hoy = new Date();
      selMesNom.value = curValMesNom || meses[hoy.getMonth()];
      if (curValMesAnio) selMesAnio.value = curValMesAnio;
      actualizarFechaDesdeMes(pref);
    }
    const selSoloAnio = document.getElementById(`sel-solo-anio-${pref}`) || (pref === 'inicio' ? document.getElementById('sel-solo-anio') : null);
    if (selSoloAnio) {
      const curValSolo = selSoloAnio.value;
      selSoloAnio.innerHTML = anios.map(a => `<option value="${a}">${a}</option>`).join('');
      if (curValSolo) selSoloAnio.value = curValSolo;
      actualizarFechaDesdeSoloAnio(pref);
    }
  });
}
function poblarSemanasDelMes() {
  const selAnio = document.getElementById('sel-semana-anio');
  const selMes = document.getElementById('sel-semana-mes');
  const selNum = document.getElementById('sel-semana-num');
  if (!selAnio || !selMes || !selNum) return;
  const l = userPrefs.lang || 'es';
  const anio = parseInt(selAnio.value, 10) || obtenerAnioActualSistema();
  const mes = parseInt(selMes.value, 10) || 0;
  const totalDias = new Date(anio, mes + 1, 0).getDate();
  const mm = String(mes + 1).padStart(2, '0');
  selNum.innerHTML = '';
  const semanas = [
    { num: 1, ini: 1, fin: 7 },
    { num: 2, ini: 8, fin: 14 },
    { num: 3, ini: 15, fin: 21 },
    { num: 4, ini: 22, fin: 28 }
  ];
  if (totalDias > 28) semanas.push({ num: 5, ini: 29, fin: totalDias });
  semanas.forEach(s => {
    const dIni = String(s.ini).padStart(2, '0');
    const dFin = String(s.fin).padStart(2, '0');
    const label = `${l === 'en' ? 'Week' : 'Semana'} ${s.num}: ${dIni}/${mm} ➔ ${dFin}/${mm}`;
    const value = `${dIni}/${mm}/${anio} ➔ ${dFin}/${mm}/${anio}`;
    const opt = document.createElement('option');
    opt.value = value;
    opt.textContent = label;
    selNum.appendChild(opt);
  });
}
function cambiarPrecisionFechaFormulario(modo) {
  seleccionarTipoFecha('inicio', modo);
}
window.cambiarPrecisionFechaFormulario = cambiarPrecisionFechaFormulario;
function actualizarFechaDesdeSemana() {
  const selNum = document.getElementById('sel-semana-num');
  const badge = document.getElementById('semana-preview-badge');
  const l = userPrefs.lang || 'es';
  if (selNum && badge) badge.innerHTML = `${getHeroIcon("bookmark", "", 12)} ${l === 'en' ? 'Logging in:' : 'Registrando en:'} ${selNum.value}`;
}
function actualizarFechaDesdeMes(seccion = 'inicio') {
  const selMes = document.getElementById(`sel-mes-nombre-${seccion}`) || document.getElementById('sel-mes-nombre');
  const selAnio = document.getElementById(`sel-mes-anio-${seccion}`) || document.getElementById('sel-mes-anio');
  const badge = document.getElementById('mes-preview-badge');
  const l = userPrefs.lang || 'es';
  if (selMes && selAnio && badge) badge.innerHTML = `${getHeroIcon("bookmark", "", 12)} ${l === 'en' ? 'Logging in:' : 'Registrando en:'} ${selMes.value} ${selAnio.value}`;
}
function actualizarFechaDesdeSoloAnio(seccion = 'inicio') {
  const selAnio = document.getElementById(`sel-solo-anio-${seccion}`) || document.getElementById('sel-solo-anio');
  const badge = document.getElementById('anio-preview-badge');
  const l = userPrefs.lang || 'es';
  if (selAnio && badge) badge.innerHTML = `${getHeroIcon("bookmark", "", 12)} ${l === 'en' ? 'Logging in year:' : 'Registrando en el año:'} ${selAnio.value}`;
}
function obtenerFechasParaGuardarNuevo() {
  const admiteRango = subTieneRango(estado.categoria, estado.subcategoria);

  // 1. Fecha Inicio:
  let fI = 'Sin fecha';
  const sinFIni = document.getElementById('chk-no-fecha')?.checked;
  if (!sinFIni) {
    const v = document.getElementById('input-fecha-inicio')?.value;
    fI = sanitizarFechaFrontend(v) || 'Sin fecha';
  }

  // 2. Fecha Fin:
  let fF = 'Sin fecha';
  if (!admiteRango) {
    fF = fI;
  } else {
    const sinFFin = document.getElementById('chk-no-fecha-fin')?.checked;
    if (!sinFFin) {
      const inpFin = document.getElementById('input-fecha-fin');
      const v = inpFin?.value?.trim();
      if (esEnProgresoTexto(v)) {
        fF = v;
      } else {
        fF = sanitizarFechaFrontend(v) || 'Sin fecha';
      }
    }
  }

  return { fI, fF };
}
const restaurarHoverEstrellas = () => actualizarDisplayEstrellas(estado.calificacion);

function toggleSinFechaInicio(sinF) {
  const inp = document.getElementById('input-fecha-inicio');
  const txt = document.getElementById('txt-fecha-inicio');
  const btn = document.getElementById('btn-trigger-fecha-inicio');

  if (sinF) {
    if (inp) inp.value = 'Sin fecha';
    if (txt) {
      const l = (typeof userPrefs !== 'undefined' && userPrefs.lang === 'en') ? 'en' : 'es';
      txt.textContent = l === 'en' ? 'No date' : 'Sin fecha';
      txt.classList.add('is-placeholder');
    }
    if (btn) btn.classList.add('disabled');
  } else {
    if (btn) btn.classList.remove('disabled');
    if (inp && inp.value === 'Sin fecha') {
      limpiarFechaCalendario('inicio');
    }
  }
}

function toggleSinFechaFin(sinF) {
  const inp = document.getElementById('input-fecha-fin');
  const txt = document.getElementById('txt-fecha-fin');
  const btn = document.getElementById('btn-trigger-fecha-fin');

  if (sinF) {
    if (inp) inp.value = 'Sin fecha';
    if (txt) {
      const l = (typeof userPrefs !== 'undefined' && userPrefs.lang === 'en') ? 'en' : 'es';
      txt.textContent = l === 'en' ? 'No date' : 'Sin fecha';
      txt.classList.add('is-placeholder');
    }
    if (btn) btn.classList.add('disabled');
  } else {
    if (btn) btn.classList.remove('disabled');
    if (inp && inp.value === 'Sin fecha') {
      limpiarFechaCalendario('fin');
    }
  }
}

function toggleSinFecha(sinF) {
  const chkIni = document.getElementById('chk-no-fecha');
  if (chkIni) chkIni.checked = sinF;
  toggleSinFechaInicio(sinF);
}

window.toggleSinFechaInicio = toggleSinFechaInicio;
window.toggleSinFechaFin = toggleSinFechaFin;
window.toggleSinFecha = toggleSinFecha;
async function recalcularYActualizarPromedioArtista(nombreArtista, nuevoDisco = null) {
  if (!nombreArtista || !estado.userEmail) return null;
  const nombreNorm = String(nombreArtista).trim().toLowerCase();
  if (!nombreNorm || nombreNorm === 'desconocido' || nombreNorm === 'artista' || nombreNorm === 'various artists') return null;

  const artistaReg = (estado.registros || []).find(r => {
    if (r.categoria !== 'Musica') return false;
    const esSubArt = r.subcategoria && (r.subcategoria === 'Artistas/Grupos' || r.subcategoria.includes('Artista'));
    if (!esSubArt) return false;
    const tit = String(r.titulo || '').trim().toLowerCase();
    const cr = String(r.creador || '').trim().toLowerCase();
    return tit === nombreNorm || cr === nombreNorm;
  });
  if (!artistaReg) return null;

  const discos = (estado.registros || []).filter(r => {
    if (r.categoria !== 'Musica') return false;
    const esDisco = r.subcategoria && (r.subcategoria === 'Discos' || r.subcategoria === 'Disco');
    if (!esDisco) return false;
    const cr = String(r.creador || '').trim().toLowerCase();
    const tit = String(r.titulo || '').trim().toLowerCase();
    return cr === nombreNorm || tit === nombreNorm;
  });

  if (nuevoDisco) {
    const yaEsta = discos.some(d => (nuevoDisco.id && String(d.id) === String(nuevoDisco.id)) || (d.titulo === nuevoDisco.titulo && d.creador === nuevoDisco.creador));
    if (!yaEsta) discos.push(nuevoDisco);
  }

  const discosCalif = discos.filter(d => Number(d.calificacion) > 0);
  if (!discosCalif.length) return null;

  const suma = discosCalif.reduce((acc, d) => acc + Number(d.calificacion), 0);
  const nuevoPromedio = Math.round((suma / discosCalif.length) * 10) / 10;

  if (Number(artistaReg.calificacion) !== nuevoPromedio) {
    artistaReg.calificacion = nuevoPromedio;
    try {
      await google.script.run.actualizarRegistro(artistaReg.id, { calificacion: nuevoPromedio }, estado.userEmail);
    } catch (e) {
      console.warn('Error al actualizar calificación del artista:', e);
    }
  }
  return nuevoPromedio;
}
window.recalcularYActualizarPromedioArtista = recalcularYActualizarPromedioArtista;

async function recalcularYActualizarPromedioSerieCompleta(tituloBase) {
  if (!tituloBase || !estado.userEmail) return null;
  const tNorm = String(tituloBase).trim().toLowerCase();
  const serieCompReg = (estado.registros || []).find(r => 
    r.categoria === 'Series' && 
    (r.subcategoria === 'Series Completas' || r.subcategoria.includes('Completa')) &&
    String(r.titulo || '').trim().toLowerCase() === tNorm
  );
  if (!serieCompReg) return null;

  const temps = (estado.registros || []).filter(r => 
    r.categoria === 'Series' && 
    (r.subcategoria === 'Temporadas' || r.subcategoria.includes('Temporada')) &&
    (String(r.titulo || '').toLowerCase().startsWith(tNorm + ' [') || String(r.titulo || '').toLowerCase() === tNorm) &&
    Number(r.calificacion) > 0
  );
  if (!temps.length) return null;

  const suma = temps.reduce((a, b) => a + Number(b.calificacion), 0);
  const nuevoProm = Math.round((suma / temps.length) * 10) / 10;
  if (Number(serieCompReg.calificacion) !== nuevoProm) {
    serieCompReg.calificacion = nuevoProm;
    try {
      await google.script.run.actualizarRegistro(serieCompReg.id, { calificacion: nuevoProm }, estado.userEmail);
    } catch(e) {
      console.warn('Error al actualizar calificación de serie completa:', e);
    }
  }
  return nuevoProm;
}
window.recalcularYActualizarPromedioSerieCompleta = recalcularYActualizarPromedioSerieCompleta;

function abrirModalSerieCompleta(base, fI, fF, esRw, promCalif = 0, countTemps = 0) {
  serieCompletaPendiente = {
    categoria: 'Series',
    subcategoria: 'Series Completas',
    titulo: base.tituloBase,
    subtitulo: '',
    creador: base.creador,
    anio: base.anio,
    fechaInicio: fI,
    fechaFin: fF,
    poster: base.poster,
    esRewatch: esRw
  };
  calificacionSerieCompleta = promCalif || 0;
  const l = userPrefs.lang || 'es';
  const txtProm = promCalif > 0
    ? (l === 'en'
        ? `<div style="margin-top:6px; font-weight:700; color:var(--accent); display:flex; align-items:center; gap:4px;">${getHeroIcon("star", "", 14)} Average rating detected across ${countTemps} seasons: ${promCalif.toFixed(1)} / 5</div>`
        : `<div style="margin-top:6px; font-weight:700; color:var(--accent); display:flex; align-items:center; gap:4px;">${getHeroIcon("star", "", 14)} Calificación promedio calculada de sus ${countTemps} temporadas: ${promCalif.toFixed(1)} / 5</div>`)
    : '';

  document.getElementById('msg-serie-completa').innerHTML = `
    ${l === 'en' ? `You have completed <strong>${base.tituloBase}</strong> (Season ${base.numTempActual} of ${base.totalTempOficiales}).` : `Has completado <strong>${base.tituloBase}</strong> (Temporada ${base.numTempActual} de ${base.totalTempOficiales}).`}
    ${txtProm}
  `;
  document.getElementById('comentario-serie-completa').value = '';
  renderEstrellasSerieCompleta(calificacionSerieCompleta);
  document.getElementById('rating-label-completa').textContent = `${calificacionSerieCompleta.toFixed(1)} / 5`;
  document.getElementById('btn-confirmar-serie-completa').onclick = guardarSerieCompletaDetectada;
  document.getElementById('modal-serie-completa').style.display = 'flex';
}
function renderEstrellasSerieCompleta(val) {
  const num = typeof val === 'number' ? val : (parseFloat(String(val || '').replace(',', '.')) || 0);
  const rounded = Math.round(num * 2) / 2;
  const box = document.getElementById('rating-stars-completa');
  box.innerHTML = '';
  for (let i = 1; i <= 5; i++) {
    const isFull = rounded >= i;
    const isHalf = !isFull && (rounded >= i - 0.5);
    const s = document.createElement('span');
    s.className = `star-box ${isFull ? 'full' : (isHalf ? 'half' : '')}`;
    s.innerHTML = isHalf ? getHeroIcon('star-half', '', 16) : getHeroIcon('star', '', 16);
    s.onmousemove = e => {
      const p = (e.clientX - s.getBoundingClientRect().left < s.getBoundingClientRect().width / 2) ? i - 0.5 : i;
      const rP = Math.round(p * 2) / 2;
      document.querySelectorAll('#rating-stars-completa .star-box').forEach((st, idx) => {
        const isF = rP >= idx + 1;
        const isH = !isF && (rP >= idx + 0.5);
        st.className = `star-box ${isF ? 'full' : (isH ? 'half' : '')}`;
        st.innerHTML = isH ? getHeroIcon('star-half', '', 16) : getHeroIcon('star', '', 16);
      });
      document.getElementById('rating-label-completa').textContent = `${p.toFixed(1)} / 5`;
    };
    s.onclick = e => {
      calificacionSerieCompleta = (e.clientX - s.getBoundingClientRect().left < s.getBoundingClientRect().width / 2) ? i - 0.5 : i;
      renderEstrellasSerieCompleta(calificacionSerieCompleta);
    };
    box.appendChild(s);
  }
  box.onmouseleave = () => renderEstrellasSerieCompleta(calificacionSerieCompleta);
  document.getElementById('rating-label-completa').textContent = `${num.toFixed(1)} / 5`;
}
function omitirGuardadoSerieCompleta() {
  document.getElementById('modal-serie-completa').style.display = 'none';
  serieCompletaPendiente = null;
  cargarRegistros();
}
function guardarSerieCompletaDetectada() {
  if (!serieCompletaPendiente) return;
  const rec = Object.assign({}, serieCompletaPendiente, {
    calificacion: Number(calificacionSerieCompleta) || 0,
    comentario: asegurarPuntoFinal(document.getElementById('comentario-serie-completa').value)
  });
  document.getElementById('btn-confirmar-serie-completa').textContent = 'Guardando...';
  google.script.run.withSuccessHandler(() => {
    document.getElementById('btn-confirmar-serie-completa').textContent = t('btn_save_full_series');
    document.getElementById('modal-serie-completa').style.display = 'none';
    serieCompletaPendiente = null;
    mostrarToastPersonalizado(userPrefs.lang === 'en' ? `Full series "${rec.titulo}" saved with average rating ${rec.calificacion.toFixed(1)}!` : `¡Serie completa "${rec.titulo}" guardada con promedio de ${rec.calificacion.toFixed(1)}!`);
    cargarRegistros();
  }).guardarRegistro(rec, estado.userEmail);
}
function verificarSugerenciaNuevoArtista(nombreArtista, fechaIni, posterDisco, calificacionDisco = 0) {
  if (!nombreArtista) return false;
  const nombreNorm = nombreArtista.trim().toLowerCase();
  if (!nombreNorm || nombreNorm === 'desconocido' || nombreNorm === 'artista' || nombreNorm === 'various artists') return false;
  const existe = estado.registros.some(r => {
    if (r.categoria !== 'Musica') return false;
    const esSubArt = r.subcategoria && (r.subcategoria === 'Artistas/Grupos' || r.subcategoria.includes('Artista'));
    return esSubArt && (r.titulo.toLowerCase() === nombreNorm || r.creador.toLowerCase() === nombreNorm);
  });
  if (!existe) {
    const califInit = Number(calificacionDisco) || 0;
    estado.artistaPendienteSugerido = {
      categoria: 'Musica',
      subcategoria: 'Artistas/Grupos',
      titulo: nombreArtista.trim(),
      subtitulo: '',
      creador: nombreArtista.trim(),
      anio: '',
      fechaInicio: fechaIni,
      fechaFin: 'Sin fecha',
      calificacion: califInit,
      comentario: '',
      poster: posterDisco || '',
      horas: '',
      esRewatch: false
    };
    const l = userPrefs.lang || 'es';
    const txtCalif = califInit > 0
      ? (l === 'en'
          ? `<div style="margin-top:6px; color:var(--accent); font-weight:700; display:flex; align-items:center; gap:4px;">${getHeroIcon("star", "", 14)} Initial average rating: ${califInit.toFixed(1)} / 5 (based on this album)</div>`
          : `<div style="margin-top:6px; color:var(--accent); font-weight:700; display:flex; align-items:center; gap:4px;">${getHeroIcon("star", "", 14)} Calificación promedio inicial: ${califInit.toFixed(1)} / 5 (basada en este disco)</div>`)
      : '';
    document.getElementById('msg-nuevo-artista').innerHTML = `
      ${l === 'en' ? `You have started listening to <strong>"${nombreArtista.trim()}"</strong>.` : `Has comenzado a escuchar a <strong>"${nombreArtista.trim()}"</strong>.`}
      <br>${l === 'en' ? `Do you want to start tracking them in <em>Artists/Bands</em>?` : `¿Deseas comenzar su seguimiento en <em>Artistas/Grupos</em>?`}
      ${txtCalif}
    `;
    document.getElementById('btn-confirmar-nuevo-artista').onclick = confirmarCreacionNuevoArtista;
    document.getElementById('modal-nuevo-artista').style.display = 'flex';
    return true;
  }
  return false;
}
function cerrarModalNuevoArtista() {
  document.getElementById('modal-nuevo-artista').style.display = 'none';
  estado.artistaPendienteSugerido = null;
  cargarRegistros();
}
function confirmarCreacionNuevoArtista() {
  if (!estado.artistaPendienteSugerido) return;
  const payload = Object.assign({}, estado.artistaPendienteSugerido);
  document.getElementById('btn-confirmar-nuevo-artista').innerHTML = `${tLang('Agregando...', 'Adding...')} <svg style="width:14px;height:14px;" class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>`;
  google.script.run.withSuccessHandler(() => {
    document.getElementById('btn-confirmar-nuevo-artista').textContent = tLang('Sí, comenzar registro', 'Yes, start tracking');
    document.getElementById('modal-nuevo-artista').style.display = 'none';
    estado.artistaPendienteSugerido = null;
    mostrarToastPersonalizado(userPrefs.lang === 'en' ? `Artist "${payload.titulo}" added with average rating ${Number(payload.calificacion).toFixed(1)}!` : `¡Artista "${payload.titulo}" añadido con promedio de ${Number(payload.calificacion).toFixed(1)}!`);
    cargarRegistros();
  }).guardarRegistro(payload, estado.userEmail);
}
function toggleEnProgresoFormulario(e) {
  const c = estado.categoria, s = estado.subcategoria;
  const admiteRango = subTieneRango(c, s);
  const chk = document.getElementById('chk-en-progreso');
  if (!chk) return;
  if (!admiteRango) {
    chk.checked = false;
    const boxP = document.getElementById('grupo-en-progreso');
    if (boxP) boxP.style.display = 'none';
    return;
  }
  if (e && e.target) {
    if (e.target.id === 'chk-en-progreso') {
      // El navegador ya cambió chk.checked
    } else if (e.target.tagName === 'LABEL' || e.target.closest('label')) {
      // El label cambia el checkbox nativamente
      return;
    } else if (e.target.closest('button')) {
      return;
    } else {
      chk.checked = !chk.checked;
    }
  }
  const isChecked = chk.checked;
  const inpFin = document.getElementById('input-fecha-fin');
  const textoProg = obtenerTextoEnProgreso(c, s) || 'Aún viendo';
  const box = document.querySelector('.en-progreso-box');

  if (isChecked) {
    const inpIni = document.getElementById('input-fecha-inicio');
    if (inpIni && (!inpIni.value || inpIni.value === 'Sin fecha')) {
      establecerFechaHoyInicio();
    }
    if (inpFin) {
      inpFin.value = textoProg;
    }
    const txtFin = document.getElementById('txt-fecha-fin');
    if (txtFin) {
      txtFin.textContent = textoProg;
      txtFin.classList.remove('is-placeholder');
    }
    const btnFin = document.getElementById('btn-trigger-fecha-fin');
    if (btnFin) btnFin.classList.add('disabled');
    if (box) {
      box.style.borderColor = 'var(--accent)';
      box.style.background = 'rgba(56,189,248,0.16)';
      box.style.boxShadow = '0 0 12px rgba(56,189,248,0.25)';
    }
  } else {
    if (inpFin) {
      if (esEnProgresoTexto(inpFin.value)) {
        inpFin.value = '';
      }
    }
    const txtFin = document.getElementById('txt-fecha-fin');
    if (txtFin && esEnProgresoTexto(txtFin.textContent)) {
      limpiarFechaCalendario('fin');
    }
    const btnFin = document.getElementById('btn-trigger-fecha-fin');
    if (btnFin) btnFin.classList.remove('disabled');
    if (box) {
      box.style.borderColor = 'rgba(56,189,248,0.3)';
      box.style.background = 'linear-gradient(135deg, rgba(56,189,248,0.08) 0%, rgba(99,102,241,0.08) 100%)';
      box.style.boxShadow = 'none';
    }
  }
}
function quickGuardarEnProgreso() {
  const chk = document.getElementById('chk-en-progreso');
  if (chk) {
    chk.checked = true;
    toggleEnProgresoFormulario();
  }
  guardarNuevoElemento();
}
function marcarComoEnProgreso(e) {
  toggleEnProgresoFormulario(e);
}
function guardarNuevoElemento() {
  if (!estado.userEmail) {
    abrirModalAuthSupabase('login');
    return alert(userPrefs.lang === 'en' ? 'Please sign in to save records in Supabase.' : 'Por favor inicia sesión en tu cuenta para guardar registros en Supabase.');
  }
  if (!estado.seleccionado) {
    const searchVal = document.getElementById('input-search')?.value?.trim();
    const formTitEl = document.getElementById('form-titulo');
    const formTitVal = formTitEl ? formTitEl.textContent.trim() : '';
    const titFinal = (formTitVal && formTitVal !== 'Título' && formTitVal !== 'Title') ? formTitVal : (searchVal || '');
    if (titFinal) {
      estado.seleccionado = {
        tituloOriginal: titFinal,
        titulo: titFinal,
        creador: 'Desconocido',
        anio: String(new Date().getFullYear()),
        poster: document.getElementById('form-poster')?.src || ''
      };
    }
  }
  if (!estado.seleccionado) return alert(userPrefs.lang === 'en' ? 'Please select an item first or fill in the information.' : 'Por favor selecciona primero un elemento o completa la información.');
  const c = estado.categoria, s = estado.subcategoria;
  let tTit = estado.seleccionado.tituloOriginal || estado.seleccionado.titulo || tLang('Sin título', 'Untitled'),
      sub = estado.seleccionado.tituloIngles || '',
      tBase = estado.seleccionado.tituloOriginal || estado.seleccionado.titulo || tLang('Sin título', 'Untitled');
let esUnica = false, esUltima = false, numT = 0, totT = estado.seleccionado.totalSeasons || 0;
if (c === 'Series' && (s === 'Temporadas' || s.includes('Temporada'))) {
  const n = document.getElementById('input-temporada-num').value.trim();
  numT = Number(n) || 1;
  tTit = `${estado.seleccionado.tituloOriginal} [${n ? 'S' + n : 'S1'}]`;
  const chkU = document.getElementById('chk-temporada-unica')?.checked;
  esUnica = !!chkU || (totT === 1 && numT <= 1);
  if (totT > 0 && numT >= totT && !esUnica) esUltima = true;
}
if (c === 'Lecturas' && (s === 'Cómics' || s === 'Cómic' || s === 'Mangas' || s === 'Manga')) { const a = document.getElementById('input-arco').value.trim(), num = document.getElementById('input-numeros-abarcados').value.trim(); if (a) tTit = `${estado.seleccionado.tituloOriginal}: ${a}`;
if (num) sub = `${estado.seleccionado.tituloOriginal} #${num}`; }
const sinF = document.getElementById('chk-no-fecha').checked; const fechasG = obtenerFechasParaGuardarNuevo(); const fI = fechasG.fI; let fF = fechasG.fF;
let calificacionNum = Number(estado.calificacion)||0;
let comentarioConPunto = asegurarPuntoFinal(document.getElementById('input-comentario').value);
const chkProgEl = document.getElementById('chk-en-progreso');
if (chkProgEl && chkProgEl.checked && subTieneRango(c, s)) {
  const pTxt = obtenerTextoEnProgreso(c, s);
  if (pTxt) {
    fF = pTxt;
    calificacionNum = 0;
    comentarioConPunto = '';
  }
} else if (!subTieneRango(c, s)) {
  fF = fI;
}
const esRw = subAdmiteRewatch(c, s) && document.getElementById('chk-es-rewatch').checked; const btn = document.getElementById('btn-guardar');
btn.innerHTML = `${tLang('Guardando...', 'Saving...')} <svg style="width:14px;height:14px;" class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>`; btn.disabled = true;
let horasGuardar = '';
if (c === 'Juegos' && document.getElementById('input-horas-jugadas').value.trim()) {
  horasGuardar = `${document.getElementById('input-horas-jugadas').value.trim()} hrs`;
} else if ((c === 'Peliculas' || c === 'Documentales' || c === 'Series') && estado.seleccionado.duracionHoras) {
  horasGuardar = `${estado.seleccionado.duracionHoras} hrs`;
}
const savedId = (typeof window.uuid_ === 'function' ? window.uuid_() : (typeof uuid_ === 'function' ? uuid_() : 'reg_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7)));
const payload = { id: savedId, categoria: c, subcategoria: s, titulo: tTit, tituloBase: tBase, subtitulo: sub,
creador: estado.seleccionado.creador, anio: estado.seleccionado.anio, fechaInicio: fI, fechaFin: fF, calificacion: calificacionNum, comentario: comentarioConPunto,
poster: estado.seleccionado.poster, horas: horasGuardar, esTemporadaUnica: esUnica, numTempActual: numT, totalTempOficiales: totT, esRewatch: esRw
};
estado.ultimoRegistroGuardadoId = savedId;
const esDiscoMusica = c === 'Musica' && (s === 'Discos' || s === 'Disco'); const nombreArtistaDisco = estado.seleccionado.creador;
const posterDisco = estado.seleccionado.poster; google.script.run.withSuccessHandler(res => { btn.textContent = t('btn_guardar'); btn.disabled = false; if (res?.exito) {
const finalId = res.id || savedId;
estado.ultimoRegistroGuardadoId = finalId;
ocultarFormulario(); limpiarModuloConcierto();
const secHist = document.getElementById('seccion-historial-contenido');
if (secHist && estado.categoria !== 'inicio' && estado.categoria !== 'listas') {
  secHist.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
if (res.removidoDeWatchlist) {
const remTit = res.tituloRemovido || tBase;
document.getElementById('msg-felicitacion-watchlist').innerHTML = tLang(
  `¡Felicidades! Acabas de completar <strong>"${remTit}"</strong>, que estaba anotado en tus pendientes.`,
  `Congratulations! You just completed <strong>"${remTit}"</strong>, which was on your pending list.`
); document.getElementById('modal-felicitaciones-watchlist').style.display = 'flex'; cargarWatchlist(); }
if (esUltima) {
  const prev = estado.registros.filter(r => r.categoria === 'Series' && (r.subcategoria === 'Temporadas' || r.subcategoria.includes('Temporada')) && (r.titulo.startsWith(tBase + ' [') || r.titulo === tBase));
  const valid = prev.filter(r => r.fechaInicio && r.fechaInicio !== 'Sin fecha').sort((a,b) => timestampDeFecha(a.fechaInicio) - timestampDeFecha(b.fechaInicio));

  // Detectar calificaciones de todas las temporadas y calcular su promedio
  const todasCalif = [];
  prev.forEach(r => {
    const cl = Number(r.calificacion);
    if (cl > 0) todasCalif.push(cl);
  });
  if (Number(payload.calificacion) > 0) {
    todasCalif.push(Number(payload.calificacion));
  }
  const promCalif = todasCalif.length ? Math.round((todasCalif.reduce((a, b) => a + b, 0) / todasCalif.length) * 10) / 10 : 0;

  abrirModalSerieCompleta(payload, valid.length ? valid[0].fechaInicio : fI, fF, esRw, promCalif, todasCalif.length);
} else if (esDiscoMusica && verificarSugerenciaNuevoArtista(nombreArtistaDisco, fI, posterDisco, calificacionNum)) {
  // Se abrió modal de nuevo artista con calificación del primer disco
} else if (esDiscoMusica) {
  recalcularYActualizarPromedioArtista(nombreArtistaDisco, payload).then(nuevoProm => {
    cargarRegistros();
    if (nuevoProm !== null) {
      mostrarToastPersonalizado(userPrefs.lang === 'en' ? `Album saved! Rating of ${nombreArtistaDisco} updated to average: ${nuevoProm.toFixed(1)}` : `¡Disco guardado! Calificación de ${nombreArtistaDisco} actualizada al promedio: ${nuevoProm.toFixed(1)}`);
    } else if (!res.removidoDeWatchlist) {
      mostrarToastPersonalizado(userPrefs.lang === 'en' ? 'Record saved in Supabase!' : '¡Registro guardado en Supabase!');
    }
  });
} else {
  cargarRegistros();
  if (!res.removidoDeWatchlist) mostrarToastPersonalizado(userPrefs.lang === 'en' ? 'Record saved in Supabase!' : '¡Registro guardado en Supabase!');
}
} else { alert((userPrefs.lang === 'en' ? 'Error saving: ' : 'Error al guardar: ') + (res?.error || (userPrefs.lang === 'en' ? 'Unknown' : 'Desconocido'))); }
}).withFailureHandler(err => {
  btn.textContent = t('btn_guardar');
  btn.disabled = false;
  alert((userPrefs.lang === 'en' ? 'Connection error: ' : 'Error de conexión: ') + (err?.message || err));
}).guardarRegistro(payload, estado.userEmail); }
function confirmarEliminar(id, tTit) { idParaEliminar = id; const reg = estado.registros.find(r => String(r.id) === String(id)); regParaEliminar = reg ? { titulo: reg.titulo, categoria: reg.categoria, subcategoria: reg.subcategoria, creador: reg.creador } : (tTit ? { titulo: tTit, categoria: estado.categoria } : null);
const nombreMostrar = (reg && reg.titulo) ? reg.titulo : (tTit || tLang('este registro', 'this record')); document.getElementById('confirm-eliminar-mensaje').innerHTML = tLang(`¿Estás seguro de que deseas eliminar permanentemente <strong>"${nombreMostrar}"</strong> del historial?`, `Are you sure you want to permanently delete <strong>"${nombreMostrar}"</strong> from your history?`);
document.getElementById('btn-confirmar-eliminar-si').onclick = ejecutarEliminacionDefinitiva; document.getElementById('modal-confirmar-eliminar').style.display = 'flex'; }
function cerrarModalEliminar() { document.getElementById('modal-confirmar-eliminar').style.display = 'none'; idParaEliminar = null; regParaEliminar = null; }
function ejecutarEliminacionDefinitiva() { if (!idParaEliminar && !regParaEliminar) return; const idTarget = idParaEliminar; const fallbackTarget = regParaEliminar;
const eliminadoCat = fallbackTarget ? fallbackTarget.categoria : '';
const eliminadoSub = fallbackTarget ? fallbackTarget.subcategoria : '';
const eliminadoCreador = fallbackTarget ? fallbackTarget.creador : '';
const eliminadoTit = fallbackTarget ? fallbackTarget.titulo : '';
const btn = document.getElementById('btn-confirmar-eliminar-si'), txt = btn.textContent; btn.textContent = tLang('Eliminando...', 'Deleting...'); btn.disabled = true; google.script.run.withSuccessHandler(res => { btn.textContent = txt; btn.disabled = false; cerrarModalEliminar(); if (res?.exito) {
estado.registros = estado.registros.filter(r => String(r.id) !== String(idTarget));
filtrarYMostrarHistorial();
if (typeof renderizarObrasEnProgresoInicio === 'function') renderizarObrasEnProgresoInicio();
cargarRegistros();
if (eliminadoCat === 'Musica' && (eliminadoSub === 'Discos' || eliminadoSub === 'Disco') && eliminadoCreador) {
  recalcularYActualizarPromedioArtista(eliminadoCreador).then(() => cargarRegistros());
} else if (eliminadoCat === 'Series' && (eliminadoSub === 'Temporadas' || eliminadoSub?.includes('Temporada'))) {
  const tBase = eliminadoTit ? eliminadoTit.replace(/\s*\[S\d+\]$/i, '') : '';
  recalcularYActualizarPromedioSerieCompleta(tBase).then(() => cargarRegistros());
}
mostrarToastPersonalizado(userPrefs.lang === 'en' ? '<svg style="width:15px;height:15px;" class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"/></svg> Record successfully deleted' : '<svg style="width:15px;height:15px;" class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"/></svg> Registro eliminado correctamente'); } else {
alert((userPrefs.lang === 'en' ? 'Could not delete record: ' : 'No se pudo eliminar el registro: ') + (res?.error || (userPrefs.lang === 'en' ? 'Try refreshing the app' : 'Intenta refrescar la aplicación'))); }
}).withFailureHandler(err => { btn.textContent = txt; btn.disabled = false; cerrarModalEliminar(); alert((userPrefs.lang === 'en' ? 'Connection error while deleting: ' : 'Error de conexión al eliminar: ') + (err?.message || err)); }).eliminarRegistro(idTarget, fallbackTarget, estado.userEmail); }
function renderEstrellasVisuales(val) {
  const num = typeof val === 'number' ? val : (parseFloat(String(val || '').replace(',', '.')) || 0);
  const rounded = Math.round(num * 2) / 2;
  let h = '<div class="rating-badge">';
  for (let i = 1; i <= 5; i++) {
    const isFull = rounded >= i;
    const isHalf = !isFull && (rounded >= i - 0.5);
    const cls = isFull ? 'full' : (isHalf ? 'half' : '');
    const icon = isHalf ? getHeroIcon('star-half', '', 13) : getHeroIcon('star', '', 13);
    h += `<span class="h-star ${cls}">${icon}</span>`;
  }
  return `${h}</div>`;
}

function desplazarHaciaRegistroGuardado(id) {
  if (!id) return;
  setTimeout(() => {
    const elFila = document.getElementById(`fila-${id}`);
    const elCard = document.getElementById(`card-${id}`);
    const target = (window.innerWidth <= 768 && elCard) ? elCard : (elFila || elCard);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      target.classList.remove('row-highlighted');
      void target.offsetWidth;
      target.classList.add('row-highlighted');
      setTimeout(() => {
        target.classList.remove('row-highlighted');
      }, 3000);
      estado.ultimoRegistroGuardadoId = null;
    } else {
      const secHist = document.getElementById('seccion-historial-contenido');
      if (secHist && estado.categoria !== 'inicio' && estado.categoria !== 'listas' && estado.categoria !== 'discover' && estado.categoria !== 'amigos' && estado.categoria !== 'perfil') {
        secHist.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, 180);
}


function desglosarFechaParaCuadro(fechaStr) {
  if (!fechaStr || fechaStr === 'Sin fecha' || esEnProgresoTexto(fechaStr)) {
    return null;
  }
  const s = String(fechaStr).trim();
  const mDate = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (mDate) {
    const dia = parseInt(mDate[1], 10);
    const mesIdx = parseInt(mDate[2], 10) - 1;
    const anio = mDate[3];
    return { dia: dia, mesIdx: mesIdx, anio: anio, clave: `${anio}-${String(mesIdx).padStart(2, '0')}`, raw: s };
  }
  const d = new Date(s);
  if (!isNaN(d.getTime())) {
    const dia = d.getDate();
    const mesIdx = d.getMonth();
    const anio = String(d.getFullYear());
    return { dia: dia, mesIdx: mesIdx, anio: anio, clave: `${anio}-${String(mesIdx).padStart(2, '0')}`, raw: s };
  }
  return { dia: s, mesIdx: -1, anio: '', clave: '', raw: s, esTextoLibre: true };
}

const MESES_ABR_HISTORIAL_ES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
const MESES_ABR_HISTORIAL_EN = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function obtenerNombreMesAbrHistorial(mesIdx) {
  const lista = (userPrefs.lang === 'en' ? MESES_ABR_HISTORIAL_EN : MESES_ABR_HISTORIAL_ES);
  return lista[mesIdx] || '';
}

function renderizarCuadroFecha(infoFecha, mostrarMes, mesRefAnio) {
  if (!infoFecha) {
    return `<div class="m-date-box m-date-box-empty"><span class="m-date-box-day">—</span></div>`;
  }
  if (infoFecha.esTextoLibre) {
    return `<div class="m-date-box m-date-box-text" title="${infoFecha.raw}"><span class="m-date-box-day" style="font-size:0.75rem;">${infoFecha.dia}</span></div>`;
  }
  if (mostrarMes && infoFecha.mesIdx >= 0) {
    const abr = obtenerNombreMesAbrHistorial(infoFecha.mesIdx);
    const textoMes = (mesRefAnio && infoFecha.anio && infoFecha.anio !== mesRefAnio)
      ? `${abr} '${infoFecha.anio.slice(2)}`
      : abr;
    return `<div class="m-date-box m-date-box-with-month" title="${infoFecha.raw}"><span class="m-date-box-month">${textoMes}</span><span class="m-date-box-day">${infoFecha.dia}</span></div>`;
  }
  return `<div class="m-date-box" title="${infoFecha.raw}"><span class="m-date-box-day">${infoFecha.dia}</span></div>`;
}


const ORDEN_HISTORIAL_VALIDOS = ['asc', 'desc', 'rating_asc', 'rating_desc'];

function obtenerOrdenHistorialActual() {
  const raw = estado.ordenHistorial || userPrefs.ordenHistorial || 'asc';
  return ORDEN_HISTORIAL_VALIDOS.includes(raw) ? raw : 'asc';
}

function esOrdenPorCalificacion(ord) {
  const o = ord || obtenerOrdenHistorialActual();
  return o === 'rating_asc' || o === 'rating_desc';
}

function normalizarCalificacionOrden(val) {
  const num = typeof val === 'number' ? val : (parseFloat(String(val ?? '').replace(',', '.')) || 0);
  if (!isFinite(num) || num <= 0) return 0;
  return Math.min(5, Math.round(num * 2) / 2);
}

function obtenerIconoOrdenHistorialSvg(ord, size = 17) {
  if (ord === 'desc') {
    return `<svg class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:${size}px;height:${size}px;"><path d="M3 4.5h14.25M3 9h9.75M3 13.5h5.25m5.25-.75L17.25 9m0 0L21 12.75M17.25 9v10.5"/></svg>`;
  }
  if (ord === 'rating_asc') {
    return `<svg class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:${size}px;height:${size}px;"><path d="M8.5 4.2 10 7.4l3.5.4-2.6 2.4.7 3.5-3.1-1.7-3.1 1.7.7-3.5-2.6-2.4 3.5-.4L8.5 4.2Z"/><path d="M18 18.5v-13m0 0-3 3m3-3 3 3"/></svg>`;
  }
  if (ord === 'rating_desc') {
    return `<svg class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:${size}px;height:${size}px;"><path d="M8.5 4.2 10 7.4l3.5.4-2.6 2.4.7 3.5-3.1-1.7-3.1 1.7.7-3.5-2.6-2.4 3.5-.4L8.5 4.2Z"/><path d="M18 5.5v13m0 0-3-3m3 3 3-3"/></svg>`;
  }
  return `<svg class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:${size}px;height:${size}px;"><path d="M3 4.5h14.25M3 9h9.75M3 13.5h9.75m4.5-4.5v10.5m0 0L13.5 15m3.75 4.5 3.75-4.5"/></svg>`;
}

function obtenerEtiquetaOrdenHistorial(ord) {
  const l = userPrefs.lang || 'es';
  if (ord === 'desc') return l === 'en' ? 'Date descending' : 'Fecha descendente';
  if (ord === 'rating_asc') return l === 'en' ? 'Rating ascending' : 'Calificación ascendente';
  if (ord === 'rating_desc') return l === 'en' ? 'Rating descending' : 'Calificación descendente';
  return l === 'en' ? 'Date ascending' : 'Fecha ascendente';
}

function actualizarBotonOrdenHistorial() {
  const btn = document.getElementById('btn-toggle-orden');
  const txt = document.getElementById('txt-orden-historial');
  const ico = document.getElementById('ico-orden-historial');
  const menu = document.getElementById('menu-orden-historial');
  if (!btn) return;
  const ord = obtenerOrdenHistorialActual();
  const label = obtenerEtiquetaOrdenHistorial(ord);
  btn.title = label;
  btn.setAttribute('aria-label', label);
  if (txt) {
    txt.textContent = label;
    txt.style.display = 'none';
  }
  if (ico) ico.innerHTML = obtenerIconoOrdenHistorialSvg(ord, 17);
  btn.classList.remove('active');
  if (menu) {
    menu.querySelectorAll('.sort-dropdown-item').forEach(item => {
      const isAct = item.dataset.sort === ord;
      item.classList.toggle('active', isAct);
      item.setAttribute('aria-checked', isAct ? 'true' : 'false');
    });
  }
}

function cerrarMenuOrdenHistorial() {
  const menu = document.getElementById('menu-orden-historial');
  const btn = document.getElementById('btn-toggle-orden');
  if (menu) {
    menu.classList.remove('open');
    menu.setAttribute('aria-hidden', 'true');
  }
  if (btn) btn.setAttribute('aria-expanded', 'false');
}

function toggleMenuOrdenHistorial(ev) {
  if (ev) {
    ev.stopPropagation();
    ev.preventDefault();
  }
  const menu = document.getElementById('menu-orden-historial');
  const btn = document.getElementById('btn-toggle-orden');
  if (!menu) return;
  const willOpen = !menu.classList.contains('open');
  if (willOpen) {
    actualizarBotonOrdenHistorial();
    menu.classList.add('open');
    menu.setAttribute('aria-hidden', 'false');
    if (btn) btn.setAttribute('aria-expanded', 'true');
  } else {
    cerrarMenuOrdenHistorial();
  }
}

function seleccionarOrdenHistorial(nuevo) {
  const val = ORDEN_HISTORIAL_VALIDOS.includes(nuevo) ? nuevo : 'asc';
  cerrarMenuOrdenHistorial();
  estado.ordenHistorial = val;
  userPrefs.ordenHistorial = val;
  if (typeof guardarPreferenciasUsuario === 'function') guardarPreferenciasUsuario();
  actualizarBotonOrdenHistorial();
  if (estado.registrosAmigoViendo) {
    filtrarYMostrarHistorialAmigo();
  } else {
    filtrarYMostrarHistorial();
  }
}

function toggleOrdenHistorial(ev) {
  toggleMenuOrdenHistorial(ev);
}

window.toggleMenuOrdenHistorial = toggleMenuOrdenHistorial;
window.seleccionarOrdenHistorial = seleccionarOrdenHistorial;
window.cerrarMenuOrdenHistorial = cerrarMenuOrdenHistorial;

if (!window._sortMenuOutsideListenerAdded) {
  window._sortMenuOutsideListenerAdded = true;
  document.addEventListener('click', (e) => {
    const wrap = document.getElementById('sort-menu-wrap');
    if (!wrap) return;
    if (!wrap.contains(e.target)) cerrarMenuOrdenHistorial();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') cerrarMenuOrdenHistorial();
  });
}

function generarBadgeLikesResenaHtml(regId) {
  if (typeof perfilUsuario === 'undefined' || !perfilUsuario?.preferencias?.likes_recibidos) return '';
  const lista = perfilUsuario.preferencias.likes_recibidos[String(regId)] || perfilUsuario.preferencias.likes_recibidos[regId];
  if (!Array.isArray(lista) || !lista.length) return '';
  const resolveFn = (typeof obtenerDatosAmigoPorEmail === 'function')
    ? obtenerDatosAmigoPorEmail
    : (em => ({ nickname: em.split('@')[0], avatar: '🦊', email: em }));
  const amigos = lista.map(em => resolveFn(em)).filter(Boolean);
  if (!amigos.length) return '';
  const l = userPrefs.lang || 'es';
  const tooltip = amigos.length === 1
    ? (l === 'en' ? `${amigos[0].nickname} liked your review` : `A ${amigos[0].nickname} le ha gustado tu reseña`)
    : (l === 'en' ? `${amigos.map(a => a.nickname).join(', ')} liked your review` : `A ${amigos.map(a => a.nickname).join(', ')} les ha gustado tu reseña`);

  const visibles = amigos.slice(0, 4);
  const countClass = visibles.length > 1 ? ` review-like-cycle-${visibles.length}` : '';
  const bubblesHtml = visibles.map((am, idx) => {
    const isImg = am.avatar && (am.avatar.startsWith('http') || am.avatar.startsWith('data:'));
    const avHtml = isImg
      ? `<img src="${am.avatar}" alt="${am.nickname}" class="review-like-avatar-img">`
      : `<span class="review-like-avatar-emoji">${am.avatar || '🦊'}</span>`;
    const delayStyle = visibles.length > 1 ? ` style="animation-delay:${(idx * 2.4).toFixed(1)}s;"` : '';
    return `<span class="review-like-bubble-item"${delayStyle}>${avHtml}</span>`;
  }).join('');

  return `<span class="review-like-avatar-badge${countClass}" onclick="event.stopPropagation(); mostrarCuadroLikeAmigo('${regId}', event)" title="${tooltip}" aria-label="${tooltip}"><span class="review-like-avatar-inner">${bubblesHtml}<span class="review-like-heart-pin"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z"/></svg></span></span></span>`;
}
window.generarBadgeLikesResenaHtml = generarBadgeLikesResenaHtml;

function filtrarYMostrarHistorial() { const th = document.getElementById('thead-historial'), tb = document.getElementById('tbody-historial'), mBox = document.getElementById('mobile-history-cards');
tb.innerHTML = ''; mBox.innerHTML = ''; const c = estado.categoria, s = estado.subcategoria, r = subTieneRango(c, s), isJ = c === 'Juegos';
th.innerHTML = `<tr>${r ? `<th style="width:110px;">${t('table_th_fecha_ini')}</th><th style="width:110px;">${t('table_th_fecha_fin')}</th>` : `<th style="width:110px;">${t('table_th_fecha')}</th>`}${isJ ? `<th style="width:80px; text-align:center;">${t('table_th_horas')}</th>` : ''}<th>${obtenerNombreColumnaTitulo(c, s)}</th><th style="width:150px;">${t('table_th_calif')}</th><th>${t('table_th_comentario')}</th><th style="width:40px; text-align:center;"></th></tr>`;
let l = obtenerRegistrosDeSubcategoria(c, s); if (estado.ocultarRewatches && subAdmiteRewatch(c, s)) { l = l.filter(x => !x.esRewatch && !x.subcategoria.includes('Rewatch')); }
if (modoBuscadorLista === 'filter' && filtroTextoHistorial) {
  const _norm = (v) => String(v || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const qNorm = _norm(filtroTextoHistorial);
  l = l.filter(x => _norm([x.titulo, x.tituloIngles, x.subtitulo, x.creador, x.anio, x.comentario, x.arco, x.fechaInicio, x.fechaFin].filter(Boolean).join(' ')).includes(qNorm));
}
actualizarBotonOrdenHistorial();
if (typeof actualizarBotonFiltroRewatches === 'function') actualizarBotonFiltroRewatches();
const ordActual = obtenerOrdenHistorialActual();
const esRating = esOrdenPorCalificacion(ordActual);
const esDesc = (ordActual === 'desc' || ordActual === 'rating_desc');
const esOrdenFechaDesc = (ordActual === 'desc');
const getFechaOrdenReg = (item) => (!r) ? item.fechaInicio : ((item.fechaFin && item.fechaFin !== 'Sin fecha' && !esEnProgresoTexto(item.fechaFin)) ? item.fechaFin : item.fechaInicio);
const esRegEnProg = (item) => r && (esEnProgresoTexto(item.fechaFin) || (!item.fechaFin || item.fechaFin === 'Sin fecha' || item.fechaFin === ''));
l.sort((a, b) => {
  const enProgA = esRegEnProg(a);
  const enProgB = esRegEnProg(b);
  if (esRating) {
    if (enProgA && !enProgB) return 1;
    if (!enProgA && enProgB) return -1;
    if (enProgA && enProgB) {
      const tsA = timestampDeFecha(a.fechaInicio);
      const tsB = timestampDeFecha(b.fechaInicio);
      if (!tsA && tsB) return 1;
      if (tsA && !tsB) return -1;
      const diffTs = tsB - tsA;
      return diffTs !== 0 ? diffTs : (a.titulo || '').localeCompare(b.titulo || '');
    }
    const rA = normalizarCalificacionOrden(a.calificacion);
    const rB = normalizarCalificacionOrden(b.calificacion);
    if (rA <= 0 && rB > 0) return 1;
    if (rA > 0 && rB <= 0) return -1;
    if (rA !== rB) {
      return esDesc ? (rB - rA) : (rA - rB);
    }
    const diffF = timestampDeFecha(getFechaOrdenReg(b)) - timestampDeFecha(getFechaOrdenReg(a));
    return diffF !== 0 ? diffF : (a.titulo || '').localeCompare(b.titulo || '');
  }
  if (enProgA && !enProgB) return esDesc ? -1 : 1;
  if (!enProgA && enProgB) return esDesc ? 1 : -1;
  if (enProgA && enProgB) {
    const tsA = timestampDeFecha(a.fechaInicio);
    const tsB = timestampDeFecha(b.fechaInicio);
    if (!tsA && tsB) return 1;
    if (tsA && !tsB) return -1;
    const diff = esDesc ? (tsB - tsA) : (tsA - tsB);
    return diff !== 0 ? diff : (a.titulo || '').localeCompare(b.titulo || '');
  }
  const fA = getFechaOrdenReg(a);
  const fB = getFechaOrdenReg(b);
  const diff = esDesc ? (timestampDeFecha(fB) - timestampDeFecha(fA)) : (timestampDeFecha(fA) - timestampDeFecha(fB));
  return diff !== 0 ? diff : (a.titulo || '').localeCompare(b.titulo || '');
});
const totEl = document.getElementById('total-filtro'); if (totEl) totEl.textContent = l.length;
const subCountEl = document.getElementById('subtab-active-count'); if (subCountEl) subCountEl.textContent = `(${l.length})`;
const cols = (r ? 2 : 1) + (isJ ? 1 : 0) + 4; if (!l.length) { tb.innerHTML = `<tr><td colspan="${cols}" style="text-align:center; padding:24px; color:var(--muted);">${t('stat_sin_reg')}</td></tr>`;
mBox.innerHTML = `<div style="text-align:center; padding:24px; color:var(--muted); background:var(--card); border-radius:4px; border:1px solid var(--border);">${t('stat_sin_reg')}</div>`; return; }
const conteosMes = {}; l.forEach(reg => {
  const fI = sanitizarFechaFrontend(reg.fechaInicio), fF = sanitizarFechaFrontend(reg.fechaFin);
  const enProg = r && (esEnProgresoTexto(fF) || (!fF || fF === 'Sin fecha' || fF === ''));
  let gKey;
  if (enProg) {
    gKey = 'EN_PROGRESO';
  } else if (esRating) {
    const calNorm = normalizarCalificacionOrden(reg.calificacion);
    gKey = calNorm > 0 ? `RATING_${calNorm.toFixed(1)}` : 'SIN_CALIF';
  } else {
    const fechaParaMes = (!r) ? fI : ((fF && fF !== 'Sin fecha' && !esEnProgresoTexto(fF)) ? fF : fI);
    gKey = extraerMesClave(fechaParaMes).clave;
  }
  conteosMes[gKey] = (conteosMes[gKey] || 0) + 1;
});
const anioRefActual = String(new Date().getFullYear());
let mesClaveActual = ''; let mesParidad = 0; const tbFrag = document.createDocumentFragment(); const mBoxFrag = document.createDocumentFragment();
l.forEach(reg => {
  let fI = sanitizarFechaFrontend(reg.fechaInicio), fF = sanitizarFechaFrontend(reg.fechaFin);
  if (!r) {
    const fUnica = (fI && fI !== 'Sin fecha' && !esEnProgresoTexto(fI)) ? fI : ((fF && fF !== 'Sin fecha' && !esEnProgresoTexto(fF)) ? fF : 'Sin fecha');
    fI = fUnica;
    fF = fUnica;
  }
  const enProg = r && (esEnProgresoTexto(fF) || (!fF || fF === 'Sin fecha' || fF === ''));
  const titPrincipal = reg.tituloOriginal || reg.titulo || tLang('Sin título', 'Untitled');
  let titEn = (reg.subtitulo || reg.tituloIngles || '').trim();
  if (titEn.startsWith('(') && titEn.endsWith(')')) {
    titEn = titEn.slice(1, -1).trim();
  }
  const tieneTitEn = titEn && (titEn.toLowerCase() !== titPrincipal.toLowerCase()) && (titEn.toLowerCase() !== (reg.titulo || '').trim().toLowerCase());
  const titEnDesktopHtml = tieneTitEn ? `<div style="font-size:.8rem; color:var(--muted); margin-top:2px;">(${titEn})</div>` : '';
  const titEnMobileHtml = tieneTitEn ? `<div class="m-card-title-en">(${titEn})</div>` : '';

  const metaPartes = [];
  if (typeof esCreadorValido === 'function' ? esCreadorValido(reg.creador, reg.categoria, reg.subcategoria) : (reg.creador && reg.creador !== '—' && reg.creador.trim() !== '' && reg.creador.toLowerCase() !== 'desconocido')) {
    metaPartes.push(reg.creador.trim());
  }
  if (reg.anio && reg.anio !== '—' && String(reg.anio).trim() !== '') {
    metaPartes.push(String(reg.anio).trim());
  }
  const metaTexto = metaPartes.length ? `(${metaPartes.join(', ')})` : '';
  const meta = metaTexto;

  const stars = enProg
    ? ''
    : renderEstrellasVisuales(reg.calificacion);
  const com = enProg
    ? ''
    : (reg.comentario ? `"${reg.comentario}"` : '<span style="color:var(--border)">—</span>');
  const iconRwHtml = reg.esRewatch
    ? `<span class="history-rewatch-icon" title="${t('badge_rewatch')}" aria-label="${t('badge_rewatch')}">${getHeroIcon('rewatch', '', 14)}</span>`
    : '';
  const txtEnProg = enProg ? (obtenerTextoEnProgreso(c, s) || tLang('Aún viendo', 'Still watching')) : '';
  const inProgBadgeHtml = enProg
    ? `<span class="feed-status-inprog-text"><span class="feed-status-inprog-dot"></span><span>${txtEnProg}</span></span>`
    : '';
  const fFDisplay = enProg ? inProgBadgeHtml : fF;
  const fechaParaMes = (!r) ? fI : ((fF && fF !== 'Sin fecha' && !esEnProgresoTexto(fF)) ? fF : fI);
  const calNormReg = esRating ? normalizarCalificacionOrden(reg.calificacion) : 0;
  const mesData = enProg
    ? { clave: 'EN_PROGRESO', mesNombre: (obtenerTextoEnProgreso(c, s) || (userPrefs.lang === 'en' ? 'In progress' : 'En curso')), anio: '' }
    : (esRating
      ? (calNormReg > 0
        ? { clave: `RATING_${calNormReg.toFixed(1)}`, ratingVal: calNormReg, mesNombre: String(calNormReg % 1 === 0 ? calNormReg.toFixed(0) : calNormReg.toFixed(1)), anio: '' }
        : { clave: 'SIN_CALIF', ratingVal: 0, mesNombre: t('stat_sin_calif'), anio: '' })
      : extraerMesClave(fechaParaMes));
  if (mesData.clave !== mesClaveActual) {
    mesClaveActual = mesData.clave; mesParidad = (mesParidad + 1) % 2; const count = conteosMes[mesData.clave] || 1;
    const isRatingSep = esRating && !enProg;
    const emojiSeparador = enProg ? `<span class="emoji-dyn">${getHeroIcon('clock', '', 13)} </span>` : '';
    let labelHtml = '';
    if (enProg) {
      labelHtml = `${emojiSeparador}${mesData.mesNombre}`;
    } else if (esRating) {
      if (mesData.clave === 'SIN_CALIF') {
        labelHtml = `${mesData.mesNombre}`;
      } else {
        labelHtml = `<span class="m-sep-rating-wrap"><span class="m-sep-rating-stars">${renderEstrellasVisuales(mesData.ratingVal)}</span><span class="m-sep-rating-num">${mesData.mesNombre}</span></span>`;
      }
    } else {
      labelHtml = (mesData.clave === 'SIN_FECHA' ? t('stat_sin_fecha') : (estado.anioActivo === 'todos' && mesData.anio ? `${mesData.mesNombre} ${mesData.anio}` : mesData.mesNombre));
    }
    const textoConteo = ((mesData.clave === 'SIN_FECHA' || mesData.clave === 'SIN_CALIF') && !count) ? '' : `(${count})`;
    const extraCls = `${enProg ? ' is-inprog' : ''}${isRatingSep ? ' is-rating-sep' : ''}`;
    const sepTr = document.createElement('tr'); sepTr.className = `month-separator-tr${extraCls}`;
    sepTr.innerHTML = `<td colspan="${cols}" class="month-separator-td"><div class="month-separator-td-inner"><span class="m-sep-label">${labelHtml}</span><span class="m-sep-count">${textoConteo}</span></div></td>`; tbFrag.appendChild(sepTr);
    const sepCard = document.createElement('div'); sepCard.className = `month-separator-card${extraCls}`;
    sepCard.innerHTML = `<span class="m-sep-label">${labelHtml}</span><span class="m-sep-count">${textoConteo}</span>`; mBoxFrag.appendChild(sepCard);
  }
  const infoI = desglosarFechaParaCuadro(fI);
  const infoF = desglosarFechaParaCuadro(fF);
  const mesAnioFin = infoF ? infoF.anio : (esRating ? anioRefActual : mesData.anio);
  const inicioMesDistinto = esRating
    ? true
    : (enProg
      ? (infoI && infoI.mesIdx >= 0)
      : (infoI && (infoF ? (infoI.clave !== infoF.clave) : (infoI.clave !== mesData.clave))));
  const refAnioI = esRating ? ((estado.anioActivo === 'todos') ? anioRefActual : mesAnioFin) : mesAnioFin;
  const refAnioF = esRating ? ((estado.anioActivo === 'todos') ? anioRefActual : (infoI ? infoI.anio : mesAnioFin)) : (infoI ? infoI.anio : mesAnioFin);
  const cuadroI = renderizarCuadroFecha(infoI, inicioMesDistinto, refAnioI);
  const cuadroF = renderizarCuadroFecha(infoF, esRating ? true : inicioMesDistinto, refAnioF);
  const cuadroPendienteTitle = String(obtenerTextoEnProgreso(c, s) || tLang('En proceso', 'In progress')).replace(/"/g, '&quot;');
  const cuadroPendienteHtml = `<div class="m-date-box m-date-box-pending" title="${cuadroPendienteTitle}"><span class="m-date-box-pending-icon">${getHeroIcon('clock', '', 16)}</span></div>`;
  const arrowUpSvg = `<span class="m-date-arrow-vert" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5m0 0-5 5m5-5 5 5"/></svg></span>`;
  const arrowDownSvg = `<span class="m-date-arrow-vert" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14m0 0 5-5m-5 5-5-5"/></svg></span>`;
  const endBoxHtml = enProg ? cuadroPendienteHtml : cuadroF;
  const fechasMobileHtml = r
    ? (esOrdenFechaDesc ? `${endBoxHtml}${arrowUpSvg}${cuadroI}` : `${cuadroI}${arrowDownSvg}${endBoxHtml}`)
    : cuadroI;
  const tituloFechaHover = r ? `${fI} ➔ ${fF}` : fI;

  const claseColorMes = mesParidad === 0 ? 'row-month-even' : 'row-month-odd';
  const tr = document.createElement('tr'); tr.className = claseColorMes; tr.id = `fila-${reg.id}`;
  const tVerFichaFull = tLang('Ver ficha técnica completa', 'View full details');
  const tVerFicha = tLang('Ver ficha técnica', 'View details');
  const tEditarFull = tLang('Editar registro completo', 'Edit full record');
  const tEliminarReg = tLang('Eliminar registro', 'Delete record');
  const tEliminarShort = tLang('Eliminar', 'Delete');
  const badgeLikesHtml = generarBadgeLikesResenaHtml(reg.id);
  const horasFmt = (reg.horas && reg.horas !== '—' && typeof formatearDuracionHm === 'function') ? (formatearDuracionHm(reg.horas) || reg.horas) : (reg.horas || '—');
  const esLectura = reg.categoria === 'Lecturas';
  const esLecturaEnProg = enProg && esLectura;
  const minsLecturaAcum = (esLectura && typeof obtenerTiempoAcumuladoObra === 'function') ? obtenerTiempoAcumuladoObra(reg.id) : 0;
  const lectTimeFmtAcum = (minsLecturaAcum > 0 && typeof formatearMinutosLecturaTotal === 'function')
    ? formatearMinutosLecturaTotal(minsLecturaAcum)
    : '';
  const lectTimeFinFmt = (!enProg && esLectura)
    ? (lectTimeFmtAcum || ((reg.horas && reg.horas !== '—' && reg.horas !== '0' && horasFmt !== '—') ? horasFmt : ''))
    : '';
  const lectTimeFmt = esLecturaEnProg
    ? (lectTimeFmtAcum || `${minsLecturaAcum}m`)
    : lectTimeFinFmt;
  const lectTimeDesktopHtml = (esLecturaEnProg || lectTimeFinFmt)
    ? `<div class="col-reading-time" onclick="event.stopPropagation(); abrirEditorTiempoLecturaObra('${reg.id}')" title="${tLang('Editar tiempo de lectura', 'Edit reading time')}">${getHeroIcon('clock', '', 12)} <span>${lectTimeFmt}</span></div>`
    : '';
  const lectTimeMobileHtml = esLecturaEnProg
    ? `<div class="m-card-reading-time" onclick="event.stopPropagation(); abrirEditorTiempoLecturaObra('${reg.id}')" title="${tLang('Editar tiempo de lectura', 'Edit reading time')}">${getHeroIcon('clock', '', 13)} <span>${lectTimeFmt}</span></div>`
    : '';
  tr.dataset.regId = String(reg.id);
  tr.innerHTML = ` ${r ? `<td><div class="editable-cell col-fecha" onclick="abrirEditorFecha('${reg.id}')" title="${fI}">${cuadroI}</div></td><td><div class="editable-cell col-fecha" onclick="abrirEditorFecha('${reg.id}')" title="${fF}">${enProg ? fFDisplay : cuadroF}</div></td>` : `<td><div class="editable-cell col-fecha" onclick="abrirEditorFecha('${reg.id}')" title="${fI}">${cuadroI}</div></td>`} ${isJ ? `<td><div class="editable-cell col-horas" onclick="abrirEditorHoras('${reg.id}')">${enProg ? '—' : horasFmt}</div></td>` : ''} <td><div class="col-titulo-wrapper clickable-title" title="${tVerFichaFull}" onclick="abrirFichaTecnica('${reg.id}')"><img class="col-thumb" loading="lazy" decoding="async" src="${optimizarUrlPoster(reg.poster, 'thumb')||'data:image/svg+xml,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'36\' height=\'50\' fill=\'%23334155\'><rect width=\'100%\' height=\'100%\'/></svg>'}"><div><div class="col-main-title">${reg.titulo}${iconRwHtml}</div>${titEnDesktopHtml}<div class="col-sub-meta">${meta}</div>${lectTimeDesktopHtml}</div></div></td> <td><div class="editable-cell" onclick="abrirEditorCalificacion('${reg.id}')">${stars || '<span style="color:var(--border)">—</span>'}</div></td> <td><div class="editable-cell col-comment" onclick="abrirEditorComentario('${reg.id}')">${com || '<span style="color:var(--border)">—</span>'}</div></td> <td style="text-align:center; white-space:nowrap;">${enProg ? `<button type="button" class="btn-delete" onclick="event.stopPropagation(); abrirModalTerminarObra('${reg.id}')" title="${userPrefs.lang === 'en' ? 'Mark as finished & review' : 'Completar y calificar obra'}" aria-label="${userPrefs.lang === 'en' ? 'Finish' : 'Terminar'}" style="margin-right:6px; color:#10b981;">${getHeroIcon('check-circle', '', 16)}</button>` : ''}<button type="button" class="btn-icon-edit" title="${tEditarFull}" style="margin-right:6px;" onclick="abrirEditorRegistroCompleto('${reg.id}')"><svg class="h-icon" style="width:14px;height:14px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10"/></svg></button><button type="button" class="btn-delete" title="${tEliminarReg}" onclick="confirmarEliminar('${reg.id}')"><svg class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18 18 6M6 6l12 12"/></svg></button>${badgeLikesHtml ? `<div style="margin-top:4px; display:flex; justify-content:center;">${badgeLikesHtml}</div>` : ''}</td>`;
  tbFrag.appendChild(tr);

  const m = document.createElement('div'); m.className = `mobile-history-card${badgeLikesHtml ? ' has-likes' : ''}`; m.id = `card-${reg.id}`;
  const tieneHoras = !enProg && (esLectura ? !!lectTimeFinFmt : ((isJ || reg.categoria === 'Juegos' || reg.horas) && reg.horas && reg.horas !== '—' && reg.horas !== '0' && String(reg.horas).trim() !== ''));
  const horasDisplayMobile = esLectura ? lectTimeFinFmt : horasFmt;
  const horasClickMobile = esLectura ? `abrirEditorTiempoLecturaObra('${reg.id}')` : `abrirEditorHoras('${reg.id}')`;
  const horasTitleMobile = esLectura ? tLang('Editar tiempo de lectura', 'Edit reading time') : tLang('Editar horas', 'Edit hours');
  const horasHtml = tieneHoras
    ? `<span class="m-card-horas editable-cell" onclick="event.stopPropagation(); ${horasClickMobile}" title="${horasTitleMobile}"><svg class="h-icon m-card-horas-clock" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>${horasDisplayMobile}</span>`
    : '';

  m.innerHTML = `
    ${badgeLikesHtml ? `<div class="m-card-actions-col">${badgeLikesHtml}</div>` : ''}
    <div class="m-card-bottom-right-actions">
      ${enProg ? `<button type="button" class="m-card-btn-action btn-m-finish" title="${userPrefs.lang === 'en' ? 'Mark as finished & review' : 'Completar y calificar obra'}" aria-label="${userPrefs.lang === 'en' ? 'Finish' : 'Terminar'}" onclick="event.stopPropagation(); abrirModalTerminarObra('${reg.id}')">${getHeroIcon('check-circle', '', 16)}</button>` : ''}
      <button type="button" class="m-card-btn-action btn-m-edit m-card-edit-bottom-right" title="${tEditarFull}" aria-label="${tEditarFull}" onclick="abrirEditorRegistroCompleto('${reg.id}')"><svg class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.832 19.82a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Zm0 0L19.5 7.125"/></svg></button>
    </div>
    <div class="m-card-top">
      <div class="m-card-dates m-card-dates-col editable-cell" onclick="abrirEditorFecha('${reg.id}')" title="${tituloFechaHover}">${fechasMobileHtml}</div>
      <img class="m-card-thumb" loading="lazy" decoding="async" style="cursor:pointer;" title="${tVerFicha}" onclick="abrirFichaTecnica('${reg.id}')" src="${optimizarUrlPoster(reg.poster, 'thumb')||'data:image/svg+xml,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'64\' height=\'94\' fill=\'%23334155\'><rect width=\'100%\' height=\'100%\'/></svg>'}">
      <div class="m-card-info">
        <div class="m-card-title" title="${tVerFicha}" onclick="abrirFichaTecnica('${reg.id}')">${reg.titulo}${iconRwHtml}</div>
        ${titEnMobileHtml}
        ${meta ? `<div class="m-card-meta">${meta}</div>` : ''}
        ${lectTimeMobileHtml}
        ${enProg ? `<div class="m-card-inprog-row">${inProgBadgeHtml}</div>` : `
        <div class="m-card-rating-time-row">
          <div class="m-card-rating editable-cell" onclick="abrirEditorCalificacion('${reg.id}')">${stars}</div>
          ${horasHtml}
        </div>
        <div class="m-card-comment-row">
          <div class="m-card-comment editable-cell" onclick="abrirEditorComentario('${reg.id}')">${com}</div>
        </div>`}
      </div>
    </div>
  `;
  mBoxFrag.appendChild(m); }); tb.appendChild(tbFrag); mBox.appendChild(mBoxFrag); aplicarEstilosGlobales();
if (estado.ultimoRegistroGuardadoId) {
  desplazarHaciaRegistroGuardado(estado.ultimoRegistroGuardadoId);
}
}
const cerrarModal = () => {
  document.getElementById('modal-edicion').style.display = 'none';
  document.getElementById('modal-contenido').innerHTML = '';
  const btnDel = document.getElementById('btn-modal-edicion-eliminar');
  if (btnDel) { btnDel.style.display = 'none'; btnDel.onclick = null; }
};
let califSeleccionadaTerminar = 5;
let regIdParaTerminar = null;
let fpTerminarFin = null;

function abrirModalTerminarObra(id) {
  try {
    const reg = (estado.registros || []).find(r => String(r.id) === String(id)) ||
                (estado.registros || []).find(r => String(r.titulo) === String(id));
    if (!reg) {
      console.warn('Registro no encontrado para terminar con id:', id);
      return;
    }
    if (!subTieneRango(reg.categoria, reg.subcategoria)) {
      console.warn('Esta subcategoría solo admite una única fecha y no puede quedar como pendiente.');
      return;
    }
    regIdParaTerminar = reg.id;
    const l = userPrefs.lang || 'es';

    const modalEl = document.getElementById('modal-terminar-obra');
    if (!modalEl) {
      console.error('Modal modal-terminar-obra no encontrado en el DOM');
      return;
    }

    const posterEl = document.getElementById('terminar-poster');
    if (posterEl) posterEl.src = reg.poster || 'data:image/svg+xml,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'42\' height=\'60\' fill=\'%23334155\'><rect width=\'100%\' height=\'100%\'/></svg>';

    const titEl = document.getElementById('terminar-titulo');
    if (titEl) titEl.textContent = reg.titulo || tLang('Sin título', 'Untitled');

    const crEl = document.getElementById('terminar-creador');
    if (crEl) crEl.textContent = (reg.creador || '') + (reg.anio ? ` (${reg.anio})` : '');

    const badgeEl = document.getElementById('terminar-subcat-badge');
    if (badgeEl) {
      const metaCol = (typeof obtenerMetaColorCategoria === 'function') ? obtenerMetaColorCategoria(reg.categoria, reg.subcategoria) : null;
      const catLbl = (typeof traducirNombreCat === 'function') ? traducirNombreCat(reg.categoria) : reg.categoria;
      const subLbl = I18N[l]?.subs?.[reg.subcategoria] || reg.subcategoria;
      badgeEl.textContent = `${catLbl} → ${subLbl}${reg.fechaInicio && reg.fechaInicio !== 'Sin fecha' ? tLang(' | Inicio: ', ' | Start: ') + reg.fechaInicio : ''}`;
      if (metaCol) badgeEl.style.color = metaCol.colorVar;
    }

    const hoyStr = (typeof obtenerFechaHoyStr === 'function') ? obtenerFechaHoyStr() : `${String(new Date().getDate()).padStart(2, '0')}/${String(new Date().getMonth() + 1).padStart(2, '0')}/${new Date().getFullYear()}`;
    const inputFin = document.getElementById('input-fecha-terminar-fin');
    const txtFin = document.getElementById('txt-fecha-terminar-fin');
    if (inputFin) inputFin.value = hoyStr;
    if (txtFin) {
      txtFin.removeAttribute('data-i18n');
      txtFin.textContent = hoyStr;
      txtFin.classList.remove('is-placeholder');
    }

    if (fpTerminarFin) {
      try { fpTerminarFin.destroy(); } catch(e) {}
      fpTerminarFin = null;
    }

    califSeleccionadaTerminar = (Number(reg.calificacion) > 0) ? Number(reg.calificacion) : 5;
    const valCalifInp = document.getElementById('terminar-val-calif');
    if (valCalifInp) valCalifInp.value = califSeleccionadaTerminar;
    renderEstrellasTerminar(califSeleccionadaTerminar);

    const comEl = document.getElementById('terminar-comentario');
    if (comEl) comEl.value = (reg.comentario && reg.comentario !== '—') ? reg.comentario : '';

    const esJuego = reg.categoria === 'Juegos';
    const grupoHorasJuego = document.getElementById('terminar-grupo-horas-juego');
    const inpHorasJuego = document.getElementById('terminar-horas-juego');
    if (grupoHorasJuego && inpHorasJuego) {
      if (esJuego) {
        grupoHorasJuego.style.display = 'block';
        const rawH = String(reg.horas || '').replace(/\s*(?:hrs?|horas?|hours?|h)\s*$/i, '').replace(',', '.').trim();
        const parsedH = parseFloat(rawH);
        inpHorasJuego.value = (rawH && !isNaN(parsedH) && parsedH > 0) ? String(parsedH) : '';
      } else {
        grupoHorasJuego.style.display = 'none';
        inpHorasJuego.value = '';
      }
    }

    const esSerie = (reg.categoria === 'Series' && (reg.subcategoria === 'Temporadas' || String(reg.subcategoria || '').includes('Temporada')));
    const grupoSerieUnica = document.getElementById('terminar-grupo-serie-unica');
    const chkSerieUnica = document.getElementById('chk-terminar-serie-unica');
    if (grupoSerieUnica && chkSerieUnica) {
      if (esSerie) {
        grupoSerieUnica.style.display = 'block';
        const tBase = reg.tituloBase || reg.titulo.replace(/\s*\[s\d+\]$/i, '').trim();
        const tNorm = tBase.toLowerCase();
        const otrasTemps = (estado.registros || []).filter(r => 
          r.categoria === 'Series' && 
          (r.subcategoria === 'Temporadas' || String(r.subcategoria || '').includes('Temporada')) &&
          String(r.id) !== String(reg.id) &&
          (String(r.titulo || '').toLowerCase().startsWith(tNorm + ' [') || String(r.titulo || '').toLowerCase() === tNorm)
        );
        chkSerieUnica.checked = (otrasTemps.length === 0);
      } else {
        grupoSerieUnica.style.display = 'none';
        chkSerieUnica.checked = false;
      }
    }

    const lectBox = document.getElementById('terminar-lectura-tiempo-box');
    const lectVal = document.getElementById('terminar-lectura-tiempo-val');
    const lectLbl = document.getElementById('lbl-terminar-tiempo-lectura');
    if (lectLbl) lectLbl.textContent = l === 'en' ? 'Reading Time' : 'Tiempo de Lectura';
    if (lectBox && lectVal) {
      const minsAcum = (reg.categoria === 'Lecturas' && typeof obtenerTiempoAcumuladoObra === 'function') ? obtenerTiempoAcumuladoObra(reg.id) : 0;
      if (minsAcum > 0 && typeof formatearMinutosLecturaTotal === 'function') {
        lectVal.textContent = formatearMinutosLecturaTotal(minsAcum);
        lectBox.style.display = 'flex';
      } else {
        lectVal.textContent = '';
        lectBox.style.display = 'none';
      }
    }

    const btnConfirm = document.getElementById('btn-guardar-terminar-obra');
    if (btnConfirm) {
      btnConfirm.textContent = l === 'en' ? 'Save & Finish' : 'Guardar y finalizar';
      btnConfirm.disabled = false;
    }

    modalEl.style.display = 'flex';
  } catch (err) {
    console.error('Error al abrir modal terminar obra:', err);
  }
}

function cerrarModalTerminarObra() {
  const modalEl = document.getElementById('modal-terminar-obra');
  if (modalEl) modalEl.style.display = 'none';
  regIdParaTerminar = null;
}

function establecerFechaHoyTerminarModal() {
  const hoyStr = (typeof obtenerFechaHoyStr === 'function') ? obtenerFechaHoyStr() : `${String(new Date().getDate()).padStart(2, '0')}/${String(new Date().getMonth() + 1).padStart(2, '0')}/${new Date().getFullYear()}`;
  const inp = document.getElementById('input-fecha-terminar-fin');
  const txt = document.getElementById('txt-fecha-terminar-fin');
  if (inp) inp.value = hoyStr;
  if (txt) {
    txt.removeAttribute('data-i18n');
    txt.textContent = hoyStr;
    txt.classList.remove('is-placeholder');
  }
}

function renderEstrellasTerminar(val) {
  const num = typeof val === 'number' ? val : (parseFloat(String(val || '').replace(',', '.')) || 0);
  const rounded = Math.round(num * 2) / 2;
  const box = document.getElementById('terminar-stars-wrapper');
  if (!box) return;
  box.innerHTML = '';
  for (let i = 1; i <= 5; i++) {
    const isFull = rounded >= i;
    const isHalf = !isFull && (rounded >= i - 0.5);
    const s = document.createElement('span');
    s.className = `star-box ${isFull ? 'full' : (isHalf ? 'half' : '')}`;
    s.innerHTML = isHalf ? getHeroIcon('star-half', '', 16) : getHeroIcon('star', '', 16);
    s.style.cursor = 'pointer';
    s.onmousemove = e => {
      const p = (e.clientX - s.getBoundingClientRect().left < s.getBoundingClientRect().width / 2) ? i - 0.5 : i;
      const rP = Math.round(p * 2) / 2;
      document.querySelectorAll('#terminar-stars-wrapper .star-box').forEach((st, idx) => {
        const isF = rP >= idx + 1;
        const isH = !isF && (rP >= idx + 0.5);
        st.className = `star-box ${isF ? 'full' : (isH ? 'half' : '')}`;
        st.innerHTML = isH ? getHeroIcon('star-half', '', 16) : getHeroIcon('star', '', 16);
      });
      const lbl = document.getElementById('terminar-rating-label');
      if (lbl) lbl.textContent = `${p.toFixed(1)} / 5`;
    };
    s.onclick = e => {
      const p = (e.clientX - s.getBoundingClientRect().left < s.getBoundingClientRect().width / 2) ? i - 0.5 : i;
      califSeleccionadaTerminar = p;
      const vEl = document.getElementById('terminar-val-calif');
      if (vEl) vEl.value = p;
      renderEstrellasTerminar(p);
    };
    box.appendChild(s);
  }
  box.onmouseleave = () => {
    renderEstrellasTerminar(califSeleccionadaTerminar);
  };
  const lbl = document.getElementById('terminar-rating-label');
  if (lbl) lbl.textContent = `${num.toFixed(1)} / 5`;
}

function confirmarTerminarObra() {
  if (!regIdParaTerminar) return;
  const reg = (estado.registros || []).find(r => String(r.id) === String(regIdParaTerminar));
  if (!reg) return;

  const btn = document.getElementById('btn-guardar-terminar-obra');
  const txtOrig = btn ? btn.textContent : '';
  if (btn) {
    btn.innerHTML = 'Guardando... <svg style="width:14px;height:14px;" class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>';
    btn.disabled = true;
  }

  const l = userPrefs.lang || 'es';
  const fFinVal = sanitizarFechaFrontend(document.getElementById('input-fecha-terminar-fin')?.value?.trim()) || obtenerFechaHoyStr();
  const califVal = Number(califSeleccionadaTerminar) || 0;
  const comVal = asegurarPuntoFinal(document.getElementById('terminar-comentario')?.value?.trim() || '');
  const esSerieUnicaTerminar = (reg.categoria === 'Series' && (reg.subcategoria === 'Temporadas' || String(reg.subcategoria || '').includes('Temporada')) && !!document.getElementById('chk-terminar-serie-unica')?.checked);
  const minsAcumLectura = (reg.categoria === 'Lecturas' && typeof obtenerTiempoAcumuladoObra === 'function') ? obtenerTiempoAcumuladoObra(reg.id) : 0;
  const fmtTiempoLecturaGuardar = (minsAcumLectura > 0 && typeof formatearMinutosLecturaTotal === 'function') ? formatearMinutosLecturaTotal(minsAcumLectura) : '';
  const esJuegoTerminar = reg.categoria === 'Juegos';
  let horasJuegoGuardar = '';
  if (esJuegoTerminar) {
    const rawHorasInp = String(document.getElementById('terminar-horas-juego')?.value || '').replace(',', '.').trim();
    const numHorasInp = parseFloat(rawHorasInp);
    if (rawHorasInp && !isNaN(numHorasInp) && numHorasInp > 0) {
      horasJuegoGuardar = `${numHorasInp} hrs`;
    }
  }
  const payloadTerminar = {
    fechaFin: fFinVal,
    calificacion: califVal,
    comentario: comVal,
    fallbackTitulo: reg.titulo,
    fallbackCategoria: reg.categoria,
    fallbackSubcategoria: reg.subcategoria
  };
  if (fmtTiempoLecturaGuardar) {
    payloadTerminar.horas = fmtTiempoLecturaGuardar;
  } else if (horasJuegoGuardar) {
    payloadTerminar.horas = horasJuegoGuardar;
  }

  google.script.run.withSuccessHandler(res => {
    if (btn) {
      btn.textContent = txtOrig;
      btn.disabled = false;
    }
    cerrarModalTerminarObra();

    if (res && res.exito) {
      reg.fechaFin = fFinVal;
      reg.calificacion = califVal;
      reg.comentario = comVal;
      if (fmtTiempoLecturaGuardar) {
        reg.horas = fmtTiempoLecturaGuardar;
      } else if (horasJuegoGuardar) {
        reg.horas = horasJuegoGuardar;
      }

      const extraLectTxt = fmtTiempoLecturaGuardar
        ? (l === 'en' ? ` Total reading time: ${fmtTiempoLecturaGuardar}` : ` Tiempo total de lectura: ${fmtTiempoLecturaGuardar}`)
        : '';

      mostrarToastPersonalizado((l === 'en' ? '<svg style="width:16px;height:16px;" class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z"/></svg> Congratulations! Entry completed.' : ' ¡Felicidades! Obra marcada como terminada.') + extraLectTxt);

      // Si es serie de temporada única, guardar o actualizar automáticamente en Series Completas
      if (esSerieUnicaTerminar) {
        const tBase = reg.tituloBase || reg.titulo.replace(/\s*\[s\d+\]$/i, '').trim();
        const tNorm = tBase.toLowerCase();
        const serieCompReg = (estado.registros || []).find(r => 
          r.categoria === 'Series' && 
          (r.subcategoria === 'Series Completas' || String(r.subcategoria || '').includes('Completa')) &&
          String(r.titulo || '').trim().toLowerCase() === tNorm
        );
        if (serieCompReg) {
          serieCompReg.fechaInicio = reg.fechaInicio;
          serieCompReg.fechaFin = fFinVal;
          serieCompReg.calificacion = califVal;
          serieCompReg.comentario = comVal;
          google.script.run.actualizarRegistro(serieCompReg.id, {
            fechaInicio: reg.fechaInicio,
            fechaFin: fFinVal,
            calificacion: califVal,
            comentario: comVal
          }, estado.userEmail);
        } else {
          const payloadSerieComp = {
            categoria: 'Series',
            subcategoria: 'Series Completas',
            titulo: tBase,
            subtitulo: reg.subtitulo || '',
            creador: reg.creador || '',
            anio: reg.anio || '',
            fechaInicio: reg.fechaInicio || fFinVal,
            fechaFin: fFinVal,
            calificacion: califVal,
            comentario: comVal,
            poster: reg.poster || '',
            horas: reg.horas || '',
            esRewatch: !!reg.esRewatch
          };
          google.script.run.guardarRegistro(payloadSerieComp, estado.userEmail);
        }
      }

      if (typeof renderizarObrasEnProgresoInicio === 'function') {
        renderizarObrasEnProgresoInicio();
      }
      if (estado.categoria === 'inicio' && typeof renderizarResumenInicio === 'function') {
        renderizarResumenInicio();
      }

      estado.ultimoRegistroGuardadoId = reg.id;
      filtrarYMostrarHistorial();
      desplazarHaciaRegistroGuardado(reg.id);

      // Recalcular promedios o serie completa si corresponde
      if (reg.categoria === 'Musica' && (reg.subcategoria === 'Discos' || reg.subcategoria === 'Disco') && reg.creador) {
        recalcularYActualizarPromedioArtista(reg.creador).then(() => {
          cargarRegistros();
        });
      } else if (reg.categoria === 'Series' && (reg.subcategoria === 'Temporadas' || reg.subcategoria?.includes('Temporada'))) {
        const tBase = reg.tituloBase || reg.titulo.replace(/\s*\[S\d+\]$/i, '').trim();
        recalcularYActualizarPromedioSerieCompleta(tBase).then(() => {
          cargarRegistros();
        });
      } else {
        cargarRegistros();
      }
    } else {
      alert((userPrefs.lang === 'en' ? 'Error updating record: ' : 'Error al actualizar registro: ') + (res?.error || (userPrefs.lang === 'en' ? 'Unknown' : 'Desconocido')));
    }
  }).withFailureHandler(err => {
    if (btn) {
      btn.textContent = txtOrig;
      btn.disabled = false;
    }
    alert((userPrefs.lang === 'en' ? 'Error saving: ' : 'Error al guardar: ') + (err?.message || err));
  }).actualizarRegistro(reg.id, payloadTerminar, estado.userEmail);
}

function terminarHoyEnEditorCompleto() {
  const hoyStr = (typeof obtenerFechaHoyStr === 'function') ? obtenerFechaHoyStr() : `${String(new Date().getDate()).padStart(2, '0')}/${String(new Date().getMonth() + 1).padStart(2, '0')}/${new Date().getFullYear()}`;
  const inp = document.getElementById('edit-compl-fecha-fin');
  if (inp) {
    inp.value = hoyStr;
  }
  if (fpComplFin) {
    try {
      fpComplFin.setDate(hoyStr, true);
    } catch(e) {}
  }
}

function terminarHoyEnEditorFecha() {
  const hoyStr = (typeof obtenerFechaHoyStr === 'function') ? obtenerFechaHoyStr() : `${String(new Date().getDate()).padStart(2, '0')}/${String(new Date().getMonth() + 1).padStart(2, '0')}/${new Date().getFullYear()}`;
  const inp = document.getElementById('edit-fecha-fin');
  if (inp) {
    inp.value = hoyStr;
  }
  if (fpFinSimple) {
    try {
      fpFinSimple.setDate(hoyStr, true);
    } catch(e) {}
  }
}

window.abrirModalTerminarObra = abrirModalTerminarObra;
window.cerrarModalTerminarObra = cerrarModalTerminarObra;
window.establecerFechaHoyTerminarModal = establecerFechaHoyTerminarModal;
window.renderEstrellasTerminar = renderEstrellasTerminar;
window.confirmarTerminarObra = confirmarTerminarObra;
window.terminarHoyEnEditorCompleto = terminarHoyEnEditorCompleto;
window.terminarHoyEnEditorFecha = terminarHoyEnEditorFecha;
let fpComplFin = null;
let fpFinSimple = null;
function mostrarFechaFinEnEditorCompl() {
  const wrap = document.getElementById('wrap-edit-compl-fecha-fin');
  const btn = document.getElementById('btn-toggle-fin-compl');
  if (wrap) wrap.style.display = 'block';
  if (btn) btn.style.display = 'none';
  const l = userPrefs.lang || 'es';
  if (typeof flatpickr !== 'undefined' && !fpComplFin) {
    try {
      fpComplFin = flatpickr('#edit-compl-fecha-fin', { locale: (l === 'en' ? 'default' : 'es'), dateFormat: 'd/m/Y', allowInput: false, disableMobile: true });
    } catch (_) {}
  }
}
function mostrarFechaFinSimple() {
  const wrap = document.getElementById('wrap-edit-fecha-fin');
  const btn = document.getElementById('btn-toggle-fin-simple');
  if (wrap) wrap.style.display = 'block';
  if (btn) btn.style.display = 'none';
  const l = userPrefs.lang || 'es';
  if (typeof flatpickr !== 'undefined' && !fpFinSimple) {
    try {
      fpFinSimple = flatpickr('#edit-fecha-fin', { locale: (l === 'en' ? 'default' : 'es'), dateFormat: 'd/m/Y', allowInput: false, disableMobile: true });
    } catch (_) {}
  }
}
window.mostrarFechaFinEnEditorCompl = mostrarFechaFinEnEditorCompl;
window.mostrarFechaFinSimple = mostrarFechaFinSimple;
function abrirEditorRegistroCompleto(id) {
  const reg = estado.registros.find(r => r.id === id);
  if (!reg) return;
  const l = userPrefs.lang || 'es';
  const c = reg.categoria, s = reg.subcategoria;
  const admiteRango = subTieneRango(c, s);
  const enProg = admiteRango && esEnProgresoTexto(reg.fechaFin);
  const isJ = c === 'Juegos';
  const isVideo = (c === 'Peliculas' || c === 'Documentales' || c === 'Series');
  const txtSinFechaPlaceholder = l === 'en' ? 'Select date...' : 'Seleccionar fecha...';
  const lblEnProgresoTxt = (typeof obtenerTextoEnProgreso === 'function' ? obtenerTextoEnProgreso(c, s) : '') || (l === 'en' ? 'In progress' : 'En curso');

  document.getElementById('modal-titulo').textContent = l === 'en' ? 'Edit Entry' : 'Editar Registro';
  const btnDelModal = document.getElementById('btn-modal-edicion-eliminar');
  if (btnDelModal) {
    btnDelModal.style.display = 'inline-flex';
    btnDelModal.title = l === 'en' ? 'Delete entry' : 'Eliminar registro';
    btnDelModal.onclick = () => { cerrarModal(); confirmarEliminar(reg.id); };
  }

  const crValEdit = (typeof esCreadorValido === 'function' ? esCreadorValido(reg.creador, c, s) : reg.creador) ? String(reg.creador).trim() : '';
  const crMetaEdit = [crValEdit, reg.anio ? reg.anio : ''].filter(Boolean).join(', ');
  const posterUrl = reg.poster || 'data:image/svg+xml,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'92\' height=\'136\' fill=\'%23334155\'><rect width=\'100%\' height=\'100%\'/></svg>';

  const fIniVal = (reg.fechaInicio && reg.fechaInicio !== 'Sin fecha') ? reg.fechaInicio : '';
  const fIniSin = !fIniVal;
  const fFinVal = (reg.fechaFin && reg.fechaFin !== 'Sin fecha' && !enProg) ? reg.fechaFin : '';
  const fFinSin = !fFinVal && !enProg;

  const rewatchHtml = subAdmiteRewatch(c, s) ? `
        <div class="form-group" style="margin:8px 0 0;">
          <input type="checkbox" id="edit-compl-rewatch" style="display:none;" ${reg.esRewatch ? 'checked' : ''}>
          <button type="button" id="btn-edit-rewatch-toggle" class="btn-rewatch-toggle ${reg.esRewatch ? 'active' : ''}" onclick="const c=document.getElementById('edit-compl-rewatch'); c.checked=!c.checked; this.classList.toggle('active', c.checked);">
            <svg class="h-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px;flex-shrink:0;"><path d="M18.6 7.4A8.2 8.2 0 1 1 13.2 3.9"/><path d="M10.8 2.1l2.8 1.8-2.1 2.6"/><path d="M10.2 8.9c0-.48.53-.77.94-.52l4.8 3.1c.38.24.38.8 0 1.04l-4.8 3.1c-.41.25-.94-.04-.94-.52V8.9Z" fill="currentColor" stroke="none"/></svg>
            <span>${l === 'en' ? 'Rewatch' : 'Rewatch'}</span>
          </button>
        </div>` : '';

  let html = `
    <div class="media-info" style="margin-bottom:14px;">
      <img class="media-poster" src="${posterUrl}" alt="${reg.titulo}" style="width:74px; height:108px;">
      <div class="media-meta">
        <h3 style="margin:0 0 4px 0;">${reg.titulo}</h3>
        ${reg.subtitulo && reg.subtitulo !== reg.titulo ? `<div class="sub-title">${reg.subtitulo}</div>` : ''}
        ${crMetaEdit ? `<div class="author-year">(${crMetaEdit})</div>` : ''}
        <div style="font-size:0.74rem; color:var(--accent); font-weight:700; margin-top:4px;">${c} → ${s}</div>
        ${rewatchHtml}
      </div>
    </div>
  `;

  html += `
    <div style="margin-bottom:14px;">
      <div class="fecha-pair-2col ${admiteRango ? 'is-range' : ''}">
        <div class="fecha-pair-col">
          <label class="fecha-section-title">${admiteRango ? (l === 'en' ? 'Start date' : 'Fecha de inicio') : (l === 'en' ? 'Date' : 'Fecha')}</label>
          <div class="fecha-col-btn">
            <button type="button" class="btn-fecha-custom fecha-pair-btn ${fIniSin ? 'disabled' : ''}" id="btn-trigger-fecha-edit-inicio" onclick="abrirCalendarioMediary('edit-inicio')">
              <svg class="h-icon icon-calendar-btn" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 9v7.5"/></svg>
              <span class="btn-fecha-txt ${fIniVal ? '' : 'is-placeholder'}" id="txt-fecha-edit-inicio">${fIniVal || txtSinFechaPlaceholder}</span>
            </button>
            <input type="hidden" id="input-fecha-edit-inicio" value="${fIniVal}">
          </div>
          <label for="chk-no-fecha-edit-inicio" class="fecha-pair-noreg">
            <input type="checkbox" id="chk-no-fecha-edit-inicio" ${fIniSin ? 'checked' : ''} onchange="const b=document.getElementById('btn-trigger-fecha-edit-inicio'); if(b) b.classList.toggle('disabled', this.checked); if(this.checked){ document.getElementById('input-fecha-edit-inicio').value=''; const t=document.getElementById('txt-fecha-edit-inicio'); if(t){t.textContent='${txtSinFechaPlaceholder}'; t.classList.add('is-placeholder');} }">
            <span>${l === 'en' ? 'Skip' : 'No registrar'}</span>
          </label>
        </div>
        ${admiteRango ? `
        <div class="fecha-range-arrow" aria-hidden="true">→</div>
        <div class="fecha-pair-col">
          <label class="fecha-section-title">${l === 'en' ? 'End date' : 'Fecha de término'}</label>
          <div class="fecha-col-btn">
            <button type="button" class="btn-fecha-custom fecha-pair-btn ${fFinSin || enProg ? 'disabled' : ''}" id="btn-trigger-fecha-edit-fin" onclick="abrirCalendarioMediary('edit-fin')">
              <svg class="h-icon icon-calendar-btn" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 9v7.5"/></svg>
              <span class="btn-fecha-txt ${fFinVal ? '' : 'is-placeholder'}" id="txt-fecha-edit-fin">${fFinVal || (enProg ? lblEnProgresoTxt : txtSinFechaPlaceholder)}</span>
            </button>
            <input type="hidden" id="input-fecha-edit-fin" value="${fFinVal}">
          </div>
          <label for="chk-no-fecha-edit-fin" class="fecha-pair-noreg">
            <input type="checkbox" id="chk-no-fecha-edit-fin" ${fFinSin ? 'checked' : ''} onchange="const b=document.getElementById('btn-trigger-fecha-edit-fin'); if(b) b.classList.toggle('disabled', this.checked); if(this.checked){ const p=document.getElementById('chk-en-progreso-edit'); if(p) p.checked=false; const bp=document.getElementById('btn-quick-en-progreso-edit'); if(bp) bp.classList.remove('active'); document.getElementById('input-fecha-edit-fin').value=''; const t=document.getElementById('txt-fecha-edit-fin'); if(t){t.textContent='${txtSinFechaPlaceholder}'; t.classList.add('is-placeholder');} }">
            <span>${l === 'en' ? 'Skip' : 'No registrar'}</span>
          </label>
        </div>` : ''}
      </div>
      ${admiteRango ? `
      <div style="margin-top:8px;">
        <input type="checkbox" id="chk-en-progreso-edit" style="display:none;" ${enProg ? 'checked' : ''}>
        <button type="button" id="btn-quick-en-progreso-edit" class="btn-aun-viendo-simple ${enProg ? 'active' : ''}" onclick="const c=document.getElementById('chk-en-progreso-edit'); c.checked=!c.checked; this.classList.toggle('active', c.checked); const cf=document.getElementById('chk-no-fecha-edit-fin'); if(cf && c.checked) cf.checked=false; const bf=document.getElementById('btn-trigger-fecha-edit-fin'); if(bf) bf.classList.toggle('disabled', c.checked); if(c.checked){ document.getElementById('input-fecha-edit-fin').value=''; const t=document.getElementById('txt-fecha-edit-fin'); if(t){t.textContent='${lblEnProgresoTxt}'; t.classList.add('is-placeholder');} }">
          <span class="btn-aun-viendo-pulse"></span>
          <span>${lblEnProgresoTxt}</span>
        </button>
      </div>` : ''}
    </div>
  `;

  if (isJ || isVideo) {
    const lblHoras = isJ ? (l === 'en' ? 'Hours Played' : 'Horas Jugadas') : (l === 'en' ? 'Hours Watched' : 'Horas Vistas');
    const curH = parseFloat(String(reg.horas || '').replace('hrs', '').trim()) || '';
    html += `
      <div class="form-group" style="margin:10px 0 14px;">
        <div style="display:inline-flex; align-items:center; gap:8px;">
          <label for="edit-compl-horas" style="margin:0; font-size:0.86rem; font-weight:600; white-space:nowrap;">${lblHoras}</label>
          <input type="number" step="0.1" id="edit-compl-horas" class="form-input" placeholder="0" min="0" style="width:78px; height:36px; min-height:36px; text-align:center; padding:4px 6px; font-weight:700;" value="${curH}">
        </div>
      </div>
    `;
  }

  const initCalif = Number(reg.calificacion) || 0;
  html += `
    <div class="form-group" style="margin:14px 0;">
      <label>${l === 'en' ? 'Rating:' : 'Calificación:'}</label>
      <div class="rating-row-align">
        <div class="stars-wrapper" id="edit-stars-completo"></div>
        <span id="edit-rating-label" style="font-size:0.86rem; font-weight:700; color:var(--muted); margin-left:6px;">${initCalif > 0 ? initCalif.toFixed(1) + ' / 5' : '0.0 / 5'}</span>
      </div>
      <input type="hidden" id="edit-val-calif" value="${initCalif}">
    </div>
    <div class="form-group" style="margin-bottom:6px;">
      <label>${l === 'en' ? 'Comment / Review:' : 'Comentario / Reseña:'}</label>
      <textarea id="edit-compl-comentario" class="comment-box" placeholder="${l === 'en' ? 'Write what you thought...' : 'Escribe lo que te pareció...'}">${reg.comentario || ''}</textarea>
    </div>
  `;

  document.getElementById('modal-contenido').innerHTML = html;

  const renderEditStars = val => {
    const num = typeof val === 'number' ? val : (parseFloat(String(val || '').replace(',', '.')) || 0);
    const rounded = Math.round(num * 2) / 2;
    let sHtml = '';
    for (let i = 1; i <= 5; i++) {
      const isFull = rounded >= i;
      const isHalf = !isFull && (rounded >= i - 0.5);
      const cls = isFull ? 'full' : (isHalf ? 'half' : '');
      const icon = isHalf ? getHeroIcon('star-half', '', 16) : getHeroIcon('star', '', 16);
      sHtml += '<span class="star-box ' + cls + '" style="cursor:pointer;" onclick="const p = (event.clientX - this.getBoundingClientRect().left < this.getBoundingClientRect().width / 2) ? ' + (i - 0.5) + ' : ' + i + '; document.getElementById(\'edit-val-calif\').value = p; const rl=document.getElementById(\'edit-rating-label\'); if(rl) rl.textContent=p.toFixed(1)+\' / 5\'; renderEditStars(p);">' + icon + '</span>';
    }
    const starsBox = document.getElementById('edit-stars-completo');
    if (starsBox) starsBox.innerHTML = sHtml;
  };
  window.renderEditStars = renderEditStars;
  renderEditStars(initCalif);

  document.getElementById('btn-modal-confirmar').onclick = () => {
    const sinF = document.getElementById('chk-no-fecha-edit-inicio')?.checked;
    const rawIni = document.getElementById('input-fecha-edit-inicio')?.value || '';
    const fI = (sinF || !rawIni.trim()) ? 'Sin fecha' : sanitizarFechaFrontend(rawIni.trim());
    let fF = fI;
    if (admiteRango) {
      const enProgNow = document.getElementById('chk-en-progreso-edit')?.checked;
      const sinFFin = document.getElementById('chk-no-fecha-edit-fin')?.checked;
      const rawFin = document.getElementById('input-fecha-edit-fin')?.value || '';
      if (enProgNow) {
        fF = lblEnProgresoTxt;
      } else if (sinFFin || !rawFin.trim()) {
        fF = sinF ? 'Sin fecha' : 'Sin fecha';
      } else {
        fF = sanitizarFechaFrontend(rawFin.trim());
      }
    }
    const calif = Number(document.getElementById('edit-val-calif').value) || 0;
    const com = document.getElementById('edit-compl-comentario').value.trim();
    let horas = reg.horas || '';
    if (isJ || isVideo) {
      const hVal = document.getElementById('edit-compl-horas')?.value?.trim();
      if (hVal && !isNaN(Number(hVal))) horas = hVal + ' hrs';
      else if (hVal === '') horas = '';
    }
    const chkRw = document.getElementById('edit-compl-rewatch');
    const esRw = chkRw ? chkRw.checked : reg.esRewatch;
    cerrarModal();
    const btn = document.getElementById('btn-refresh');
    if (btn) btn.classList.add('spinning');
    google.script.run.withSuccessHandler(res => {
      if (btn) btn.classList.remove('spinning');
      if (res && res.exito) {
        mostrarToastPersonalizado(l === 'en' ? 'Entry updated successfully' : 'Registro actualizado correctamente');
        reg.fechaInicio = fI;
        reg.fechaFin = fF;
        reg.calificacion = calif;
        reg.comentario = com;
        reg.horas = horas;
        reg.esRewatch = esRw;
        estado.ultimoRegistroGuardadoId = reg.id;
        filtrarYMostrarHistorial();
        if (reg.categoria === 'Musica' && (reg.subcategoria === 'Discos' || reg.subcategoria === 'Disco') && reg.creador) {
          recalcularYActualizarPromedioArtista(reg.creador).then(() => {
            cargarRegistros();
            filtrarYMostrarHistorial();
          });
        } else if (reg.categoria === 'Series' && (reg.subcategoria === 'Temporadas' || reg.subcategoria.includes('Temporada'))) {
          const tBase = reg.tituloBase || reg.titulo.replace(/\s*\[S\d+\]$/i, '');
          recalcularYActualizarPromedioSerieCompleta(tBase).then(() => {
            cargarRegistros();
            filtrarYMostrarHistorial();
          });
        }
      } else {
        alert(res?.error || (userPrefs.lang === 'en' ? 'Error updating record' : 'Error al actualizar registro'));
      }
    }).actualizarRegistro(reg.id, { fechaInicio: fI, fechaFin: fF, calificacion: calif, comentario: com, horas: horas, esRewatch: esRw }, estado.userEmail);
  };
  document.getElementById('modal-edicion').style.display = 'flex';
}
let editPrecisionActual = 'dia';
function cambiarPrecisionEdicion(modo) {
  editPrecisionActual = modo;
  document.querySelectorAll('#edit-prec-tabs .date-prec-btn').forEach(btn => {
    btn.classList.toggle('active', btn.id === `btn-edit-prec-${modo}`);
  });
  ['dia', 'semana', 'mes', 'anio'].forEach(w => {
    const el = document.getElementById(`wrap-edit-prec-${w}`);
    if (el) el.style.display = (w === modo) ? 'block' : 'none';
  });
}
function poblarSemanasEdicion() {
  const selAnio = document.getElementById('edit-sel-semana-anio');
  const selMes = document.getElementById('edit-sel-semana-mes');
  const selNum = document.getElementById('edit-sel-semana-num');
  if (!selAnio || !selMes || !selNum) return;
  const anio = parseInt(selAnio.value, 10) || obtenerAnioActualSistema();
  const mes = parseInt(selMes.value, 10) || 0;
  const totalDias = new Date(anio, mes + 1, 0).getDate();
  const mm = String(mes + 1).padStart(2, '0');
  selNum.innerHTML = '';
  const semanas = [
    { num: 1, ini: 1, fin: 7 },
    { num: 2, ini: 8, fin: 14 },
    { num: 3, ini: 15, fin: 21 },
    { num: 4, ini: 22, fin: 28 }
  ];
  if (totalDias > 28) semanas.push({ num: 5, ini: 29, fin: totalDias });
  semanas.forEach(s => {
    const dIni = String(s.ini).padStart(2, '0');
    const dFin = String(s.fin).padStart(2, '0');
    const label = `${tLang('Semana', 'Week')} ${s.num}: ${dIni}/${mm} ➔ ${dFin}/${mm}`;
    const value = `${dIni}/${mm}/${anio} ➔ ${dFin}/${mm}/${anio}`;
    const opt = document.createElement('option');
    opt.value = value;
    opt.textContent = label;
    selNum.appendChild(opt);
  });
}
window.cambiarPrecisionEdicion = cambiarPrecisionEdicion;
window.poblarSemanasEdicion = poblarSemanasEdicion;

function abrirEditorFecha(id) {
  const reg = estado.registros.find(r => r.id === id);
  if (!reg) return;
  const l = userPrefs.lang || 'es';
  const admiteRango = subTieneRango(reg.categoria, reg.subcategoria);
  const enProg = admiteRango && esEnProgresoTexto(reg.fechaFin);
  const fIniRaw = String(reg.fechaInicio || '').trim();
  const fFinRaw = String(reg.fechaFin || '').trim();
  const fIniSin = !fIniRaw || fIniRaw === 'Sin fecha';
  const fFinSin = !fFinRaw || fFinRaw === 'Sin fecha';
  const lblSinFecha = tLang('Sin fecha', 'No date');
  const lblEnProg = (typeof obtenerTextoEnProgreso === 'function' ? obtenerTextoEnProgreso(reg.categoria, reg.subcategoria) : '') || tLang('En curso', 'In progress');
  const calSvg = `<svg class="h-icon icon-calendar-btn" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 9v7.5"/></svg>`;

  const modalTitleEl = document.getElementById('modal-titulo');
  if (modalTitleEl) modalTitleEl.textContent = l === 'en' ? 'Edit Date' : 'Editar Fecha';

  let html = `<div class="edit-date-flat-wrap">
    <div class="fecha-pair-2col ${admiteRango ? 'is-range' : ''}">
      <div class="fecha-pair-col">
        <span class="fecha-section-title">${admiteRango ? t('lbl_fecha_ini') : t('lbl_fecha_vis')}</span>
        <button type="button" class="btn-fecha-custom fecha-pair-btn ${fIniSin ? 'disabled' : ''}" id="btn-trigger-fecha-edit-inicio" onclick="abrirCalendarioMediary('edit-inicio')">
          ${calSvg}
          <span class="btn-fecha-txt ${fIniSin ? 'is-placeholder' : ''}" id="txt-fecha-edit-inicio">${fIniSin ? lblSinFecha : fIniRaw}</span>
        </button>
        <input type="hidden" id="input-fecha-edit-inicio" value="${fIniSin ? '' : fIniRaw}">
        <label class="fecha-pair-noreg">
          <input type="checkbox" id="chk-no-fecha-edit-inicio" ${fIniSin ? 'checked' : ''} onchange="const b=document.getElementById('btn-trigger-fecha-edit-inicio'); if(b) b.classList.toggle('disabled', this.checked); if(this.checked){ document.getElementById('input-fecha-edit-inicio').value=''; const tx=document.getElementById('txt-fecha-edit-inicio'); if(tx){ tx.textContent='${lblSinFecha}'; tx.classList.add('is-placeholder'); } }">
          <span>${lblSinFecha}</span>
        </label>
      </div>`;

  if (admiteRango) {
    const finDisplay = enProg ? lblEnProg : (fFinSin ? lblSinFecha : fFinRaw);
    const finVal = (fFinSin || enProg) ? '' : fFinRaw;
    html += `
      <div class="fecha-range-arrow" aria-hidden="true">→</div>
      <div class="fecha-pair-col">
        <span class="fecha-section-title">${t('lbl_fecha_fin')}</span>
        <button type="button" class="btn-fecha-custom fecha-pair-btn ${(fFinSin || enProg) ? 'disabled' : ''}" id="btn-trigger-fecha-edit-fin" onclick="abrirCalendarioMediary('edit-fin')">
          ${calSvg}
          <span class="btn-fecha-txt ${(fFinSin || enProg) ? 'is-placeholder' : ''}" id="txt-fecha-edit-fin">${finDisplay}</span>
        </button>
        <input type="hidden" id="input-fecha-edit-fin" value="${finVal}">
        <label class="fecha-pair-noreg">
          <input type="checkbox" id="chk-no-fecha-edit-fin" ${fFinSin ? 'checked' : ''} onchange="const b=document.getElementById('btn-trigger-fecha-edit-fin'); if(b) b.classList.toggle('disabled', this.checked); if(this.checked){ const p=document.getElementById('chk-en-progreso-edit'); if(p) p.checked=false; const bp=document.getElementById('btn-quick-en-progreso-edit'); if(bp) bp.classList.remove('active'); document.getElementById('input-fecha-edit-fin').value=''; const tx=document.getElementById('txt-fecha-edit-fin'); if(tx){ tx.textContent='${lblSinFecha}'; tx.classList.add('is-placeholder'); } }">
          <span>${lblSinFecha}</span>
        </label>
      </div>`;
  }

  html += `</div>`;

  if (admiteRango) {
    html += `
    <div class="edit-date-flat-label-row">
      <input type="checkbox" id="chk-en-progreso-edit" ${enProg ? 'checked' : ''} style="display:none;">
      <button type="button" id="btn-quick-en-progreso-edit" class="btn-aun-viendo-simple ${enProg ? 'active' : ''}" onclick="const c=document.getElementById('chk-en-progreso-edit'); c.checked=!c.checked; this.classList.toggle('active', c.checked); const cf=document.getElementById('chk-no-fecha-edit-fin'); if(cf && c.checked) cf.checked=false; const bf=document.getElementById('btn-trigger-fecha-edit-fin'); if(bf) bf.classList.toggle('disabled', c.checked); if(c.checked){ document.getElementById('input-fecha-edit-fin').value=''; const tx=document.getElementById('txt-fecha-edit-fin'); if(tx){ tx.textContent='${lblEnProg}'; tx.classList.add('is-placeholder'); } } else { const tx=document.getElementById('txt-fecha-edit-fin'); if(tx && !document.getElementById('input-fecha-edit-fin').value){ tx.textContent='${lblSinFecha}'; } }">
        <span class="btn-aun-viendo-pulse"></span>
        <span>${lblEnProg}</span>
      </button>
      <button type="button" class="edit-date-flat-link" onclick="const h=(typeof obtenerFechaHoyStr==='function')?obtenerFechaHoyStr():''; if(!h)return; const c=document.getElementById('chk-no-fecha-edit-fin'); if(c)c.checked=false; const p=document.getElementById('chk-en-progreso-edit'); if(p)p.checked=false; const bp=document.getElementById('btn-quick-en-progreso-edit'); if(bp)bp.classList.remove('active'); const b=document.getElementById('btn-trigger-fecha-edit-fin'); if(b)b.classList.remove('disabled'); const inp=document.getElementById('input-fecha-edit-fin'); if(inp)inp.value=h; const tx=document.getElementById('txt-fecha-edit-fin'); if(tx){tx.textContent=h;tx.classList.remove('is-placeholder');}">${l === 'en' ? 'Finish today' : 'Terminar hoy'}</button>
    </div>`;
  }

  html += `</div>`;
  document.getElementById('modal-contenido').innerHTML = html;

  document.getElementById('btn-modal-confirmar').onclick = () => {
    const sinIni = document.getElementById('chk-no-fecha-edit-inicio')?.checked;
    const rawIni = (document.getElementById('input-fecha-edit-inicio')?.value || '').trim();
    const fI = (sinIni || !rawIni) ? 'Sin fecha' : sanitizarFechaFrontend(rawIni);
    let fF = fI;

    if (admiteRango) {
      const sinFin = document.getElementById('chk-no-fecha-edit-fin')?.checked;
      const sigueProg = document.getElementById('chk-en-progreso-edit')?.checked;
      const rawFin = (document.getElementById('input-fecha-edit-fin')?.value || '').trim();
      if (sigueProg) {
        fF = obtenerTextoEnProgreso(reg.categoria, reg.subcategoria) || reg.fechaFin || lblEnProg;
      } else if (sinFin) {
        fF = 'Sin fecha';
      } else if (rawFin) {
        fF = sanitizarFechaFrontend(rawFin);
      } else {
        fF = fI;
      }
    }

    cerrarModal();
    google.script.run.withSuccessHandler(res => {
      if (res.exito) {
        reg.fechaInicio = fI;
        reg.fechaFin = fF;
        filtrarYMostrarHistorial();
      }
    }).actualizarRegistro(id, { fechaInicio: fI, fechaFin: fF }, estado.userEmail);
  };
  document.getElementById('modal-edicion').style.display = 'flex';
}

function irARegistroEnLista(id) {
  const reg = (estado.registros || []).find(r => String(r.id) === String(id));
  if (!reg) return;
  if (typeof cambiarCat === 'function') {
    cambiarCat(reg.categoria, reg.subcategoria);
  }
  const enfocar = (intento = 0) => {
    const cardEl = document.getElementById(`card-${reg.id}`);
    const rowEl = document.querySelector(`tr[data-reg-id="${String(reg.id).replace(/"/g, '\\"')}"]`);
    const target = (cardEl && cardEl.offsetParent !== null) ? cardEl : ((rowEl && rowEl.offsetParent !== null) ? rowEl : (cardEl || rowEl));
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      target.classList.remove('reg-highlight-pulse');
      void target.offsetWidth;
      target.classList.add('reg-highlight-pulse');
      setTimeout(() => target.classList.remove('reg-highlight-pulse'), 3400);
    } else if (intento < 8) {
      setTimeout(() => enfocar(intento + 1), 120);
    }
  };
  setTimeout(() => enfocar(0), 180);
}
window.irARegistroEnLista = irARegistroEnLista;

function abrirEditorHoras(id) { const reg = estado.registros.find(r => r.id === id); if (!reg) return;
const l = userPrefs.lang || 'es'; const isJ = reg.categoria === 'Juegos';
const titModal = isJ ? (l === 'en' ? 'Edit Hours Played' : 'Editar Horas Jugadas') : (l === 'en' ? 'Edit Watched Hours' : 'Editar Horas Vistas');
const lblModal = isJ ? t('lbl_horas') : (l === 'en' ? 'Duration / Watched hours (hrs):' : 'Duración / Horas vistas (hrs):');
document.getElementById('modal-titulo').textContent = titModal;
document.getElementById('modal-contenido').innerHTML = `<div style="margin-bottom:12px;"><label style="font-size:.85rem; color:var(--muted);">${lblModal}</label><input type="number" step="0.1" id="edit-horas-input" class="form-input" placeholder="${tLang('Ej: 2.5', 'e.g. 2.5')}" value="${(reg.horas||'').replace(' hrs','').trim()}" min="0.1"></div>`;
document.getElementById('btn-modal-confirmar').onclick = () => { const hVal = document.getElementById('edit-horas-input').value.trim(); cerrarModal(); google.script.run.withSuccessHandler(res => { if (res.exito) cargarRegistros(); }).actualizarRegistro(id, { horas: hVal ? `${hVal} hrs` : '' }, estado.userEmail);
}; document.getElementById('modal-edicion').style.display = 'flex'; }

function abrirEditorTiempoLecturaObra(id) {
  const reg = (estado.registros || []).find(r => String(r.id) === String(id));
  if (!reg) return;
  const l = userPrefs.lang || 'es';
  const totalMin = (typeof obtenerTiempoAcumuladoObra === 'function') ? obtenerTiempoAcumuladoObra(reg.id) : 0;
  const curH = Math.floor(totalMin / 60);
  const curM = totalMin % 60;

  document.getElementById('modal-titulo').textContent = l === 'en' ? 'Edit Reading Time' : 'Editar Tiempo de Lectura';
  document.getElementById('modal-contenido').innerHTML = `
    <div style="margin-bottom:12px;">
      <div style="font-size:0.84rem; color:var(--muted); margin-bottom:10px;">${reg.titulo}</div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
        <div>
          <label style="font-size:0.78rem; color:var(--muted); display:block; margin-bottom:4px;">${l === 'en' ? 'Hours' : 'Horas'}</label>
          <input type="number" id="edit-lectura-horas-input" class="form-input" min="0" step="1" value="${curH}">
        </div>
        <div>
          <label style="font-size:0.78rem; color:var(--muted); display:block; margin-bottom:4px;">${l === 'en' ? 'Minutes' : 'Minutos'}</label>
          <input type="number" id="edit-lectura-mins-input" class="form-input" min="0" max="59" step="1" value="${curM}">
        </div>
      </div>
    </div>
  `;
  document.getElementById('btn-modal-confirmar').onclick = () => {
    const hVal = Math.max(0, parseInt(document.getElementById('edit-lectura-horas-input')?.value || '0', 10) || 0);
    const mVal = Math.max(0, parseInt(document.getElementById('edit-lectura-mins-input')?.value || '0', 10) || 0);
    const nuevoTotal = hVal * 60 + mVal;
    if (typeof establecerTiempoAcumuladoObra === 'function') {
      establecerTiempoAcumuladoObra(reg.id, nuevoTotal);
    }
    cerrarModal();
    if (typeof filtrarYMostrarHistorial === 'function') filtrarYMostrarHistorial();
    if (typeof mostrarToastPersonalizado === 'function') {
      const fmt = (typeof formatearMinutosLecturaTotal === 'function' && nuevoTotal > 0) ? formatearMinutosLecturaTotal(nuevoTotal) : `${nuevoTotal}m`;
      mostrarToastPersonalizado(l === 'en' ? `Reading time updated (${fmt})` : `Tiempo de lectura actualizado (${fmt})`);
    }
  };
  document.getElementById('modal-edicion').style.display = 'flex';
}
window.abrirEditorTiempoLecturaObra = abrirEditorTiempoLecturaObra;
function abrirEditorCalificacion(id) { const reg = estado.registros.find(r => r.id === id); if (!reg) return; const l = userPrefs.lang || 'es'; let tempCal = Number(reg.calificacion) || 0; document.getElementById('modal-titulo').textContent = l === 'en' ? 'Edit Rating' : 'Editar Calificación';
document.getElementById('modal-contenido').innerHTML = `<div style="text-align:center; padding:15px 0;"><div class="stars-wrapper" id="modal-rating-stars"></div><div id="modal-rating-label" style="font-size:1.15rem; color:var(--accent); margin-top:10px; font-weight:700;">${tempCal.toFixed(1)} / 5</div></div>`;
const render = val => {
  const num = typeof val === 'number' ? val : (parseFloat(String(val || '').replace(',', '.')) || 0);
  const rounded = Math.round(num * 2) / 2;
  const w = document.getElementById('modal-rating-stars');
  w.innerHTML = '';
  for (let i = 1; i <= 5; i++) {
    const isFull = rounded >= i;
    const isHalf = !isFull && (rounded >= i - 0.5);
    const s = document.createElement('span');
    s.className = `star-box ${isFull ? 'full' : (isHalf ? 'half' : '')}`;
    s.innerHTML = isHalf ? getHeroIcon('star-half', '', 16) : getHeroIcon('star', '', 16);
    s.onmousemove = e => {
      const p = (e.clientX - s.getBoundingClientRect().left < s.getBoundingClientRect().width / 2) ? i - 0.5 : i;
      const rP = Math.round(p * 2) / 2;
      document.querySelectorAll('#modal-rating-stars .star-box').forEach((st, idx) => {
        const isF = rP >= idx + 1;
        const isH = !isF && (rP >= idx + 0.5);
        st.className = `star-box ${isF ? 'full' : (isH ? 'half' : '')}`;
        st.innerHTML = isH ? getHeroIcon('star-half', '', 16) : getHeroIcon('star', '', 16);
      });
      document.getElementById('modal-rating-label').textContent = `${p.toFixed(1)} / 5`;
    };
    s.onclick = e => {
      tempCal = (e.clientX - s.getBoundingClientRect().left < s.getBoundingClientRect().width / 2) ? i - 0.5 : i;
      render(tempCal);
    };
    w.appendChild(s);
  }
  document.getElementById('modal-rating-label').textContent = `${num.toFixed(1)} / 5`;
}; render(tempCal); document.getElementById('modal-rating-stars').onmouseleave = () => render(tempCal); document.getElementById('btn-modal-confirmar').onclick = () => {
  cerrarModal();
  google.script.run.withSuccessHandler(res => {
    if (res.exito) {
      reg.calificacion = tempCal;
      if (reg.categoria === 'Musica' && (reg.subcategoria === 'Discos' || reg.subcategoria === 'Disco') && reg.creador) {
        recalcularYActualizarPromedioArtista(reg.creador).then(() => {
          cargarRegistros();
          filtrarYMostrarHistorial();
        });
      } else if (reg.categoria === 'Series' && (reg.subcategoria === 'Temporadas' || reg.subcategoria.includes('Temporada'))) {
        const tBase = reg.tituloBase || reg.titulo.replace(/\s*\[S\d+\]$/i, '');
        recalcularYActualizarPromedioSerieCompleta(tBase).then(() => {
          cargarRegistros();
          filtrarYMostrarHistorial();
        });
      } else {
        cargarRegistros();
      }
    }
  }).actualizarRegistro(id, { calificacion: tempCal }, estado.userEmail);
}; document.getElementById('modal-edicion').style.display = 'flex'; }
function abrirEditorComentario(id) { const reg = estado.registros.find(r => r.id === id); if (!reg) return; const l = userPrefs.lang || 'es'; document.getElementById('modal-titulo').textContent = l === 'en' ? 'Edit Review' : 'Editar Comentario';
document.getElementById('modal-contenido').innerHTML = `<div><textarea id="edit-comentario-txt" class="comment-box" style="min-height:110px;" placeholder="${l === 'en' ? 'Write your review...' : 'Escribe tu reseña...'}">${reg.comentario || ''}</textarea></div>`;
document.getElementById('btn-modal-confirmar').onclick = () => { const nCom = asegurarPuntoFinal(document.getElementById('edit-comentario-txt').value); cerrarModal(); google.script.run .withSuccessHandler(res => { if (res.exito) cargarRegistros(); }) .actualizarRegistro(id, { comentario: nCom }, estado.userEmail); };
document.getElementById('modal-edicion').style.display = 'flex'; }

// === AUTO-CIERRE AL TOCAR FUERA Y RE-APERTURA INTELIGENTE DE BUSCADORES ===
let eventosBuscadoresInicializados = false;
function inicializarEventosBuscadores() {
  if (eventosBuscadoresInicializados) return;
  eventosBuscadoresInicializados = true;
  const manejarCierreFuera = e => {
    // 1. Buscador general de categorÃ­as / subcategorÃ­as / watchlists
    const resGen = document.getElementById('search-results');
    if (resGen && resGen.style.display !== 'none') {
      if (!e.target.closest('.search-box')) {
        resGen.style.display = 'none';
        // Deja intacto lo que el usuario haya escrito en input-search
      }
    }
    // 2. Buscador de artistas en mÃ³dulo de conciertos
    const resArt = document.getElementById('search-results-artistas');
    if (resArt && resArt.style.display !== 'none') {
      const contArt = document.getElementById('input-buscar-artista-concierto')?.closest('.form-group');
      if (!e.target.closest('#search-results-artistas') && !e.target.closest('#input-buscar-artista-concierto') && !(contArt && contArt.contains(e.target))) {
        resArt.style.display = 'none';
        // Deja intacto lo que el usuario haya escrito en input-buscar-artista-concierto
      }
    }
    // 3. Buscador en vista dedicada de watchlists
    const resWl = document.getElementById('search-results-wl');
    if (resWl && resWl.style.display !== 'none') {
      if (!e.target.closest('#box-buscador-wl')) {
        resWl.style.display = 'none';
      }
    }
    // 4. Menú desplegable selector de año
    const contYear = document.querySelector('.year-picker-container');
    if (contYear && !contYear.contains(e.target)) {
      cerrarMenuAniosApp();
    }
    // 5. Menús desplegables de tipo de fecha
    if (!e.target.closest('.custom-date-type-dropdown')) {
      document.querySelectorAll('.date-type-dropdown-menu').forEach(m => m.style.display = 'none');
      document.querySelectorAll('.btn-tipo-fecha-integrated').forEach(b => b.classList.remove('open'));
    }
  };
  document.addEventListener('click', manejarCierreFuera);
  document.addEventListener('touchstart', manejarCierreFuera, { passive: true });

  const inSearch = document.getElementById('input-search');
  if (inSearch) {
    inSearch.addEventListener('focus', () => {
      const v = inSearch.value.trim();
      if (v.length >= 2) buscarEnVivo(v);
    });
  }
  const inSearchWl = document.getElementById('input-search-wl');
  if (inSearchWl) {
    inSearchWl.addEventListener('focus', () => {
      const v = inSearchWl.value.trim();
      if (v.length >= 2) buscarEnVivoWl(v);
    });
  }
  const inArt = document.getElementById('input-buscar-artista-concierto');
  if (inArt) {
    inArt.addEventListener('focus', () => {
      const v = inArt.value.trim();
      if (v.length >= 2) buscarArtistaEnVivoConcierto(v);
    });
  }
}
