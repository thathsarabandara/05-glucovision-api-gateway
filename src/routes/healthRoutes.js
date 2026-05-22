/**
 * GlucoVision API Gateway - Core Health Route
 * 
 * Provides local gateway node health, execution statistics, and memory usage.
 */

const express = require('express');
const router = express.Router();

/**
 * @route GET /api/v1/health
 * @desc  Checks the health and memory metrics of the gateway node
 * @access Public
 */
router.get('/', (req, res) => {
  const memoryUsage = process.memoryUsage();
  
  res.status(200).json({
    status: 'ok',
    service: 'api-gateway',
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    diagnostics: {
      nodeVersion: process.version,
      platform: process.platform,
      memory: {
        rss: `${Math.round(memoryUsage.rss / 1024 / 1024 * 100) / 100} MB`,
        heapTotal: `${Math.round(memoryUsage.heapTotal / 1024 / 1024 * 100) / 100} MB`,
        heapUsed: `${Math.round(memoryUsage.heapUsed / 1024 / 1024 * 100) / 100} MB`,
        external: `${Math.round(memoryUsage.external / 1024 / 1024 * 100) / 100} MB`
      }
    }
  });
});

module.exports = router;
