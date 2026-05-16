require('dotenv').config();
const app = require('./app');

const PORT = process.env.PORT || 8000;

app.listen(PORT, () => {
  console.log(`[Gateway] Service running on port ${PORT}`);
  console.log(`[Gateway] Health check: http://localhost:${PORT}/api/v1/health`);
});
