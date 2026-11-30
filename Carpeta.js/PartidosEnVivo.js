/* ============================================================
   PARTIDO EN VIVO — PartidosEnVivo.js
   - Sin alert() (usa mostrarToast de app.js)
   - Sin XSS en registrarIncidencia (usa textContent)
   - btnCambio valida hayPartidoActivo()
   - Modales cierran con Escape y click fuera
   - Fix de scope: setPartidoEnVivo(null) en vez de partidoEnVivo = null
   - No reinicia el cronómetro al navegar a VistaEnVivo
   ============================================================ */

/* ============================================================
   1. CRONÓMETRO
   ============================================================ */

let segundosTranscurridos = 0;
let intervaloCronometro = null;

function actualizarCronometroDisplay() {
    const minutos = Math.floor(segundosTranscurridos / 60);
    const segundos = segundosTranscurridos % 60;

    const minFormateados = String(minutos).padStart(2, '0');
    const segFormateados = String(segundos).padStart(2, '0');

    const crono = document.getElementById('cronometroPartido');
    if (crono) crono.textContent = `${minFormateados}:${segFormateados}`;
}

function iniciarCronometro() {
    clearInterval(intervaloCronometro);
    segundosTranscurridos = 0;
    actualizarCronometroDisplay();

    intervaloCronometro = setInterval(() => {
        segundosTranscurridos++;
        actualizarCronometroDisplay();
    }, 1000);
}

/* ============================================================
   2. INCIDENCIAS (sin XSS)
   ============================================================ */

/**
 * Añade una incidencia al listado.
 * @param {string} textoEvento
 */
function registrarIncidencia(textoEvento) {
    const lista = document.getElementById('ListaEventos');
    if (!lista) return;

    // Quitar mensaje vacío si existe
    lista.querySelector('.Evento-vacio')?.remove();

    const minutoActual = Math.floor(segundosTranscurridos / 60) + 1;

    const item = document.createElement('li');

    const strong = document.createElement('strong');
    strong.textContent = `Min ${minutoActual}':`;

    item.appendChild(strong);
    item.appendChild(document.createTextNode(' ' + textoEvento));

    lista.appendChild(item);
}

/* ============================================================
   3. HELPERS DE MODALES
   ============================================================ */

function cerrarModales() {
    ['modalGol', 'modalTarjeta', 'modalCambio'].forEach(id => {
        const m = document.getElementById(id);
        if (m) m.style.display = 'none';
    });
}

// Escape cierra modales
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') cerrarModales();
});

// Click fuera cierra modales
['modalGol', 'modalTarjeta', 'modalCambio'].forEach(id => {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.style.display = 'none';
    });
});

/* ============================================================
   4. VERIFICAR PARTIDO ACTIVO
   ============================================================ */

function chequearPartidoActivo() {
    if (typeof hayPartidoActivo !== 'function' || !hayPartidoActivo()) {
        if (typeof mostrarToast === 'function') {
            mostrarToast('No hay un partido activo en este momento.', 'peligro');
        }
        return false;
    }
    return true;
}

/* ============================================================
   5. NAVEGACIÓN AL TABLERO
   ============================================================ */

document.getElementById('btnHubEnVivo')?.addEventListener('click', () => {
    if (typeof mostrarVista === 'function') mostrarVista('VistaEnVivo');
    // NO reiniciar cronómetro aquí: si ya estaba corriendo, sigue
});

/* ============================================================
   6. GOL
   ============================================================ */

const modalGol = document.getElementById('modalGol');
const btnGolLocal = document.getElementById('btnGolLocal');
const btnGolVisita = document.getElementById('btnGolVisita');

document.getElementById('btnGol')?.addEventListener('click', () => {
    if (!chequearPartidoActivo()) return;

    const local = document.getElementById('marcadorLocalNombre')?.textContent || 'Local';
    const visitante = document.getElementById('marcadorVisitaNombre')?.textContent || 'Visita';

    if (btnGolLocal) btnGolLocal.textContent = `Gol de ${local}`;
    if (btnGolVisita) btnGolVisita.textContent = `Gol de ${visitante}`;

    modalGol.style.display = 'flex';
});

