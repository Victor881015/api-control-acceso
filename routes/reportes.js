// Rutas para reportes y estadísticas del sistema de control de acceso
const express = require('express');
const fs = require('fs');
const path = require('path');
const { verificarToken } = require('../middleware/auth');

const router = express.Router();

// Rutas de archivos JSON
const DB_ACCESOS = path.join(__dirname, '../db/accesos.json');
const DB_ALARMAS = path.join(__dirname, '../db/alarmas.json');
const DB_ZONAS = path.join(__dirname, '../db/zonas.json');
const DB_USUARIOS = path.join(__dirname, '../db/usuarios.json');

// Funciones para leer datos
const leerAccesos = () => JSON.parse(fs.readFileSync(DB_ACCESOS, 'utf-8'));
const leerAlarmas = () => JSON.parse(fs.readFileSync(DB_ALARMAS, 'utf-8'));
const leerZonas = () => JSON.parse(fs.readFileSync(DB_ZONAS, 'utf-8'));
const leerUsuarios = () => JSON.parse(fs.readFileSync(DB_USUARIOS, 'utf-8'));

// ── GET /api/reportes/resumen ────────────────────────────
// Resumen general del sistema
router.get('/resumen', verificarToken, (req, res) => {
  const accesos = leerAccesos();
  const alarmas = leerAlarmas();
  const zonas = leerZonas();
  const usuarios = leerUsuarios();

  // Calcular estadísticas generales
  const resumen = {
    totalEmpleados: usuarios.length,
    empleadosActivos: usuarios.filter(u => u.activo).length,
    totalZonas: zonas.length,
    zonasActivas: zonas.filter(z => z.activa).length,
    totalAccesos: accesos.length,
    accesosActivos: accesos.filter(a => !a.horaSalida).length,
    totalAlarmas: alarmas.length,
    alarmasActivas: alarmas.filter(a => a.estado === 'activa').length,
    alarmasAtendidas: alarmas.filter(a => a.estado === 'atendida').length,
    alarmasCerradas: alarmas.filter(a => a.estado === 'cerrada').length,
    fechaReporte: new Date().toISOString()
  };

  res.status(200).json({ mensaje: 'Resumen general del sistema', resumen });
});

// ── GET /api/reportes/accesos-por-zona ───────────────────
// Estadísticas de accesos agrupados por zona
router.get('/accesos-por-zona', verificarToken, (req, res) => {
  const accesos = leerAccesos();
  const zonas = leerZonas();

  // Agrupar accesos por zona
  const estadisticas = zonas.map(zona => {
    const accesosZona = accesos.filter(a => a.zonaId === zona.id);
    const completados = accesosZona.filter(a => a.horaSalida);

    // Calcular duración promedio en minutos
    const duraciones = completados
      .map(a => parseInt(a.duracion))
      .filter(d => !isNaN(d));

    const duracionPromedio = duraciones.length > 0
      ? Math.round(duraciones.reduce((s, d) => s + d, 0) / duraciones.length)
      : 0;

    return {
      zonaId: zona.id,
      zonaNombre: zona.nombre,
      nivelAcceso: zona.nivelAcceso,
      totalAccesos: accesosZona.length,
      accesosActivos: accesosZona.filter(a => !a.horaSalida).length,
      accesosCompletados: completados.length,
      duracionPromedioMinutos: duracionPromedio
    };
  });

  res.status(200).json({ estadisticas });
});

// ── GET /api/reportes/accesos-por-empleado ───────────────
// Estadísticas de accesos agrupados por empleado
router.get('/accesos-por-empleado', verificarToken, (req, res) => {
  const accesos = leerAccesos();
  const usuarios = leerUsuarios();

  // Agrupar accesos por empleado
  const estadisticas = usuarios.map(usuario => {
    const accesosUsuario = accesos.filter(a => a.usuarioId === usuario.id);

    return {
      usuarioId: usuario.id,
      nombre: usuario.nombre,
      email: usuario.email,
      rol: usuario.rol,
      totalAccesos: accesosUsuario.length,
      accesosActivos: accesosUsuario.filter(a => !a.horaSalida).length,
      ultimoAcceso: accesosUsuario.length > 0
        ? accesosUsuario.sort((a, b) => new Date(b.horaEntrada) - new Date(a.horaEntrada))[0].horaEntrada
        : 'Sin accesos'
    };
  });

  res.status(200).json({ estadisticas });
});

// ── GET /api/reportes/alarmas-por-tipo ───────────────────
// Estadísticas de alarmas agrupadas por tipo
router.get('/alarmas-por-tipo', verificarToken, (req, res) => {
  const alarmas = leerAlarmas();

  // Obtener tipos únicos de alarmas
  const tipos = [...new Set(alarmas.map(a => a.tipo))];

  const estadisticas = tipos.map(tipo => {
    const alarmasTipo = alarmas.filter(a => a.tipo === tipo);
    return {
      tipo,
      total: alarmasTipo.length,
      activas: alarmasTipo.filter(a => a.estado === 'activa').length,
      atendidas: alarmasTipo.filter(a => a.estado === 'atendida').length,
      cerradas: alarmasTipo.filter(a => a.estado === 'cerrada').length
    };
  });

  res.status(200).json({ estadisticas });
});

module.exports = router;