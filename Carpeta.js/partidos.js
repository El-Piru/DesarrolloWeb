/* ============================================================
   PARTIDOS — partidos.js
   ============================================================ */

let historialPartidos = [];
let partidoEnVivo = null;

/* ---------- Getters/setters de partidoEnVivo ---------- */
function getPartidoEnVivo() { return partidoEnVivo; }
function setPartidoEnVivo(id) { partidoEnVivo = id; }

/* ---------- Helpers de estado ---------- */
function obtenerPartidoActivo() {
    return historialPartidos.find(p => p.id === partidoEnVivo && p.estado === 'En Vivo') || null;
}

function hayPartidoActivo() {
    return obtenerPartidoActivo() !== null;
}

/* ---------- Abrir calendario nativo al hacer clic ---------- */
document.addEventListener('DOMContentLoaded', function () {
    const inputFecha = document.getElementById('inputFecha');
    if (inputFecha) {
        inputFecha.addEventListener('click', function() {
            try {
                if (typeof this.showPicker === 'function') {
                    this.showPicker(); // Abre el calendario nativo al instante
                }
            } catch (e) {
                // Si el navegador lo bloquea, el usuario puede darle al icono normal
            }
        });
    }
});

/* ---------- Navegación ---------- */
document.getElementById('btnHubCrearPartido')?.addEventListener('click', () => {
    if (typeof mostrarVista === 'function') mostrarVista('VistaNuevoPartido');
});

document.getElementById('btnHubPartidos')?.addEventListener('click', () => {
    renderizarVistaPartidos();
    if (typeof mostrarVista === 'function') mostrarVista('VistaPartidos');
});

document.getElementById('btnAdminPartidos')?.addEventListener('click', () => {
    renderizarVistaPartidos();
    if (typeof mostrarVista === 'function') mostrarVista('VistaPartidos');
});

/* ---------- Reset del torneo ---------- */
document.getElementById('btnAdminReset')?.addEventListener('click', () => {
    const confirmar = confirm('¿Estás seguro de que deseas reiniciar todo el torneo?\n\nSe borrarán todos los partidos.');
    if (!confirmar) return;

    historialPartidos = [];
    partidoEnVivo = null;

    if (typeof intervaloCronometro !== 'undefined' && intervaloCronometro) {
        clearInterval(intervaloCronometro);
    }

    renderizarVistaPartidos();

    if (typeof mostrarToast === 'function') {
        mostrarToast('Torneo reiniciado. Todos los partidos fueron eliminados.', 'exito');
    }
});

/* ---------- Formulario: crear partido ---------- */
const formNuevoPartido = document.getElementById('formNuevoPartido');

if (formNuevoPartido) {
    const btnSubmit = formNuevoPartido.querySelector('button[type="submit"]');

    function setCargando(cargando) {
        if (!btnSubmit) return;
        btnSubmit.disabled = cargando;
        btnSubmit.textContent = cargando ? 'Creando…' : 'Crear Partido';
        btnSubmit.style.opacity = cargando ? '0.7' : '1';
        btnSubmit.style.cursor = cargando ? 'wait' : 'pointer';
    }

    formNuevoPartido.addEventListener('submit', function (e) {
        e.preventDefault();
        setCargando(true);

        try {
            const local = document.getElementById('selectLocal').value.trim();
            const visitante = document.getElementById('selectVisitante').value.trim();

            if (!local || !visitante) {
                mostrarToast('Selecciona ambos equipos.', 'peligro');
                return;
            }

            if (local === visitante) {
                mostrarToast('No se puede crear el partido con el mismo equipo.', 'peligro');
                return;
            }

            const estadio = document.getElementById('inputLugar').value.trim() || 'Estadio';
            const fechaRaw = document.getElementById('inputFecha').value;

            const ahora = new Date();
            ahora.setSeconds(0, 0);

            const fechaPartido = fechaRaw ? new Date(fechaRaw) : ahora;
            const esProgramado = fechaPartido > ahora;
            const estadoInicial = esProgramado ? 'Programado' : 'En Vivo';

            if (hayPartidoActivo() && !esProgramado) {
                mostrarToast('Ya hay un partido en vivo. Finalízalo antes de iniciar otro.', 'peligro');
                return;
            }

            const fechaFormateada = fechaPartido.toLocaleString('es-CL', {
                day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
            });

            const nuevoPartido = {
                id: Date.now(), local, visitante, estadio, fecha: fechaFormateada,
                estado: estadoInicial, golesLocal: 0, golesVisita: 0, incidencias: []
            };

            historialPartidos.push(nuevoPartido);
            formNuevoPartido.reset();

            if (esProgramado) {
                mostrarToast(`Partido programado para el ${fechaFormateada}`, 'exito');
                renderizarVistaPartidos();
                if (typeof mostrarVista === 'function') mostrarVista('VistaPartidos');
                return;
            }

            const miniLinea = document.getElementById('infoPartidoMini');
            if (miniLinea) miniLinea.textContent = `${local} • ${estadio} • ${visitante}`;

            document.getElementById('marcadorLocalNombre').textContent = local;
            document.getElementById('marcadorVisitaNombre').textContent = visitante;
            document.getElementById('golesLocal').textContent = '0';
            document.getElementById('golesVisita').textContent = '0';

            partidoEnVivo = nuevoPartido.id;

            if (typeof iniciarCronometro === 'function') iniciarCronometro();

            mostrarToast(`Partido en vivo: ${local} vs ${visitante}`, 'exito');
            renderizarVistaPartidos();
            if (typeof mostrarVista === 'function') mostrarVista('VistaEnVivo');

        } catch (error) {
            console.error('Error al crear partido:', error);
            mostrarToast('No se pudo crear el partido.', 'peligro');
        } finally {
            setCargando(false);
        }
    });
}

