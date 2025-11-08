/**
 * Settings service for handling settings-related business logic
 */

const BaseService = require('./baseService');
const { ValidationError } = require('../utils/errors');
const { MESSAGES, TIME_UNITS, TIME_FORMAT, DEFAULTS } = require('../config/constants');
const Validator = require('../utils/validator');
const os = require('os');

class SettingsService extends BaseService {
  constructor(config) {
    super();
    this.config = config;
  }

  getSettings() {
    try {
      const settings = this.config.getConfig();
      this.logDebug('Retrieved settings');
      return settings;
    } catch (error) {
      this.handleError(error, 'getSettings');
    }
  }

  updateSettings(settingsData) {
    try {
      const {
        unit,
        interval,
        timeFormat,
        timezoneName,
        deviceName,
        orientation,
        invertImage,
        logSystemStats,
        saturation,
        brightness,
        sharpness,
        contrast
      } = settingsData;

      // Validation
      Validator.validateEnum(unit, Object.values(TIME_UNITS), 'Plugin cycle interval unit');
      const parsedInterval = Validator.validateNumber(interval, 'Refresh interval');
      Validator.validateTimezone(timezoneName);
      Validator.validateTimeFormat(timeFormat);

      const previousIntervalSeconds = this.config.getConfig('plugin_cycle_interval_seconds');
      const pluginCycleIntervalSeconds = this._calculateSeconds(parsedInterval, unit);

      Validator.validatePluginCycleInterval(pluginCycleIntervalSeconds);

      const settings = {
        name: deviceName,
        orientation: orientation,
        inverted_image: invertImage === 'on',
        log_system_stats: logSystemStats === 'on',
        timezone: timezoneName,
        time_format: timeFormat,
        plugin_cycle_interval_seconds: pluginCycleIntervalSeconds,
        image_settings: {
          saturation: parseFloat(saturation) || DEFAULTS.IMAGE_SETTINGS.SATURATION,
          brightness: parseFloat(brightness) || DEFAULTS.IMAGE_SETTINGS.BRIGHTNESS,
          sharpness: parseFloat(sharpness) || DEFAULTS.IMAGE_SETTINGS.SHARPNESS,
          contrast: parseFloat(contrast) || DEFAULTS.IMAGE_SETTINGS.CONTRAST
        }
      };

      this.config.updateConfig(settings);

      // TODO: Signal config change to refresh task when implemented
      // if (pluginCycleIntervalSeconds !== previousIntervalSeconds) {
      //   refreshTask.signalConfigChange();
      // }

      this.logInfo('Settings updated', { deviceName, timezone: timezoneName });
      return { success: true, message: MESSAGES.SUCCESS.SETTINGS_UPDATED };
    } catch (error) {
      this.handleError(error, 'updateSettings');
    }
  }

  getTimezones() {
    try {
      // Return a curated list of common timezones
      const timezones = [
        'UTC',
        'US/Eastern',
        'US/Central',
        'US/Mountain',
        'US/Pacific',
        'Europe/London',
        'Europe/Paris',
        'Europe/Berlin',
        'Asia/Tokyo',
        'Australia/Sydney'
      ];

      return timezones;
    } catch (error) {
      this.handleError(error, 'getTimezones');
    }
  }

  getSystemInfo() {
    try {
      const systemInfo = {
        platform: os.platform(),
        arch: os.arch(),
        nodeVersion: process.version,
        uptime: os.uptime(),
        loadavg: os.loadavg(),
        totalmem: os.totalmem(),
        freemem: os.freemem(),
        cpus: os.cpus().length
      };

      this.logDebug('Retrieved system info');
      return systemInfo;
    } catch (error) {
      this.handleError(error, 'getSystemInfo');
    }
  }

  getLogs(hours = 2) {
    try {
      const parsedHours = Validator.validateNumber(hours, 'Hours', { min: 1, max: 168 }); // Max 1 week
      const now = new Date();

      // For now, return a simple log structure
      // In a real implementation, you'd read from systemd journal or log files
      const logContent = `InkyPi Logs - Last ${parsedHours} hours\n`;
      const logEntries = [
        `${now.toISOString()} INFO InkyPi server running on ${os.type()}`,
        `${now.toISOString()} INFO Node.js version: ${process.version}`,
        `${now.toISOString()} INFO Platform: ${os.platform()}`,
        `${now.toISOString()} INFO Log download requested for ${parsedHours} hours`,
        '\nNote: Full log integration with systemd journal will be implemented in migration.'
      ];

      return {
        content: logContent + logEntries.join('\n'),
        hours: parsedHours,
        timestamp: now.toISOString()
      };
    } catch (error) {
      this.handleError(error, 'getLogs');
    }
  }

  shutdown(reboot = false) {
    try {
      const { spawn } = require('child_process');

      if (reboot) {
        this.logInfo('System reboot initiated');
        spawn('sudo', ['reboot']);
        return { success: true, message: 'Reboot initiated' };
      } else {
        this.logInfo('System shutdown initiated');
        spawn('sudo', ['shutdown', '-h', 'now']);
        return { success: true, message: 'Shutdown initiated' };
      }
    } catch (error) {
      this.handleError(error, 'shutdown');
    }
  }

  _calculateSeconds(interval, unit) {
    switch (unit) {
      case TIME_UNITS.MINUTE:
        return interval * 60;
      case TIME_UNITS.HOUR:
        return interval * 3600;
      default:
        return interval;
    }
  }
}

module.exports = SettingsService;