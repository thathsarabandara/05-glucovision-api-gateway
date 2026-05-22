/**
 * GlucoVision API Gateway - Diagnostics & Topology Routes
 * 
 * Provides developer and administrative visibility into the microservices ecosystem.
 * Exposes service routing tables and pings backend servers to display an active cluster health matrix.
 */

const express = require('express');
const router = express.Router();
const services = require('../config/services');

/**
 * @route GET /api/v1/gateway/services
 * @desc  Retrieves the current microservice routing topology (Single Source of Truth)
 * @access Public (or Admin restricted in production)
 */
router.get('/services', (req, res) => {
  const topology = services.map(s => ({
    name: s.name,
    route: `/api/v1${s.prefix}`,
    target: s.target,
    authRequired: s.authRequired,
    websocket: s.ws || false,
    timeout: s.timeout || 10000,
    rateLimiting: s.rateLimit ? {
      windowMs: s.rateLimit.windowMs,
      max: s.rateLimit.max
    } : 'standard (1000req/15m)'
  }));

  res.status(200).json({
    status: 'success',
    timestamp: new Date().toISOString(),
    totalRegisteredServices: services.length,
    services: topology
  });
});

/**
 * Helper to ping a microservice health endpoint with a strict 2-second timeout
 */
const pingService = async (service) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 2000);
  
  // Downstream services mount health checks under standard /api/v1/health
  const healthUrl = `${service.target}/api/v1/health`;
  
  try {
    const start = Date.now();
    const response = await fetch(healthUrl, { 
      method: 'GET',
      signal: controller.signal 
    });
    clearTimeout(timeoutId);
    
    const latencyMs = Date.now() - start;
    
    if (response.ok) {
      const data = await response.json().catch(() => ({}));
      return {
        name: service.name,
        target: service.target,
        status: 'UP',
        statusCode: response.status,
        latencyMs,
        details: data
      };
    } else {
      return {
        name: service.name,
        target: service.target,
        status: 'DEGRADED',
        statusCode: response.status,
        latencyMs,
        error: `HTTP Status ${response.status}`
      };
    }
  } catch (err) {
    clearTimeout(timeoutId);
    return {
      name: service.name,
      target: service.target,
      status: 'DOWN',
      error: err.name === 'AbortError' ? 'Connection Timeout (2000ms)' : `Connection Failed: ${err.message}`
    };
  }
};

/**
 * @route GET /api/v1/gateway/health
 * @desc  Unified health matrix checking status of all registered microservices concurrently
 * @access Public
 */
router.get('/health', async (req, res) => {
  console.log('[Gateway] [Diagnostics] Initiating unified ecosystem health check...');
  
  const pingPromises = services.map(pingService);
  const healthResults = await Promise.all(pingPromises);
  
  const systemSummary = healthResults.reduce((acc, current) => {
    acc[current.status] = (acc[current.status] || 0) + 1;
    return acc;
  }, { UP: 0, DEGRADED: 0, DOWN: 0 });

  const isEcosystemHealthy = systemSummary.DOWN === 0;

  res.status(isEcosystemHealthy ? 200 : 503).json({
    status: isEcosystemHealthy ? 'healthy' : 'degraded',
    service: 'api-gateway',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    summary: systemSummary,
    matrix: healthResults
  });
});

module.exports = router;