/* ---------- Renderizar lista de partidos ---------- */
function renderizarVistaPartidos() {
    const lista = document.getElementById('listaPartidos');
    if (!lista) return;

    lista.innerHTML = '';

    if (historialPartidos.length === 0) {
        const vacio = document.createElement('li');
        vacio.className = 'partido-vacio';
        vacio.style.textAlign = 'center';
        vacio.style.opacity = '0.7';
        vacio.style.fontStyle = 'italic';
        vacio.style.padding = '20px';
        vacio.style.listStyle = 'none';
        vacio.textContent = 'No hay partidos registrados. Crea uno desde "Crear Partidos".';
        lista.appendChild(vacio);
        return;
    }

    const orden = { 'En Vivo': 0, 'Programado': 1, 'Finalizado': 2, 'Suspendido': 3 };
    const partidosOrdenados = [...historialPartidos].sort((a, b) => {
        const oa = orden[a.estado] ?? 99;
        const ob = orden[b.estado] ?? 99;
        if (oa !== ob) return oa - ob;
        return b.id - a.id;
    });

    const sesion = typeof obtenerSesion === 'function' ? obtenerSesion() : null;
    const esAdmin = sesion?.rol === 'Admin';

    partidosOrdenados.forEach(p => {
        const item = document.createElement('li');
        item.className = 'tarjeta-partido';

        const divInfo = document.createElement('div');
        divInfo.className = 'InfoPartido';
        divInfo.innerHTML = `<span class="estadio">${p.estadio}</span><span class="fecha">${p.fecha}</span>`;

        const divLocal = document.createElement('div');
        divLocal.className = 'Local';
        divLocal.textContent = p.local;

        const divEstado = document.createElement('div');
        divEstado.className = 'estado';
        divEstado.innerHTML = `<strong>VS</strong><small>${p.estado}</small>`;

        const divVisita = document.createElement('div');
        divVisita.className = 'Visitante';
        divVisita.textContent = p.visitante;

        const divGolesLocal = document.createElement('div');
        divGolesLocal.className = 'golesLocal';
        divGolesLocal.textContent = p.golesLocal;

        const divGolesVisita = document.createElement('div');
        divGolesVisita.className = 'golesVisita';
        divGolesVisita.textContent = p.golesVisita;

        item.appendChild(divInfo);
        item.appendChild(divLocal);
        item.appendChild(divEstado);
        item.appendChild(divVisita);
        item.appendChild(divGolesLocal);
        item.appendChild(divGolesVisita);

        if (esAdmin && p.estado !== 'Finalizado' && p.estado !== 'Suspendido') {
            const btnSuspender = document.createElement('button');
            btnSuspender.type = 'button';
            btnSuspender.className = 'btn-suspender';
            btnSuspender.textContent = 'Suspender Partido';
            btnSuspender.addEventListener('click', () => {
                if (!confirm(`¿Suspender el partido entre ${p.local} y ${p.visitante}?`)) return;
                p.estado = 'Suspendido';
                if (partidoEnVivo === p.id) {
                    partidoEnVivo = null;
                    if (typeof intervaloCronometro !== 'undefined' && intervaloCronometro) clearInterval(intervaloCronometro);
                }
                renderizarVistaPartidos();
                if (typeof mostrarToast === 'function') mostrarToast(`Partido suspendido: ${p.local} vs ${p.visitante}`, 'info');
            });
            item.appendChild(btnSuspender);
        }

        if (p.estado === 'Programado') {
            const btnIniciar = document.createElement('button');
            btnIniciar.type = 'button';
            btnIniciar.className = 'btn-iniciar-partido';
            btnIniciar.textContent = 'Iniciar Partido';
            btnIniciar.addEventListener('click', () => {
                if (hayPartidoActivo()) {
                    if (typeof mostrarToast === 'function') mostrarToast('Ya hay un partido en vivo. Finalízalo antes de iniciar otro.', 'peligro');
                    return;
                }
                document.getElementById('marcadorLocalNombre').textContent = p.local;
                document.getElementById('marcadorVisitaNombre').textContent = p.visitante;
                document.getElementById('golesLocal').textContent = p.golesLocal ?? 0;
                document.getElementById('golesVisita').textContent = p.golesVisita ?? 0;
                const miniLinea = document.getElementById('infoPartidoMini');
                if (miniLinea) miniLinea.textContent = `${p.local} • ${p.estadio} • ${p.visitante}`;
                
                p.estado = 'En Vivo';
                partidoEnVivo = p.id;
                if (typeof iniciarCronometro === 'function') iniciarCronometro();
                if (typeof mostrarToast === 'function') mostrarToast(`Comenzó: ${p.local} vs ${p.visitante}`, 'exito');
                renderizarVistaPartidos();
                if (typeof mostrarVista === 'function') mostrarVista('VistaEnVivo');
            });
            item.appendChild(btnIniciar);
        }

        lista.appendChild(item);
    });
}

/* ---------- Exponer globales ---------- */
window.obtenerPartidoActivo = obtenerPartidoActivo;
window.hayPartidoActivo = hayPartidoActivo;
window.renderizarVistaPartidos = renderizarVistaPartidos;
window.getPartidoEnVivo = getPartidoEnVivo;
window.setPartidoEnVivo = setPartidoEnVivo;