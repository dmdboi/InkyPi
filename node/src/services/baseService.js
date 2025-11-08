/**
 * Base service class with common functionality
 */

const logger = require('../utils/logger');

class BaseService {
  constructor() {
    this.logger = logger;
  }

  handleError(error, operation = 'operation') {
    this.logger.error(`Error in ${operation}:`, error);
    throw error;
  }

  logInfo(message, meta = {}) {
    this.logger.info(message, meta);
  }

  logError(message, error = null, meta = {}) {
    this.logger.error(message, { error: error?.message, stack: error?.stack, ...meta });
  }

  logDebug(message, meta = {}) {
    this.logger.debug(message, meta);
  }
}

module.exports = BaseService;