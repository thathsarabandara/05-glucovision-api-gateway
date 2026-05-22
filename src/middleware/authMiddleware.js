/**
 * GlucoVision API Gateway - ForwardAuth Middleware
 * 
 * Intercepts requests for authenticated routes and verifies identity.
 * In production: Delegated to `06-auth-service` via HTTP POST /api/v1/auth/validate.
 * In development/mock mode: Emulates token decoding and verifies mock bearer credentials.
 */

const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://localhost:8001';
const MOCK_AUTH = process.env.MOCK_AUTH === 'true' || process.env.NODE_ENV === 'development';

const authMiddleware = async (req, res, next) => {
  try {
    // 1. Extract the Authorization Header
    const authHeader = req.headers['authorization'];
    if (!authHeader) {
      return res.status(401).json({
        status: 'fail',
        message: 'Access Denied: No Authorization header provided'
      });
    }

    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') {
      return res.status(401).json({
        status: 'fail',
        message: 'Access Denied: Invalid Authorization header format. Expected Bearer <token>'
      });
    }

    const token = parts[1];
    if (!token) {
      return res.status(401).json({
        status: 'fail',
        message: 'Access Denied: Token missing'
      });
    }

    // 2. Handle Mock Authentication (Development Fallback)
    if (MOCK_AUTH) {
      console.log(`[Gateway] [Auth] Running in Mock Auth Mode. Token: ${token.substring(0, 15)}...`);
      
      let mockUser = {
        id: 'mock-12345',
        email: 'patient@glucovision.com',
        role: 'patient',
        name: 'Mock Sri Lankan Patient'
      };

      // Support custom mock roles for easy engineering testing
      if (token.includes('clinician') || token.includes('doctor')) {
        mockUser = {
          id: 'mock-67890',
          email: 'doctor@glucovision.com',
          role: 'clinician',
          name: 'Mock Endocrinologist'
        };
      } else if (token.includes('admin')) {
        mockUser = {
          id: 'mock-99999',
          email: 'admin@glucovision.com',
          role: 'admin',
          name: 'Mock Platform Admin'
        };
      } else if (token.includes('researcher')) {
        mockUser = {
          id: 'mock-77777',
          email: 'researcher@glucovision.com',
          role: 'researcher',
          name: 'Mock Medical Researcher'
        };
      }

      req.user = mockUser;
      return next();
    }

    // 3. Handle Production ForwardAuth Call to Auth Service
    console.log(`[Gateway] [Auth] Forwarding JWT to auth-service: ${AUTH_SERVICE_URL}/api/v1/auth/validate`);
    
    try {
      const response = await fetch(`${AUTH_SERVICE_URL}/api/v1/auth/validate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': authHeader
        }
      });

      const responseData = await response.json().catch(() => null);

      if (response.ok) {
        // Validation succeeded. Attach decoded user payload to request
        req.user = responseData?.data || responseData;
        console.log(`[Gateway] [Auth] Token validated successfully for user: ${req.user?.email || req.user?.id}`);
        return next();
      } else {
        // Validation failed
        const status = response.status || 401;
        const msg = responseData?.message || 'Invalid or expired authentication token';
        console.warn(`[Gateway] [Auth] Token validation rejected by Auth Service: Code ${status}`);
        return res.status(status).json({
          status: 'fail',
          message: `Authentication failed: ${msg}`
        });
      }
    } catch (fetchErr) {
      console.error(`[Gateway] [Auth] Failed to reach Auth Service:`, fetchErr.message);
      return res.status(503).json({
        status: 'error',
        message: 'Authentication unavailable: Auth Service is currently unreachable'
      });
    }

  } catch (err) {
    console.error('[Gateway] [Auth] Unexpected authentication error:', err);
    return res.status(500).json({
      status: 'error',
      message: 'Internal Gateway Authentication Error'
    });
  }
};

module.exports = authMiddleware;