btnGolLocal?.addEventListener('click', () => {
    if (!chequearPartidoActivo()) return;

    const partido = obtenerPartidoActivo();
    const local = document.getElementById('marcadorLocalNombre').textContent;

    partido.golesLocal++;
    document.getElementById('golesLocal').textContent = partido.golesLocal;

    registrarIncidencia(`⚽ ¡GOL de ${local}!`);
    modalGol.style.display = 'none';

    if (typeof mostrarToast === 'function') {
        mostrarToast(`Gol de ${local}`, 'exito');
    }
});

btnGolVisita?.addEventListener('click', () => {
    if (!chequearPartidoActivo()) return;

    const partido = obtenerPartidoActivo();
    const visitante = document.getElementById('marcadorVisitaNombre').textContent;

    partido.golesVisita++;
    document.getElementById('golesVisita').textContent = partido.golesVisita;

    registrarIncidencia(`⚽ ¡GOL de ${visitante}!`);
    modalGol.style.display = 'none';

    if (typeof mostrarToast === 'function') {
        mostrarToast(`Gol de ${visitante}`, 'exito');
    }
});

document.getElementById('btnCancelarGol')?.addEventListener('click', () => {
    modalGol.style.display = 'none';
});

/* ============================================================
   7. TARJETAS
   ============================================================ */

let tipoTarjetaActual = 'Amarilla';
const modalTarjeta = document.getElementById('modalTarjeta');
const btnTarjetaLocal = document.getElementById('btnTarjetaLocal');
const btnTarjetaVisita = document.getElementById('btnTarjetaVisita');
const inputJugador = document.getElementById('inputJugadorTarjeta');

function abrirModalTarjeta(tipo, titulo) {
    tipoTarjetaActual = tipo;

    const tituloEl = document.getElementById('tituloModalTarjeta');
    if (tituloEl) tituloEl.textContent = titulo;

    const local = document.getElementById('marcadorLocalNombre')?.textContent || 'Local';
    const visitante = document.getElementById('marcadorVisitaNombre')?.textContent || 'Visita';

    if (btnTarjetaLocal) btnTarjetaLocal.textContent = local;
    if (btnTarjetaVisita) btnTarjetaVisita.textContent = visitante;
    if (inputJugador) inputJugador.value = '';

    modalTarjeta.style.display = 'flex';
    setTimeout(() => inputJugador?.focus(), 50);
}

document.getElementById('btnAmarilla')?.addEventListener('click', () => {
    if (!chequearPartidoActivo()) return;
    abrirModalTarjeta('Amarilla', 'Tarjeta Amarilla');
});

document.getElementById('btnRoja')?.addEventListener('click', () => {
    if (!chequearPartidoActivo()) return;
    abrirModalTarjeta('Roja', 'Tarjeta Roja');
});

function registrarTarjeta(equipo) {
    const jugador = inputJugador?.value.trim();
    const detalle = jugador ? ` - ${jugador}` : '';
    const icono = tipoTarjetaActual === 'Amarilla' ? '🟨' : '🟥';

    registrarIncidencia(`${icono} Tarjeta ${tipoTarjetaActual}: ${equipo}${detalle}`);
    modalTarjeta.style.display = 'none';

    if (typeof mostrarToast === 'function') {
        mostrarToast(`Tarjeta ${tipoTarjetaActual} a ${equipo}`, 'info');
    }
}

btnTarjetaLocal?.addEventListener('click', () => {
    if (!chequearPartidoActivo()) return;
    registrarTarjeta(document.getElementById('marcadorLocalNombre').textContent);
});

btnTarjetaVisita?.addEventListener('click', () => {
    if (!chequearPartidoActivo()) return;
    registrarTarjeta(document.getElementById('marcadorVisitaNombre').textContent);
});

document.getElementById('btnCancelarTarjeta')?.addEventListener('click', () => {
    modalTarjeta.style.display = 'none';
});

/* ============================================================
   8. CAMBIOS
   ============================================================ */

const modalCambio = document.getElementById('modalCambio');
const inputJugadorSale = document.getElementById('inputJugadorSale');
const inputJugadorEntra = document.getElementById('inputJugadorEntra');
const btnCambioLocal = document.getElementById('btnCambioLocal');
const btnCambioVisita = document.getElementById('btnCambioVisita');

