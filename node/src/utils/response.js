/**
 * Response utilities for consistent API responses
 */

const { HTTP_STATUS } = require('../config/constants');

class ResponseUtil {
  static success(res, data = null, message = null, statusCode = HTTP_STATUS.OK) {
    const response = { success: true };

    if (data !== null) {
      response.data = data;
    }

    if (message !== null) {
      response.message = message;
    }

    return res.status(statusCode).json(response);
  }

  static error(res, error, statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR) {
    const response = {
      success: false,
      error: error.message || error
    };

    // Include stack trace in development
    if (process.env.NODE_ENV === 'development' && error.stack) {
      response.stack = error.stack;
    }

    return res.status(statusCode).json(response);
  }

  static created(res, data = null, message = null) {
    return this.success(res, data, message, HTTP_STATUS.CREATED);
  }

  static badRequest(res, error) {
    return this.error(res, error, HTTP_STATUS.BAD_REQUEST);
  }

  static notFound(res, error = 'Resource not found') {
    return this.error(res, error, HTTP_STATUS.NOT_FOUND);
  }

  static conflict(res, error) {
    return this.error(res, error, HTTP_STATUS.CONFLICT);
  }
}

module.exports = ResponseUtil;