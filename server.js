const express = require("express");
const { MongoClient, ObjectId } = require("mongodb");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const app = express();
app.use(express.json({ limit: "20kb" }));

const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017";
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error("La variable de entorno JWT_SECRET no está definida.");
  process.exit(1);
}
const cliente = new MongoClient(uri);
let usuarios, partidos, equipos;

async function autenticar(req, res, next) {
  const cabecera = req.headers.authorization || "";
  const token = cabecera.startsWith("Bearer ") ? cabecera.slice(7) : null;
  if (!token) return res.status(401).json({ mensaje: "No autorizado. Token faltante." });
  try {
    req.auth = jwt.verify(token, JWT_SECRET);
    const existe = await usuarios.findOne(
      { _id: new ObjectId(req.auth.id), activo: true },
      { projection: { _id: 1 } }
    );
    if (!existe) return res.status(401).json({ mensaje: "La cuenta ya no existe." });
    next();
  } catch (error) {
    res.status(401).json({ mensaje: "Token inválido o expirado." });
  }
}

app.get("/api/usuarios", autenticar, async (req, res) => {
  if (req.auth.rol !== "Admin") {
    return res.status(403).json({ mensaje: "No autorizado. Solo Admin puede acceder." });
  }
  try {
    const lista = await usuarios
      .find({}, { projection: { usuario: 1, rol: 1, activo: 1, } })
      .toArray();
    res.json(lista);
  } catch (error) {
    console.error("GET /api/usuarios:", error.message);
    res.status(500).json({ mensaje: "No se pudo cargar la lista." });
  }
});

app.post("/api/registro", async (req, res) => {
  try {
    const usuario = String(req.body?.usuario || "").trim();
    const clave = req.body?.clave;
    if (usuario.length < 3 || typeof clave !== "string" || clave.length < 8) {
      return res.status(400).json({
        mensaje: "Usa un usuario de al menos 3 caracteres y una clave de al menos 8."
      });
    }

    const usuarioNormalizado = usuario.toLowerCase();
    if (await usuarios.findOne({ usuarioNormalizado })) {
      return res.status(409).json({ mensaje: "Ese usuario ya está registrado." });
    }

    const claveHash = await bcrypt.hash(clave, 12);
    await usuarios.insertOne({
      usuario, usuarioNormalizado, claveHash, activo: true, rol: "Árbitro" , creadoEn: new Date()
    });
    res.status(201).json({ mensaje: "Cuenta creada. Ya puedes iniciar sesión." });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ mensaje: "Ese usuario ya está registrado." });
    }
    console.error("POST /api/registro:", error.message);
    res.status(500).json({ mensaje: "No se pudo crear la cuenta." });
  }
});

app.post("/api/login", async (req, res) => {
  try {
    const usuarioNormalizado = String(req.body?.usuario || "").trim().toLowerCase();
    const clave = req.body?.clave;
    if (!usuarioNormalizado || typeof clave !== "string" || !clave) {
      return res.status(400).json({ mensaje: "Completa usuario y clave." });
    }

    const persona = await usuarios.findOne({ usuarioNormalizado, activo: true });
    const coincide = persona && await bcrypt.compare(clave, persona.claveHash);
    if (!coincide) {
      return res.status(401).json({ mensaje: "Usuario o clave incorrectos." });
    }
    const token = jwt.sign(
      { id: persona._id.toString(), usuario: persona.usuario, rol: persona.rol },
      JWT_SECRET,
      { expiresIn: "2h" }
    );
    res.json({ mensaje: "Credenciales correctas.", usuario: persona.usuario, rol: persona.rol, token });
  } catch (error) {
    console.error("POST /api/login:", error.message);
    res.status(500).json({ mensaje: "No se pudo iniciar sesión." });
  }
});

