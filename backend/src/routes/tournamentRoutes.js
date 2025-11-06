const express = require('express');
const {
  getAllTournaments,
  getTournament,
  createTournament,
  registerForTournament,
  unregisterFromTournament,
  getMyTournaments,
  updateTournament
} = require('../controllers/tournamentController');
const { protect, restrictTo } = require('../middleware/authMiddleware');

const router = express.Router();

// Rutas públicas
router.get('/', getAllTournaments);
router.get('/:id', getTournament);

// Todas las rutas debajo están protegidas
router.use(protect);

router.get('/my-tournaments', getMyTournaments);
router.post('/:id/register', registerForTournament);
router.post('/:id/unregister', unregisterFromTournament);

// Rutas de admin/owner
router.post('/', restrictTo('admin', 'owner'), createTournament);
router.patch('/:id', restrictTo('admin', 'owner'), updateTournament);

module.exports = router;