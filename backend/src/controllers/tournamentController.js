const Tournament = require('../models/Tournament');
const Court = require('../models/Court');
const User = require('../models/User');

// @desc    Obtener todos los torneos
// @route   GET /api/tournaments
// @access  Public
exports.getAllTournaments = async (req, res) => {
  try {
    const { 
      category, 
      city, 
      date, 
      page = 1, 
      limit = 10,
      status = 'upcoming'
    } = req.query;

    let filter = { isActive: true };
    
    // Filtros
    if (category) filter.category = category;
    if (city) filter['court.address.city'] = new RegExp(city, 'i');
    
    // Filtrar por fecha
    if (status === 'upcoming') {
      filter.startDate = { $gte: new Date() };
    } else if (status === 'past') {
      filter.startDate = { $lt: new Date() };
    }
    if (date) {
      const targetDate = new Date(date);
      targetDate.setHours(0, 0, 0, 0);
      filter.startDate = targetDate;
    }

    // Paginación
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const tournaments = await Tournament.find(filter)
      .populate('organizer', 'name email phone')
      .populate('court', 'name address images')
      .sort({ startDate: 1 })
      .skip(skip)
      .limit(limitNum);

    const total = await Tournament.countDocuments(filter);

    res.status(200).json({
      status: 'success',
      results: tournaments.length,
      data: {
        tournaments,
      },
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message,
    });
  }
};

// @desc    Obtener un torneo específico
// @route   GET /api/tournaments/:id
// @access  Public
exports.getTournament = async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.id)
      .populate('organizer', 'name email phone avatar')
      .populate('court', 'name address images facilities')
      .populate('participants.user', 'name email avatar');

    if (!tournament) {
      return res.status(404).json({
        status: 'error',
        message: 'Torneo no encontrado',
      });
    }

    res.status(200).json({
      status: 'success',
      data: {
        tournament,
      },
    });
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message,
    });
  }
};

// @desc    Crear nuevo torneo
// @route   POST /api/tournaments
// @access  Private (Admin/Owner)
exports.createTournament = async (req, res) => {
  try {
    // Verificar permisos
    if (req.user.role !== 'admin' && req.user.role !== 'owner') {
      return res.status(403).json({
        status: 'error',
        message: 'Solo administradores y dueños pueden crear torneos',
      });
    }

    const tournamentData = {
      ...req.body,
      organizer: req.user.id
    };

    const tournament = await Tournament.create(tournamentData);

    // Populate para devolver datos completos
    await tournament.populate('organizer', 'name email');
    await tournament.populate('court', 'name address');

    res.status(201).json({
      status: 'success',
      data: {
        tournament,
      },
    });
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message,
    });
  }
};

// @desc    Inscribirse en torneo
// @route   POST /api/tournaments/:id/register
// @access  Private
exports.registerForTournament = async (req, res) => {
  try {
    const { partnerName, partnerEmail } = req.body;
    const tournament = await Tournament.findById(req.params.id);

    if (!tournament) {
      return res.status(404).json({
        status: 'error',
        message: 'Torneo no encontrado',
      });
    }

    // Verificar si el torneo está activo
    if (!tournament.isActive) {
      return res.status(400).json({
        status: 'error',
        message: 'El torneo no está activo',
      });
    }

    // Verificar fecha límite de inscripción
    if (tournament.registrationDeadline && new Date() > tournament.registrationDeadline) {
      return res.status(400).json({
        status: 'error',
        message: 'La fecha límite de inscripción ha pasado',
      });
    }

    // Verificar cupos disponibles
    if (tournament.currentParticipants >= tournament.maxParticipants) {
      return res.status(400).json({
        status: 'error',
        message: 'El torneo está completo',
      });
    }

    // Verificar si ya está inscrito
    const alreadyRegistered = tournament.participants.some(
      participant => participant.user.toString() === req.user.id
    );

    if (alreadyRegistered) {
      return res.status(400).json({
        status: 'error',
        message: 'Ya estás inscrito en este torneo',
      });
    }

    // Agregar participante
    tournament.participants.push({
      user: req.user.id,
      partner: {
        name: partnerName,
        email: partnerEmail
      }
    });

    tournament.currentParticipants += 1;
    await tournament.save();

    // Populate para devolver datos actualizados
    await tournament.populate('participants.user', 'name email');

    res.status(200).json({
      status: 'success',
      data: {
        tournament,
      },
    });
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message,
    });
  }
};

// @desc    Cancelar inscripción
// @route   POST /api/tournaments/:id/unregister
// @access  Private
exports.unregisterFromTournament = async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.id);

    if (!tournament) {
      return res.status(404).json({
        status: 'error',
        message: 'Torneo no encontrado',
      });
    }

    // Verificar si está inscrito
    const participantIndex = tournament.participants.findIndex(
      participant => participant.user.toString() === req.user.id
    );

    if (participantIndex === -1) {
      return res.status(400).json({
        status: 'error',
        message: 'No estás inscrito en este torneo',
      });
    }

    // Remover participante
    tournament.participants.splice(participantIndex, 1);
    tournament.currentParticipants -= 1;
    await tournament.save();

    res.status(200).json({
      status: 'success',
      message: 'Inscripción cancelada correctamente',
    });
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message,
    });
  }
};

// @desc    Obtener torneos del usuario
// @route   GET /api/tournaments/my-tournaments
// @access  Private
exports.getMyTournaments = async (req, res) => {
  try {
    const { type = 'registered' } = req.query; // registered, organized

    let filter = {};
    
    if (type === 'registered') {
      filter = { 'participants.user': req.user.id };
    } else if (type === 'organized') {
      filter = { organizer: req.user.id };
    }

    const tournaments = await Tournament.find(filter)
      .populate('organizer', 'name email')
      .populate('court', 'name address')
      .sort({ startDate: 1 });

    res.status(200).json({
      status: 'success',
      results: tournaments.length,
      data: {
        tournaments,
      },
    });
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message,
    });
  }
};

// @desc    Actualizar torneo
// @route   PATCH /api/tournaments/:id
// @access  Private (Admin/Owner)
exports.updateTournament = async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.id);

    if (!tournament) {
      return res.status(404).json({
        status: 'error',
        message: 'Torneo no encontrado',
      });
    }

    // Verificar permisos: organizador o admin
    if (tournament.organizer.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        status: 'error',
        message: 'No tienes permiso para actualizar este torneo',
      });
    }

    const updatedTournament = await Tournament.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true,
      }
    ).populate('organizer', 'name email').populate('court', 'name address');

    res.status(200).json({
      status: 'success',
      data: {
        tournament: updatedTournament,
      },
    });
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message,
    });
  }
};