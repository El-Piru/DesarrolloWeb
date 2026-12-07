document.getElementById('btnHubEnVivo')?.addEventListener('click', function () {
    const partido = obtenerPartidoActivo();
    if (!partido) { mostrarToast('No hay un partido en vivo.', 'peligro'); return; }

    document.getElementById('infoPartidoMini').innerText = `${partido.local} • ${partido.estadio} • ${partido.visitante}`;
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

async function guardarEstadoPartido(partido = obtenerPartidoActivo()) {
    if (!partido) return false;
    const response = await fetchConToken(`/api/partidos/${partido._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ golesLocal: partido.golesLocal, golesVisita: partido.golesVisita, incidencias: partido.incidencias, estado: partido.estado })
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
        renderizarIncidencias({ incidencias: [] });

        mostrarToast('Partido finalizado y guardado en actas.', 'exito');
        partidoEnVivo = null;
        setTimeout(() => mostrarVista('VistaActas'), 800);
    });
}