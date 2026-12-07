# Acta Digital para Árbitros de Fútbol

El proyecto corresponde a una aplicación web destinada a registrar digitalmente los acontecimientos que ocurren durante los partidos de fútbol, facilitando la labor de los árbitros y la administración de los encuentros.

En esta etapa, el proyecto integra un frontend desarrollado con HTML, CSS y JavaScript, utilizando **Alpine.js** para proporcionar dinamismo a la interfaz. Además, incorpora una **API desarrollada con Express**, conectada a **MongoDB** para gestionar el registro y el inicio de sesión de usuarios. Para proteger las contraseñas se utiliza **Bcrypt**, evitando almacenarlas directamente como texto plano.

---

# Tecnologías usadas

**HTML:** Lenguaje de marcado utilizado para crear la estructura base de la página, incorporando formularios, botones, textos y las distintas vistas de la aplicación.

**CSS:** Hojas de estilo utilizadas para darle aspecto visual a la página, definiendo colores, tamaños, posiciones y distribución de los elementos.

**JavaScript:** Lenguaje de programación utilizado para darle lógica e interactividad a la aplicación. Se encarga de gestionar las distintas funcionalidades y comunicarse con la API mediante `fetch()`.

**JSON:** Formato de texto ligero utilizado para almacenar e intercambiar datos. En este proyecto se utiliza para almacenar los datos iniciales de los equipos y para intercambiar información entre el frontend y el backend.

**Alpine.js:** Librería de JavaScript utilizada para darle dinamismo y reactividad a la interfaz directamente desde HTML. En este proyecto se utiliza principalmente en la sección de equipos, permitiendo visualizar, buscar y agregar equipos mediante componentes reactivos.

**Node.js y Express:** Node.js permite ejecutar JavaScript del lado del servidor, mientras que Express se utiliza para construir la API y gestionar las solicitudes HTTP relacionadas con el registro, inicio de sesión y consulta de usuarios.

**MongoDB:** Base de datos NoSQL utilizada para almacenar y gestionar la información de los usuarios registrados. Se utiliza la base de datos `curso_web` y la colección `usuarios`.

**Bcrypt:** Librería utilizada para proteger las contraseñas mediante hashing. En este proyecto se utiliza `bcrypt.hash()` con un factor de costo de 12 para almacenar las contraseñas de forma segura, y `bcrypt.compare()` para verificar las credenciales durante el inicio de sesión.

---

# Estructura de carpetas

El proyecto se encuentra organizado en distintos archivos para separar la estructura visual, los estilos, la lógica del frontend y el funcionamiento del servidor. Los archivos JavaScript del frontend se encuentran agrupados en una carpeta independiente, donde cada uno se encarga de una funcionalidad específica.

La estructura corresponde a:

1. **index.html:** Archivo HTML que contiene la estructura principal de la página, incluyendo textos, formularios de registro e inicio de sesión, botones y las distintas vistas de la aplicación.

2. **Style.css:** Archivo CSS encargado de definir el diseño visual y la distribución de los elementos presentes en `index.html`.

3. **equipos.json:** Archivo JSON que almacena los datos iniciales de ocho equipos, incluyendo sus identificadores, nombres y jugadores.

4. **server.js:** Archivo principal del backend. Configura el servidor Express, establece la conexión con MongoDB, crea el índice único para los nombres de usuario y define las rutas de la API.

5. **Carpeta.js:** Directorio que contiene los archivos JavaScript del frontend, organizados según las funcionalidades de la aplicación:
   - **actas.js:** Contiene la lógica relacionada con la visualización de las actas de los partidos finalizados.
   - **app.js:** Gestiona la navegación entre las distintas vistas y las configuraciones generales de la aplicación.
   - **equipos.js:** Contiene la lógica para obtener, visualizar, buscar y agregar equipos, trabajando en conjunto con Alpine.js.
   - **login.js:** Gestiona el envío del formulario de inicio de sesión y la comunicación con la API para validar las credenciales.
   - **registro.js:** Gestiona el envío del formulario de registro de nuevos usuarios hacia la API.
   - **partidos.js:** Contiene la lógica para crear, programar, visualizar y administrar los partidos.
   - **PartidosEnVivo.js:** Gestiona el cronómetro y el registro de acontecimientos durante los encuentros, como goles, tarjetas y sustituciones.

---

# Sobre JSON, Alpine y Persistencia en MongoDB

El archivo **equipos.json** contiene los datos iniciales de ocho equipos, cada uno con su identificador, nombre y un arreglo con los nombres de sus jugadores.

Para obtener esta información, se utiliza `fetch()` desde el archivo `equipos.js`, permitiendo cargar los datos y mostrarlos en la interfaz. Mediante Alpine.js se implementa una búsqueda dinámica que permite filtrar los equipos y jugadores por sus nombres, sin distinguir entre mayúsculas y minúsculas.

Además, Alpine.js permite gestionar la incorporación de nuevos equipos mediante un formulario. Los equipos agregados se incorporan al estado de la aplicación durante su ejecución.

Por otra parte, MongoDB se utiliza para almacenar la información de los usuarios registrados. El servidor establece una conexión con la base de datos `curso_web` y trabaja con la colección `usuarios`.

Cada usuario registrado contiene información como su nombre de usuario, nombre normalizado, contraseña protegida mediante hashing, estado de actividad, rol y fecha de creación.

