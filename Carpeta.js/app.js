/* ============================================================
   TOASTS
   ============================================================ */
function mostrarToast(mensaje, tipo = 'info') {
    let contenedor = document.getElementById('toast-container');
    if (!contenedor) {
        contenedor = document.createElement('div');
        contenedor.id = 'toast-container';
        contenedor.setAttribute('aria-live', 'polite');
        contenedor.style.cssText = `position: fixed; top: 20px; left: 20px; z-index: 2000; display: flex; flex-direction: column; gap: 10px; pointer-events: none;`;
        document.body.appendChild(contenedor);
    }

    const colores = {
        info: { bg: '#3b82f6', fg: '#fff' },
        exito: { bg: '#16a34a', fg: '#fff' },
        peligro: { bg: '#dc2626', fg: '#fff' }
    };
    const c = colores[tipo] || colores.info;

    const toast = document.createElement('div');
    toast.textContent = mensaje;
    toast.style.cssText = `background: ${c.bg}; color: ${c.fg}; padding: 12px 18px; border-radius: 10px; font-weight: 600; font-size: 0.92rem; box-shadow: 0 8px 24px rgba(0,0,0,0.25); opacity: 0; transform: translateX(-20px); transition: opacity 0.2s, transform 0.2s; pointer-events: auto; max-width: 320px;`;
    contenedor.appendChild(toast);

    requestAnimationFrame(() => {
        toast.style.opacity = '1';
        toast.style.transform = 'translateX(0)';
    });

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(-20px)';
        setTimeout(() => toast.remove(), 250);
    }, 3000);
}

/* ============================================================
   MODALES Y NAVEGACIÓN
   ============================================================ */
function cerrarTodosLosModales() {
    ['modalGol', 'modalTarjeta', 'modalCambio', 'modalListaGenerico'].forEach(id => {
        const m = document.getElementById(id);
        if (m) m.style.display = 'none';
    });
}

const VISTAS_PUBLICAS = ['VistaInicioSesión', 'VistaRegistro'];

function mostrarVista(idVista) {
    const vistas = document.querySelectorAll('.vista-content');
    cerrarTodosLosModales();
    vistas.forEach(v => v.classList.remove('active'));

    const vistaSeleccionada = document.getElementById(idVista);
    if (vistaSeleccionada) vistaSeleccionada.classList.add('active');

    const panelUsuario = document.querySelector('.usuario-panel');
    const panelAcceso = document.querySelector('.acceso-panel');
    const btnLoginNav = document.getElementById('btnLogin');
    const btnRegistroNav = document.getElementById('btnRegistro');

    const esPublica = VISTAS_PUBLICAS.includes(idVista);
    if (panelUsuario) panelUsuario.style.display = esPublica ? 'none' : 'flex';
    if (panelAcceso) panelAcceso.style.display = esPublica ? 'flex' : 'none';

    if (btnLoginNav) btnLoginNav.style.display = idVista === 'VistaInicioSesión' ? 'none' : 'inline-flex';
    if (btnRegistroNav) btnRegistroNav.style.display = idVista === 'VistaRegistro' ? 'none' : 'inline-flex';

    // Limpiar formularios y errores al cambiar de vista
    if (idVista === 'VistaInicioSesión') {
        document.getElementById('formLogin')?.reset();
        const errLogin = document.getElementById('errorLogin');
        if (errLogin) errLogin.hidden = true;
    }
    if (idVista === 'VistaRegistro') {
        document.getElementById('formRegistro')?.reset();
        const errRegistro = document.getElementById('errorRegistro');
        if (errRegistro) {
            errRegistro.hidden = true;
            errRegistro.classList.remove('exito');
        }
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ============================================================
   JWT Y API (adaptada con Toasts)
   ============================================================ */
async function fetchConToken(url, opciones = {}) {
    const respuesta = await fetch(url, {
        ...opciones,
        headers: {
            ...opciones.headers,
            'Authorization': 'Bearer ' + sessionStorage.getItem('token')
        }
    });
    if (respuesta.status === 401) {
        sessionStorage.removeItem('token');
        mostrarToast('Su sesión ha expirado. Inicie sesión nuevamente.', 'peligro');
        mostrarVista('VistaInicioSesión');
        return null;
    }
    return respuesta;
}

async function cargarArbitros() {
    const contenedor = document.getElementById('listaArbitros');
    if (!contenedor) return;

    try {
        const response = await fetchConToken('/api/usuarios');
        if (!response) return;
        if (!response.ok) throw new Error('No se pudo obtener la lista de árbitros.');

        const usuarios = await response.json();
        const arbitros = usuarios.filter(u => u.rol === 'Árbitro');

        contenedor.textContent = '';
        if (arbitros.length === 0) {
            contenedor.textContent = 'No hay árbitros registrados.';
            return;
        }

        arbitros.forEach(function (a) {
            const fila = document.createElement('div');
            fila.className = 'fila-arbitro';

            const nombre = document.createElement('span');
            nombre.textContent = a.usuario;
            nombre.className = 'nombre-arbitro';

            const btnDatos = document.createElement('button');
            btnDatos.textContent = 'Borrar Datos';
            btnDatos.onclick = function () { borrarDatosUsuario(a._id, a.usuario); };
            btnDatos.className = 'btn-arbitro-datos';

            const btnCuenta = document.createElement('button');
            btnCuenta.textContent = 'Borrar Cuenta';
            btnCuenta.onclick = function () { borrarCuentaUsuario(a._id, a.usuario); };
            btnCuenta.className = 'btn-arbitro-cuenta';

            fila.append(nombre, btnDatos, btnCuenta);
            contenedor.appendChild(fila);
        });
    } catch (error) {
        console.error('Error al cargar árbitros:', error);
        mostrarToast('No se pudo cargar la lista de árbitros.', 'peligro');
    }
}

async function borrarDatosUsuario(id, usuario) {
    if (!confirm(`¿Estás seguro de borrar los datos de ${usuario}?`)) return;
    try {
        const response = await fetchConToken(`/api/usuarios/${id}/datos`, { method: 'DELETE' });
        if (!response) return;
        const resultado = await response.json();
        mostrarToast(resultado.mensaje, response.ok ? 'exito' : 'peligro');
        if (response.ok) cargarArbitros();
    } catch (error) {
        mostrarToast('No se pudieron borrar los datos.', 'peligro');
    }
}

async function borrarCuentaUsuario(id, usuario) {
    if (!confirm(`¿Estás seguro de borrar la cuenta de ${usuario}?`)) return;
    try {
        const response = await fetchConToken(`/api/usuarios/${id}`, { method: 'DELETE' });
        if (!response) return;
        const resultado = await response.json();
        mostrarToast(resultado.mensaje, response.ok ? 'exito' : 'peligro');
        if (response.ok) cargarArbitros();
    } catch (error) {
        mostrarToast('No se pudo borrar la cuenta.', 'peligro');
    }
}

document.getElementById('btnEliminarCuenta')?.addEventListener('click', async function () {
    const inputClave = document.getElementById('inputClaveEliminar');
    const clave = inputClave.value;
    if (!clave) {
        mostrarToast('Escribe tu clave para confirmar.', 'peligro');
        return;
    }
    if (!confirm('¿Estás seguro de que deseas eliminar tu cuenta permanentemente?')) return;

    try {
        const response = await fetchConToken('/api/cuenta', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ clave })
        });
        if (!response) return;
        const resultado = await response.json();
        inputClave.value = '';
        mostrarToast(resultado.mensaje, response.ok ? 'exito' : 'peligro');
        if (!response.ok) return;

        sessionStorage.removeItem('token');
        localStorage.removeItem('nombreArbitroGuardado');
        document.getElementById('userBadge').innerText = '';
        mostrarVista('VistaInicioSesión');
    } catch (error) {
        mostrarToast('No se pudo eliminar la cuenta.', 'peligro');
    }
});

