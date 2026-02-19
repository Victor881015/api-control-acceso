// Middleware para verificar el token JWT en rutas protegidas
const jwt = require('jsonwebtoken');

const SECRET_KEY = 'clave_secreta_control_acceso_2024';

const verificarToken = (req, res, next) => {
  // Obtener el token del header Authorization
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  // Si no hay token, denegar acceso
  if (!token) {
    return res.status(401).json({ mensaje: 'Acceso denegado: token requerido' });
  }

  // Verificar y decodificar el token
  jwt.verify(token, SECRET_KEY, (err, usuario) => {
    if (err) {
      return res.status(403).json({ mensaje: 'Token inválido o expirado' });
    }
    // Guardar datos del usuario en la request
    req.usuario = usuario;
    next();
  });
};

module.exports = { verificarToken, SECRET_KEY };