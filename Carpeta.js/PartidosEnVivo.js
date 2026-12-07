document.getElementById('btnHubEnVivo')?.addEventListener('click', function () {
    const partido = obtenerPartidoActivo();
    if (!partido) { mostrarToast('No hay un partido activo.', 'peligro'); return; }

    document.getElementById('infoPartidoMini').innerText = `${partido.local} • ${partido.estadio} • ${partido.visitante}`;
    document.getElementById('marcadorLocalNombre').innerText = partido.local;
    document.getElementById('marcadorVisitaNombre').innerText = partido.visitante;
    document.getElementById('golesLocal').innerText = partido.golesLocal;
    document.getElementById('golesVisita').innerText = partido.golesVisita;
    renderizarIncidencias(partido);
    
    const btnEntretiempo = document.getElementById('btnEntretiempo');
    
    if (partido.estado === 'Entretiempo') {
        document.getElementById('periodoPartido').textContent = 'Entretiempo';
        if(btnEntretiempo) btnEntretiempo.textContent = 'Iniciar 2do Tiempo';
        clearInterval(intervaloCronometro);
    } else {
        document.getElementById('periodoPartido').textContent = 'En Vivo';
        if(btnEntretiempo) btnEntretiempo.textContent = 'Entretiempo';
        iniciarCronometro();
    }

    // Restaurar tiempo agregado visual si lo había
    const displayAgregado = document.getElementById('tiempoAgregadoDisplay');
    if (partido.tiempoAgregado) {
        displayAgregado.textContent = `+${partido.tiempoAgregado} min`;
    } else {
        displayAgregado.textContent = '';
    }
    
    mostrarVista('VistaEnVivo');
});

let segundosTranscurridos = 0;
let intervaloCronometro = null;

function actualizarCronometroDisplay() {
    const min = String(Math.floor(segundosTranscurridos / 60)).padStart(2, '0');
    const seg = String(segundosTranscurridos % 60).padStart(2, '0');
    const crono = document.getElementById('cronometroPartido');
    if (crono) crono.innerText = `${min}:${seg}`;
}

function iniciarCronometro() {
    clearInterval(intervaloCronometro);
    segundosTranscurridos = 0;
    actualizarCronometroDisplay();
    intervaloCronometro = setInterval(() => { segundosTranscurridos++; actualizarCronometroDisplay(); }, 1000);
}

function reanudarCronometro() {
    clearInterval(intervaloCronometro);
    intervaloCronometro = setInterval(() => { segundosTranscurridos++; actualizarCronometroDisplay(); }, 1000);
}