document.addEventListener('DOMContentLoaded', function () {
    // Restaurar datos de sesión si existen
    const usuarioGuardado = sessionStorage.getItem('usuario');
    const rolGuardado = sessionStorage.getItem('rol');

    if (usuarioGuardado) {
        const badge = document.getElementById('userBadge');
        if (badge) badge.innerText = `${rolGuardado}: ${usuarioGuardado}`;
        
        const saludo = document.getElementById('saludoUsuario');
        if (saludo) saludo.innerText = `¡Hola, ${usuarioGuardado}!`;
    } else {
        // Si no hay sesión, mostrar el nombre guardado en configuración
        const nombreConfig = localStorage.getItem('nombreArbitroGuardado');
        if (nombreConfig) {
            const saludo = document.getElementById('saludoUsuario');
            if (saludo) saludo.innerText = `¡Hola, ${nombreConfig}!`;
        }
    }

    mostrarVista('VistaInicioSesión');
});

document.getElementById('btnHubConfig')?.addEventListener('click', function () { mostrarVista('VistaConfig'); });

document.getElementById('btnGuardarConfig')?.addEventListener('click', function () {
    const nombre = document.getElementById('nombreArbitro').value.trim();
    if (!nombre) { mostrarToast('Ingresa un nombre válido.', 'peligro'); return; }

    document.getElementById('userBadge').innerText = `Árbitro: ${nombre}`;
    const saludo = document.getElementById('saludoUsuario');
    if (saludo) saludo.innerText = `¡Hola, ${nombre}!`;

    localStorage.setItem('nombreArbitroGuardado', nombre);
    mostrarToast('Configuración guardada correctamente', 'exito');
    mostrarVista('VistaMenuArbitro');
});

document.getElementById('btnAdminArbitros')?.addEventListener('click', function () {
    mostrarVista('VistaCuerpoArbitral');
    cargarArbitros();
});

document.querySelectorAll('.btn-volver').forEach(function (boton) {
    boton.addEventListener('click', function () {
        const badge = document.getElementById('userBadge')?.innerText || '';
        mostrarVista(badge.startsWith('Admin:') ? 'VistaMenuAdmin' : 'VistaMenuArbitro');
    });
});

document.getElementById('btnLogin')?.addEventListener('click', function () {
    mostrarVista('VistaInicioSesión');
});

document.getElementById('btnRegistro')?.addEventListener('click', function () {
    mostrarVista('VistaRegistro');
});