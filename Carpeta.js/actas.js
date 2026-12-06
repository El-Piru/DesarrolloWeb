document.getElementById('btnHubActas')?.addEventListener('click', async function () {
    await cargarPartidos();
    mostrarVista('VistaActas');
    renderizarActas();
});


document.getElementById('btnAdminActas')?.addEventListener('click', async function () {
    await cargarPartidos()
    renderizarActas();
    mostrarVista('VistaActas');
});


function crearTarjetaActa(partido) {
    const tarjeta = document.createElement('div');
    tarjeta.className = 'acta-card';

    const titulo = document.createElement('h3');
    titulo.textContent = partido.local + ' VS ' + partido.visitante;

    const fecha = document.createElement('p');
    fecha.textContent = 'Fecha: ' + formatearFecha(partido.fecha);

    const estadio = document.createElement('p');
    estadio.textContent = 'Estadio: ' + partido.estadio;

    const resultado = document.createElement('p');
    resultado.textContent = 'Resultado: ' + partido.golesLocal + ' - ' + partido.golesVisita;

    const subtitulo = document.createElement('h4');
    subtitulo.textContent = 'Incidencias:';

    const listaIncidencias = document.createElement('ul');
    if (partido.incidencias.length === 0) {
        const li = document.createElement('li');
        li.textContent = 'Sin incidencias registradas';
        listaIncidencias.appendChild(li);
    } else {
        partido.incidencias.forEach(function(incidencia) {
            const li = document.createElement('li');
            li.textContent = incidencia;
            listaIncidencias.appendChild(li);
        });
    }

    tarjeta.append(titulo, fecha, estadio, resultado, subtitulo, listaIncidencias);
    return tarjeta;
}

function renderizarActas() {
    const contenedor = document.getElementById('contenedorActas');
    if (!contenedor) return;

    const abiertos = nombresAcordeonesAbiertos(contenedor);
    contenedor.textContent = '';

    const finalizados = historialPartidos.filter(function(p) {
        return p.estado === 'Finalizado';
    });

    if (finalizados.length === 0) {
        const vacio = document.createElement('p');
        vacio.textContent = 'No hay actas de partidos finalizados aún.';
        contenedor.appendChild(vacio);
        return;
    }

    if (!esAdmin()) {
        finalizados.forEach(function(p) {
            contenedor.appendChild(crearTarjetaActa(p));
        });
        return;
    }

    agruparPorArbitro(finalizados).forEach(function([nombre, actas]) {
        const texto = `${actas.length} ${actas.length === 1 ? 'acta' : 'actas'}`;
        const { acordeon, cuerpo } = crearAcordeonArbitro(nombre, texto, abiertos.has(nombre));
        actas.forEach(function(p) {
            cuerpo.appendChild(crearTarjetaActa(p));
        });
        contenedor.appendChild(acordeon);
    });
}