/**
 * GlucoVision API Gateway - Microservice Registry
 * 
 * This file serves as the Single Source of Truth (SSoT) for downstream routing.
 * Services can be added, modified, or removed dynamically by updating this array.
 * 
 * Properties:
 *  - name: Unique identifier for the service.
 *  - prefix: The gateway endpoint prefix (e.g. /auth maps /api/v1/auth/*).
 *  - target: Dynamic target URL, configurable via environment variables with standard port defaults.
 *  - authRequired: Boolean indicating if authentication validation (ForwardAuth) is required.
 *  - ws: Boolean indicating if WebSocket proxying is enabled for this service.
 *  - timeout: Connection/response socket timeout in milliseconds.
 *  - rateLimit: Custom rate limiting rules (windowMs and max requests).
 */

const services = [
  {
    name: 'auth-service',
    prefix: '/auth',
    target: process.env.AUTH_SERVICE_URL || 'http://localhost:8001',
    authRequired: false,
    timeout: 5000,
    rateLimit: {
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 100, // Limit each IP to 100 requests per window
      message: 'Too many authentication attempts from this IP, please try again after 15 minutes'
    }
  },
  {
    name: 'user-service',
    prefix: '/users',
    target: process.env.USER_SERVICE_URL || 'http://localhost:8002',
    authRequired: true,
    timeout: 5000,
    rateLimit: {
      windowMs: 15 * 60 * 1000,
      max: 500
    }
  },
  {
    name: 'notification-service',
    prefix: '/notifications',
    target: process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:8003',
    authRequired: true,
    timeout: 5000
  },
  {
    name: 'food-recognition-service',
    prefix: '/food-recognition',
    target: process.env.FOOD_RECOGNITION_SERVICE_URL || 'http://localhost:8004',
    authRequired: true,
    timeout: 30000 // Slow GPU inference timeout (30 seconds)
  },
  {
    name: 'portion-estimation-service',
    prefix: '/portion-estimation',
    target: process.env.PORTION_ESTIMATION_SERVICE_URL || 'http://localhost:8005',
    authRequired: true,
    timeout: 30000 // Slow GPU inference timeout (30 seconds)
  },
  {
    name: 'cooking-ai-service',
    prefix: '/cooking-ai',
    target: process.env.COOKING_AI_SERVICE_URL || 'http://localhost:8006',
    authRequired: true,
    ws: true, // Supports WebSocket streaming for live feedback
    timeout: 30000
  },
  {
    name: 'prediction-service',
    prefix: '/prediction',
    target: process.env.PREDICTION_SERVICE_URL || 'http://localhost:8007',
    authRequired: true,
    timeout: 10000
  },
  {
    name: 'risk-alert-engine',
    prefix: '/risk-alerts',
    target: process.env.RISK_ALERT_ENGINE_URL || 'http://localhost:8008',
    authRequired: true,
    ws: true, // Supports WebSocket for real-time risk alerts
    timeout: 5000
  },
  {
    name: 'cgm-integration-service',
    prefix: '/cgm',
    target: process.env.CGM_INTEGRATION_SERVICE_URL || 'http://localhost:8009',
    authRequired: true,
    timeout: 10000
  },
  {
    name: 'recommendation-engine',
    prefix: '/recommendations',
    target: process.env.RECOMMENDATION_ENGINE_URL || 'http://localhost:8010',
    authRequired: true,
    timeout: 15000
  },
  {
    name: 'assistant-service',
    prefix: '/assistant',
    target: process.env.ASSISTANT_SERVICE_URL || 'http://localhost:8011',
    authRequired: true,
    ws: true, // Audio streaming
    timeout: 20000
  },
  {
    name: 'esp32-cam-streaming-service',
    prefix: '/esp32-cam',
    target: process.env.ESP32_CAM_STREAMING_SERVICE_URL || 'http://localhost:8012',
    authRequired: true,
    ws: true, // Dynamic camera controls & signaling
    timeout: 30000
  },
  {
    name: 'wearable-sync-service',
    prefix: '/wearable-sync',
    target: process.env.WEARABLE_SYNC_SERVICE_URL || 'http://localhost:8013',
    authRequired: true,
    timeout: 10000
  },
  {
    name: 'digital-twin-service',
    prefix: '/digital-twin',
    target: process.env.DIGITAL_TWIN_SERVICE_URL || 'http://localhost:8014',
    authRequired: true,
    timeout: 15000
  },
  {
    name: 'federated-learning',
    prefix: '/federated-learning',
    target: process.env.FEDERATED_LEARNING_SERVICE_URL || 'http://localhost:8015',
    authRequired: true,
    timeout: 15000
  },
  {
    name: 'data-collect-service',
    prefix: '/data-collect',
    target: process.env.DATA_COLLECT_SERVICE_URL || 'http://localhost:8016',
    authRequired: true,
    timeout: 10000
  }
];

module.exports = services;
