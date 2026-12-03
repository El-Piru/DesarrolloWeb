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

async function iniciar() {
  await cliente.connect();
  usuarios = cliente.db("curso_web").collection("usuarios");
  partidos = cliente.db("curso_web").collection("partidos");
  equipos = cliente.db("curso_web").collection("equipos");
  await usuarios.createIndex({ usuarioNormalizado: 1 }, { unique: true });
  app.listen(3000, "127.0.0.1", () => {
    console.log("API disponible solo en 127.0.0.1:3000");
  });
}

iniciar().catch((error) => {
  console.error("No se pudo iniciar la API:", error.message);
  process.exit(1);
});