app.delete("/api/usuarios/:id/datos", autenticar, async (req, res) => {
  if (req.auth.rol !== "Admin") {
    return res.status(403).json({ mensaje: "No autorizado. Solo los administradores pueden eliminar datos de usuarios." });
  }
  if (!ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ mensaje: "ID de usuario inválido." });
  }
  try {
    const idUsuario = new ObjectId(req.params.id);
    await partidos.deleteMany({ "usuarioId": idUsuario });
    await equipos.deleteMany({ "usuarioId": idUsuario });
    res.json({ mensaje: "Datos del usuario eliminados correctamente." });
  } catch (error) {
    console.error("DELETE /api/usuarios/:", error.message);
    res.status(500).json({ mensaje: "No se pudieron eliminar los datos del usuario." });
  }
});

app.delete("/api/usuarios/:id", autenticar, async (req, res) => {
  if (req.auth.rol !== "Admin") {
    return res.status(403).json({ mensaje: "No autorizado. Solo los administradores pueden eliminar usuarios." });
  }
  if (!ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ mensaje: "ID de usuario inválido." });
  }
  try {
    const idUsuario = new ObjectId(req.params.id);
    const existe = await usuarios.findOne({ _id: idUsuario });
    if (!existe) {
      return res.status(404).json({ mensaje: "Usuario no encontrado." });
    }
    if (existe.rol === "Admin") {
      return res.status(403).json({ mensaje: "No se puede eliminar a otro administrador." });
    }
    await partidos.deleteMany({ "usuarioId": idUsuario });
    await equipos.deleteMany({ "usuarioId": idUsuario });
    await usuarios.deleteOne({ _id: idUsuario });
    res.json({ mensaje: "Usuario y sus datos eliminados correctamente." });
  } catch (error) {
    console.error("DELETE /api/usuarios/:", error.message);
    res.status(500).json({ mensaje: "No se pudo eliminar el usuario." });
  }
});

app.delete("/api/cuenta", autenticar, async (req, res) => {
  if (req.auth.rol === "Admin") {
    return res.status(403).json({ mensaje: "Los administradores no pueden eliminar su propia cuenta." });
  }
  try {
    const clave = req.body?.clave;
    if (typeof clave !== "string" || !clave) {
      return res.status(400).json({ mensaje: "Completa la clave para eliminar la cuenta." });
    }
    const idUsuario = new ObjectId(req.auth.id);
    const usuario = await usuarios.findOne({ _id: idUsuario, activo: true });
    if (!usuario) {
      return res.status(404).json({ mensaje: "Usuario no encontrado." });
    }
    const coincide = await bcrypt.compare(clave, usuario.claveHash);
    if (!coincide) {
      return res.status(403).json({ mensaje: "Clave incorrecta. No se puede eliminar la cuenta." });
    }
    await partidos.deleteMany({ usuarioId: idUsuario });
    await equipos.deleteMany({ usuarioId: idUsuario });
    await usuarios.deleteOne({ _id: idUsuario });
    res.json({ mensaje: "Cuenta y datos eliminados correctamente." });
  } catch (error) {
    console.error("DELETE /api/cuenta:", error.message);
    res.status(500).json({ mensaje: "No se pudo eliminar la cuenta." });
  }
});

function textoValido(valor, max = 60) {
  return typeof valor === "string" && valor.trim().length > 0 && valor.trim().length <= max;
}

