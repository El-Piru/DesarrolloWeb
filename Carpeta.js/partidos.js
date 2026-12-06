let historialPartidos = [];
let partidoEnVivo = null;


function obtenerPartidoActivo() {
    if (partidoEnVivo) {
        const porId = historialPartidos.find(p => p._id === partidoEnVivo && p.estado === 'En Vivo');
        if (porId) return porId;
    }
    return historialPartidos.find(p => p.estado === 'En Vivo') || null;
}

function hayPartidoActivo() {
    return obtenerPartidoActivo() !== null;
}

function limpiarEstadoPartidos() {
    historialPartidos = [];
    partidoEnVivo = null;
}

function formatearFecha(fechaISO) {
    if (!fechaISO) return '';
    const d = new Date(fechaISO);
    if (isNaN(d.getTime())) return String(fechaISO);
    return d.toLocaleString([], {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
}

async function cargarPartidos() {
    try {
        const response = await fetchConToken('/api/partidos');
        if (!response) return;
        if (!response.ok) throw new Error('No se pudieron cargar los partidos.');
        historialPartidos = await response.json();
        const enVivo = historialPartidos.find(p => p.estado === 'En Vivo');
        partidoEnVivo = enVivo ? enVivo._id : null;
    } catch (error) {
        console.error('Error al cargar los partidos:', error);
    }
}

document.addEventListener('DOMContentLoaded', function() {
    const fechaInput = document.getElementById('inputFecha');
    if (fechaInput) {
        const hoy = new Date();
        const year = hoy.getFullYear();
        const month = String(hoy.getMonth() + 1).padStart(2, '0');
        const day = String(hoy.getDate()).padStart(2, '0');
        const hours = String(hoy.getHours()).padStart(2, '0');
        const minutes = String(hoy.getMinutes()).padStart(2, '0');

        fechaInput.min = `${year}-${month}-${day}T${hours}:${minutes}`;
    }
});


document.getElementById('btnHubCrearPartido')?.addEventListener('click', function() {
    mostrarVista('VistaNuevoPartido');
});


document.getElementById('btnHubPartidos')?.addEventListener('click', async function() {
    await cargarPartidos();
    renderizarVistaPartidos();
    mostrarVista('VistaPartidos');
});


document.getElementById('btnAdminPartidos')?.addEventListener('click', async function() {
    await cargarPartidos();
    renderizarVistaPartidos();
    mostrarVista('VistaPartidos');
});

document.getElementById('btnAdminReset')?.addEventListener('click', async function() {
    if (!confirm('¿Estás seguro de reiniciar la aplicación? Esto eliminará TODOS los partidos de TODOS los árbitros.')) return;
    const response = await fetchConToken('/api/partidos', { method: 'DELETE' });
    if (!response) return;
    if (!response.ok) {
        const err = await response.json();
        alert(err.mensaje || 'No se pudo reiniciar el torneo.');
        return;
    }
    limpiarEstadoPartidos();
    renderizarVistaPartidos();
    alert('Torneo reiniciado. Todos los partidos fueron eliminados.');
});


const formNuevoPartido = document.getElementById('formNuevoPartido');
if (formNuevoPartido) {
    formNuevoPartido.addEventListener('submit', async function(e) {
        e.preventDefault();

        const local = document.getElementById('selectLocal').value;
        const visitante = document.getElementById('selectVisitante').value;
        if (local === visitante) {
            alert('El equipo local y visitante no pueden ser el mismo.');
            return;
        }
        const estadio = document.getElementById('inputLugar').value || 'Estadio';
        const fechaValor = document.getElementById('inputFecha').value;

        const hoy = new Date();
        hoy.setSeconds(0, 0);
        const fechaPartido = fechaValor ? new Date(fechaValor) : hoy;
        if (isNaN(fechaPartido.getTime())) {
            alert('Fecha inválida.');
            return;
        }
        const esProgramado = fechaPartido > hoy;
        const estadoInicial = esProgramado ? 'Programado' : 'En Vivo';

        if (!esProgramado && hayPartidoActivo()) {
            alert('Ya hay un partido en vivo. Terminar el partido actual antes de iniciar otro.');
            return;
        }

        const response = await fetchConToken('/api/partidos', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                local, visitante, estadio,
                fecha: fechaPartido.toISOString(),
                estado: estadoInicial,
            })
        });
        if (!response) return;
        const nuevoPartido = await response.json();
        if(!response.ok) {
            alert(nuevoPartido.mensaje || 'No fue posible crear el partido.');
            return;
        }

        historialPartidos.push(nuevoPartido);

        if (esProgramado) {
            alert(`Partido programado para el ${formatearFecha(nuevoPartido.fecha)}`);
            formNuevoPartido.reset();
            renderizarVistaPartidos();
            mostrarVista('VistaPartidos');
            return;
        }

        const miniLinea = document.getElementById('infoPartidoMini');
        if (miniLinea) miniLinea.innerText = `${local} • ${estadio} • ${visitante}`;
        document.getElementById('marcadorLocalNombre').innerText = local;
        document.getElementById('marcadorVisitaNombre').innerText = visitante;
        document.getElementById('golesLocal').innerText = '0';
        document.getElementById('golesVisita').innerText = '0';
        
        partidoEnVivo = nuevoPartido._id;
        iniciarCronometro();
        alert(`Partido en vivo iniciado entre ${local} y ${visitante}`);
        formNuevoPartido.reset();
        mostrarVista('VistaEnVivo');
    });
}

