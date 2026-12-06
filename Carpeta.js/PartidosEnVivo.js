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

async function guardarEstadoPartido(partido = obtenerPartidoActivo()) {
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


function obtenerJugadores(nombreEquipo) {
    const lista = (window.Alpine && Alpine.store('equipos')?.lista) || [];
    const equipo = lista.find(e => e.nombre === nombreEquipo);
    return equipo?.jugadores || [];
}

function llenarSelect(select, valores, textoVacio) {
    select.innerHTML = '';
    const vacia = document.createElement('option');
    vacia.value = '';
    vacia.textContent = textoVacio;
    select.appendChild(vacia);
    valores.forEach(function (valor) {
        const opcion = document.createElement('option');
        opcion.value = valor;
        opcion.textContent = valor;
        select.appendChild(opcion);
    });
}

function llenarSelectEquipos(select, partido) {
    select.innerHTML = '';
    [partido.local, partido.visitante].forEach(function(nombre) {
        const opcion = document.createElement('option');
        opcion.value = nombre;
        opcion.textContent = nombre;
        select.appendChild(opcion);
    });
}

let tipoTarjetaActual = 'Amarilla';
const modalTarjeta = document.getElementById('modalTarjeta');
const selectEquipoTarjeta = document.getElementById('selectEquipoTarjeta');
const selectJugadorTarjeta = document.getElementById('selectJugadorTarjeta');

function cargarJugadoresTarjeta() {
    llenarSelect(selectJugadorTarjeta, obtenerJugadores(selectEquipoTarjeta.value), 'Selecciona un jugador');
}

function abrirModalTarjeta(tipo, titulo) {
    const partido = obtenerPartidoActivo();
    if (!partido) return;
    tipoTarjetaActual = tipo;
    document.getElementById('tituloModalTarjeta').innerText = titulo;
    llenarSelectEquipos(selectEquipoTarjeta, partido);
    cargarJugadoresTarjeta();
    modalTarjeta.style.display = 'flex';
}

selectEquipoTarjeta?.addEventListener('change', cargarJugadoresTarjeta);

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

document.getElementById('btnConfirmarTarjeta')?.addEventListener('click', async function() {
    const equipo = selectEquipoTarjeta.value;
    const jugador = selectJugadorTarjeta.value;
    if (obtenerJugadores(equipo).length > 0 && !jugador) {
        alert('Selecciona al jugador que recibió la tarjeta.');
        return;
    }
    const detalle = jugador ? `${jugador}` : '';
    const icono = tipoTarjetaActual === 'Amarilla' ? '🟨' : '🟥';

    registrarIncidencia(`${icono} Tarjeta ${tipoTarjetaActual}: ${equipo}${detalle}`);

    const ok = await guardarEstadoPartido();
    if (!ok) {
        const partido = obtenerPartidoActivo();
        if (partido) {
            partido.incidencias.pop();
            renderizarIncidencias(partido);
        }
        return;
    }
    modalTarjeta.style.display = 'none';
});

document.getElementById('btnCancelarTarjeta')?.addEventListener('click', function() {
    modalTarjeta.style.display = 'none';
});


const btnCambio = document.getElementById('btnCambio');
const modalCambio = document.getElementById('modalCambio');
const selectEquipoCambio = document.getElementById('selectEquipoCambio');
const selectJugadorSale = document.getElementById('selectJugadorSale');
const selectJugadorEntra = document.getElementById('selectJugadorEntra');

function cargarJugadoresCambio() {
    const jugadores = obtenerJugadores(selectEquipoCambio.value);
    llenarSelect(selectJugadorSale, jugadores, 'Selecciona quién sale');
    llenarSelect(selectJugadorEntra, jugadores, 'Selleciona quién entra');
}

function evitarRepetidosCambio() {
    const sale = selectJugadorSale.value;
    const entra = selectJugadorEntra.value;
    Array.from(selectJugadorSale.options).forEach(function(op) {
        op.disabled = op.value !== '' && op.value === entra;
    });
    Array.from(selectJugadorEntra.options).forEach(function(op) {
        op.disabled = op.value !== '' && op.value === sale;
    });
}

selectEquipoCambio?.addEventListener('change', cargarJugadoresCambio);
selectJugadorSale?.addEventListener('change', evitarRepetidosCambio);
selectJugadorEntra?.addEventListener('change', evitarRepetidosCambio);

if (btnCambio) {
    btnCambio.addEventListener('click', function() {
        const partido = obtenerPartidoActivo();
        if (!partido) {
            alert('No hay un partido activo en este momento.');
            return;
        }
        llenarSelectEquipos(selectEquipoCambio, partido);
        cargarJugadoresCambio();
        modalCambio.style.display = 'flex';
    });
}

document.getElementById('btnConfirmarCambio')?.addEventListener('click', async function() {
    const equipo = selectEquipoCambio.value;
    const sale = selectJugadorSale.value;
    const entra = selectJugadorEntra.value;
    if (obtenerJugadores(equipo).length > 0 && (!sale || !entra)) {
        alert('Selecciona el jugador que sale y el que entra.');
        return;
    }

    registrarIncidencia(`Cambio en ${equipo}: Sale ${sale || 'Jugador'} -> entra ${entra || 'Jugador'}`);

    const ok = await guardarEstadoPartido();
    if (!ok) {
        const partido = obtenerPartidoActivo();
        if (partido) {
            partido.incidencias.pop();
            renderizarIncidencias(partido);
        }
        return;
    }
    modalCambio.style.display = 'none';
});

document.getElementById('btnCancelarCambio')?.addEventListener('click', function() {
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

        const ok = await guardarEstadoPartido(partido);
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