app.post("/api/partidos", autenticar, async (req, res) => {
  try {
    const { local, visitante, estadio, fecha, estado } = req.body || {};
    if (!textoValido(local) || !textoValido(visitante) || !textoValido(estadio)) {
      return res.status(400).json({ mensaje: "Local, visitante y estadio son obligatorios (máximo 60 caracteres)." });
    }
    if (local.trim() === visitante.trim()) {
      return res.status(400).json({ mensaje: "El local y el visitante deben ser equipos distintos." });
    }
    if (estado !== "Programado" && estado !== "En Vivo") {
      return res.status(400).json({ mensaje: "Estado inválido." });
    }
    const fechaPartido = new Date(fecha);
    if (typeof fecha !== "string" || isNaN(fechaPartido.getTime())) {
      return res.status(400).json({ mensaje: "Fecha inválida." });
    }

    const usuarioId = new ObjectId(req.auth.id);
    if (estado === "En Vivo" && await partidos.findOne({ usuarioId, estado: { $in: ["En Vivo", "Entretiempo"] } })) {
      return res.status(409).json({ mensaje: "Ya tienes un partido en vivo o en entretiempo. Finalízalo antes de iniciar otro." });
    }

    const documento = {
      usuarioId,
      arbitro: req.auth.usuario,
      local: local.trim(),
      visitante: visitante.trim(),
      estadio: estadio.trim(),
      fecha: fechaPartido,
      estado,
      golesLocal: 0,
      golesVisita: 0,
      incidencias: [],
      creadoEn: new Date()
    };
    const resultado = await partidos.insertOne(documento);
    res.status(201).json({ ...documento, _id: resultado.insertedId });
  } catch (error) {
    console.error("POST /api/partidos:", error.message);
    res.status(500).json({ mensaje: "No se pudo crear el partido." });
  }
});

app.get("/api/partidos", autenticar, async (req, res) => {
  try {
    const filtro = req.auth.rol === "Admin" ? {} : { usuarioId: new ObjectId(req.auth.id) };
    const lista = await partidos.find(filtro).sort({ fecha: 1 }).toArray();
    res.json(lista);
  } catch (error) {
    console.error("GET /api/partidos:", error.message);
    res.status(500).json({ mensaje: "No se pudieron cargar los partidos." });
  }
});

app.put("/api/partidos/:id", autenticar, async (req, res) => {
  try {
    if (!ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ mensaje: "ID de partido inválido." });
    }
    const idPartido = new ObjectId(req.params.id);
    const usuarioId = new ObjectId(req.auth.id);
    const body = req.body || {};
    const actualizacion = {};

    if (body.estado !== undefined) {
      // AGREGA "Entretiempo" AQUÍ
      if (!["Programado", "En Vivo", "Entretiempo", "Finalizado"].includes(body.estado)) {
        return res.status(400).json({ mensaje: "Estado inválido." });
      }
      actualizacion.estado = body.estado;
    }
    if (body.golesLocal !== undefined) {
      if (!Number.isInteger(body.golesLocal) || body.golesLocal < 0) {
        return res.status(400).json({ mensaje: "golesLocal inválido." });
      }
      actualizacion.golesLocal = body.golesLocal;
    }
    if (body.golesVisita !== undefined) {
      if (!Number.isInteger(body.golesVisita) || body.golesVisita < 0) {
        return res.status(400).json({ mensaje: "golesVisita inválido." });
      }
      actualizacion.golesVisita = body.golesVisita;
    }
    if (body.incidencias !== undefined) {
      if (!Array.isArray(body.incidencias) || body.incidencias.length > 100) {
        return res.status(400).json({ mensaje: "Incidencias inválidas." });
      }
      for (const inc of body.incidencias) {
        if (!textoValido(inc, 200)) {
          return res.status(400).json({ mensaje: "Cada incidencia debe ser texto de máx 200." });
        }
      }
      actualizacion.incidencias = body.incidencias.map((i) => i.trim());
    }

    if (Object.keys(actualizacion).length === 0) {
      return res.status(400).json({ mensaje: "No hay campos válidos para actualizar." });
    }

    if (actualizacion.estado === "En Vivo") {
      const otroEnVivo = await partidos.findOne({
        usuarioId,
        estado: { $in: ["En Vivo", "Entretiempo"] },
        _id: { $ne: idPartido }
      });
      if (otroEnVivo) {
        return res.status(409).json({ mensaje: "Ya tienes otro partido activo. Finalízalo antes." });
      }
    }

    const resultado = await partidos.updateOne(
      { _id: idPartido, usuarioId },
      { $set: actualizacion }
    );
    if (resultado.matchedCount === 0) {
      return res.status(404).json({ mensaje: "Partido no encontrado." });
    }
    res.json({ mensaje: "Partido actualizado." });
  } catch (error) {
    console.error("PUT /api/partidos/:id:", error.message);
    res.status(500).json({ mensaje: "No se pudo actualizar el partido." });
  }
});

