/* ============================================================
   REGISTRO — registro.js
   - Validación local (usuario >= 3, clave >= 8)
   - Estado de carga en el botón
   - Mensajes inline (rojo error / verde éxito)
   - Sin alert(), sin listeners duplicados
   ============================================================ */

const formRegistro = document.getElementById('formRegistro');

if (formRegistro) {
    const inputUsuario = document.getElementById('inputUsuarioRegistro');
    const inputPassword = document.getElementById('inputPasswordRegistro');
    const errorRegistro = document.getElementById('errorRegistro');
    const btnSubmit = formRegistro.querySelector('button[type="submit"]');

    // ---------- Helpers de mensajes ----------
    function mostrarError(mensaje) {
        if (!errorRegistro) return;
        errorRegistro.textContent = mensaje;
        errorRegistro.hidden = false;
        errorRegistro.classList.remove('exito');
    }

    function mostrarExito(mensaje) {
        if (!errorRegistro) return;
        errorRegistro.textContent = mensaje;
        errorRegistro.hidden = false;
        errorRegistro.classList.add('exito');
    }

    function ocultarMensaje() {
        if (!errorRegistro) return;
        errorRegistro.hidden = true;
        errorRegistro.classList.remove('exito');
    }

    // ---------- Estado de carga ----------
    function setCargando(cargando) {
        if (!btnSubmit) return;
        btnSubmit.disabled = cargando;
        btnSubmit.textContent = cargando ? 'Registrando…' : 'Registrarse';
        btnSubmit.style.opacity = cargando ? '0.7' : '1';
        btnSubmit.style.cursor = cargando ? 'wait' : 'pointer';
    }

    // ---------- Validación local ----------
    function validarFormulario() {
        const usuario = inputUsuario.value.trim();
        const clave = inputPassword.value;

        if (usuario.length < 3) {
            mostrarError('El usuario debe tener al menos 3 caracteres.');
            inputUsuario.focus();
            return null;
        }

        if (clave.length < 8) {
            mostrarError('La contraseña debe tener al menos 8 caracteres.');
            inputPassword.focus();
            return null;
        }

        return { usuario, clave };
    }

    // ---------- Submit ----------
    formRegistro.addEventListener('submit', async function (e) {
        e.preventDefault();

        ocultarMensaje();

        const datos = validarFormulario();
        if (!datos) return;

        setCargando(true);

        try {
            const response = await fetch('/api/registro', {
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

            // ---------- Error del servidor ----------
            if (!response.ok) {
                if (response.status === 409) {
                    mostrarError('Ese usuario ya está registrado. Prueba con otro.');
                } else {
                    mostrarError(resultado.mensaje || 'No fue posible registrar el usuario.');
                }
                setCargando(false);
                return;
            }

            // ---------- Éxito ----------
            mostrarExito(resultado.mensaje || '¡Cuenta creada! Redirigiendo al login…');
            formRegistro.reset();

            // Pequeña pausa para que el usuario vea el mensaje
            setTimeout(() => {
                if (typeof mostrarVista === 'function') {
                    mostrarVista('VistaInicioSesión');
                }
                ocultarMensaje();
                setCargando(false);

                // Autocompletar el usuario en el form de login
                const inputLoginUsuario = document.getElementById('inputUsuario');
                if (inputLoginUsuario && datos.usuario) {
                    inputLoginUsuario.value = datos.usuario;
                    document.getElementById('inputPassword')?.focus();
                }
            }, 1400);

        } catch (error) {
            console.error('No se pudo conectar con la API:', error);
            mostrarError('No se pudo conectar con el servidor. Inténtelo más tarde.');
            setCargando(false);
        }
    });

    // ---------- Limpiar mensaje al escribir ----------
    inputUsuario?.addEventListener('input', ocultarMensaje);
    inputPassword?.addEventListener('input', ocultarMensaje);
}