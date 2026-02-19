// Rutas para consultar el historial de accesos
const express = require('express');
const fs = require('fs');
const path = require('path');
const { verificarToken } = require('../middleware/auth');

const router = express.Router();

// Ruta del archivo JSON de accesos
const DB_ACCESOS = path.join(__dirname, '../db/accesos.json');

// Función para leer accesos
const leerAccesos = () => JSON.parse(fs.readFileSync(DB_ACCESOS, 'utf-8'));

// ── GET /api/historial ───────────────────────────────────
// Obtener historial completo de accesos
router.get('/', verificarToken, (req, res) => {
  const accesos = leerAccesos();

  // Ordenar del más reciente al más antiguo
  const historial = accesos.sort(
    (a, b) => new Date(b.horaEntrada) - new Date(a.horaEntrada)
  );

  res.status(200).json({ total: historial.length, historial });
});

// ── GET /api/historial/usuario/:usuarioId ────────────────
// Obtener historial de accesos de un empleado específico
router.get('/usuario/:usuarioId', verificarToken, (req, res) => {
  const { usuarioId } = req.params;
  const accesos = leerAccesos();

  const historialUsuario = accesos
    .filter(a => a.usuarioId === usuarioId)
    .sort((a, b) => new Date(b.horaEntrada) - new Date(a.horaEntrada));

  if (historialUsuario.length === 0) {
    return res.status(404).json({ mensaje: 'No se encontraron registros para este empleado' });
  }

  res.status(200).json({ total: historialUsuario.length, historial: historialUsuario });
});

// ── GET /api/historial/zona/:zonaId ─────────────────────
// Obtener historial de accesos de una zona específica
router.get('/zona/:zonaId', verificarToken, (req, res) => {
  const { zonaId } = req.params;
  const accesos = leerAccesos();

  const historialZona = accesos
    .filter(a => a.zonaId === zonaId)
    .sort((a, b) => new Date(b.horaEntrada) - new Date(a.horaEntrada));

  if (historialZona.length === 0) {
    return res.status(404).json({ mensaje: 'No se encontraron registros para esta zona' });
  }

  res.status(200).json({ total: historialZona.length, historial: historialZona });
});

// ── GET /api/historial/fecha ─────────────────────────────
// Filtrar historial por rango de fechas
router.get('/fecha', verificarToken, (req, res) => {
  const { desde, hasta } = req.query;

  // Validar parámetros
  if (!desde || !hasta) {
    return res.status(400).json({ mensaje: 'Parámetros requeridos: desde y hasta (YYYY-MM-DD)' });
  }

  const accesos = leerAccesos();
  const desdeDate = new Date(desde);
  const hastaDate = new Date(hasta);
  hastaDate.setHours(23, 59, 59); // Incluir todo el día final

  const historialFecha = accesos
    .filter(a => {
      const fecha = new Date(a.horaEntrada);
      return fecha >= desdeDate && fecha <= hastaDate;
    })
    .sort((a, b) => new Date(b.horaEntrada) - new Date(a.horaEntrada));

  res.status(200).json({ total: historialFecha.length, historial: historialFecha });
});

module.exports = router;