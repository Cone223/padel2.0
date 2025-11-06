const User = require('../models/User');
const Subscription = require('../models/Subscription');
const jwt = require('jsonwebtoken');
const { promisify } = require('util');
const crypto = require('crypto');

const signToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'padelfinder_secret', {
    expiresIn: process.env.JWT_EXPIRES_IN || '90d',
  });
};

const createSendToken = (user, statusCode, res) => {
  const token = signToken(user._id);

  const cookieOptions = {
    expires: new Date(
      Date.now() + (process.env.JWT_COOKIE_EXPIRES_IN || 90) * 24 * 60 * 60 * 1000
    ),
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production'
  };

  res.cookie('jwt', token, cookieOptions);

  // Remove password from output
  user.password = undefined;

  res.status(statusCode).json({
    status: 'success',
    token,
    data: {
      user,
    },
  });
};

// @desc   Registrar usuario normal
// @route  POST /api/auth/register
// @access Public
exports.register = async (req, res) => {
  try {
    const { name, email, password, passwordConfirm, role, phone } = req.body;

    // Validaciones
    if (password !== passwordConfirm) {
      return res.status(400).json({
        status: 'error',
        message: 'Las contraseñas no coinciden',
      });
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(400).json({
        status: 'error',
        message: 'Ya existe un usuario con este email',
      });
    }

    const newUser = await User.create({
      name,
      email,
      password,
      role: role || 'user',
      phone,
    });

    createSendToken(newUser, 201, res);
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message,
    });
  }
};

// @desc   Registrar dueño de cancha (B2B)
// @route  POST /api/auth/register/owner
// @access Public
exports.registerOwner = async (req, res) => {
  try {
    const { 
      name, 
      email, 
      password, 
      passwordConfirm, 
      phone, 
      businessName, 
      taxId,
      plan = 'basic' 
    } = req.body;

    // Validaciones
    if (password !== passwordConfirm) {
      return res.status(400).json({
        status: 'error',
        message: 'Las contraseñas no coinciden',
      });
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(400).json({
        status: 'error',
        message: 'Ya existe un usuario con este email',
      });
    }

    // Crear usuario con rol owner
    const newUser = await User.create({
      name,
      email,
      password,
      role: 'owner',
      phone,
      businessName,
      taxId
    });

    // Crear suscripción inicial (incomplete hasta que pague)
    const subscriptionData = {
      owner: newUser._id,
      plan: plan,
      status: 'incomplete',
      price: getPlanPrice(plan),
      features: getPlanFeatures(plan)
    };

    await Subscription.create(subscriptionData);

    createSendToken(newUser, 201, res);
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message,
    });
  }
};

// @desc   Iniciar sesión
// @route  POST /api/auth/login
// @access Public
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Verificar email y password
    if (!email || !password) {
      return res.status(400).json({
        status: 'error',
        message: 'Por favor proporciona email y contraseña',
      });
    }

    // 2. Buscar usuario y incluir password
    const user = await User.findOne({ email }).select('+password');

    // 3. Verificar si existe y password correcto
    if (!user || !(await user.correctPassword(password, user.password))) {
      return res.status(401).json({
        status: 'error',
        message: 'Email o contraseña incorrectos',
      });
    }

    // 4. Verificar si usuario está activo
    if (!user.isActive) {
      return res.status(401).json({
        status: 'error',
        message: 'Tu cuenta ha sido desactivada. Contacta al administrador.',
      });
    }

    // 5. Si todo ok, enviar token
    createSendToken(user, 200, res);
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message,
    });
  }
};

// @desc   Obtener perfil de usuario
// @route  GET /api/auth/profile
// @access Private
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    res.status(200).json({
      status: 'success',
      data: {
        user,
      },
    });
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message,
    });
  }
};

// @desc   Actualizar perfil de usuario
// @route  PATCH /api/auth/profile
// @access Private
exports.updateProfile = async (req, res) => {
  try {
    const { name, email, phone, location } = req.body;

    // Campos permitidos para actualizar
    const allowedFields = { name, email, phone, location };

    Object.keys(allowedFields).forEach(key => {
      if (allowedFields[key] === undefined) {
        delete allowedFields[key];
      }
    });

    // Verificar si email ya existe (si se está actualizando)
    if (email && email !== req.user.email) {
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({
          status: 'error',
          message: 'Ya existe un usuario con este email',
        });
      }
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      allowedFields,
      {
        new: true,
        runValidators: true,
      }
    );

    res.status(200).json({
      status: 'success',
      data: {
        user: updatedUser,
      },
    });
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message,
    });
  }
};

