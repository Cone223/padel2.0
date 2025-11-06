const jwt = require('jsonwebtoken');
const { promisify } = require('util');
const User = require('../models/User');

exports.protect = async (req, res, next) => {
  try {
    let token;
    
    // 1. Obtener token del header
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        status: 'error',
        message: 'No estás logueado. Por favor inicia sesión para acceder.',
      });
    }

    // 2. Verificar token
    const decoded = await promisify(jwt.verify)(
      token,
      process.env.JWT_SECRET || 'padelfinder_secret'
    );

    // 3. Verificar si usuario existe
    const currentUser = await User.findById(decoded.id);
    if (!currentUser) {
      return res.status(401).json({
        status: 'error',
        message: 'El usuario perteneciente a este token ya no existe.',
      });
    }

    // 4. Verificar si usuario cambió password después del token
    if (currentUser.changedPasswordAfter(decoded.iat)) {
      return res.status(401).json({
        status: 'error',
        message: 'El usuario cambió la contraseña recientemente. Por favor inicia sesión again.',
      });
    }

    // 5. Acceso concedido
    req.user = currentUser;
    next();
  } catch (error) {
    res.status(401).json({
      status: 'error',
      message: 'Token inválido.',
    });
  }
};

exports.restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        status: 'error',
        message: 'No tienes permiso para realizar esta acción',
      });
    }
    next();
  };
};