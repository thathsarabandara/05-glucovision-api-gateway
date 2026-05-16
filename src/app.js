const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const routes = require('./routes');

const app = express();

// Security Middleware
app.use(helmet());
app.use(cors());

// Logging
app.use(morgan('dev'));

// Body Parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API Routes
app.use('/api/v1', routes);

// Root Endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to GlucoVision API Gateway',
    version: '1.0.0',
    status: 'online'
  });
});

// Error Handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    status: 'error',
    message: 'Internal Server Error'
  });
});

module.exports = app;
