const inicioSesion = document.getElementById('formLogin');
if (inicioSesion) {
    inicioSesion.addEventListener('submit', async function(e) {
        e.preventDefault();

        const errorLogin = document.getElementById('errorLogin');
        errorLogin.hidden = true;

        const usuario = document.getElementById('inputUsuario').value.trim();
        const clave = document.getElementById('inputPassword').value;

        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ usuario, clave })
            });
            const resultado = await response.json();
            
            if(!response.ok) {
                alert(resultado.mensaje || 'No fue posible iniciar sesión.');
                return;
            }
            sessionStorage.setItem('token', resultado.token);
            document.getElementById('userBadge').innerText = `${resultado.rol}: ${resultado.usuario}`;
            
            alert('Inicio de sesión exitoso. Bienvenido ' + resultado.usuario + '!');
            
            await cargarPartidos();
            if (window.Alpine && Alpine.store('equipos')) {
                await Alpine.store('equipos').cargarPropios();
            }

            if(resultado.rol === 'Admin') {
                mostrarVista('VistaMenuAdmin');
            } else{
                mostrarVista('VistaMenuArbitro');
            }
        } catch (error) {
            console.error('No se pudo conectar con la API:', error);
            errorLogin.hidden = false;
        }
    });
}

const btnCerrarSesion = document.getElementById('cerrarSesion');
if (btnCerrarSesion) {
    btnCerrarSesion.addEventListener('click', function() {
        sessionStorage.removeItem('token');
        mostrarVista('VistaInicioSesión');
        limpiarEstadoPartidos();
        if (window.Alpine && Alpine.store('equipos')) {
            Alpine.store('equipos').lista = Alpine.store('equipos').lista.filter(e => !e._propio);
        }
        document.getElementById('userBadge').innerText = '';
    });
}

document.getElementById('btnRegistro')?.addEventListener('click', function() {
    mostrarVista('VistaRegistro');
});