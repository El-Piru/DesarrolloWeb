const vistas = document.querySelectorAll('.vista-content');


function mostrarVista(idVista) {
    vistas.forEach(function(vista) {
        vista.classList.remove('active');
    });

    const vistaSeleccionada = document.getElementById(idVista);
    if (vistaSeleccionada) {
        vistaSeleccionada.classList.add('active');
    }

    const panelUsuario = document.querySelector('.usuario-panel');
    const panelAcceso = document.querySelector('.acceso-panel');
    const login = document.getElementById('btnLogin');
    const registro = document.getElementById('btnRegistro');
    if (idVista === 'VistaInicioSesión' || idVista === 'VistaRegistro') {
        if (panelUsuario) {
            panelUsuario.style.display = 'none';
        }
        if (panelAcceso) {
            panelAcceso.style.display = 'flex';
        }
    } else {
        if (panelUsuario) {
            panelUsuario.style.display = 'flex';
        }
        if (panelAcceso) {
            panelAcceso.style.display = 'none';
        }
    }
    switch (idVista) {
        case 'VistaInicioSesión':
            document.getElementById('formLogin')?.reset();
            login.style.display = 'none';
            registro.style.display = 'inline-flex';
            break;
        case 'VistaRegistro':
            registro.style.display = 'none';
            login.style.display = 'inline-flex';
            break;
    }
}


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
        alert('Su sesión ha expirado. Por favor, inicia sesión nuevamente.');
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
        if (!response.ok) {
            throw new Error('No se pudo obtener la lista de árbitros.');
        }

        const usuarios = await response.json();
        const arbitros = usuarios.filter(u => u.rol === 'Árbitro');

        contenedor.textContent = '';
        if (arbitros.length === 0) {
            contenedor.textContent = 'No hay árbitros registrados.';
            return;
        }

        arbitros.forEach(function(a) {
            const fila = document.createElement('div');
            fila.className = 'fila-arbitro';

            const nombre = document.createElement('span');
            nombre.textContent = a.usuario;
            nombre.className = 'nombre-arbitro';

            const btnDatos = document.createElement('button');
            btnDatos.textContent = 'Borrar Datos';
            btnDatos.onclick = function() { borrarDatosUsuario(a._id, a.usuario); };
            btnDatos.className = 'btn-arbitro-datos';

            const btnCuenta = document.createElement('button');
            btnCuenta.textContent = 'Borrar Cuenta';
            btnCuenta.onclick = function() { borrarCuentaUsuario(a._id, a.usuario); };
            btnCuenta.className = 'btn-arbitro-cuenta';

            fila.append(nombre, btnDatos, btnCuenta);
            contenedor.appendChild(fila);
        });
    } catch (error) {
        console.error('Error al cargar árbitros:', error);
        alert('No se pudo cargar la lista de árbitros. Inténtelo más tarde.');
    }
}


async function borrarDatosUsuario(id, usuario) {
    if (!confirm(`¿Estás seguro de borrar los datos de ${usuario}? Esta acción no se puede deshacer.`)) return;
    try {
        const response = await fetchConToken(`/api/usuarios/${id}/datos`, { method: 'DELETE' });
        if (!response) return;
        const resultado = await response.json();
        alert(resultado.mensaje);
        if (response.ok) cargarArbitros();
    } catch (error) {
        console.error('Error al borrar datos del usuario:', error);
        alert('No se pudieron borrar los datos del usuario. Inténtelo más tarde.');
    }
}


async function borrarCuentaUsuario(id, usuario) {
    if (!confirm(`¿Estás seguro de borrar la cuenta de ${usuario}? Esta acción no se puede deshacer.`)) return;
    try {
        const response = await fetchConToken(`/api/usuarios/${id}`, { method: 'DELETE' });
        if (!response) return;
        const resultado = await response.json();
        alert(resultado.mensaje);
        if (response.ok) cargarArbitros();
    } catch (error) {
        console.error('Error al borrar cuenta del usuario:', error);
        alert('No se pudo borrar la cuenta del usuario. Inténtelo más tarde.');
    }
}


document.getElementById('btnEliminarCuenta')?.addEventListener('click', async function() {
    const inputClave = document.getElementById('inputClaveEliminar');
    const clave = inputClave.value;
    if (!clave) {
        alert('Escribe tu clave para confirmar la eliminación de la cuenta.');
        return;
    }
    if (!confirm('¿Estás seguro de que deseas eliminar tu cuenta? Esta acción no se puede deshacer.')) return;

    try {
        const response = await fetchConToken('/api/cuenta', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ clave })
        });
        if (!response) return;
        const resultado = await response.json();
        alert(resultado.mensaje);
        if (!response.ok) return;

        sessionStorage.removeItem('token');
        localStorage.removeItem('nombreArbitroGuardado');
        document.getElementById('userBadge').innerText = '';
        inputClave.value = '';
        mostrarVista('VistaInicioSesión');
    } catch (error) {
        console.error('Error al eliminar la cuenta:', error);
        alert('No se pudo eliminar la cuenta. Inténtelo más tarde.');
    }
});


document.addEventListener('DOMContentLoaded', function() {
    mostrarVista('VistaInicioSesión');

    const nombreGuardado = localStorage.getItem('nombreArbitroGuardado');
    if (nombreGuardado) {
        const userBadge = document.getElementById('userBadge');
        if (userBadge) userBadge.innerText = `Árbitro: ${nombreGuardado}`;

        const saludo = document.getElementById('saludoUsuario');
        if (saludo) saludo.innerText = `¡Hola, ${nombreGuardado}!`;
    }
});


document.getElementById('btnHubConfig')?.addEventListener('click', function() {
    mostrarVista('VistaConfig');
});


const btnGuardarConfig = document.getElementById('btnGuardarConfig');
if (btnGuardarConfig) {
    btnGuardarConfig.addEventListener('click', function() {
        const nombre = document.getElementById('nombreArbitro').value.trim();
        if (!nombre) {
            alert('Por favor, ingresa un nombre válido.');
            return;
        }

        document.getElementById('userBadge').innerText = `Árbitro: ${nombre}`;
        const saludo = document.getElementById('saludoUsuario');
        if (saludo) {
            saludo.innerText = `¡Hola, ${nombre}!`;
        }

        localStorage.setItem('nombreArbitroGuardado', nombre);
        alert('¡Configuración y perfil guardados correctamente!');
        mostrarVista('VistaMenuArbitro');
    });
}


document.getElementById('btnAdminArbitros')?.addEventListener('click', function() {
    mostrarVista('VistaCuerpoArbitral');
    cargarArbitros();
});

const botonesVolver = document.querySelectorAll('.btn-volver');
botonesVolver.forEach(function(boton) {
    boton.addEventListener('click', function() {
        const badge = document.getElementById('userBadge')?.innerText || '';
        if (badge.startsWith('Admin:')) {
            mostrarVista('VistaMenuAdmin');
        } else {
            mostrarVista('VistaMenuArbitro');
        }
    });
});