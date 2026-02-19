// Rutas para gestión de alarmas del sistema de control de acceso
const express = require('express');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { verificarToken } = require('../middleware/auth');

const router = express.Router();

// Ruta del archivo JSON de alarmas
const DB_ALARMAS = path.join(__dirname, '../db/alarmas.json');

// Funciones para leer y guardar alarmas
const leerAlarmas = () => JSON.parse(fs.readFileSync(DB_ALARMAS, 'utf-8'));
const guardarAlarmas = (alarmas) => fs.writeFileSync(DB_ALARMAS, JSON.stringify(alarmas, null, 2));

// ── POST /api/alarmas ────────────────────────────────────
// Registrar una nueva alarma
router.post('/', verificarToken, (req, res) => {
  const { tipo, descripcion, zonaId, zonaNombre } = req.body;

  // Validar campos requeridos
  if (!tipo || !descripcion || !zonaId || !zonaNombre) {
    return res.status(400).json({ mensaje: 'Campos requeridos: tipo, descripcion, zonaId, zonaNombre' });
  }

  // Crear nueva alarma
  const nuevaAlarma = {
    id: uuidv4(),
    tipo, // intrusion, incendio, panico, acceso_no_autorizado
    descripcion,
    zonaId,
    zonaNombre,
    estado: 'activa', // activa, atendida, cerrada
    prioridad: tipo === 'intrusion' || tipo === 'panico' ? 'alta' : 'media',
    reportadoPor: req.usuario.nombre,
    usuarioId: req.usuario.id,
    fechaRegistro: new Date().toISOString(),
    fechaAtencion: null,
    atendidoPor: null,
    observaciones: null
  };

  const alarmas = leerAlarmas();
  alarmas.push(nuevaAlarma);
  guardarAlarmas(alarmas);

  res.status(201).json({
    mensaje: '🚨 Alarma registrada exitosamente',
    alarma: nuevaAlarma
  });
});

// ── GET /api/alarmas ─────────────────────────────────────
// Obtener todas las alarmas
router.get('/', verificarToken, (req, res) => {
  const alarmas = leerAlarmas();
  const { estado } = req.query;

  // Filtrar por estado si se proporciona
  const resultado = estado
    ? alarmas.filter(a => a.estado === estado)
    : alarmas;

  // Ordenar por fecha más reciente
  resultado.sort((a, b) => new Date(b.fechaRegistro) - new Date(a.fechaRegistro));

  res.status(200).json({ total: resultado.length, alarmas: resultado });
});

// ── PUT /api/alarmas/atender/:id ─────────────────────────
// Atender una alarma activa
router.put('/atender/:id', verificarToken, (req, res) => {
  const { id } = req.params;
  const { observaciones } = req.body;

  const alarmas = leerAlarmas();
  const index = alarmas.findIndex(a => a.id === id);

  // Verificar si la alarma existe
  if (index === -1) {
    return res.status(404).json({ mensaje: 'Alarma no encontrada' });
  }

  // Verificar si ya fue atendida
  if (alarmas[index].estado !== 'activa') {
    return res.status(400).json({ mensaje: 'La alarma ya fue atendida o cerrada' });
  }

  // Atender alarma
  alarmas[index].estado = 'atendida';
  alarmas[index].fechaAtencion = new Date().toISOString();
  alarmas[index].atendidoPor = req.usuario.nombre;
  alarmas[index].observaciones = observaciones || 'Sin observaciones';

  guardarAlarmas(alarmas);

  res.status(200).json({
    mensaje: 'Alarma atendida exitosamente',
    alarma: alarmas[index]
  });
});

// ── PUT /api/alarmas/cerrar/:id ──────────────────────────
// Cerrar una alarma atendida
router.put('/cerrar/:id', verificarToken, (req, res) => {
  const { id } = req.params;
  const alarmas = leerAlarmas();
  const index = alarmas.findIndex(a => a.id === id);

  if (index === -1) {
    return res.status(404).json({ mensaje: 'Alarma no encontrada' });
  }

  if (alarmas[index].estado === 'cerrada') {
    return res.status(400).json({ mensaje: 'La alarma ya está cerrada' });
  }

  // Cerrar alarma
  alarmas[index].estado = 'cerrada';
  alarmas[index].fechaCierre = new Date().toISOString();

  guardarAlarmas(alarmas);

  res.status(200).json({
    mensaje: 'Alarma cerrada exitosamente',
    alarma: alarmas[index]
  });
});

module.exports = router;