// @desc   Cambiar contraseña
// @route  PATCH /api/auth/change-password
// @access Private
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword, newPasswordConfirm } = req.body;

    // 1. Obtener usuario con password
    const user = await User.findById(req.user.id).select('+password');

    // 2. Verificar contraseña actual
    if (!(await user.correctPassword(currentPassword, user.password))) {
      return res.status(401).json({
        status: 'error',
        message: 'Tu contraseña actual es incorrecta',
      });
    }

    // 3. Verificar que nuevas contraseñas coincidan
    if (newPassword !== newPasswordConfirm) {
      return res.status(400).json({
        status: 'error',
        message: 'Las nuevas contraseñas no coinciden',
      });
    }

    // 4. Actualizar contraseña
    user.password = newPassword;
    await user.save();

    // 5. Logear usuario de nuevo, enviar nuevo JWT
    createSendToken(user, 200, res);
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message,
    });
  }
};

// @desc   Olvidé mi contraseña
// @route  POST /api/auth/forgot-password
// @access Public
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    // 1. Buscar usuario por email
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'No existe usuario con ese email',
      });
    }

    // 2. Generar token de reset
    const resetToken = user.createPasswordResetToken();
    await user.save({ validateBeforeSave: false });

    // 3. Enviar email (simulado por ahora)
    const resetURL = `${req.protocol}://${req.get('host')}/api/auth/reset-password/${resetToken}`;

    // En producción aquí iría el envío real de email
    console.log('Reset URL:', resetURL);

    res.status(200).json({
      status: 'success',
      message: 'Token para resetear contraseña enviado al email',
      // En desarrollo, devolvemos el token para testing
      resetToken: process.env.NODE_ENV === 'development' ? resetToken : undefined
    });
  } catch (error) {
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save({ validateBeforeSave: false });

    res.status(500).json({
      status: 'error',
      message: 'Error enviando el email. Intenta nuevamente.',
    });
  }
};

// @desc   Resetear contraseña
// @route  PATCH /api/auth/reset-password/:token
// @access Public
exports.resetPassword = async (req, res) => {
  try {
    // 1. Obtener usuario basado en token
    const hashedToken = crypto
      .createHash('sha256')
      .update(req.params.token)
      .digest('hex');

    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() }
    });

    // 2. Si token no es válido o expiró
    if (!user) {
      return res.status(400).json({
        status: 'error',
        message: 'El token es inválido o ha expirado',
      });
    }

    // 3. Actualizar contraseña
    const { password, passwordConfirm } = req.body;

    if (password !== passwordConfirm) {
      return res.status(400).json({
        status: 'error',
        message: 'Las contraseñas no coinciden',
      });
    }

    user.password = password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    // 4. Logear usuario, enviar JWT
    createSendToken(user, 200, res);
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message,
    });
  }
};

// @desc   Cerrar sesión (simulado)
// @route  POST /api/auth/logout
// @access Private
exports.logout = (req, res) => {
  res.cookie('jwt', 'loggedout', {
    expires: new Date(Date.now() + 10 * 1000),
    httpOnly: true
  });
  res.status(200).json({
    status: 'success',
    message: 'Sesión cerrada correctamente'
  });
};

// Helper functions para planes
function getPlanPrice(plan) {
  const prices = {
    basic: 2990,
    pro: 5990,
    premium: 9990
  };
  return prices[plan] || 2990;
}

function getPlanFeatures(plan) {
  const features = {
    basic: {
      maxCourts: 1,
      advancedAnalytics: false,
      tournamentModule: false,
      customBranding: false,
      prioritySupport: false
    },
    pro: {
      maxCourts: 3,
      advancedAnalytics: true,
      tournamentModule: true,
      customBranding: false,
      prioritySupport: true
    },
    premium: {
      maxCourts: 999, // prácticamente ilimitado
      advancedAnalytics: true,
      tournamentModule: true,
      customBranding: true,
      prioritySupport: true
    }
  };
  return features[plan] || features.basic;
}