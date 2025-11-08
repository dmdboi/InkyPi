/**
 * Input validation utilities
 */

const { ValidationError } = require('./errors');
const { VALIDATION, TIME_UNITS, REFRESH_TYPES, TIME_FORMAT, MESSAGES } = require('../config/constants');

class Validator {
  static validateRequired(value, fieldName) {
    if (value === undefined || value === null || value === '') {
      throw new ValidationError(MESSAGES.ERROR.REQUIRED_FIELD(fieldName));
    }
    return value;
  }

  static validateString(value, fieldName, options = {}) {
    const str = this.validateRequired(value, fieldName);

    if (typeof str !== 'string') {
      throw new ValidationError(`${fieldName} must be a string`);
    }

    if (options.minLength && str.length < options.minLength) {
      throw new ValidationError(`${fieldName} must be at least ${options.minLength} characters long`);
    }

    if (options.maxLength && str.length > options.maxLength) {
      throw new ValidationError(`${fieldName} must be no more than ${options.maxLength} characters long`);
    }

    if (options.pattern && !options.pattern.test(str)) {
      throw new ValidationError(options.patternMessage || `${fieldName} format is invalid`);
    }

    return str.trim();
  }

  static validateNumber(value, fieldName, options = {}) {
    const num = this.validateRequired(value, fieldName);

    const parsed = Number(num);
    if (isNaN(parsed)) {
      throw new ValidationError(`${fieldName} must be a valid number`);
    }

    if (options.min !== undefined && parsed < options.min) {
      throw new ValidationError(`${fieldName} must be at least ${options.min}`);
    }

    if (options.max !== undefined && parsed > options.max) {
      throw new ValidationError(`${fieldName} must be no more than ${options.max}`);
    }

    return parsed;
  }

  static validateEnum(value, allowedValues, fieldName) {
    const validated = this.validateRequired(value, fieldName);

    if (!allowedValues.includes(validated)) {
      throw new ValidationError(`Invalid ${fieldName}. Allowed values: ${allowedValues.join(', ')}`);
    }

    return validated;
  }

  static validateInstanceName(name) {
    return this.validateString(name, 'Instance name', {
      pattern: VALIDATION.INSTANCE_NAME_REGEX,
      patternMessage: MESSAGES.ERROR.INVALID_INSTANCE_NAME
    });
  }

  static validateRefreshType(type) {
    return this.validateEnum(type, Object.values(REFRESH_TYPES), 'Refresh type');
  }

  static validateTimeUnit(unit) {
    return this.validateEnum(unit, Object.values(TIME_UNITS), 'Time unit');
  }

  static validateTimeFormat(format) {
    return this.validateEnum(format, Object.values(TIME_FORMAT), 'Time format');
  }

  static validatePluginCycleInterval(seconds) {
    const validated = this.validateNumber(seconds, 'Plugin cycle interval', {
      min: VALIDATION.MIN_PLUGIN_CYCLE_INTERVAL,
      max: VALIDATION.MAX_PLUGIN_CYCLE_INTERVAL
    });

    if (validated > VALIDATION.MAX_PLUGIN_CYCLE_INTERVAL) {
      throw new ValidationError(MESSAGES.ERROR.INTERVAL_TOO_LONG);
    }

    if (validated < VALIDATION.MIN_PLUGIN_CYCLE_INTERVAL) {
      throw new ValidationError(MESSAGES.ERROR.INTERVAL_TOO_SHORT);
    }

    return validated;
  }

  static validateTimezone(timezone) {
    // Basic validation - could be enhanced with a timezone library
    return this.validateString(timezone, 'Timezone');
  }
}

module.exports = Validator;