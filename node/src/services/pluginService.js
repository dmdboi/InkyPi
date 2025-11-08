/**
 * Plugin service for handling plugin-related business logic
 */

const BaseService = require('./baseService');
const { NotFoundError, ValidationError, ConflictError } = require('../utils/errors');
const { MESSAGES, TIME_UNITS } = require('../config/constants');
const Validator = require('../utils/validator');

class PluginService extends BaseService {
  constructor(pluginManager, config) {
    super();
    this.pluginManager = pluginManager;
    this.config = config;
  }

  getAllPlugins() {
    try {
      // Get plugins from both Node.js and Python systems
      const nodePlugins = this.pluginManager.getAllPlugins();
      const pythonPlugins = this.config.getPlugins();

      // Combine and deduplicate plugins
      const allPlugins = [...nodePlugins];

      // Add Python plugins that aren't already in Node.js plugins
      for (const pythonPlugin of pythonPlugins) {
        if (!allPlugins.find(p => p.id === pythonPlugin.id)) {
          allPlugins.push({
            id: pythonPlugin.id,
            display_name: pythonPlugin.name || pythonPlugin.id,
            class: pythonPlugin.class || 'Unknown'
          });
        }
      }

      this.logDebug('Retrieved all plugins', { count: allPlugins.length });
      return allPlugins;
    } catch (error) {
      this.handleError(error, 'getAllPlugins');
    }
  }

  getPlugin(pluginId) {
    try {
      Validator.validateRequired(pluginId, 'Plugin ID');

      const plugin = this.config.getPlugin(pluginId);
      if (!plugin) {
        throw new NotFoundError('Plugin');
      }

      return plugin;
    } catch (error) {
      this.handleError(error, 'getPlugin');
    }
  }

  async createPluginInstance(playlistName, pluginId, instanceName, refreshSettings, pluginSettings = {}) {
    try {
      // Validation
      Validator.validateRequired(playlistName, 'Playlist name');
      Validator.validateRequired(pluginId, 'Plugin ID');
      Validator.validateInstanceName(instanceName);

      const playlistManager = this.config.getPlaylistManager();
      const existing = playlistManager.findPlugin(pluginId, instanceName);
      if (existing) {
        throw new ConflictError(MESSAGES.ERROR.PLUGIN_INSTANCE_EXISTS.replace('{instance_name}', instanceName));
      }

      // Parse and validate refresh settings
      const refreshConfig = this._parseRefreshSettings(refreshSettings);

      const pluginDict = {
        plugin_id: pluginId,
        refresh: refreshConfig,
        plugin_settings: pluginSettings,
        name: instanceName
      };

      const result = playlistManager.addPluginToPlaylist(playlistName, pluginDict);
      if (!result) {
        throw new Error('Failed to add plugin to playlist');
      }

      this.config.writeConfig();
      this.logInfo('Plugin instance created', { pluginId, instanceName, playlistName });

      return { success: true, message: MESSAGES.SUCCESS.PLUGIN_CREATED };
    } catch (error) {
      this.handleError(error, 'createPluginInstance');
    }
  }

  updatePluginInstance(pluginId, instanceName, settings) {
    try {
      Validator.validateRequired(pluginId, 'Plugin ID');
      Validator.validateRequired(instanceName, 'Instance name');

      const playlistManager = this.config.getPlaylistManager();
      const pluginInstance = playlistManager.findPlugin(pluginId, instanceName);

      if (!pluginInstance) {
        throw new NotFoundError(`Plugin instance '${instanceName}'`);
      }

      pluginInstance.settings = settings;
      this.config.writeConfig();

      this.logInfo('Plugin instance updated', { pluginId, instanceName });
      return { success: true, message: MESSAGES.SUCCESS.PLUGIN_UPDATED };
    } catch (error) {
      this.handleError(error, 'updatePluginInstance');
    }
  }

