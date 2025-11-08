/**
 * Logging utility using winston for structured logging
 */

const winston = require('winston');
const path = require('path');
const { DEFAULTS } = require('../config/constants');

const logFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || DEFAULTS.LOG_LEVEL,
  format: logFormat,
  defaultMeta: { service: 'inkypi-node' },
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

// Add file logging in production
if (process.env.NODE_ENV === 'production') {
  logger.add(new winston.transports.File({
    filename: path.join(__dirname, '../../logs/error.log'),
    level: 'error'
  }));
  logger.add(new winston.transports.File({
    filename: path.join(__dirname, '../../logs/combined.log')
  }));
}

module.exports = logger;