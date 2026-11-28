const express = require("express");
const { MongoClient } = require("mongodb");
const bcrypt = require("bcrypt");

const app = express();
app.use(express.json({ limit: "20kb" }));

const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017";
const cliente = new MongoClient(uri);
let usuarios;

app.get("/api/usuarios", async (req, res) => {
  try {
    const lista = await usuarios
      .find({}, { projection: { usuario: 1, rol: 1, activo: 1, _id: 0 } })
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
    res.json({ mensaje: "Credenciales correctas.", usuario: persona.usuario, rol: persona.rol });
  } catch (error) {
    console.error("POST /api/login:", error.message);
    res.status(500).json({ mensaje: "No se pudo iniciar sesión." });
  }
});

async function iniciar() {
  await cliente.connect();
  usuarios = cliente.db("curso_web").collection("usuarios");
  await usuarios.createIndex({ usuarioNormalizado: 1 }, { unique: true });
  app.listen(3000, "127.0.0.1", () => {
    console.log("API disponible solo en 127.0.0.1:3000");
  });
}

iniciar().catch((error) => {
  console.error("No se pudo iniciar la API:", error.message);
  process.exit(1);
});