  deletePluginInstance(pluginId, instanceName, playlistName) {
    try {
      Validator.validateRequired(pluginId, 'Plugin ID');
      Validator.validateRequired(instanceName, 'Instance name');
      Validator.validateRequired(playlistName, 'Playlist name');

      const playlistManager = this.config.getPlaylistManager();
      const playlist = playlistManager.getPlaylist(playlistName);

      if (!playlist) {
        throw new NotFoundError('Playlist');
      }

      const result = playlist.deletePlugin(pluginId, instanceName);
      if (!result) {
        throw new NotFoundError('Plugin instance');
      }

      this.config.writeConfig();
      this.logInfo('Plugin instance deleted', { pluginId, instanceName, playlistName });

      return { success: true, message: MESSAGES.SUCCESS.PLUGIN_DELETED };
    } catch (error) {
      this.handleError(error, 'deletePluginInstance');
    }
  }

  async refreshPlugin(pluginId, settings = {}) {
    try {
      Validator.validateRequired(pluginId, 'Plugin ID');

      // Check if it's a Node.js plugin first
      const nodePlugin = this.pluginManager.getPlugin(pluginId);
      if (nodePlugin) {
        // Generate image using Node.js plugin
        const imageResult = await this.pluginManager.generateImage(pluginId, settings);

        // Display the image
        await this.pluginManager.displayImage(imageResult.image);

        this.logInfo('Node.js plugin refresh completed', { pluginId, format: imageResult.format });
        return {
          success: true,
          message: MESSAGES.SUCCESS.REFRESH_TRIGGERED,
          format: imageResult.format
        };
      } else {
        // Fall back to Python plugin via display service
        const result = await this.pluginManager.manualRefresh(pluginId, settings);
        this.logInfo('Python plugin refresh completed', { pluginId });
        return result;
      }
    } catch (error) {
      this.handleError(error, 'refreshPlugin');
    }
  }

  displayPluginInstance(pluginId, playlistName, instanceName) {
    try {
      Validator.validateRequired(pluginId, 'Plugin ID');
      Validator.validateRequired(playlistName, 'Playlist name');
      Validator.validateRequired(instanceName, 'Instance name');

      const playlistManager = this.config.getPlaylistManager();
      const playlist = playlistManager.getPlaylist(playlistName);

      if (!playlist) {
        throw new NotFoundError(`Playlist '${playlistName}'`);
      }

      const pluginInstance = playlist.findPlugin(pluginId, instanceName);
      if (!pluginInstance) {
        throw new NotFoundError(`Plugin instance '${instanceName}'`);
      }

      // TODO: Implement actual display update when Python bridge is ready
      this.logInfo('Display requested for plugin instance', { pluginId, instanceName, playlistName });

      return { success: true, message: MESSAGES.SUCCESS.DISPLAY_UPDATED };
    } catch (error) {
      this.handleError(error, 'displayPluginInstance');
    }
  }

  _parseRefreshSettings(refreshSettings) {
    const settings = typeof refreshSettings === 'string' ? JSON.parse(refreshSettings) : refreshSettings;
    const refreshType = Validator.validateRefreshType(settings.refreshType);

    if (refreshType === 'interval') {
      const unit = Validator.validateTimeUnit(settings.unit);
      const interval = Validator.validateNumber(settings.interval, 'Refresh interval');

      const refreshIntervalSeconds = this._calculateSeconds(interval, unit);
      return { interval: refreshIntervalSeconds };
    } else {
      const refreshTime = Validator.validateRequired(settings.refreshTime, 'Refresh time');
      return { scheduled: refreshTime };
    }
  }

  _calculateSeconds(interval, unit) {
    switch (unit) {
      case TIME_UNITS.MINUTE:
        return interval * 60;
      case TIME_UNITS.HOUR:
        return interval * 3600;
      case TIME_UNITS.DAY:
        return interval * 86400;
      default:
        return interval;
    }
  }
}

module.exports = PluginService;