app.put("/api/partidos/:id/suspender", autenticar, async (req, res) => {
  if (req.auth.rol !== "Admin") {
    return res.status(403).json({ mensaje: "Solo Admin puede suspender partidos." });
  }
  if (!ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ mensaje: "ID de partido inválido." });
  }
  try {
    const resultado = await partidos.updateOne(
      { _id: new ObjectId(req.params.id) },
      { $set: { estado: "Suspendido" } }
    );
    if (resultado.matchedCount === 0) {
      return res.status(404).json({ mensaje: "Partido no encontrado." });
    }
    res.json({ mensaje: "Partido suspendido." });
  } catch (error) {
    console.error("PUT /api/partidos/:id/suspender:", error.message);
    res.status(500).json({ mensaje: "No se pudo suspender el partido." });
  }
});

app.delete("/api/partidos", autenticar, async (req, res) => {
  if (req.auth.rol !== "Admin") {
    return res.status(403).json({ mensaje: "Solo Admin puede reiniciar el torneo." });
  }
  try {
    const resultado = await partidos.deleteMany({});
    res.json({ mensaje: `Torneo reiniciado. Se eliminaron ${resultado.deletedCount} partidos.` });
  } catch (error) {
    console.error("DELETE /api/partidos:", error.message);
    res.status(500).json({ mensaje: "No se pudo reiniciar el torneo." });
  }
});

app.get("/api/equipos", autenticar, async (req, res) => {
  try {
    const lista = await equipos
      .find({ usuarioId: new ObjectId(req.auth.id) })
      .sort({ creadoEn: 1 })
      .toArray();
    res.json(lista);
  } catch (error) {
    console.error("GET /api/equipos:", error.message);
    res.status(500).json({ mensaje: "No se pudieron cargar los equipos." });
  }
});

app.post("/api/equipos", autenticar, async (req, res) => {
  try {
    const nombre = String(req.body?.nombre || "").trim();
    const jugadores = req.body?.jugadores;
    const usuarioId = new ObjectId(req.auth.id);

    if (!textoValido(nombre, 60)) {
      return res.status(400).json({ mensaje: "El nombre debe tener entre 1 y 60 caracteres." });
    }
    if (!Array.isArray(jugadores) || jugadores.length === 0 || jugadores.length > 30) {
      return res.status(400).json({ mensaje: "Debes enviar entre 1 y 30 jugadores." });
    }
    for (const j of jugadores) {
      if (!textoValido(j, 60)) {
        return res.status(400).json({ mensaje: "Cada jugador debe ser texto de máx 60." });
      }
    }

    const existe = await equipos.findOne({ usuarioId, nombre });
    if (existe) {
      return res.status(409).json({ mensaje: "Ya tienes un equipo registrado con ese nombre." });
    }

    const documento = {
      usuarioId,
      nombre,
      jugadores: jugadores.map((j) => j.trim()),
      creadoEn: new Date()
    };
    const resultado = await equipos.insertOne(documento);
    res.status(201).json({ ...documento, _id: resultado.insertedId });
  } catch (error) {
    console.error("POST /api/equipos:", error.message);
    res.status(500).json({ mensaje: "No se pudo crear el equipo." });
  }
});

async function iniciar() {
  await cliente.connect();
  usuarios = cliente.db("curso_web").collection("usuarios");
  partidos = cliente.db("curso_web").collection("partidos");
  equipos = cliente.db("curso_web").collection("equipos");
  await usuarios.createIndex({ usuarioNormalizado: 1 }, { unique: true });
  await equipos.createIndex({ usuarioId: 1 });
  await partidos.createIndex({ usuarioId: 1 });
  app.listen(3000, "127.0.0.1", () => {
    console.log("API disponible solo en 127.0.0.1:3000");
  });
}

iniciar().catch((error) => {
  console.error("No se pudo iniciar la API:", error.message);
  process.exit(1);
});