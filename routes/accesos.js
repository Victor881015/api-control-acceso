// Rutas para registrar entradas y salidas de empleados
const express = require('express');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { verificarToken } = require('../middleware/auth');

const router = express.Router();

// Rutas de archivos JSON
const DB_ACCESOS = path.join(__dirname, '../db/accesos.json');
const DB_ZONAS = path.join(__dirname, '../db/zonas.json');

// Funciones para leer y guardar datos
const leerAccesos = () => JSON.parse(fs.readFileSync(DB_ACCESOS, 'utf-8'));
const guardarAccesos = (accesos) => fs.writeFileSync(DB_ACCESOS, JSON.stringify(accesos, null, 2));
const leerZonas = () => JSON.parse(fs.readFileSync(DB_ZONAS, 'utf-8'));

// ── POST /api/accesos/entrada ────────────────────────────
// Registrar entrada de un empleado a una zona
router.post('/entrada', verificarToken, (req, res) => {
  const { zonaId } = req.body;

  // Validar campo requerido
  if (!zonaId) {
    return res.status(400).json({ mensaje: 'zonaId es requerido' });
  }

  // Verificar que la zona existe y está activa
  const zonas = leerZonas();
  const zona = zonas.find(z => z.id === zonaId && z.activa);
  if (!zona) {
    return res.status(404).json({ mensaje: 'Zona no encontrada o inactiva' });
  }

  const accesos = leerAccesos();

  // Verificar si el empleado ya tiene una entrada sin salida en esa zona
  const accesoAbierto = accesos.find(
    a => a.usuarioId === req.usuario.id && a.zonaId === zonaId && !a.horaSalida
  );
  if (accesoAbierto) {
    return res.status(400).json({ mensaje: 'Ya tienes una entrada registrada en esta zona sin salida' });
  }

  // Registrar entrada
  const nuevoAcceso = {
    id: uuidv4(),
    usuarioId: req.usuario.id,
    usuarioNombre: req.usuario.nombre,
    zonaId,
    zonaNombre: zona.nombre,
    horaEntrada: new Date().toISOString(),
    horaSalida: null,
    duracion: null
  };

  accesos.push(nuevoAcceso);
  guardarAccesos(accesos);

  res.status(201).json({
    mensaje: `Entrada registrada exitosamente en ${zona.nombre}`,
    acceso: nuevoAcceso
  });
});

// ── PUT /api/accesos/salida/:id ──────────────────────────
// Registrar salida de un empleado
router.put('/salida/:id', verificarToken, (req, res) => {
  const { id } = req.params;
  const accesos = leerAccesos();
  const index = accesos.findIndex(a => a.id === id);

  // Verificar si el acceso existe
  if (index === -1) {
    return res.status(404).json({ mensaje: 'Registro de acceso no encontrado' });
  }

  // Verificar si ya tiene salida registrada
  if (accesos[index].horaSalida) {
    return res.status(400).json({ mensaje: 'La salida ya fue registrada para este acceso' });
  }

  // Calcular duración en minutos
  const horaEntrada = new Date(accesos[index].horaEntrada);
  const horaSalida = new Date();
  const duracionMinutos = Math.round((horaSalida - horaEntrada) / 60000);

  // Registrar salida
  accesos[index].horaSalida = horaSalida.toISOString();
  accesos[index].duracion = `${duracionMinutos} minutos`;

  guardarAccesos(accesos);

  res.status(200).json({
    mensaje: 'Salida registrada exitosamente',
    acceso: accesos[index]
  });
});

// ── GET /api/accesos ─────────────────────────────────────
// Obtener todos los accesos activos (sin salida)
router.get('/', verificarToken, (req, res) => {
  const accesos = leerAccesos();
  const accesosActivos = accesos.filter(a => !a.horaSalida);

  res.status(200).json({
    total: accesosActivos.length,
    accesosActivos
  });
});

module.exports = router;