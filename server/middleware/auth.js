const jwt = require('jsonwebtoken');
const { ErrorResponse } = require('./errorHandler');
const User = require('../models/User');
const logger = require('../config/logger');

// Protect routes - Verify JWT Access Token
const protect = async (req, res, next) => {
  let token;

  // Read token from Authorization header or cookies
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies && req.cookies.accessToken) {
    token = req.cookies.accessToken;
  }

  // Make sure token exists
  if (!token) {
    return next(new ErrorResponse('Not authorized to access this route. Missing access token.', 401));
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'supersecretjwtkeyforaccesstokens12345!@#');
    
    // Attach user from database
    req.user = await User.findById(decoded.id);
    
    if (!req.user) {
      return next(new ErrorResponse('User account matching this token was not found.', 404));
    }

    next();
  } catch (err) {
    logger.warn('Token validation failed: %s', err.message);
    return next(new ErrorResponse('Not authorized to access this route. Invalid or expired token.', 401));
  }
};

// Grant access to specific RBAC roles
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ErrorResponse('User context is missing. protect middleware must be called first.', 500));
    }
    
    if (!roles.includes(req.user.role)) {
      return next(new ErrorResponse(`User role '${req.user.role}' is not authorized to access this route.`, 403));
    }
    
    next();
  };
};

// Optional protect - parses token if present, does not fail if missing
const optionalProtect = async (req, res, next) => {
  let token;

  // Read token from Authorization header or cookies
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies && req.cookies.accessToken) {
    token = req.cookies.accessToken;
  }

  if (token) {
    try {
      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'supersecretjwtkeyforaccesstokens12345!@#');
      
      // Attach user from database
      req.user = await User.findById(decoded.id);
    } catch (err) {
      logger.warn('Optional token validation failed: %s', err.message);
    }
  }

  next();
};

module.exports = { protect, authorize, optionalProtect };

