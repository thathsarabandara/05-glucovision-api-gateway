/**
 * GlucoVision API Gateway - Express Application Initializer
 * 
 * Integrates global security frameworks, CORS policies, logger streams,
 * request serializers, and maps consolidated /api/v1 and diagnostic routes.
 */

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const routes = require('./routes');

const app = express();

// 1. Core Security Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Correlation-ID'],
  credentials: true
}));

// 2. HTTP Request Logger
// In production, we could stream logs to Promtail/Loki. Morgan logs to stdout.
app.use(morgan('dev'));

// 3. Body Parsing Middleware
// Note: body restreaming in proxyMiddleware.js guarantees that proxied POST/PUT requests do not hang.
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 4. Mount API Routes
app.use('/api/v1', routes);

// 5. Gateway Root Endpoint
app.get('/', (req, res) => {
  res.status(200).json({
    message: 'Welcome to the GlucoVision AI Platform Unified API Gateway',
    version: '1.0.0',
    status: 'online',
    documentation: 'See repo-docs/08-api-gateway.md for full specs',
    timestamp: new Date().toISOString()
  });
});

// 6. 404 Not Found Handler
app.use((req, res, next) => {
  res.status(404).json({
    status: 'fail',
    message: `Resource not found: ${req.method} ${req.originalUrl}`,
    code: 'NOT_FOUND'
  });
});

// 7. Global Error Boundary Handler
app.use((err, req, res, next) => {
  console.error('[Gateway] [FatalError] Uncaught Exception:', err.stack);
  res.status(500).json({
    status: 'error',
    message: 'An unexpected gateway internal server error occurred.',
    code: 'GATEWAY_INTERNAL_ERROR',
    // Do not leak stack traces to clients in production
    detail: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

module.exports = app;
