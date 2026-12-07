const formLogin = document.getElementById('formLogin');

if (formLogin) {
    const inputUsuario = document.getElementById('inputUsuario');
    const inputPassword = document.getElementById('inputPassword');
    const errorLogin = document.getElementById('errorLogin');
    const btnSubmit = formLogin.querySelector('button[type="submit"]');

    function setCargando(cargando) {
        if (!btnSubmit) return;
        btnSubmit.disabled = cargando;
        btnSubmit.textContent = cargando ? 'Verificando…' : 'Iniciar Sesión';
    }

    formLogin.addEventListener('submit', async function (e) {
        e.preventDefault();
        errorLogin.hidden = true;
        setCargando(true);

        const usuario = inputUsuario.value.trim();
        const clave = inputPassword.value;

        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ usuario, clave })
            });
            const resultado = await response.json();

            if (!response.ok) {
                errorLogin.textContent = resultado.mensaje || 'No fue posible iniciar sesión.';
                errorLogin.hidden = false;
                setCargando(false);
                return;
            }

            // Guardar Token y datos de sesión
            sessionStorage.setItem('token', resultado.token);
            sessionStorage.setItem('usuario', resultado.usuario);
            sessionStorage.setItem('rol', resultado.rol);
            
            // Actualizar interfaz
            document.getElementById('userBadge').innerText = `${resultado.rol}: ${resultado.usuario}`;
            const saludo = document.getElementById('saludoUsuario');
            if (saludo) saludo.innerText = `¡Hola, ${resultado.usuario}!`;

            mostrarToast(`Bienvenido, ${resultado.usuario}`, 'exito');

            // Cargar datos de Mongo
            await cargarPartidos();
            if (window.Alpine && Alpine.store('equipos')) {
                await Alpine.store('equipos').cargarPropios();
            }

            formLogin.reset();
            if (resultado.rol === 'Admin') {
                mostrarVista('VistaMenuAdmin');
            } else {
                mostrarVista('VistaMenuArbitro');
            }
        } catch (error) {
            console.error('No se pudo conectar con la API:', error);
            errorLogin.textContent = 'No se pudo conectar con el servidor.';
            errorLogin.hidden = false;
        } finally {
            setCargando(false);
        }
    });

    inputUsuario?.addEventListener('input', () => errorLogin.hidden = true);
    inputPassword?.addEventListener('input', () => errorLogin.hidden = true);
}

document.getElementById('cerrarSesion')?.addEventListener('click', function () {
    sessionStorage.removeItem('token');
    limpiarEstadoPartidos();
    if (window.Alpine && Alpine.store('equipos')) {
        Alpine.store('equipos').lista = Alpine.store('equipos').lista.filter(e => !e._propio);
    }
    document.getElementById('userBadge').innerText = '';
    mostrarToast('Sesión cerrada', 'info');
    mostrarVista('VistaInicioSesión');
});