Para evitar registros duplicados, el servidor crea un índice único sobre el campo `usuarioNormalizado`. De esta manera, los nombres de usuario no pueden repetirse, considerando las diferencias entre mayúsculas y minúsculas.

Los usuarios y sus credenciales se almacenan de forma persistente en MongoDB. En cambio, los equipos agregados desde la interfaz y el historial de partidos se gestionan actualmente en memoria durante la ejecución de la aplicación.

---

# Arquitectura y Rutas de la API

La aplicación utiliza una arquitectura cliente-servidor. El frontend presenta las distintas vistas e interactúa con el usuario, mientras que el backend recibe las solicitudes HTTP, procesa la información y se comunica con MongoDB cuando corresponde.

El frontend se comunica con el servidor mediante `fetch()`, enviando y recibiendo información en formato JSON.

La API está desarrollada con Express y escucha en la dirección `127.0.0.1`, utilizando el puerto `3000`.

### Rutas de la API

**1. `POST /api/registro`:**

Permite registrar nuevos usuarios en la base de datos.

- Recibe el nombre de usuario y la contraseña.
- Verifica que el nombre de usuario tenga al menos tres caracteres.
- Comprueba que la contraseña tenga al menos ocho caracteres.
- Normaliza el nombre de usuario para evitar duplicados por diferencias entre mayúsculas y minúsculas.
- Aplica hashing a la contraseña mediante Bcrypt.
- Almacena el usuario en MongoDB con el rol `Árbitro` y el estado `activo: true`.

**2. `POST /api/login`:**

Permite validar las credenciales de los usuarios registrados.

- Recibe el nombre de usuario y la contraseña.
- Busca al usuario mediante su nombre normalizado y comprueba que esté activo.
- Compara la contraseña ingresada con el hash almacenado utilizando `bcrypt.compare()`.
- Si las credenciales son correctas, devuelve un mensaje de confirmación junto con el nombre de usuario y su rol.
- Si los datos son incorrectos, devuelve una respuesta HTTP 401.

**3. `GET /api/usuarios`:**

Permite obtener la lista de usuarios registrados.

- Consulta los documentos almacenados en la colección `usuarios`.
- Retorna los campos `usuario`, `rol` y `activo`.
- Excluye el identificador interno y la contraseña protegida de la respuesta.

### Códigos de respuesta HTTP

- **200:** Solicitud procesada correctamente.
- **201:** Usuario registrado exitosamente.
- **400:** Datos ingresados incompletos o inválidos.
- **401:** Credenciales incorrectas durante el inicio de sesión.
- **409:** El nombre de usuario ya se encuentra registrado.
- **500:** Error interno al procesar la solicitud.

### Colección en MongoDB

La información de los usuarios se almacena en la colección `usuarios`, dentro de la base de datos `curso_web`.

Los documentos contienen los siguientes campos:

- `usuario`: Nombre del usuario.
- `usuarioNormalizado`: Nombre de usuario convertido a minúsculas para realizar las búsquedas.
- `claveHash`: Contraseña protegida mediante Bcrypt.
- `activo`: Estado de actividad de la cuenta.
- `rol`: Rol asignado al usuario.
- `creadoEn`: Fecha de creación de la cuenta.

---

# Funciones principales

1. **Registro e inicio de sesión:** Permite registrar nuevos usuarios e iniciar sesión mediante credenciales. La aplicación diferencia dos tipos de usuarios: Árbitro y Administrador, entregando distintas funcionalidades según el rol correspondiente.

2. **Gestión de equipos:** Permite visualizar los equipos disponibles, consultar sus jugadores, realizar búsquedas por nombre y agregar nuevos equipos durante la ejecución de la aplicación.

3. **Creación y administración de partidos:** Permite crear encuentros seleccionando los equipos participantes, registrar el estadio y establecer la fecha del partido. Los encuentros pueden quedar programados o iniciarse en vivo, dependiendo de la fecha establecida.

4. **Seguimiento de partidos en vivo:** Permite visualizar el marcador y controlar el cronómetro del encuentro. Durante el desarrollo del partido se pueden registrar goles, tarjetas amarillas, tarjetas rojas y sustituciones de jugadores.

5. **Administración de partidos:** Permite consultar los encuentros registrados, revisar sus estados y realizar acciones administrativas, como suspender partidos.

6. **Actas digitales:** Permite consultar los partidos finalizados, mostrando los equipos participantes, el resultado, el estadio, la fecha y las incidencias registradas durante el encuentro.

7. **Gestión de árbitros:** Desde el panel de administración es posible consultar los usuarios registrados que tienen asignado el rol de árbitro.

---

# Despliegue y configuración

El backend utiliza Express y se conecta a MongoDB mediante la librería oficial `mongodb`.

La dirección de conexión se configura mediante la variable de entorno `MONGODB_URI`. Si esta variable no está definida, el servidor utiliza por defecto:

`mongodb://127.0.0.1:27017`

La API utiliza el puerto `3000` y escucha únicamente en `127.0.0.1`, según la configuración definida en `server.js`.

Para iniciar el servidor se requiere tener instalado Node.js, las dependencias del proyecto y una instancia de MongoDB disponible.

---

# IP utilizada

**Corresponde a:** 34.192.39.49 