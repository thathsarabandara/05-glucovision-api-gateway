/**
 * GlucoVision API Gateway - Dynamic Reverse Proxy Middleware
 * 
 * Reads the service registry configuration and dynamically provisions Express routing proxies.
 * Automatically injects authentication context headers (X-User-*) and tracing correlation IDs.
 * Implements high-resiliency downstream timeout and connection refusal handlers.
 */

const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const services = require('../config/services');
const authMiddleware = require('./authMiddleware');
const rateLimiter = require('./rateLimiter');

/**
 * Creates and configures the Express router containing all dynamic microservice proxies.
 */
const getProxyRouter = () => {
  const router = express.Router();

  services.forEach((service) => {
    const middlewareChain = [];

    // 1. Inject Service-Specific (or Default Fallback) Rate Limiter
    if (service.rateLimit) {
      middlewareChain.push(rateLimiter({
        windowMs: service.rateLimit.windowMs,
        max: service.rateLimit.max,
        message: service.rateLimit.message,
        key: service.name
      }));
    } else {
      // Default rate limit buffer for general microservices: 1000 requests per 15 minutes
      middlewareChain.push(rateLimiter({
        windowMs: 15 * 60 * 1000,
        max: 1000,
        key: service.name
      }));
    }

    // 2. Conditionally Inject ForwardAuth Interception
    if (service.authRequired) {
      middlewareChain.push(authMiddleware);
    }

    // 3. Determine Path Rewriting Rule
    // Default Rule: Strips the service identifier prefix but preserves /api/v1 (e.g. /api/v1/users/profile -> /api/v1/profile)
    const pathRewriteRule = service.pathRewrite || {
      [`^/api/v1${service.prefix}`]: '/api/v1'
    };

    // 4. Instantiate the HttpProxyMiddleware
    const proxyInstance = createProxyMiddleware({
      target: service.target,
      changeOrigin: true,
      ws: service.ws || false,
      pathRewrite: pathRewriteRule,
      timeout: service.timeout || 10000,
      proxyTimeout: service.timeout || 10000,
      logLevel: process.env.NODE_ENV === 'production' ? 'warn' : 'info',
      
      // Resilient Error Mapper
      onError: (err, req, res) => {
        console.error(`[Gateway] [Proxy] [Error] Downstream failure on '${service.name}' for path '${req.originalUrl}': ${err.message}`);
        
        if (res.headersSent) return;

        if (err.code === 'ECONNREFUSED') {
          res.status(503).json({
            status: 'error',
            message: `Downstream service '${service.name}' is currently offline. Please check deployment.`,
            code: 'SERVICE_OFFLINE'
          });
        } else if (err.code === 'ETIMEDOUT') {
          res.status(504).json({
            status: 'error',
            message: `Connection to downstream service '${service.name}' timed out after ${service.timeout || 10000}ms.`,
            code: 'GATEWAY_TIMEOUT'
          });
        } else {
          res.status(500).json({
            status: 'error',
            message: 'Gateway proxying error occurred.',
            code: 'PROXY_ROUTING_FAILURE',
            detail: err.message
          });
        }
      },

      // Headers Injection, Upstream Context Propagation, and Request Body Restreaming
      onProxyReq: (proxyReq, req, res) => {
        // Trace Corelation propagation
        const correlationId = req.headers['x-correlation-id'] || `corr-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
        proxyReq.setHeader('X-Correlation-ID', correlationId);

        // Security Context Injection: Pass ForwardAuth user payload downstream securely
        if (req.user) {
          proxyReq.setHeader('X-User-Id', req.user.id || '');
          proxyReq.setHeader('X-User-Email', req.user.email || '');
          proxyReq.setHeader('X-User-Role', req.user.role || '');
          
          // Stringified JSON payload allows simple decoding on downstream services
          proxyReq.setHeader('X-User-Payload', JSON.stringify(req.user));
          
          console.log(`[Gateway] [Proxy] [Context] Appending credentials (ID: ${req.user.id}, Role: ${req.user.role}) for request: ${req.originalUrl}`);
        }

        // Body Restreamer: Solves the Express body-parser vs HttpProxy connection hang issue
        if (req.body && Object.keys(req.body).length > 0) {
          const contentType = req.header('Content-Type') || '';
          let bodyData;

          if (contentType.includes('application/json')) {
            bodyData = JSON.stringify(req.body);
          } else if (contentType.includes('application/x-www-form-urlencoded')) {
            bodyData = new URLSearchParams(req.body).toString();
          }

          if (bodyData) {
            proxyReq.setHeader('Content-Length', Buffer.byteLength(bodyData));
            proxyReq.write(bodyData);
          }
        }
      }
    });

    middlewareChain.push(proxyInstance);

    // 5. Mount the dynamic proxy under the prefix (relative to the global router mounting point)
    // Mounted in index.js at '/api/v1', so matching '/api/v1/auth/*', '/api/v1/users/*', etc.
    router.use(service.prefix, ...middlewareChain);
    
    console.log(`[Gateway] [Proxy] Dynamic Route Registered: /api/v1${service.prefix} --> ${service.target} [Auth: ${service.authRequired}, WS: ${service.ws || false}, Timeout: ${service.timeout || 10000}ms]`);
  });

  return router;
};

module.exports = { getProxyRouter };
