/* ============================================================
   APP — app.js
   Base central: toasts, navegación, sesión, configuración, admin.
   Debe cargarse PRIMERO (antes que los demás scripts).
   ============================================================ */

/* ============================================================
   1. TOASTS (notificaciones no bloqueantes)
   ============================================================ */

/**
 * Muestra una notificación flotante que se auto-elimina.
 * @param {string} mensaje
 * @param {'info'|'exito'|'peligro'} tipo
 */
function mostrarToast(mensaje, tipo = 'info') {
    let contenedor = document.getElementById('toast-container');
    if (!contenedor) {
        contenedor = document.createElement('div');
        contenedor.id = 'toast-container';
        contenedor.setAttribute('aria-live', 'polite');
        contenedor.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 2000;
            display: flex;
            flex-direction: column;
            gap: 10px;
            pointer-events: none;
        `;
        document.body.appendChild(contenedor);
    }

    const colores = {
        info:    { bg: '#3b82f6', fg: '#fff' },
        exito:   { bg: '#16a34a', fg: '#fff' },
        peligro: { bg: '#dc2626', fg: '#fff' }
    };
    const c = colores[tipo] || colores.info;

    const toast = document.createElement('div');
    toast.textContent = mensaje;
    toast.style.cssText = `
        background: ${c.bg};
        color: ${c.fg};
        padding: 12px 18px;
        border-radius: 10px;
        font-weight: 600;
        font-size: 0.92rem;
        box-shadow: 0 8px 24px rgba(0,0,0,0.25);
        opacity: 0;
        transform: translateX(20px);
        transition: opacity 0.2s, transform 0.2s;
        pointer-events: auto;
        max-width: 320px;
    `;

    contenedor.appendChild(toast);

    requestAnimationFrame(() => {
        toast.style.opacity = '1';
        toast.style.transform = 'translateX(0)';
    });

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(20px)';
        setTimeout(() => toast.remove(), 250);
    }, 3000);
}

/* ============================================================
   2. CIERRE DE MODALES
   ============================================================ */

function cerrarTodosLosModales() {
    ['modalGol', 'modalTarjeta', 'modalCambio', 'modalListaGenerico'].forEach(id => {
        const m = document.getElementById(id);
        if (m) m.style.display = 'none';
    });
}

/* ============================================================
   3. SESIÓN (localStorage)
   ============================================================ */

const CLAVE_SESION = 'acta_sesion';

function guardarSesion(usuario, rol) {
    try {
        localStorage.setItem(CLAVE_SESION, JSON.stringify({ usuario, rol }));
    } catch (e) {
        console.warn('No se pudo guardar la sesión:', e);
    }
}

function obtenerSesion() {
    try {
        const raw = localStorage.getItem(CLAVE_SESION);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

function cerrarSesion() {
    localStorage.removeItem(CLAVE_SESION);
    const badge = document.getElementById('userBadge');
    if (badge) badge.textContent = 'Árbitro: Alonsin';

    const saludo = document.getElementById('saludoUsuario');
    if (saludo) saludo.textContent = '¡Hola, Bienvenido!';

    mostrarVista('VistaInicioSesión');
    mostrarToast('Sesión cerrada', 'info');
}

/* ============================================================
   4. NAVEGACIÓN ENTRE VISTAS
   ============================================================ */

const VISTAS_PUBLICAS = ['VistaInicioSesión', 'VistaRegistro'];

function mostrarVista(idVista) {
    const vistas = document.querySelectorAll('.vista-content');

    cerrarTodosLosModales();

    vistas.forEach(v => v.classList.remove('active'));

    const vistaSeleccionada = document.getElementById(idVista);
    if (!vistaSeleccionada) {
        console.warn(`Vista no encontrada: ${idVista}`);
        return;
    }
    vistaSeleccionada.classList.add('active');

    // Navbar: mostrar/ocultar paneles
    const panelUsuario = document.querySelector('.usuario-panel');
    const panelAcceso = document.querySelector('.acceso-panel');
    const btnLoginNav = document.getElementById('btnLogin');
    const btnRegistroNav = document.getElementById('btnRegistro');

    const esPublica = VISTAS_PUBLICAS.includes(idVista);

    if (panelUsuario) panelUsuario.style.display = esPublica ? 'none' : 'flex';
    if (panelAcceso) panelAcceso.style.display = esPublica ? 'flex' : 'none';

    // Botón login/registro: ocultar el de la vista actual
    if (btnLoginNav) btnLoginNav.style.display = idVista === 'VistaInicioSesión' ? 'none' : 'inline-flex';
    if (btnRegistroNav) btnRegistroNav.style.display = idVista === 'VistaRegistro' ? 'none' : 'inline-flex';

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ============================================================
   5. INICIALIZACIÓN
   ============================================================ */

document.addEventListener('DOMContentLoaded', function () {
    const sesion = obtenerSesion();

    if (sesion) {
        // Restaurar badge y saludo
        const badge = document.getElementById('userBadge');
        if (badge) badge.textContent = `${sesion.rol}: ${sesion.usuario}`;

        const saludo = document.getElementById('saludoUsuario');
        if (saludo) saludo.textContent = `¡Hola, ${sesion.usuario}!`;

        // Ir directo al menú correspondiente
        mostrarVista(sesion.rol === 'Admin' ? 'VistaMenuAdmin' : 'VistaMenuArbitro');
    } else {
        mostrarVista('VistaInicioSesión');
    }

    // Nombre del árbitro guardado (configuración)
    const nombreGuardado = localStorage.getItem('nombreArbitroGuardado');
    if (nombreGuardado) {
        const inputNombre = document.getElementById('nombreArbitro');
        if (inputNombre) inputNombre.value = nombreGuardado;
    }
});

/* ============================================================
   6. NAVEGACIÓN DESDE EL NAVBAR
   ============================================================ */

document.getElementById('btnLogin')?.addEventListener('click', () => {
    mostrarVista('VistaInicioSesión');
});

document.getElementById('btnRegistro')?.addEventListener('click', () => {
    mostrarVista('VistaRegistro');
});

document.getElementById('cambiarRol')?.addEventListener('click', () => {
    cerrarSesion();
});

/* ============================================================
   7. NAVEGACIÓN DESDE EL HUB DE ÁRBITRO
   (solo las que NO tengan handler propio en otro archivo)
   ============================================================ */

document.getElementById('btnHubConfig')?.addEventListener('click', () => {
    mostrarVista('VistaConfig');
});

/* ============================================================
   8. BOTONES "VOLVER"
   ============================================================ */

document.querySelectorAll('.btn-volver').forEach(boton => {
    boton.addEventListener('click', () => {
        const sesion = obtenerSesion();
        const esAdmin = sesion?.rol === 'Admin';
        mostrarVista(esAdmin ? 'VistaMenuAdmin' : 'VistaMenuArbitro');
    });
});

/* ============================================================
   9. CONFIGURACIÓN
   ============================================================ */

document.getElementById('btnGuardarConfig')?.addEventListener('click', () => {
    const input = document.getElementById('nombreArbitro');
    const nombre = input?.value.trim();

    if (!nombre || nombre.length < 2) {
        mostrarToast('Ingresa un nombre válido (mínimo 2 caracteres).', 'peligro');
        input?.focus();
        return;
    }

    const badge = document.getElementById('userBadge');
    if (badge) {
        const sesion = obtenerSesion();
        badge.textContent = sesion ? `${sesion.rol}: ${nombre}` : `Árbitro: ${nombre}`;
    }

    const saludo = document.getElementById('saludoUsuario');
    if (saludo) saludo.textContent = `¡Hola, ${nombre}!`;

    localStorage.setItem('nombreArbitroGuardado', nombre);
    mostrarToast('Configuración guardada correctamente', 'exito');

    setTimeout(() => {
        const sesion = obtenerSesion();
        mostrarVista(sesion?.rol === 'Admin' ? 'VistaMenuAdmin' : 'VistaMenuArbitro');
    }, 700);
});

/* ============================================================
   10. ADMIN: CUERPO ARBITRAL (con modal en vez de alert)
   ============================================================ */

document.getElementById('btnAdminArbitros')?.addEventListener('click', async () => {
    try {
        const response = await fetch('/api/usuarios');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const usuarios = await response.json();
        if (!Array.isArray(usuarios)) throw new Error('Respuesta inesperada');

        const arbitros = usuarios.filter(u => u.rol === 'Arbitro' || u.rol === 'Árbitro');

        if (arbitros.length === 0) {
            mostrarToast('No hay árbitros registrados.', 'info');
            return;
        }

        const lista = arbitros.map(a => `• ${a.usuario}`).join('\n');
        mostrarModalLista('Cuerpo Arbitral Registrado', lista);
    } catch (error) {
        console.error('Error al obtener árbitros:', error);
        mostrarToast('No se pudo obtener la lista de árbitros.', 'peligro');
    }
});

/* ============================================================
   11. MODAL GENÉRICO PARA LISTAS
   ============================================================ */

function mostrarModalLista(titulo, contenido) {
    document.getElementById('modalListaGenerico')?.remove();

    const overlay = document.createElement('div');
    overlay.id = 'modalListaGenerico';
    overlay.className = 'modal-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.style.display = 'flex';

    // Escapamos HTML por seguridad
    const contenidoSeguro = contenido.replace(/[<>&]/g, c => ({
        '<': '&lt;',
        '>': '&gt;',
        '&': '&amp;'
    }[c]));

    overlay.innerHTML = `
        <div class="modal-contenido" style="max-width: 500px; text-align: left;">
            <h3 style="text-align: center;">${titulo}</h3>
            <pre style="
                background: rgba(255,255,255,0.06);
                border: 1px solid rgba(255,255,255,0.15);
                border-radius: 8px;
                padding: 14px;
                max-height: 300px;
                overflow-y: auto;
                font-family: monospace;
                font-size: 0.9rem;
                white-space: pre-wrap;
                margin: 0 0 16px 0;
                color: inherit;
            ">${contenidoSeguro}</pre>
            <button type="button" class="btn-modal-cancelar" id="btnCerrarModalLista">Cerrar</button>
        </div>
    `;

    document.body.appendChild(overlay);

    const cerrar = () => overlay.remove();
    overlay.querySelector('#btnCerrarModalLista').addEventListener('click', cerrar);
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) cerrar();
    });
    document.addEventListener('keydown', function escHandler(e) {
        if (e.key === 'Escape') {
            cerrar();
            document.removeEventListener('keydown', escHandler);
        }
    });
}

/* ============================================================
   12. EXPONER GLOBALES
   ============================================================ */

window.mostrarVista     = mostrarVista;
window.mostrarToast     = mostrarToast;
window.guardarSesion    = guardarSesion;
window.obtenerSesion    = obtenerSesion;
window.cerrarSesion     = cerrarSesion;