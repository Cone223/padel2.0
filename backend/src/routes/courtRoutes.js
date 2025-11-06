const express = require('express');
const {
  getAllCourts,
  getNearbyCourts,
  getCourt,
  createCourt,
  updateCourt,
  deleteCourt,
  addReview,
  getMyCourts,
  getCourtAvailability
} = require('../controllers/courtController');
const { protect, restrictTo } = require('../middleware/authMiddleware');
const { checkPlanLimits } = require('../middleware/planLimitsMiddleware');

const router = express.Router();

// Rutas públicas
router.get('/', getAllCourts);
router.get('/nearby', getNearbyCourts);
router.get('/:id', getCourt);
router.get('/:id/availability', getCourtAvailability);

// Todas las rutas debajo de esta línea están protegidas
router.use(protect);

router.get('/my-courts', restrictTo('owner', 'admin'), getMyCourts);

// Rutas con verificación de límites de plan
router.post('/', restrictTo('owner', 'admin'), checkPlanLimits, createCourt);
router.patch('/:id', restrictTo('owner', 'admin'), checkPlanLimits, updateCourt);
router.delete('/:id', restrictTo('owner', 'admin'), deleteCourt);
router.post('/:id/reviews', addReview);

module.exports = router;