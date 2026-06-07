const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const setupSecurity = (app) => {
  // 1. Secure HTTP Headers
  app.use(helmet());

  // 2. Prevent MongoDB Operator Injection
  app.use(mongoSanitize());

  // 3. Enable CORS with configurable origin
  const allowedOrigin = process.env.CLIENT_URL || 'http://localhost:5173';
  app.use(cors({
    origin: allowedOrigin,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  }));

  // 4. Rate Limiting to prevent brute-force and DDoS
  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 1000, // Limit each IP to 1000 requests per windowMs
    message: {
      success: false,
      message: 'Too many requests from this IP. Please try again after 15 minutes.'
    },
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.use('/api', apiLimiter);
};

module.exports = setupSecurity;
