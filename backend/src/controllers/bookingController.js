const Booking = require('../models/Booking');
const Court = require('../models/Court');
const User = require('../models/User');

// @desc    Crear nueva reserva
// @route   POST /api/bookings
// @access  Private
exports.createBooking = async (req, res) => {
  try {
    const { courtId, date, startTime, duration, players, specialRequests } = req.body;

    // Validar que la cancha existe y está activa
    const court = await Court.findOne({ _id: courtId, isActive: true });
    if (!court) {
      return res.status(404).json({
        status: 'error',
        message: 'Cancha no encontrada o no disponible',
      });
    }

    // Calcular hora de fin y precio total
    const [startHour, startMinute] = startTime.split(':').map(Number);
    const endTime = `${String(startHour + duration).padStart(2, '0')}:${String(startMinute).padStart(2, '0')}`;
    const totalPrice = court.pricePerHour * duration;

    // Crear reserva
    const booking = await Booking.create({
      user: req.user.id,
      court: courtId,
      date: new Date(date),
      startTime,
      endTime,
      duration,
      totalPrice,
      players: players || [],
      specialRequests
    });

    // Populate para devolver datos completos
    await booking.populate([
      { path: 'court', select: 'name address pricePerHour images' },
      { path: 'user', select: 'name email phone' }
    ]);

    res.status(201).json({
      status: 'success',
      data: {
        booking,
      },
    });
  } catch (error) {
    if (error.message.includes('disponible')) {
      return res.status(400).json({
        status: 'error',
        message: error.message,
      });
    }
    
    res.status(400).json({
      status: 'error',
      message: error.message,
    });
  }
};

// @desc    Obtener todas las reservas del usuario
// @route   GET /api/bookings/my-bookings
// @access  Private
exports.getMyBookings = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    
    const filter = { user: req.user.id };
    if (status) filter.status = status;

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const bookings = await Booking.find(filter)
      .populate('court', 'name address images pricePerHour')
      .sort({ date: -1, startTime: -1 })
      .skip(skip)
      .limit(limitNum);

    const total = await Booking.countDocuments(filter);

    res.status(200).json({
      status: 'success',
      results: bookings.length,
      data: {
        bookings,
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

// @desc    Obtener reservas de mis canchas (para owners)
// @route   GET /api/bookings/court-bookings
// @access  Private (Owner/Admin)
exports.getCourtBookings = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, courtId, date } = req.query;
    
    // Obtener canchas del owner
    const courts = await Court.find({ owner: req.user.id }).select('_id');
    const courtIds = courts.map(court => court._id);

    const filter = { court: { $in: courtIds } };
    if (status) filter.status = status;
    if (courtId) filter.court = courtId;
    if (date) {
      const targetDate = new Date(date);
      targetDate.setHours(0, 0, 0, 0);
      filter.date = targetDate;
    }

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const bookings = await Booking.find(filter)
      .populate('court', 'name address')
      .populate('user', 'name email phone')
      .sort({ date: 1, startTime: 1 })
      .skip(skip)
      .limit(limitNum);

    const total = await Booking.countDocuments(filter);

    res.status(200).json({
      status: 'success',
      results: bookings.length,
      data: {
        bookings,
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

// @desc    Obtener una reserva específica
// @route   GET /api/bookings/:id
// @access  Private
exports.getBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('court', 'name address images pricePerHour operatingHours')
      .populate('user', 'name email phone');

    if (!booking) {
      return res.status(404).json({
        status: 'error',
        message: 'Reserva no encontrada',
      });
    }

    // Verificar permisos: usuario de la reserva, owner de la cancha o admin
    const isOwner = booking.user._id.toString() === req.user.id;
    const court = await Court.findById(booking.court._id);
    const isCourtOwner = court && court.owner.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isCourtOwner && !isAdmin) {
      return res.status(403).json({
        status: 'error',
        message: 'No tienes permiso para ver esta reserva',
      });
    }

    res.status(200).json({
      status: 'success',
      data: {
        booking,
      },
    });
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message,
    });
  }
};

// @desc    Actualizar estado de reserva
// @route   PATCH /api/bookings/:id/status
// @access  Private (Owner/Admin)
exports.updateBookingStatus = async (req, res) => {
  try {
    const { status, cancellationReason } = req.body;
    
    const booking = await Booking.findById(req.params.id)
      .populate('court');

    if (!booking) {
      return res.status(404).json({
        status: 'error',
        message: 'Reserva no encontrada',
      });
    }

    // Verificar permisos: owner de la cancha o admin
    const isCourtOwner = booking.court.owner.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';

    if (!isCourtOwner && !isAdmin) {
      return res.status(403).json({
        status: 'error',
        message: 'No tienes permiso para actualizar esta reserva',
      });
    }

    // Validar transición de estado
    const validTransitions = {
      pending: ['confirmed', 'cancelled'],
      confirmed: ['completed', 'cancelled'],
      cancelled: [],
      completed: []
    };

    if (!validTransitions[booking.status].includes(status)) {
      return res.status(400).json({
        status: 'error',
        message: `No se puede cambiar el estado de ${booking.status} a ${status}`,
      });
    }

    booking.status = status;
    if (status === 'cancelled' && cancellationReason) {
      booking.cancellationReason = cancellationReason;
      booking.cancelledAt = new Date();
    }

    await booking.save();

    res.status(200).json({
      status: 'success',
      data: {
        booking,
      },
    });
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message,
    });
  }
};