document.getElementById('btnCambio')?.addEventListener('click', () => {
    if (!chequearPartidoActivo()) return;

    const local = document.getElementById('marcadorLocalNombre')?.textContent || 'Local';
    const visitante = document.getElementById('marcadorVisitaNombre')?.textContent || 'Visita';

    if (btnCambioLocal) btnCambioLocal.textContent = local;
    if (btnCambioVisita) btnCambioVisita.textContent = visitante;

    if (inputJugadorSale) inputJugadorSale.value = '';
    if (inputJugadorEntra) inputJugadorEntra.value = '';

    modalCambio.style.display = 'flex';
    setTimeout(() => inputJugadorSale?.focus(), 50);
});

function registrarCambio(equipo) {
    const sale = inputJugadorSale?.value.trim() || 'Jugador';
    const entra = inputJugadorEntra?.value.trim() || 'Jugador';

    registrarIncidencia(`🔄 Cambio en ${equipo}: sale ${sale} → entra ${entra}`);
    modalCambio.style.display = 'none';

    if (typeof mostrarToast === 'function') {
        mostrarToast(`Cambio registrado en ${equipo}`, 'info');
    }
}

btnCambioLocal?.addEventListener('click', () => {
    if (!chequearPartidoActivo()) return;
    registrarCambio(document.getElementById('marcadorLocalNombre').textContent);
});

btnCambioVisita?.addEventListener('click', () => {
    if (!chequearPartidoActivo()) return;
    registrarCambio(document.getElementById('marcadorVisitaNombre').textContent);
});

document.getElementById('btnCancelarCambio')?.addEventListener('click', () => {
    modalCambio.style.display = 'none';
});

/* ============================================================
   9. FINALIZAR PARTIDO
   ============================================================ */

document.getElementById('btnFinalizarPartido')?.addEventListener('click', () => {
    if (!chequearPartidoActivo()) return;

    if (!confirm('¿Estás seguro de finalizar el partido?')) return;

    const partido = obtenerPartidoActivo();
    if (!partido) return;

    // Detener cronómetro
    clearInterval(intervaloCronometro);

    const displayTiempo = document.getElementById('cronometroPartido');
    if (displayTiempo) displayTiempo.textContent = '00:00';

    // Marcar como finalizado
    partido.estado = 'Finalizado';

    // Recolectar incidencias del DOM
    const items = document.querySelectorAll('#ListaEventos li');
    partido.incidencias = [];
    items.forEach(item => {
        if (!item.classList.contains('Evento-vacio')) {
            partido.incidencias.push(item.textContent);
        }
    });

    // Limpiar tablero
    ['golesLocal', 'golesVisita'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = '0';
    });

    const nombreLocal = document.getElementById('marcadorLocalNombre');
    const nombreVisita = document.getElementById('marcadorVisitaNombre');
    if (nombreLocal) nombreLocal.textContent = 'Equipo Local';
    if (nombreVisita) nombreVisita.textContent = 'Equipo Visitante';

    const mini = document.getElementById('infoPartidoMini');
    if (mini) mini.textContent = 'Local • Estadio • Visita';

    const listaEventos = document.getElementById('ListaEventos');
    if (listaEventos) {
        listaEventos.innerHTML = '<li class="Evento-vacio">No hay incidencias registradas</li>';
    }

    if (typeof mostrarToast === 'function') {
        mostrarToast('Partido finalizado correctamente', 'exito');
    }

    // ✅ FIX de scope: usar setPartidoEnVivo en vez de asignación directa
    if (typeof setPartidoEnVivo === 'function') {
        setPartidoEnVivo(null);
    }

    // Re-renderizar si las funciones existen
    if (typeof renderizarVistaPartidos === 'function') renderizarVistaPartidos();
    if (typeof renderizarActas === 'function') renderizarActas();

    // Ir a Actas tras un pequeño delay para que se vea el toast
    setTimeout(() => {
        if (typeof mostrarVista === 'function') mostrarVista('VistaActas');
    }, 800);
});