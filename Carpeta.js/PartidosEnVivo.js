document.getElementById('btnHubEnVivo')?.addEventListener('click', function() {
    const partido = obtenerPartidoActivo();
    if (!partido) {
        alert('No hay un partido en vivo. Crea o inicia uno primero.');
        return;
    }
    const miniLinea = document.getElementById('infoPartidoMini');
    if (miniLinea) miniLinea.innerText = `${partido.local} • ${partido.estadio} • ${partido.visitante}`;
    document.getElementById('marcadorLocalNombre').innerText = partido.local;
    document.getElementById('marcadorVisitaNombre').innerText = partido.visitante;
    document.getElementById('golesLocal').innerText = partido.golesLocal;
    document.getElementById('golesVisita').innerText = partido.golesVisita;
    renderizarIncidencias(partido);
    iniciarCronometro();
    mostrarVista('VistaEnVivo');
});


let segundosTranscurridos = 0;
let intervaloCronometro = null;

function actualizarCronometroDisplay() {
    const minutos = Math.floor(segundosTranscurridos / 60);
    const segundos = segundosTranscurridos % 60;

    const minFormateados = minutos < 10 ? '0' + minutos : minutos;
    const segFormateados = segundos < 10 ? '0' + segundos : segundos;

    const crono = document.getElementById('cronometroPartido');
    if (crono) {
        crono.innerText = minFormateados + ':' + segFormateados;
    }
}

