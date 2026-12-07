# Acta Digital para Árbitros de Fútbol

El proyecto corresponde a una aplicación web destinada a registrar digitalmente los acontecimientos que ocurren durante los partidos de fútbol, facilitando la labor de los árbitros y la administración de los encuentros.

En esta etapa, el proyecto integra un frontend desarrollado con HTML, CSS y JavaScript, utilizando **Alpine.js** para proporcionar dinamismo a la interfaz. Además, incorpora una **API desarrollada con Express**, conectada a **MongoDB** para gestionar la persistencia total del sistema. Para proteger las contraseñas se utiliza **Bcrypt**, y para la seguridad de las rutas se implementa **JSON Web Tokens (JWT)**.

---

# Tecnologías usadas

**HTML, CSS y JavaScript:** Utilizados para la estructura, el diseño visual (con variables para modo claro/oscuro y diseño responsive) y la lógica del cliente.

**Alpine.js:** Utilizado para la reactividad de la interfaz (búsqueda de equipos, modales, notificaciones flotantes "toasts").

**Node.js y Express:** Plataforma y framework del backend para construir la API.

**MongoDB:** Base de datos NoSQL (base de datos `curso_web`). Se utilizan las colecciones `usuarios`, `partidos` y `equipos`.

**Bcrypt:** Para el hashing de contraseñas (`bcrypt.hash()` con costo 12) y verificación (`bcrypt.compare()`).

**JSON Web Tokens (JWT):** Para autenticar usuarios y autorizar el acceso a las rutas protegidas mediante un token firmado con vencimiento de 2 horas.

**Nginx y PM2:** Nginx actúa como proxy inverso (sirve el frontend y redirige `/api/` a Express). PM2 mantiene vivo el proceso de la API.

---

# Estructura de carpetas

1. **index.html:** Estructura principal de la página con todas las vistas.
2. **Style.css:** Estilos visuales y diseño responsive.
3. **equipos.json:** Equipos base de solo lectura.
4. **server.js:** Backend con Express, rutas de la API, middlewares de JWT y conexión a MongoDB.
5. **Carpeta.js:** Directorio con los archivos JavaScript del frontend (app.js, login.js, equipos.js, partidos.js, PartidosEnVivo.js, actas.js, registro.js).

---

# Sobre JSON, Alpine y Persistencia en MongoDB

El archivo **equipos.json** contiene 8 equipos base. Alpine.js permite buscarlos y visualizarlos.

**Persistencia (MongoDB):**
A diferencia de versiones anteriores, **toda la información dinámica ahora persiste en MongoDB**:
*   **usuarios:** Guarda credenciales (hash), rol (Admin/Árbitro) y estado.
*   **equipos:** Guarda los clubes creados por cada usuario. Incluye un campo `usuarioId` (ObjectId) para aislar los datos.
*   **partidos:** Guarda el historial de encuentros, goles e incidencias. También se aísla mediante `usuarioId`.

---

# Arquitectura, Autorización y Rutas de la API

La aplicación usa una arquitectura cliente-servidor. El frontend se comunica con la API mediante `fetch()`. 
La API escucha en `127.0.0.1:3000` (protegido por Nginx).

### Flujo de JWT y Autorización
1. El usuario hace login (`POST /api/login`).
2. El servidor verifica con bcrypt y emite un JWT firmado con la variable de entorno `JWT_SECRET`.
3. El frontend guarda el token en `sessionStorage` y lo envía en cada petición en la cabecera `Authorization: Bearer <token>`.
4. El middleware `autenticar` verifica el token. Si falta o es inválido, responde **HTTP 401**.
5. **Autorización estricta:** Las rutas extraen el `id` del token y filtran las consultas en MongoDB por `usuarioId`. Un árbitro jamás puede ver ni modificar los datos de otro. El rol `Admin` tiene permisos globales.

### Rutas de la API

**Rutas Públicas:**
*   `POST /api/registro`: Registra un usuario con rol "Árbitro".
*   `POST /api/login`: Valida credenciales y retorna el JWT.

**Rutas Protegidas (Requieren JWT):**
*   `GET /api/usuarios`: (Solo Admin) Lista de usuarios.
*   `DELETE /api/usuarios/:id`: (Solo Admin) Elimina usuario y sus datos.
*   `DELETE /api/cuenta`: (Árbitro) Elimina su propia cuenta validando la contraseña.
*   `GET /api/partidos`: Obtiene los partidos (Admin ve todos, Árbitro solo los suyos).
*   `POST /api/partidos`: Crea un partido.
*   `PUT /api/partidos/:id`: Actualiza estado, goles e incidencias (solo el dueño).
*   `PUT /api/partidos/:id/suspender`: (Solo Admin) Suspende un partido.
*   `DELETE /api/partidos`: (Solo Admin) Reinicia el torneo (borra todos los partidos).
*   `GET /api/equipos` y `POST /api/equipos`: Consulta y creación de clubes propios.

---

# Despliegue y configuración

**Variables de Entorno requeridas en el servidor:**
*   `MONGODB_URI`: URI de conexión local (`mongodb://127.0.0.1:27017`).
*   `JWT_SECRET`: Clave secreta para firmar el token (almacenada en `~/api-usuarios/.jwt_secret` con permisos `600`). **No está en el repositorio**.

**Comandos de PM2 para la API:**
*   **Iniciar:** `JWT_SECRET=$(cat ~/api-usuarios/.jwt_secret) pm2 start server.js --name api-usuarios`
*   **Reiniciar:** `JWT_SECRET=$(cat ~/api-usuarios/.jwt_secret) pm2 restart api-usuarios --update-env`
*   **Detener:** `pm2 stop api-usuarios`
*   **Ver logs:** `pm2 logs api-usuarios`

---

# Pruebas y Resultados

Siguiendo los requerimientos de la evaluación, se realizaron las siguientes pruebas en el entorno de producción:

*   **[X] Registro y login válidos e inválidos:** El registro exige usuarios >3 caracteres y claves >8. El login inválido devuelve HTTP 401 y muestra un mensaje claro. Validado.
*   **[X] Rechazo de rutas sin JWT:** Al hacer `fetch('/api/partidos')` sin token, la API responde `HTTP 401 Unauthorized`. Validado.
*   **[X] Rechazo de token vencido o inválido:** Modificar un token o esperar su expiración redirige al login y borra la sesión. Validado.
*   **[X] Aislamiento de usuarios:** La cuenta `prueba1` no ve ni puede modificar los partidos o equipos de `prueba2`. El servidor filtra estrictamente por `usuarioId`. Validado.
*   **[X] Persistencia tras reinicio:** Se crearon partidos, se reinició la API con `pm2 restart`, y los datos continuaron visibles desde MongoDB. Validado.
*   **[X] Comunicación por Nginx:** El frontend en `http://34.192.39.49` se comunica con la API usando rutas relativas `/api/...`, las cuales son redirigidas internamente por Nginx hacia el puerto 3000. Validado.

---

# IP utilizada
**Elastic IP:** 44.210.14.157