async function guardarEstadoPartido(partido = obtenerPartidoActivo()) {
    if (!partido) return false;
    
    // Aseguramos enviar el tiempo agregado al backend
    const bodyData = { 
        golesLocal: partido.golesLocal, 
        golesVisita: partido.golesVisita, 
        incidencias: partido.incidencias, 
        estado: partido.estado 
    };
    if (partido.tiempoAgregado !== undefined) {
        bodyData.tiempoAgregado = partido.tiempoAgregado;
    }

    const response = await fetchConToken(`/api/partidos/${partido._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyData)
    });
    if (!response) return false;
    if (!response.ok) {
        const err = await response.json();
        mostrarToast(err.mensaje || 'No se pudo guardar.', 'peligro');
        return false;
    }
    return true;
}

function renderizarIncidencias(partido) {
    const lista = document.getElementById('ListaEventos');
    if (!lista) return;
    lista.innerHTML = '';
    if (!partido.incidencias || partido.incidencias.length === 0) {
        const li = document.createElement('li'); li.className = 'Evento-vacio'; li.textContent = 'No hay incidencias registradas.';
        lista.append(li);
    } else {
        partido.incidencias.forEach(inc => { const li = document.createElement('li'); li.textContent = inc; lista.append(li); });
    }
}

function registrarIncidencia(textoEvento) {
    const partido = obtenerPartidoActivo();
    if (!partido) return;
    const minuto = Math.floor(segundosTranscurridos / 60) + 1;
    const textoPlano = `Min ${minuto}': ${textoEvento}`;
    partido.incidencias.push(textoPlano);

    const lista = document.getElementById('ListaEventos');
    lista.querySelector('.Evento-vacio')?.remove();
    const item = document.createElement('li'); item.textContent = textoPlano; lista.append(item);
}

const modalGol = document.getElementById('modalGol');
const btnGolLocal = document.getElementById('btnGolLocal');
const btnGolVisita = document.getElementById('btnGolVisita');

document.getElementById('btnGol')?.addEventListener('click', () => {
    if (!hayPartidoActivo()) { mostrarToast('No hay partido activo.', 'peligro'); return; }
    btnGolLocal.innerText = `Gol de ${document.getElementById('marcadorLocalNombre').innerText}`;
    btnGolVisita.innerText = `Gol de ${document.getElementById('marcadorVisitaNombre').innerText}`;
    modalGol.style.display = 'flex';
});

btnGolLocal?.addEventListener('click', async () => {
    if (!hayPartidoActivo()) return;
    const partido = obtenerPartidoActivo();
    partido.golesLocal++;
    registrarIncidencia(`⚽ ¡GOL de ${document.getElementById('marcadorLocalNombre').innerText}!`);
    const ok = await guardarEstadoPartido();
    if (!ok) { partido.golesLocal--; partido.incidencias.pop(); renderizarIncidencias(partido); return; }
    document.getElementById('golesLocal').innerText = partido.golesLocal;
    modalGol.style.display = 'none';
    mostrarToast('¡Gol registrado!', 'exito');
});

btnGolVisita?.addEventListener('click', async () => {
    if (!hayPartidoActivo()) return;
    const partido = obtenerPartidoActivo();
    partido.golesVisita++;
    registrarIncidencia(`⚽ ¡GOL de ${document.getElementById('marcadorVisitaNombre').innerText}!`);
    const ok = await guardarEstadoPartido();
    if (!ok) { partido.golesVisita--; partido.incidencias.pop(); renderizarIncidencias(partido); return; }
    document.getElementById('golesVisita').innerText = partido.golesVisita;
    modalGol.style.display = 'none';
    mostrarToast('¡Gol registrado!', 'exito');
});

document.getElementById('btnCancelarGol')?.addEventListener('click', () => modalGol.style.display = 'none');

// ==========================================
// 2. TARJETAS
// ==========================================
let tipoTarjetaActual = 'Amarilla';
const modalTarjeta = document.getElementById('modalTarjeta');
const selectEquipoTarjeta = document.getElementById('selectEquipoTarjeta');
const selectJugadorTarjeta = document.getElementById('selectJugadorTarjeta');

function obtenerJugadores(nombreEquipo) {
    const lista = (window.Alpine && Alpine.store('equipos')?.lista) || [];
    const equipo = lista.find(e => e.nombre === nombreEquipo);
    return equipo?.jugadores || [];
}

function llenarSelect(select, valores, textoVacio) {
    if (!select) return;
    select.innerHTML = '';
    const vacia = document.createElement('option');
    vacia.value = ''; vacia.textContent = textoVacio;
    select.appendChild(vacia);
    valores.forEach(function (valor) {
        const opcion = document.createElement('option');
        opcion.value = valor; opcion.textContent = valor;
        select.appendChild(opcion);
    });
}

function llenarSelectEquipos(select, partido) {
    if (!select) return;
    select.innerHTML = '';
    [partido.local, partido.visitante].forEach(function(nombre) {
        const opcion = document.createElement('option');
        opcion.value = nombre; opcion.textContent = nombre;
        select.appendChild(opcion);
    });
}

function cargarJugadoresTarjeta() {
    llenarSelect(selectJugadorTarjeta, obtenerJugadores(selectEquipoTarjeta.value), 'Selecciona un jugador');
}

selectEquipoTarjeta?.addEventListener('change', cargarJugadoresTarjeta);

function abrirModalTarjeta(tipo, titulo) {
    const partido = obtenerPartidoActivo();
    if (!partido) return;
    tipoTarjetaActual = tipo;
    document.getElementById('tituloModalTarjeta').innerText = titulo;
    llenarSelectEquipos(selectEquipoTarjeta, partido);
    cargarJugadoresTarjeta();
    modalTarjeta.style.display = 'flex';
}

document.getElementById('btnAmarilla')?.addEventListener('click', () => {
    if (!hayPartidoActivo()) { mostrarToast('No hay partido activo.', 'peligro'); return; }
    abrirModalTarjeta('Amarilla', 'Tarjeta Amarilla');
});

document.getElementById('btnRoja')?.addEventListener('click', () => {
    if (!hayPartidoActivo()) { mostrarToast('No hay partido activo.', 'peligro'); return; }
    abrirModalTarjeta('Roja', 'Tarjeta Roja');
});

document.getElementById('btnConfirmarTarjeta')?.addEventListener('click', async function() {
    const equipo = selectEquipoTarjeta.value;
    const jugador = selectJugadorTarjeta.value;
    if (obtenerJugadores(equipo).length > 0 && !jugador) {
        mostrarToast('Selecciona al jugador que recibió la tarjeta.', 'peligro');
        return;
    }
    const detalle = jugador ? ` - ${jugador}` : '';
    const icono = tipoTarjetaActual === 'Amarilla' ? '🟨' : '🟥';

    registrarIncidencia(`${icono} Tarjeta ${tipoTarjetaActual}: ${equipo}${detalle}`);
    const ok = await guardarEstadoPartido();
    if (!ok) {
        obtenerPartidoActivo()?.incidencias.pop();
        renderizarIncidencias(obtenerPartidoActivo());
        return;
    }
    modalTarjeta.style.display = 'none';
    mostrarToast(`Tarjeta ${tipoTarjetaActual} registrada`, 'exito');
});

document.getElementById('btnCancelarTarjeta')?.addEventListener('click', () => modalTarjeta.style.display = 'none');

// ==========================================
// 3. CAMBIOS
// ==========================================
const modalCambio = document.getElementById('modalCambio');
const selectEquipoCambio = document.getElementById('selectEquipoCambio');
const selectJugadorSale = document.getElementById('selectJugadorSale');
const selectJugadorEntra = document.getElementById('selectJugadorEntra');

function cargarJugadoresCambio() {
    const jugadores = obtenerJugadores(selectEquipoCambio.value);
    llenarSelect(selectJugadorSale, jugadores, 'Selecciona quién sale');
    llenarSelect(selectJugadorEntra, jugadores, 'Selecciona quién entra');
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

document.getElementById('btnCambio')?.addEventListener('click', () => {
    const partido = obtenerPartidoActivo();
    if (!partido) { mostrarToast('No hay partido activo.', 'peligro'); return; }
    llenarSelectEquipos(selectEquipoCambio, partido);
    cargarJugadoresCambio();
    modalCambio.style.display = 'flex';
});

document.getElementById('btnConfirmarCambio')?.addEventListener('click', async function() {
    const equipo = selectEquipoCambio.value;
    const sale = selectJugadorSale.value;
    const entra = selectJugadorEntra.value;
    if (obtenerJugadores(equipo).length > 0 && (!sale || !entra)) {
        mostrarToast('Selecciona el jugador que sale y el que entra.', 'peligro');
        return;
    }

    registrarIncidencia(`🔄 Cambio en ${equipo}: Sale ${sale || 'Jugador'} -> entra ${entra || 'Jugador'}`);
    const ok = await guardarEstadoPartido();
    if (!ok) {
        obtenerPartidoActivo()?.incidencias.pop();
        renderizarIncidencias(obtenerPartidoActivo());
        return;
    }
    modalCambio.style.display = 'none';
    mostrarToast('Cambio registrado', 'exito');
});

document.getElementById('btnCancelarCambio')?.addEventListener('click', () => modalCambio.style.display = 'none');


// ==========================================
// LÓGICA DEL ENTRETIEMPO
// ==========================================
const btnEntretiempo = document.getElementById('btnEntretiempo');

btnEntretiempo?.addEventListener('click', async function () {
    const partido = obtenerPartidoActivo();
    if (!partido) { mostrarToast('No hay partido activo.', 'peligro'); return; }

    if (partido.estado === 'En Vivo') {
        partido.estado = 'Entretiempo';
        clearInterval(intervaloCronometro);
        
        document.getElementById('periodoPartido').textContent = 'Entretiempo';
        btnEntretiempo.textContent = 'Iniciar 2do Tiempo';
        
        registrarIncidencia('⏸️ Fin del primer tiempo (Entretiempo)');
        const ok = await guardarEstadoPartido(partido);
        
        if (ok) {
            mostrarToast('Entretiempo iniciado', 'info');
        } else {
            partido.estado = 'En Vivo';
            document.getElementById('periodoPartido').textContent = 'En Vivo';
            btnEntretiempo.textContent = 'Entretiempo';
            reanudarCronometro();
        }
    } 
    else if (partido.estado === 'Entretiempo') {
        partido.estado = 'En Vivo';
        
        document.getElementById('periodoPartido').textContent = 'En Vivo';
        btnEntretiempo.textContent = 'Entretiempo';
        
        registrarIncidencia('▶️ Comienzo del segundo tiempo');
        const ok = await guardarEstadoPartido(partido);
        
        if (ok) {
            reanudarCronometro();
            mostrarToast('Segundo tiempo iniciado', 'exito');
        } else {
            partido.estado = 'Entretiempo';
            document.getElementById('periodoPartido').textContent = 'Entretiempo';
            btnEntretiempo.textContent = 'Iniciar 2do Tiempo';
        }
    }
});


// ==========================================
// LÓGICA DEL TIEMPO AGREGADO
// ==========================================
const modalTiempoAgregado = document.getElementById('modalTiempoAgregado');
const inputMinutosAgregados = document.getElementById('inputMinutosAgregados');

document.getElementById('btnTiempoAgregado')?.addEventListener('click', () => {
    if (!hayPartidoActivo()) { mostrarToast('No hay partido activo.', 'peligro'); return; }
    inputMinutosAgregados.value = '';
    modalTiempoAgregado.style.display = 'flex';
});

document.getElementById('btnCancelarTiempoAgregado')?.addEventListener('click', () => {
    modalTiempoAgregado.style.display = 'none';
});

document.getElementById('btnConfirmarTiempoAgregado')?.addEventListener('click', async function() {
    const minutos = parseInt(inputMinutosAgregados.value, 10);
    if (isNaN(minutos) || minutos <= 0 || minutos > 15) {
        mostrarToast('Ingresa un número válido de minutos (1 al 15).', 'peligro');
        return;
    }

    const partido = obtenerPartidoActivo();
    if (!partido) return;

    // Guardamos en el objeto
    partido.tiempoAgregado = minutos;

    // Actualizamos el reloj sumando los segundos (esto hará que salte en pantalla)
    segundosTranscurridos += (minutos * 60);
    actualizarCronometroDisplay();

    // Mostramos el indicador "+X min"
    document.getElementById('tiempoAgregadoDisplay').textContent = `+${minutos} min`;

    // Registramos la incidencia
    registrarIncidencia(`⏱️ Tiempo agregado: +${minutos} min`);

    const ok = await guardarEstadoPartido(partido);
    if (ok) {
        mostrarToast(`Se agregaron ${minutos} minutos`, 'exito');
        modalTiempoAgregado.style.display = 'none';
    } else {
        mostrarToast('No se pudo guardar el tiempo agregado.', 'peligro');
    }
});


// ==========================================
// 4. FINALIZAR PARTIDO
// ==========================================
const btnFinalizar = document.getElementById('btnFinalizarPartido');
if (btnFinalizar) {
    btnFinalizar.addEventListener('click', async function () {
        if (!hayPartidoActivo()) { mostrarToast('No hay partido activo.', 'peligro'); return; }
        if (!confirm('¿Estás seguro de finalizar el partido?')) return;

        const partido = obtenerPartidoActivo();
        partido.estado = 'Finalizado';

        const ok = await guardarEstadoPartido(partido);
        if (!ok) { partido.estado = 'En Vivo'; return; }

        if (intervaloCronometro) { clearInterval(intervaloCronometro); intervaloCronometro = null; }

        document.getElementById('golesLocal').textContent = '0';
        document.getElementById('golesVisita').textContent = '0';
        document.getElementById('marcadorLocalNombre').textContent = 'Local';
        document.getElementById('marcadorVisitaNombre').textContent = 'Visita';
        document.getElementById('infoPartidoMini').textContent = 'Local • Estadio • Visita';
        document.getElementById('tiempoAgregadoDisplay').textContent = '';
        
        document.getElementById('periodoPartido').textContent = 'En Vivo';
        const btnEntretiempo = document.getElementById('btnEntretiempo');
        if(btnEntretiempo) btnEntretiempo.textContent = 'Entretiempo';

        renderizarIncidencias({ incidencias: [] });

        mostrarToast('Partido finalizado y guardado en actas.', 'exito');
        partidoEnVivo = null;
        
        setTimeout(() => {
            renderizarActas();
            mostrarVista('VistaActas');
        }, 800);
    });
}