const express = require('express');
const {
  createBooking,
  getMyBookings,
  getCourtBookings,
  getBooking,
  updateBookingStatus,
  cancelBooking,
  getAvailability
} = require('../controllers/bookingController');
const { protect, restrictTo } = require('../middleware/authMiddleware');

const router = express.Router();

// Todas las rutas están protegidas
router.use(protect);

// Rutas de usuario
router.post('/', createBooking);
router.get('/my-bookings', getMyBookings);
router.get('/:id', getBooking);
router.patch('/:id/cancel', cancelBooking);

// Rutas de disponibilidad (pública para algunas)
router.get('/availability/:courtId', getAvailability);

// Rutas de owner/admin
router.get('/court-bookings', restrictTo('owner', 'admin'), getCourtBookings);
router.patch('/:id/status', restrictTo('owner', 'admin'), updateBookingStatus);

module.exports = router;
router.get('/availability/:courtId', getAvailability)