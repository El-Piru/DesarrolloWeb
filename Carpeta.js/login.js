/* ============================================================
   LOGIN — login.js
   - Usa mostrarToast() (definido en app.js)
   - Guarda sesión con guardarSesion() (definido en app.js)
   - Distingue error de red vs credenciales inválidas
   - Estado de carga en el botón
   - Validación local antes de llamar al backend
   - Sin alert(), sin listeners duplicados
   ============================================================ */

const formLogin = document.getElementById('formLogin');

if (formLogin) {
    const inputUsuario = document.getElementById('inputUsuario');
    const inputPassword = document.getElementById('inputPassword');
    const errorLogin = document.getElementById('errorLogin');
    const btnSubmit = formLogin.querySelector('button[type="submit"]');

    // ---------- Helpers de mensajes ----------
    function mostrarError(mensaje) {
        if (!errorLogin) return;
        errorLogin.textContent = mensaje;
        errorLogin.hidden = false;
    }

    function ocultarError() {
        if (!errorLogin) return;
        errorLogin.hidden = true;
    }

    // ---------- Estado de carga del botón ----------
    function setCargando(cargando) {
        if (!btnSubmit) return;
        btnSubmit.disabled = cargando;
        btnSubmit.textContent = cargando ? 'Verificando…' : 'Iniciar Sesión';
        btnSubmit.style.opacity = cargando ? '0.7' : '1';
        btnSubmit.style.cursor = cargando ? 'wait' : 'pointer';
    }

    // ---------- Validación local ----------
    function validarFormulario() {
        const usuario = inputUsuario.value.trim();
        const clave = inputPassword.value;

        if (!usuario) {
            mostrarError('Ingresa tu usuario.');
            inputUsuario.focus();
            return null;
        }

        if (!clave) {
            mostrarError('Ingresa tu contraseña.');
            inputPassword.focus();
            return null;
        }

        return { usuario, clave };
    }

    // ---------- Submit ----------
    formLogin.addEventListener('submit', async function (e) {
        e.preventDefault();

        ocultarError();

        const datos = validarFormulario();
        if (!datos) return;

        setCargando(true);

        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(datos)
            });

            let resultado = {};
            try {
                resultado = await response.json();
            } catch {
                resultado = { mensaje: 'Respuesta inválida del servidor.' };
            }

            // ---------- Credenciales incorrectas (401) u otro error del server ----------
            if (!response.ok) {
                if (response.status === 401) {
                    mostrarError('Usuario o clave incorrectos.');
                } else {
                    mostrarError(resultado.mensaje || 'No fue posible iniciar sesión.');
                }
                setCargando(false);
                return;
            }

            // ---------- Login exitoso ----------
            const usuario = resultado.usuario || datos.usuario;
            const rol = resultado.rol || 'Árbitro';

            // Guardar sesión en localStorage
            if (typeof guardarSesion === 'function') {
                guardarSesion(usuario, rol);
            }

            // Actualizar badge del navbar
            const badge = document.getElementById('userBadge');
            if (badge) badge.textContent = `${rol}: ${usuario}`;

            // Actualizar saludo del menú
            const saludo = document.getElementById('saludoUsuario');
            if (saludo) saludo.textContent = `¡Hola, ${usuario}!`;

            // Toast de bienvenida
            if (typeof mostrarToast === 'function') {
                mostrarToast(`Bienvenido, ${usuario}`, 'exito');
            }

            // Limpiar form
            formLogin.reset();

            // Redirigir según rol
            const vistaDestino = rol === 'Admin' ? 'VistaMenuAdmin' : 'VistaMenuArbitro';
            if (typeof mostrarVista === 'function') {
                mostrarVista(vistaDestino);
            }

            setCargando(false);

        } catch (error) {
            console.error('No se pudo conectar con la API:', error);
            mostrarError('No se pudo conectar con el servidor. Inténtelo más tarde.');
            setCargando(false);
        }
    });

    // ---------- Limpiar error al escribir ----------
    inputUsuario?.addEventListener('input', ocultarError);
    inputPassword?.addEventListener('input', ocultarError);
}