// Rutas para gestión de zonas de acceso
const express = require('express');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { verificarToken } = require('../middleware/auth');

const router = express.Router();

// Ruta del archivo JSON de zonas
const DB_ZONAS = path.join(__dirname, '../db/zonas.json');

// Funciones para leer y guardar zonas
const leerZonas = () => JSON.parse(fs.readFileSync(DB_ZONAS, 'utf-8'));
const guardarZonas = (zonas) => fs.writeFileSync(DB_ZONAS, JSON.stringify(zonas, null, 2));

// ── GET /api/zonas ───────────────────────────────────────
// Obtener todas las zonas registradas
router.get('/', verificarToken, (req, res) => {
  const zonas = leerZonas();
  res.status(200).json({ total: zonas.length, zonas });
});

// ── POST /api/zonas ──────────────────────────────────────
// Crear una nueva zona de acceso
router.post('/', verificarToken, (req, res) => {
  const { nombre, descripcion, nivelAcceso } = req.body;

  // Validar campos requeridos
  if (!nombre || !nivelAcceso) {
    return res.status(400).json({ mensaje: 'Nombre y nivelAcceso son requeridos' });
  }

  const zonas = leerZonas();

  // Verificar si ya existe una zona con ese nombre
  if (zonas.find(z => z.nombre === nombre)) {
    return res.status(400).json({ mensaje: 'Ya existe una zona con ese nombre' });
  }

  // Crear nueva zona
  const nuevaZona = {
    id: uuidv4(),
    nombre,
    descripcion: descripcion || '',
    nivelAcceso, // 1=publico, 2=restringido, 3=altamente restringido
    activa: true,
    fechaCreacion: new Date().toISOString()
  };

  zonas.push(nuevaZona);
  guardarZonas(zonas);

  res.status(201).json({ mensaje: 'Zona creada exitosamente', zona: nuevaZona });
});

// ── PUT /api/zonas/:id ───────────────────────────────────
// Actualizar una zona existente
router.put('/:id', verificarToken, (req, res) => {
  const { id } = req.params;
  const { nombre, descripcion, nivelAcceso, activa } = req.body;

  const zonas = leerZonas();
  const index = zonas.findIndex(z => z.id === id);

  // Verificar si la zona existe
  if (index === -1) {
    return res.status(404).json({ mensaje: 'Zona no encontrada' });
  }

  // Actualizar campos
  zonas[index] = {
    ...zonas[index],
    nombre: nombre || zonas[index].nombre,
    descripcion: descripcion || zonas[index].descripcion,
    nivelAcceso: nivelAcceso || zonas[index].nivelAcceso,
    activa: activa !== undefined ? activa : zonas[index].activa,
    fechaActualizacion: new Date().toISOString()
  };

  guardarZonas(zonas);
  res.status(200).json({ mensaje: 'Zona actualizada exitosamente', zona: zonas[index] });
});

// ── DELETE /api/zonas/:id ────────────────────────────────
// Desactivar una zona (no se elimina físicamente)
router.delete('/:id', verificarToken, (req, res) => {
  const { id } = req.params;
  const zonas = leerZonas();
  const index = zonas.findIndex(z => z.id === id);

  if (index === -1) {
    return res.status(404).json({ mensaje: 'Zona no encontrada' });
  }

  // Desactivar zona
  zonas[index].activa = false;
  zonas[index].fechaDesactivacion = new Date().toISOString();
  guardarZonas(zonas);

  res.status(200).json({ mensaje: 'Zona desactivada exitosamente' });
});

module.exports = router;