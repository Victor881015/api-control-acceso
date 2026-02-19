// Rutas de autenticación: registro y login de empleados
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { SECRET_KEY } = require('../middleware/auth');

const router = express.Router();

// Ruta del archivo JSON de usuarios
const DB_USUARIOS = path.join(__dirname, '../db/usuarios.json');

// Función para leer usuarios del archivo JSON
const leerUsuarios = () => {
  const data = fs.readFileSync(DB_USUARIOS, 'utf-8');
  return JSON.parse(data);
};

// Función para guardar usuarios en el archivo JSON
const guardarUsuarios = (usuarios) => {
  fs.writeFileSync(DB_USUARIOS, JSON.stringify(usuarios, null, 2));
};

// ── POST /api/auth/register ──────────────────────────────
// Registra un nuevo empleado en el sistema
router.post('/register', async (req, res) => {
  const { nombre, email, contrasena, rol } = req.body;

  // Validar campos requeridos
  if (!nombre || !email || !contrasena || !rol) {
    return res.status(400).json({ mensaje: 'Todos los campos son requeridos: nombre, email, contrasena, rol' });
  }

  const usuarios = leerUsuarios();

  // Verificar si el email ya está registrado
  if (usuarios.find(u => u.email === email)) {
    return res.status(400).json({ mensaje: 'El email ya está registrado' });
  }

  // Encriptar contraseña
  const contrasenaEncriptada = await bcrypt.hash(contrasena, 10);

  // Crear nuevo usuario
  const nuevoUsuario = {
    id: uuidv4(),
    nombre,
    email,
    contrasena: contrasenaEncriptada,
    rol, // admin, empleado, guardia
    fechaRegistro: new Date().toISOString(),
    activo: true
  };

  usuarios.push(nuevoUsuario);
  guardarUsuarios(usuarios);

  res.status(201).json({
    mensaje: 'Empleado registrado exitosamente',
    usuario: { id: nuevoUsuario.id, nombre, email, rol }
  });
});

// ── POST /api/auth/login ─────────────────────────────────
// Inicia sesión y retorna token JWT
router.post('/login', async (req, res) => {
  const { email, contrasena } = req.body;

  // Validar campos
  if (!email || !contrasena) {
    return res.status(400).json({ mensaje: 'Email y contraseña son requeridos' });
  }

  const usuarios = leerUsuarios();
  const usuario = usuarios.find(u => u.email === email);

  // Verificar si el usuario existe
  if (!usuario) {
    return res.status(401).json({ mensaje: 'Error en la autenticación: usuario no encontrado' });
  }

  // Verificar si el usuario está activo
  if (!usuario.activo) {
    return res.status(401).json({ mensaje: 'Usuario desactivado, contacte al administrador' });
  }

  // Verificar contraseña
  const contrasenaValida = await bcrypt.compare(contrasena, usuario.contrasena);
  if (!contrasenaValida) {
    return res.status(401).json({ mensaje: 'Error en la autenticación: contraseña incorrecta' });
  }

  // Generar token JWT
  const token = jwt.sign(
    { id: usuario.id, nombre: usuario.nombre, email: usuario.email, rol: usuario.rol },
    SECRET_KEY,
    { expiresIn: '8h' }
  );

  res.status(200).json({
    mensaje: 'Autenticación satisfactoria',
    token,
    usuario: { id: usuario.id, nombre: usuario.nombre, email: usuario.email, rol: usuario.rol }
  });
});

module.exports = router;