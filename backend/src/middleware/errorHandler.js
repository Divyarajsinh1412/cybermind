const logger = require('../utils/logger');
const { errorResponse } = require('../utils/response');

const errorHandler = (err, req, res, next) => {
  logger.error(`Unhandled API Error on ${req.method} ${req.originalUrl}: ${err.message}`, err);

  const statusCode = err.statusCode || 500;
  const message = process.env.NODE_ENV === 'production' && statusCode === 500
    ? 'Internal server error occurred'
    : err.message || 'Internal server error';

  return errorResponse(res, message, statusCode, err.errors || null);
};

module.exports = errorHandler;