async function guardarEstadoPartido() {
    const partido = obtenerPartidoActivo();
    if (!partido) return false;
    const response = await fetchConToken(`/api/partidos/${partido._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            golesLocal: partido.golesLocal,
            golesVisita: partido.golesVisita,
            incidencias: partido.incidencias,
            estado: partido.estado
        })
    });
    if (!response) return false;
    if (!response.ok) {
        const err = await response.json();
        alert(err.mensaje || 'No se pudo guardar el cambio.');
        return false;
    }
    return true;
}

function renderizarIncidencias(partido) {
    const lista = document.getElementById('ListaEventos');
    if (!lista) return;
    lista.innerHTML = '';
    if (!partido.incidencias || partido.incidencias.length === 0) {
        const li = document.createElement('li');
        li.className = 'Evento-vacio';
        li.textContent = 'No hay incidencias registradas.';
        lista.append(li);
    } else {
        partido.incidencias.forEach(inc => {
            const li = document.createElement('li');
            li.textContent = inc;
            lista.append(li);
        });
    }
}

function iniciarCronometro() {
    clearInterval(intervaloCronometro);
    segundosTranscurridos = 0;
    actualizarCronometroDisplay();

    intervaloCronometro = setInterval(function() {
        segundosTranscurridos++;
        actualizarCronometroDisplay();
    }, 1000);
}

function registrarIncidencia(textoEvento) {
    const partido = obtenerPartidoActivo();
    if (!partido) return;

    const minutoActual = Math.floor(segundosTranscurridos / 60) + 1;
    const textoPlano = `Min ${minutoActual}': ${textoEvento}`;

    partido.incidencias.push(textoPlano);

    const lista = document.getElementById('ListaEventos');
    if (!lista) return;
    const vacio = lista.querySelector('.Evento-vacio');
    if (vacio) vacio.remove();
    const item = document.createElement('li');
    item.textContent = textoPlano;
    lista.append(item);
}


const btnGol = document.getElementById('btnGol');
const modalGol = document.getElementById('modalGol');
const btnGolLocal = document.getElementById('btnGolLocal');
const btnGolVisita = document.getElementById('btnGolVisita');
const btnCancelarGol = document.getElementById('btnCancelarGol');

if (btnGol) {
    btnGol.addEventListener('click', function() {
        if (!hayPartidoActivo()) {
            alert('No hay un partido activo en este momento.');
            return;
        }
        const local = document.getElementById('marcadorLocalNombre').innerText;
        const visitante = document.getElementById('marcadorVisitaNombre').innerText;
        btnGolLocal.innerText = `Gol de ${local}`;
        btnGolVisita.innerText = `Gol de ${visitante}`;
        modalGol.style.display = 'flex';
    });
}

if (btnGolLocal) {
    btnGolLocal.addEventListener('click', async function() {
        if (!hayPartidoActivo()) return;
        const partido = obtenerPartidoActivo();
        const local = document.getElementById('marcadorLocalNombre').innerText;

        partido.golesLocal++;
        registrarIncidencia(`¡GOL de ${local}!`);

        const ok = await guardarEstadoPartido();
        if (!ok) {
            partido.golesLocal--;
            partido.incidencias.pop();
            renderizarIncidencias(partido);
            return;
        }

        document.getElementById('golesLocal').innerText = partido.golesLocal;    
        modalGol.style.display = 'none';
    });
}

if (btnGolVisita) {
    btnGolVisita.addEventListener('click', async function() {
        if (!hayPartidoActivo()) return;
        const partido = obtenerPartidoActivo();
        const visitante = document.getElementById('marcadorVisitaNombre').innerText;
        
        partido.golesVisita++;
        registrarIncidencia(`¡GOL de ${visitante}!`);
        
        const ok = await guardarEstadoPartido();
        if (!ok) {
            partido.golesVisita--;
            partido.incidencias.pop();
            renderizarIncidencias(partido)
            return;
        }

        document.getElementById('golesVisita').innerText = partido.golesVisita;
        modalGol.style.display = 'none';
    });
}

if (btnCancelarGol) {
    btnCancelarGol.addEventListener('click', function() {
        modalGol.style.display = 'none';
    });
}


let tipoTarjetaActual = 'Amarilla';
const modalTarjeta = document.getElementById('modalTarjeta');
const btnTarjetaLocal = document.getElementById('btnTarjetaLocal');
const btnTarjetaVisita = document.getElementById('btnTarjetaVisita');
const btnCancelarTarjeta = document.getElementById('btnCancelarTarjeta');
const inputJugador = document.getElementById('inputJugadorTarjeta');

function abrirModalTarjeta(tipo, titulo) {
    tipoTarjetaActual = tipo;
    document.getElementById('tituloModalTarjeta').innerText = titulo;

    const local = document.getElementById('marcadorLocalNombre').innerText;
    const visitante = document.getElementById('marcadorVisitaNombre').innerText;

    btnTarjetaLocal.innerText = local;
    btnTarjetaVisita.innerText = visitante;
    inputJugador.value = '';

    modalTarjeta.style.display = 'flex';
}

document.getElementById('btnAmarilla')?.addEventListener('click', function() {
    if (!hayPartidoActivo()) {
        alert('No hay un partido activo en este momento.');
        return;
    }
    abrirModalTarjeta('Amarilla', 'Tarjeta Amarilla');
});

document.getElementById('btnRoja')?.addEventListener('click', function() {
    if (!hayPartidoActivo()) {
        alert('No hay un partido activo en este momento.');
        return;
    }
    abrirModalTarjeta('Roja', 'Tarjeta Roja');
});

btnTarjetaLocal?.addEventListener('click', async function() {
    const local = document.getElementById('marcadorLocalNombre').innerText;
    const jugador = inputJugador.value.trim();
    const detalle = jugador ? ` - ${jugador}` : '';
    const icono = tipoTarjetaActual === 'Amarilla' ? '🟨' : '🟥';

    registrarIncidencia(`${icono} Tarjeta ${tipoTarjetaActual}: ${local}${detalle}`);

    const ok = await guardarEstadoPartido();
    if (!ok) {
        obtenerPartidoActivo()?.incidencias.pop();
        renderizarIncidencias(obtenerPartidoActivo());
        return;
    }
    modalTarjeta.style.display = 'none';
});

btnTarjetaVisita?.addEventListener('click', async function() {
    const visitante = document.getElementById('marcadorVisitaNombre').innerText;
    const jugador = inputJugador.value.trim();
    const detalle = jugador ? ` - ${jugador}` : '';
    const icono = tipoTarjetaActual === 'Amarilla' ? '🟨' : '🟥';

    registrarIncidencia(`${icono} Tarjeta ${tipoTarjetaActual}: ${visitante}${detalle}`);

    const ok = await guardarEstadoPartido();
    if (!ok) {
        obtenerPartidoActivo()?.incidencias.pop();
        renderizarIncidencias(obtenerPartidoActivo());
        return;
    }
    modalTarjeta.style.display = 'none';
});

btnCancelarTarjeta?.addEventListener('click', function() {
    modalTarjeta.style.display = 'none';
});


const btnCambio = document.getElementById('btnCambio');
const modalCambio = document.getElementById('modalCambio');
const inputJugadorSale = document.getElementById('inputJugadorSale');
const inputJugadorEntra = document.getElementById('inputJugadorEntra');
const btnCambioLocal = document.getElementById('btnCambioLocal');
const btnCambioVisita = document.getElementById('btnCambioVisita');
const btnCancelarCambio = document.getElementById('btnCancelarCambio');

if (btnCambio) {
    btnCambio.addEventListener('click', function() {
        const local = document.getElementById('marcadorLocalNombre').innerText;
        const visitante = document.getElementById('marcadorVisitaNombre').innerText;

        btnCambioLocal.innerText = local;
        btnCambioVisita.innerText = visitante;

        inputJugadorSale.value = '';
        inputJugadorEntra.value = '';

        modalCambio.style.display = 'flex';
    });
}

btnCambioLocal?.addEventListener('click', async function() {
    const local = document.getElementById('marcadorLocalNombre').innerText;
    const sale = inputJugadorSale.value.trim() || 'Jugador';
    const entra = inputJugadorEntra.value.trim() || 'Jugador';

    registrarIncidencia(`Cambio en ${local}: Sale ${sale} -> entra ${entra}`);

    const ok = await guardarEstadoPartido();
    if (!ok) {
        obtenerPartidoActivo()?.incidencias.pop();
        renderizarIncidencias(obtenerPartidoActivo());
        return;
    }
    modalCambio.style.display = 'none';
});

btnCambioVisita?.addEventListener('click', async function() {
    const visitante = document.getElementById('marcadorVisitaNombre').innerText;
    const sale = inputJugadorSale.value.trim() || 'Jugador';
    const entra = inputJugadorEntra.value.trim() || 'Jugador';

    registrarIncidencia(`Cambio en ${visitante}: Sale ${sale} -> entra ${entra}`);

    const ok = await guardarEstadoPartido();
    if (!ok) {
        obtenerPartidoActivo()?.incidencias.pop();
        renderizarIncidencias(obtenerPartidoActivo());
        return;
    }
    modalCambio.style.display = 'none';
});

btnCancelarCambio?.addEventListener('click', function() {
    modalCambio.style.display = 'none';
});


const btnFinalizar = document.getElementById('btnFinalizarPartido');
if (btnFinalizar) {
    btnFinalizar.addEventListener('click', async function() {
        if (!hayPartidoActivo()) {
            alert('No hay un partido activo en este momento.');
            return;
        }
        if (!confirm('¿Estás seguro de finalizar el partido?')) return;

        const partido = obtenerPartidoActivo();
        partido.estado = 'Finalizado';

        const ok = await guardarEstadoPartido();
        if (!ok) {
            partido.estado = 'En Vivo';
            return;
        }

        if (intervaloCronometro) {
            clearInterval(intervaloCronometro);
            intervaloCronometro = null;
        }

        // Limpiar el marcador para el próximo partido
        document.getElementById('golesLocal').textContent = '0';
        document.getElementById('golesVisita').textContent = '0';
        document.getElementById('marcadorLocalNombre').textContent = 'Local';
        document.getElementById('marcadorVisitaNombre').textContent = 'Visita';
        const mini = document.getElementById('infoPartidoMini');
        if (mini) mini.textContent = 'Local • Estadio • Visita';
        renderizarIncidencias({ incidencias: [] });

        alert('El partido ha finalizado y quedó registrado en el historial de actas.');
        partidoEnVivo = null;
        mostrarVista('VistaMenuArbitro');
    });
}