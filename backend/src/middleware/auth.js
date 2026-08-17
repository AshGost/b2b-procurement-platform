const jwt = require('jsonwebtoken');
const prisma = require('../config/database.js');
const env = require('../config/env.js');

/**
 * Middleware to authenticate a user using JWT.
 * Expects 'Authorization: Bearer <token>'
 */
const authenticate = async (req, res, next) => {
  try {
    let token;
    
    // Check header
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    
    if (!token) {
      return res.status(401).json({ error: 'Not authorized to access this route' });
    }
    
    // Verify token
    const decoded = jwt.verify(token, env.JWT_SECRET || process.env.JWT_SECRET);
    
    // Fetch fresh user from DB
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      }
    });
    
    if (!user) {
      return res.status(401).json({ error: 'User no longer exists' });
    }
    
    // Attach user to request object
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Not authorized to access this route' });
  }
};

/**
 * Middleware to restrict access to specific roles.
 * Must be used after authenticate middleware.
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ 
        error: `User role ${req.user ? req.user.role : 'unknown'} is not authorized to access this route` 
      });
    }
    next();
  };
};

module.exports = {
  authenticate,
  authorize
};
