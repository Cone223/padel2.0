const express = require('express');
const {
  getDashboardStats,
  getRevenueChart,
  getRecentActivities
} = require('../controllers/dashboardController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Todas las rutas están protegidas
router.use(protect);

router.get('/stats', getDashboardStats);
router.get('/revenue-chart', getRevenueChart);
router.get('/activities', getRecentActivities);

module.exports = router;