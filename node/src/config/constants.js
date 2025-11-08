/**
 * Application constants
 */

const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_SERVER_ERROR: 500
};

const REFRESH_TYPES = {
  INTERVAL: 'interval',
  SCHEDULED: 'scheduled'
};

const TIME_UNITS = {
  MINUTE: 'minute',
  HOUR: 'hour',
  DAY: 'day'
};

const TIME_FORMAT = {
  TWELVE_HOUR: '12h',
  TWENTY_FOUR_HOUR: '24h'
};

const IMAGE_ORIENTATIONS = {
  HORIZONTAL: 'horizontal',
  VERTICAL: 'vertical'
};

const DEFAULTS = {
  PORT: 8080,
  DISPLAY_SERVICE_URL: 'http://localhost:5000',
  TIMEZONE: 'UTC',
  TIME_FORMAT: TIME_FORMAT.TWENTY_FOUR_HOUR,
  ORIENTATION: IMAGE_ORIENTATIONS.HORIZONTAL,
  PLUGIN_CYCLE_INTERVAL_SECONDS: 3600, // 1 hour
  IMAGE_SETTINGS: {
    SATURATION: 1.0,
    BRIGHTNESS: 1.0,
    SHARPNESS: 1.0,
    CONTRAST: 1.0
  },
  LOG_LEVEL: 'info',
  REQUEST_LIMIT: '50mb'
};

const VALIDATION = {
  INSTANCE_NAME_REGEX: /^[a-zA-Z0-9\s]+$/,
  MAX_PLUGIN_CYCLE_INTERVAL: 86400, // 24 hours
  MIN_PLUGIN_CYCLE_INTERVAL: 60 // 1 minute
};

const MESSAGES = {
  SUCCESS: {
    SETTINGS_UPDATED: 'Settings updated successfully.',
    PLUGIN_CREATED: 'Plugin instance created successfully.',
    PLUGIN_UPDATED: 'Plugin instance updated successfully.',
    PLUGIN_DELETED: 'Plugin instance deleted successfully.',
    REFRESH_TRIGGERED: 'Refresh triggered successfully.',
    DISPLAY_UPDATED: 'Display updated successfully.',
    IMAGE_DISPLAYED: 'Image displayed successfully!'
  },
  ERROR: {
    PLUGIN_NOT_FOUND: 'Plugin not found',
    PLUGIN_INSTANCE_EXISTS: 'Plugin instance already exists',
    PLAYLIST_NOT_FOUND: 'Playlist not found',
    INVALID_REFRESH_TYPE: 'Invalid refresh type',
    INVALID_TIME_UNIT: 'Invalid time unit',
    INVALID_TIME_FORMAT: 'Invalid time format',
    INVALID_INSTANCE_NAME: 'Instance name can only contain alphanumeric characters and spaces',
    REQUIRED_FIELD: (field) => `${field} is required`,
    INTERVAL_TOO_LONG: 'Plugin cycle interval must be less than 24 hours',
    INTERVAL_TOO_SHORT: 'Plugin cycle interval must be at least 1 minute'
  }
};

const ROUTES = {
  API_PREFIX: '/api',
  WEB_ROUTES: {
    DASHBOARD: '/dashboard',
    SETTINGS: '/settings',
    PLUGINS: '/plugins',
    PLAYLISTS: '/playlists'
  },
  API_ROUTES: {
    MAIN: '/',
    SETTINGS: '/settings',
    PLUGINS: '/plugins',
    PLAYLISTS: '/playlists'
  }
};

const FILE_PATHS = {
  VIEWS_DIR: './views',
  PUBLIC_DIR: '../public',
  STATIC_DIR: '../../src/static',
  CONFIG_FILE: '../src/config/device.json',
  PLUGIN_DIR: '../src/plugins',
  NODE_PLUGINS_DIR: './plugins'
};

module.exports = {
  HTTP_STATUS,
  REFRESH_TYPES,
  TIME_UNITS,
  TIME_FORMAT,
  IMAGE_ORIENTATIONS,
  DEFAULTS,
  VALIDATION,
  MESSAGES,
  ROUTES,
  FILE_PATHS
};