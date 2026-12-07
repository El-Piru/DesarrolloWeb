document.addEventListener('alpine:init', () => {
    Alpine.store('equipos', {
        lista: [],
        cargando: true,
        error: '',

        async init() {
            try {
                const response = await fetch('equipos.json');
                if (!response.ok) throw new Error('Error al cargar equipos base');
                this.lista = await response.json();
            } catch (error) {
                this.error = 'Error al cargar los datos de los equipos';
                console.error(error);
            } finally {
                this.cargando = false;
            }
            if (sessionStorage.getItem('token')) {
                await this.cargarPropios();
            }
        },

        async cargarPropios() {
            try {
                const response = await fetchConToken('/api/equipos');
                if (!response || !response.ok) return;
                const propios = await response.json();
                this.lista = this.lista.filter(e => !e._propio);
                propios.forEach(p => {
                    this.lista.push({
                        id: p._id,
                        nombre: p.nombre,
                        jugadores: p.jugadores,
                        _propio: true
                    });
                });
            } catch (error) {
                console.error('Error al cargar equipos propios:', error);
            }
        }
    });
});

function equipos() {
    return {
        datosEquipos: [],
        busqueda: '',
        mostrarAyuda: false,
        nuevoNombre: '',
        nuevosJugadores: '',
        mensajeError: '',
        mensajeExito: '',

        get equiposFiltrados() {
            const textoBusqueda = this.busqueda.trim().toLowerCase();
            const lista = this.$store.equipos.lista;
            if (textoBusqueda === '') {
                return lista;
            }
            return lista.filter(equipo =>
                equipo.nombre.toLowerCase().includes(textoBusqueda) ||
                equipo.jugadores.some(jugador => jugador.toLowerCase().includes(textoBusqueda))
            );
        },
        async agregarEquipo() {
            this.mensajeExito = '';
            this.mensajeError = '';

            if (this.nuevoNombre.trim() === '' || this.nuevosJugadores.trim() === '') {
                this.mensajeError = 'Es obligatorio completar todos los campos.';
                return;
            }

            const nombreLimpio = this.nuevoNombre.trim().toLowerCase();
            const existe = this.$store.equipos.lista.some(
                e => e.nombre.toLowerCase() === nombreLimpio
            );
            if (existe) {
                this.mensajeError = `El club "${this.nuevoNombre.trim()}" ya existe.`;
                return;
            }

            const jugadores = this.nuevosJugadores.split(',').map(j => j.trim()).filter(j => j !== '');
            if (jugadores.length === 0) {
                this.mensajeError = 'Debes ingresar al menos un jugador.';
                return;
            }

            try {
                const response = await fetchConToken('/api/equipos', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ nombre: this.nuevoNombre.trim(), jugadores })
                });
                if (!response) return;
                const resultado = await response.json();
                if (!response.ok) {
                    this.mensajeError = resultado.mensaje || 'No se pudo crear el club.';
                    return;
                }
                this.$store.equipos.lista.push({
                    id: resultado._id,
                    nombre: resultado.nombre,
                    jugadores: resultado.jugadores,
                    _propio: true
                });
                this.mensajeExito = `¡Club "${resultado.nombre}" agregado con éxito!`;
                this.nuevoNombre = '';
                this.nuevosJugadores = '';

                setTimeout(() => {
                    this.mensajeExito = '';
                }, 4000);
            } catch (error) {
                console.error('Error al crear equipo:', error);
                this.mensajeError = 'No se pudo crear el club. Inténtelo más tarde.';
            }
        }
    }
}
document.getElementById('btnHubEquipos')?.addEventListener('click', async function () {
    mostrarVista('VistaEquipos');
    if (window.Alpine && Alpine.store('equipos')) {
        await Alpine.store('equipos').cargarPropios();
    }
});