// @desc    Cancelar reserva (usuario)
// @route   PATCH /api/bookings/:id/cancel
// @access  Private
exports.cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({
        status: 'error',
        message: 'Reserva no encontrada',
      });
    }

    // Verificar que el usuario es el dueño de la reserva
    if (booking.user.toString() !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'No tienes permiso para cancelar esta reserva',
      });
    }

    // Verificar que se puede cancelar
    if (!booking.canBeCancelled()) {
      return res.status(400).json({
        status: 'error',
        message: 'Solo se pueden cancelar reservas con más de 2 horas de anticipación',
      });
    }

    // Verificar que no esté ya cancelada o completada
    if (booking.status === 'cancelled') {
      return res.status(400).json({
        status: 'error',
        message: 'La reserva ya está cancelada',
      });
    }

    if (booking.status === 'completed') {
      return res.status(400).json({
        status: 'error',
        message: 'No se puede cancelar una reserva completada',
      });
    }

    booking.status = 'cancelled';
    booking.cancelledAt = new Date();
    await booking.save();

    res.status(200).json({
      status: 'success',
      data: {
        booking,
      },
    });
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message,
    });
  }
};

// @desc    Obtener disponibilidad de cancha
// @route   GET /api/bookings/availability/:courtId
// @access  Public
exports.getAvailability = async (req, res) => {
  try {
    const { courtId } = req.params;
    const { date } = req.query;

    const targetDate = date ? new Date(date) : new Date();
    const availability = await generateAvailability(courtId, targetDate);

    res.status(200).json({
      status: 'success',
      data: {
        availability,
      },
    });
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message,
    });
  }
};

// Función helper para generar disponibilidad
async function generateAvailability(courtId, startDate = new Date()) {
  const court = await Court.findById(courtId);
  if (!court || !court.isActive) return [];

  const availability = [];
  const operatingHours = court.operatingHours;
  
  // Generar disponibilidad para los próximos 7 días
  for (let i = 0; i < 7; i++) {
    const currentDate = new Date(startDate);
    currentDate.setDate(currentDate.getDate() + i);
    
    const dateStr = currentDate.toISOString().split('T')[0];
    const dayAvailability = {
      date: dateStr,
      slots: []
    };

    // Obtener reservas para este día
    const startOfDay = new Date(currentDate);
    startOfDay.setHours(0, 0, 0, 0);
    
    const endOfDay = new Date(currentDate);
    endOfDay.setHours(23, 59, 59, 999);

    const bookings = await Booking.find({
      court: courtId,
      date: {
        $gte: startOfDay,
        $lte: endOfDay
      },
      status: { $in: ['confirmed', 'pending'] }
    });

    // Generar slots horarios (cada hora)
    const [openHour, openMinute] = operatingHours.open.split(':').map(Number);
    const [closeHour, closeMinute] = operatingHours.close.split(':').map(Number);
    
    let currentTime = new Date(currentDate);
    currentTime.setHours(openHour, openMinute, 0, 0);
    
    const endTime = new Date(currentDate);
    endTime.setHours(closeHour, closeMinute, 0, 0);

    while (currentTime < endTime) {
      const slotTime = currentTime.toTimeString().slice(0, 5);
      const slotEnd = new Date(currentTime.getTime() + 60 * 60 * 1000);
      const slotEndTime = slotEnd.toTimeString().slice(0, 5);

      // Verificar si el slot está reservado
      const isBooked = bookings.some(booking => 
        booking.startTime === slotTime
      );

      // Verificar que no sea en el pasado
      const now = new Date();
      const isPast = currentTime < now;

      dayAvailability.slots.push({
        time: slotTime,
        endTime: slotEndTime,
        available: !isBooked && !isPast,
        isPast
      });

      currentTime.setHours(currentTime.getHours() + 1);
    }

    availability.push(dayAvailability);
    
exports.getAvailability = async (req, res) => {
  try {
    const { courtId } = req.params
    const { date } = req.query

    // Obtener todas las reservas para esta cancha en la fecha especificada
    const bookings = await Booking.find({
      court: courtId,
      date: date,
      status: { $in: ['confirmed', 'pending'] }
    })

    // Generar todos los horarios posibles (8:00 - 24:00)
    const allSlots = []
    for (let hour = 8; hour <= 24; hour++) {
      allSlots.push(`${hour}:00`)
    }

    // Filtrar horarios ocupados
    const bookedSlots = bookings.map(booking => booking.time)
    const availableSlots = allSlots.filter(slot => !bookedSlots.includes(slot))

    res.status(200).json({
      status: 'success',
      data: {
        availableSlots,
        date,
        courtId
      }
    })
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message
    })
  }
}
  }

  return availability;
}