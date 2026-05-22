/**
 * GlucoVision API Gateway - Server Bootstrapper
 * 
 * Configures the execution context, binds to the networking interface,
 * and attaches termination listeners to handle graceful connection drainage.
 */

require('dotenv').config();
const app = require('./app');

const PORT = process.env.PORT || 8000;

const server = app.listen(PORT, () => {
  console.log('\n======================================================');
  console.log('🚀 [Gateway] GlucoVision API Gateway is ONLINE');
  console.log(`📍 [Gateway] Host Address:       http://localhost:${PORT}`);
  console.log(`🔍 [Gateway] Core Health Check:  http://localhost:${PORT}/api/v1/health`);
  console.log(`📊 [Gateway] Service Topology:   http://localhost:${PORT}/api/v1/gateway/services`);
  console.log(`🏥 [Gateway] Unified Diagnostics: http://localhost:${PORT}/api/v1/gateway/health`);
  console.log('======================================================\n');
});

/**
 * Signal handler to drain active connections gracefully.
 * Highly critical in multi-container production clusters and Kubernetes deployments.
 */
const gracefulShutdown = (signal) => {
  console.log(`\n[Gateway] Received ${signal}. Commencing graceful connection drainage...`);
  
  // Close HTTP server
  server.close(() => {
    console.log('[Gateway] Active connections drained. Uptime listener shut down.');
    console.log('[Gateway] Gateway process terminated cleanly. Goodbye!');
    process.exit(0);
  });

  // Force shutdown after a safety timeout (10 seconds)
  setTimeout(() => {
    console.error('[Gateway] Graceful shutdown threshold exceeded. Forcing exit.');
    process.exit(1);
  }, 10000).unref(); // .unref() keeps this timeout from keeping the process alive
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
