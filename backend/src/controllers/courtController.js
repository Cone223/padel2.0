const Court = require('../models/Court');
const Booking = require('../models/Booking');

// @desc    Obtener todas las canchas con filtros
// @route   GET /api/courts
// @access  Public
exports.getAllCourts = async (req, res) => {
  try {
    const { 
      city, 
      minPrice, 
      maxPrice, 
      courtType, 
      facilities,
      page = 1,
      limit = 10,
      sort = 'rating',
      search
    } = req.query;
    
    // Construir filtro
    let filter = { isActive: true };
    
    if (city) filter['address.city'] = new RegExp(city, 'i');
    if (search) {
      filter.$or = [
        { name: new RegExp(search, 'i') },
        { description: new RegExp(search, 'i') },
        { 'address.city': new RegExp(search, 'i') }
      ];
    }
    if (minPrice || maxPrice) {
      filter.pricePerHour = {};
      if (minPrice) filter.pricePerHour.$gte = Number(minPrice);
      if (maxPrice) filter.pricePerHour.$lte = Number(maxPrice);
    }
    if (courtType) filter.courtType = courtType;
    if (facilities) filter.facilities = { $in: facilities.split(',') };

    // Opciones de paginación
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    // Ordenamiento
    let sortOptions = {};
    switch(sort) {
      case 'price_asc':
        sortOptions = { pricePerHour: 1 };
        break;
      case 'price_desc':
        sortOptions = { pricePerHour: -1 };
        break;
      case 'name':
        sortOptions = { name: 1 };
        break;
      default:
        sortOptions = { rating: -1, createdAt: -1 };
    }

    const courts = await Court.find(filter)
      .populate('owner', 'name email phone avatar')
      .sort(sortOptions)
      .skip(skip)
      .limit(limitNum);

    const total = await Court.countDocuments(filter);

    res.status(200).json({
      status: 'success',
      results: courts.length,
      data: {
        courts,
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

// @desc    Obtener canchas cercanas por geolocalización
// @route   GET /api/courts/nearby
// @access  Public
exports.getNearbyCourts = async (req, res) => {
  try {
    const { lat, lng, maxDistance = 10 } = req.query; // maxDistance en km

    if (!lat || !lng) {
      return res.status(400).json({
        status: 'error',
        message: 'Por favor proporciona latitud y longitud',
      });
    }

    const courts = await Court.find({
      isActive: true,
      'address.coordinates': {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(lng), parseFloat(lat)]
          },
          $maxDistance: maxDistance * 1000 // Convertir a metros
        }
      }
    })
    .populate('owner', 'name email phone')
    .limit(20);

    res.status(200).json({
      status: 'success',
      results: courts.length,
      data: {
        courts,
      },
    });
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message,
    });
  }
};

// @desc    Obtener una cancha específica
// @route   GET /api/courts/:id
// @access  Public
exports.getCourt = async (req, res) => {
  try {
    const court = await Court.findById(req.params.id)
      .populate('owner', 'name email phone avatar')
      .populate('reviews.user', 'name avatar');

    if (!court) {
      return res.status(404).json({
        status: 'error',
        message: 'Cancha no encontrada',
      });
    }

    // Obtener disponibilidad para los próximos 7 días
    const availability = await getCourtAvailability(req.params.id);

    res.status(200).json({
      status: 'success',
      data: {
        court: {
          ...court.toObject(),
          availability
        },
      },
    });
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message,
    });
  }
};

// @desc    Crear nueva cancha
// @route   POST /api/courts
// @access  Private (Owner/Admin)
exports.createCourt = async (req, res) => {
  try {
    const courtData = {
      ...req.body,
      owner: req.user.id,
    };

    // Validar que solo owners y admins pueden crear canchas
    if (req.user.role !== 'owner' && req.user.role !== 'admin') {
      return res.status(403).json({
        status: 'error',
        message: 'Solo dueños y administradores pueden crear canchas',
      });
    }

    const court = await Court.create(courtData);

    res.status(201).json({
      status: 'success',
      data: {
        court,
      },
    });
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message,
    });
  }
};