function renderizarVistaPartidos() {
    const lista = document.getElementById('listaPartidos');
    if (!lista) return;
    lista.innerHTML = '';

    if (historialPartidos.length === 0) {
        const vacio = document.createElement('li');
        vacio.className = 'partido-vacio';
        vacio.textContent = 'No hay partidos registrados.';
        lista.appendChild(vacio);
        return;
    }

    historialPartidos.forEach(p => {
        const item = document.createElement('li');
        item.className = 'tarjeta-partido';

        const divInfo = document.createElement('div');
        divInfo.className = 'InfoPartido';

        const spanEstadio = document.createElement('span');
        spanEstadio.className = 'estadio';
        spanEstadio.textContent = p.estadio;

        const spanFecha = document.createElement('span');
        spanFecha.className = 'fecha';
        spanFecha.textContent = formatearFecha(p.fecha);
        divInfo.append(spanEstadio, spanFecha);

        const divLocal = document.createElement('div');
        divLocal.className = 'Local';
        divLocal.textContent = p.local;

        const divEstado = document.createElement('div');
        divEstado.className = 'estado';

        const strongVs = document.createElement('strong');
        strongVs.textContent = 'VS';

        const smallEstado = document.createElement('small');
        smallEstado.textContent = p.estado;
        divEstado.append(strongVs, smallEstado);

        const divVisita = document.createElement('div');
        divVisita.className = 'Visitante';
        divVisita.textContent = p.visitante;

        const divGolesLocal = document.createElement('div');
        divGolesLocal.className = 'golesLocal';
        divGolesLocal.textContent = p.golesLocal;

        const divGolesVisita = document.createElement('div');
        divGolesVisita.className = 'golesVisita';
        divGolesVisita.textContent = p.golesVisita;

        item.append(divInfo, divLocal, divEstado, divVisita, divGolesLocal, divGolesVisita);

        const badge = document.getElementById('userBadge')?.innerText || '';
        if (badge.startsWith('Admin:') && p.estado !== 'Finalizado' && p.estado !== 'Suspendido') {
            const btnSuspender = document.createElement('button');
            btnSuspender.className = 'btn-suspender';
            btnSuspender.textContent = 'Suspender Partido';
            btnSuspender.onclick = async function() {
                if (!confirm(`¿Suspender el partido entre ${p.local} y ${p.visitante}?`)) return;
                const response = await fetchConToken(`/api/partidos/${p._id}/suspender`, { method: 'PUT' });
                if (!response) return;
                if (!response.ok) {
                    const err = await response.json();
                    alert(err.mensaje || 'No se pudo suspender.');
                    return;
                }
                p.estado = 'Suspendido';
                if (partidoEnVivo === p._id) partidoEnVivo = null;
                renderizarVistaPartidos();
            };
            item.appendChild(btnSuspender);
        }

        if (p.estado === 'Programado') {
            const btnIniciar = document.createElement('button');
            btnIniciar.className = 'btn-iniciar-partido';
            btnIniciar.textContent = 'Iniciar Partido';
            btnIniciar.onclick = async function() {
                if (hayPartidoActivo()) {
                    alert('Ya hay un partido en vivo. Finalízalo antes de iniciar otro.');
                    return;
                }
                const response = await fetchConToken(`/api/partidos/${p._id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ estado: 'En Vivo' })
                });
                if (!response) return;
                if (!response.ok) {
                    const err = await response.json();
                    alert(err.mensaje || 'No se pudo iniciar.');
                    return;
                }
                p.estado = 'En Vivo';
                partidoEnVivo = p._id;

                const miniLinea = document.getElementById('infoPartidoMini');
                if (miniLinea) miniLinea.innerText = `${p.local} • ${p.estadio} • ${p.visitante}`;
                document.getElementById('marcadorLocalNombre').innerText = p.local;
                document.getElementById('marcadorVisitaNombre').innerText = p.visitante;
                document.getElementById('golesLocal').innerText = p.golesLocal;
                document.getElementById('golesVisita').innerText = p.golesVisita;
                renderizarIncidencias(p);
                iniciarCronometro();
                alert(`Comenzó ${p.local} vs ${p.visitante}`);
                mostrarVista('VistaEnVivo');
            };
            item.appendChild(btnIniciar);
        }

        lista.appendChild(item);
    });
}