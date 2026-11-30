/* ============================================================
   ACTAS — actas.js
   - Sin XSS (usa createElement y textContent en vez de innerHTML)
   - Ordenadas por más recientes primero
   - Empty state (estado vacío) más claro
   - Botones propios para navegar
   ============================================================ */

/* ---------- Navegación ---------- */

document.getElementById('btnHubActas')?.addEventListener('click', () => {
    renderizarActas();
    if (typeof mostrarVista === 'function') mostrarVista('VistaActas');
});

document.getElementById('btnAdminActas')?.addEventListener('click', () => {
    renderizarActas();
    if (typeof mostrarVista === 'function') mostrarVista('VistaActas');
});

/* ---------- Renderizar Actas ---------- */

function renderizarActas() {
    const contenedor = document.getElementById('contenedorActas');
    if (!contenedor) return;

    contenedor.innerHTML = '';

    // Solo los finalizados
    const partidosFinalizados = historialPartidos.filter(p => p.estado === 'Finalizado');

    // Empty state
    if (partidosFinalizados.length === 0) {
        const vacio = document.createElement('p');
        vacio.textContent = 'No hay actas de partidos finalizados aún.';
        vacio.style.textAlign = 'center';
        vacio.style.opacity = '0.7';
        vacio.style.fontStyle = 'italic';
        vacio.style.padding = '20px 0';
        contenedor.appendChild(vacio);
        return;
    }

    // Ordenar: el ID más alto (más reciente) primero
    const actasOrdenadas = [...partidosFinalizados].sort((a, b) => b.id - a.id);

    actasOrdenadas.forEach(partido => {
        const tarjeta = document.createElement('div');
        tarjeta.className = 'acta-card';

        // 1. Título (Local VS Visitante)
        const h3 = document.createElement('h3');
        h3.textContent = `${partido.local} VS ${partido.visitante}`;
        tarjeta.appendChild(h3);

        // 2. Info (Fecha y Estadio)
        const pFecha = document.createElement('p');
        pFecha.textContent = `Fecha: ${partido.fecha}`;
        tarjeta.appendChild(pFecha);

        const pEstadio = document.createElement('p');
        pEstadio.textContent = `Estadio: ${partido.estadio}`;
        tarjeta.appendChild(pEstadio);

        // 3. Resultado (resaltado por CSS)
        const pResultado = document.createElement('p');
        pResultado.textContent = `Resultado: ${partido.golesLocal} - ${partido.golesVisita}`;
        tarjeta.appendChild(pResultado);

        // 4. Incidencias
        const h4 = document.createElement('h4');
        h4.textContent = 'Incidencias:';
        tarjeta.appendChild(h4);

        const ul = document.createElement('ul');

        if (!partido.incidencias || partido.incidencias.length === 0) {
            const liVacio = document.createElement('li');
            liVacio.textContent = 'Sin incidencias registradas';
            ul.appendChild(liVacio);
        } else {
            partido.incidencias.forEach(incidencia => {
                const li = document.createElement('li');
                // ✅ textContent: seguro contra XSS, no ejecuta HTML
                li.textContent = incidencia;
                ul.appendChild(li);
            });
        }

        tarjeta.appendChild(ul);
        contenedor.appendChild(tarjeta);
    });
}

/* ---------- Exponer globales ---------- */
window.renderizarActas = renderizarActas;