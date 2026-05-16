const express = require('express');
const router = express.Router();

/**
 * @route GET /api/v1/health
 * @desc  Checks the health of the gateway service
 * @access Public
 */
router.get('/', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'api-gateway',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

module.exports = router;
