// Servidor principal del sistema de control de acceso
const express = require('express');
const app = express();
const PORT = 3000;

// ── Importar rutas ────────────────────────────────────────
const authRoutes = require('./routes/auth');
const accesosRoutes = require('./routes/accesos');
const historialRoutes = require('./routes/historial');
const zonasRoutes = require('./routes/zonas');
const alarmasRoutes = require('./routes/alarmas');
const reportesRoutes = require('./routes/reportes');

// ── Middlewares globales ──────────────────────────────────
// Leer JSON en las peticiones
app.use(express.json());

// Servir archivos estáticos desde la carpeta public
app.use(express.static(__dirname + '/public'));

// ── Registrar rutas ───────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/accesos', accesosRoutes);
app.use('/api/historial', historialRoutes);
app.use('/api/zonas', zonasRoutes);
app.use('/api/alarmas', alarmasRoutes);
app.use('/api/reportes', reportesRoutes);

// ── Ruta raíz ─────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    mensaje: 'API Control de Acceso en Tiempo Real',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      accesos: '/api/accesos',
      historial: '/api/historial',
      zonas: '/api/zonas',
      alarmas: '/api/alarmas',
      reportes: '/api/reportes'
    }
  });
});

// ── Iniciar servidor ──────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
  console.log(`📡 API Control de Acceso lista`);
});