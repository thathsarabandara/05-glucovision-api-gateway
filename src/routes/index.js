/**
 * GlucoVision API Gateway - Core Router Entrypoint
 * 
 * Maps all /api/v1 endpoints, mounting:
 *  1. Gateway Uptime Health (/health)
 *  2. Cluster Diagnostics & Service Inspection (/gateway)
 *  3. Dynamic Reverse Proxy Routes (dynamic paths based on config/services.js)
 */

const express = require('express');
const router = express.Router();

const healthRoutes = require('./healthRoutes');
const gatewayRoutes = require('./gatewayRoutes');
const { getProxyRouter } = require('../middleware/proxyMiddleware');

// 1. Mount Local Diagnostic & Health Routes
router.use('/health', healthRoutes);
router.use('/gateway', gatewayRoutes);

// 2. Mount Dynamic Proxy Routes (Dynamic Service Registry)
// Proxy routes will match prefixes like /auth, /users, etc., forwarding them downstream.
router.use('/', getProxyRouter());

module.exports = router;
