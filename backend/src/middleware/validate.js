const { validationResult } = require('express-validator');

/**
 * Middleware to run express-validator chains and return 400 on error.
 * @param {Array} validations - Array of express-validator chains
 */
const validate = (validations) => {
  return async (req, res, next) => {
    // Run all validations
    await Promise.all(validations.map(validation => validation.run(req)));

    const errors = validationResult(req);
    if (errors.isEmpty()) {
      return next();
    }

    // Format errors
    const extractedErrors = [];
    errors.array().map(err => extractedErrors.push({ [err.path || err.param]: err.msg }));

    return res.status(400).json({
      errors: extractedErrors,
    });
  };
};

module.exports = validate;