// @desc    Actualizar cancha
// @route   PATCH /api/courts/:id
// @access  Private (Owner/Admin)
exports.updateCourt = async (req, res) => {
  try {
    const court = await Court.findById(req.params.id);

    if (!court) {
      return res.status(404).json({
        status: 'error',
        message: 'Cancha no encontrada',
      });
    }

    // Verificar permisos: owner de la cancha o admin
    if (court.owner.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        status: 'error',
        message: 'No tienes permiso para actualizar esta cancha',
      });
    }

    const updatedCourt = await Court.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true,
      }
    ).populate('owner', 'name email phone');

    res.status(200).json({
      status: 'success',
      data: {
        court: updatedCourt,
      },
    });
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message,
    });
  }
};

// @desc    Eliminar cancha (soft delete)
// @route   DELETE /api/courts/:id
// @access  Private (Owner/Admin)
exports.deleteCourt = async (req, res) => {
  try {
    const court = await Court.findById(req.params.id);

    if (!court) {
      return res.status(404).json({
        status: 'error',
        message: 'Cancha no encontrada',
      });
    }

    if (court.owner.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        status: 'error',
        message: 'No tienes permiso para eliminar esta cancha',
      });
    }

    // Soft delete
    court.isActive = false;
    await court.save();

    res.status(204).json({
      status: 'success',
      data: null,
    });
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message,
    });
  }
};

// @desc    Agregar review a cancha
// @route   POST /api/courts/:id/reviews
// @access  Private
exports.addReview = async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const court = await Court.findById(req.params.id);

    if (!court) {
      return res.status(404).json({
        status: 'error',
        message: 'Cancha no encontrada',
      });
    }

    // Verificar si el usuario ya dejó una review
    const existingReview = court.reviews.find(
      review => review.user.toString() === req.user.id
    );

    if (existingReview) {
      return res.status(400).json({
        status: 'error',
        message: 'Ya has dejado una review para esta cancha',
      });
    }

    const review = {
      user: req.user.id,
      rating: parseInt(rating),
      comment,
    };

    court.reviews.push(review);

    // Calcular nuevo rating promedio
    const totalReviews = court.reviews.length;
    const sumRatings = court.reviews.reduce((sum, review) => sum + review.rating, 0);
    court.rating = (sumRatings / totalReviews).toFixed(1);

    await court.save();

    // Populate para devolver datos del usuario
    await court.populate('reviews.user', 'name avatar');

    res.status(201).json({
      status: 'success',
      data: {
        court,
      },
    });
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message,
    });
  }
};

// @desc    Obtener canchas de un usuario (owner)
// @route   GET /api/courts/my-courts
// @access  Private (Owner)
exports.getMyCourts = async (req, res) => {
  try {
    const courts = await Court.find({ owner: req.user.id })
      .populate('owner', 'name email phone')
      .sort({ createdAt: -1 });

    res.status(200).json({
      status: 'success',
      results: courts.length,
      data: {
        courts,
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
// @route   GET /api/courts/:id/availability
// @access  Public
exports.getCourtAvailability = async (req, res) => {
  try {
    const { date } = req.query;
    const targetDate = date ? new Date(date) : new Date();
    
    const availability = await getCourtAvailability(req.params.id, targetDate);
    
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

// Función helper para obtener disponibilidad
async function getCourtAvailability(courtId, startDate = new Date()) {
  const court = await Court.findById(courtId);
  if (!court) return [];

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

    // Generar slots horarios
    const [openHour, openMinute] = operatingHours.open.split(':').map(Number);
    const [closeHour, closeMinute] = operatingHours.close.split(':').map(Number);
    
    let currentTime = new Date(currentDate);
    currentTime.setHours(openHour, openMinute, 0, 0);
    
    const endTime = new Date(currentDate);
    endTime.setHours(closeHour, closeMinute, 0, 0);

    while (currentTime < endTime) {
      const slotTime = currentTime.toTimeString().slice(0, 5);
      const slotEnd = new Date(currentTime.getTime() + 60 * 60 * 1000); // +1 hora
      const slotEndTime = slotEnd.toTimeString().slice(0, 5);

      // Verificar si el slot está reservado
      const isBooked = bookings.some(booking => 
        booking.startTime === slotTime
      );

      dayAvailability.slots.push({
        time: slotTime,
        endTime: slotEndTime,
        available: !isBooked
      });

      currentTime.setHours(currentTime.getHours() + 1); // Incrementar 1 hora
    }

    availability.push(dayAvailability);
  }

  return availability;
}