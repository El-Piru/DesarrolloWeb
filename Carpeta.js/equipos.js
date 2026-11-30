/* ============================================================
   EQUIPOS — equipos.js
   Fix crítico:
   - `cargado` → `cargando` (typo que rompía el estado)
   - Llamar `init()` desde `alpine:initialized` (Alpine NO lo hace solo)
   - Fallback de store si falla la carga
   - Mejor validación en `agregarEquipo()`
   ============================================================ */

/* ---------- Store de Alpine ---------- */

document.addEventListener('alpine:init', () => {
    Alpine.store('equipos', {
        lista: [],
        cargando: true,
        error: '',

        async init() {
            this.cargando = true;
            this.error = '';
            try {
                const response = await fetch('equipos.json');
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                const datos = await response.json();
                if (!Array.isArray(datos)) throw new Error('Formato inválido');
                this.lista = datos;
            } catch (error) {
                console.error('Error al cargar equipos:', error);
                this.error = 'Error al cargar los datos de los equipos';
            } finally {
                this.cargando = false;
            }
        }
    });
});

/* Alpine 3 NO ejecuta init() automáticamente en stores.
   Hay que llamarlo después de que Alpine arranque. */
document.addEventListener('alpine:initialized', () => {
    Alpine.store('equipos').init();
});

/* ---------- Componente Alpine para la vista de equipos ---------- */

function equipos() {
    return {
        busqueda: '',
        nuevoNombre: '',
        nuevosJugadores: '',
        mensajeError: '',
        mensajeExito: '',

        get equiposFiltrados() {
            const texto = this.busqueda.trim().toLowerCase();
            const lista = this.$store.equipos.lista;

            if (!texto) return lista;

            return lista.filter(equipo =>
                equipo.nombre.toLowerCase().includes(texto) ||
                equipo.jugadores.some(j => j.toLowerCase().includes(texto))
            );
        },

        agregarEquipo() {
            this.mensajeExito = '';
            this.mensajeError = '';

            const nombre = this.nuevoNombre.trim();
            const jugadoresRaw = this.nuevosJugadores.trim();

            // Validaciones
            if (!nombre) {
                this.mensajeError = 'El nombre del club es obligatorio.';
                return;
            }
            if (nombre.length < 2) {
                this.mensajeError = 'El nombre debe tener al menos 2 caracteres.';
                return;
            }
            if (!jugadoresRaw) {
                this.mensajeError = 'Debes ingresar al menos un jugador.';
                return;
            }

            const jugadores = jugadoresRaw
                .split(',')
                .map(j => j.trim())
                .filter(j => j !== '');

            if (jugadores.length === 0) {
                this.mensajeError = 'Debes ingresar al menos un jugador válido.';
                return;
            }

            // ¿Duplicado?
            const existe = this.$store.equipos.lista.some(
                e => e.nombre.toLowerCase() === nombre.toLowerCase()
            );
            if (existe) {
                this.mensajeError = `El club "${nombre}" ya existe.`;
                return;
            }

            // Agregar
            const nuevoClub = {
                id: Date.now(),
                nombre,
                jugadores
            };

            this.$store.equipos.lista.push(nuevoClub);
            this.mensajeExito = `¡Club "${nuevoClub.nombre}" agregado con ${jugadores.length} jugador(es)!`;

            // Limpiar form
            this.nuevoNombre = '';
            this.nuevosJugadores = '';

            // Auto-ocultar mensaje de éxito
            setTimeout(() => {
                this.mensajeExito = '';
            }, 4000);
        }
    };
}

/* ---------- Navegación desde el hub ---------- */

document.getElementById('btnHubEquipos')?.addEventListener('click', () => {
    if (typeof mostrarVista === 'function') {
        mostrarVista('VistaEquipos');
    }
});

/* ---------- Exponer componente globalmente ---------- */

window.equipos = equipos;