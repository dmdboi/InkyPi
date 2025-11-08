/**
 * Dependency injection container
 */

const Config = require('./config/Config');
const PluginManager = require('./plugins/pluginManager');

// Services
const PluginService = require('./services/pluginService');
const SettingsService = require('./services/settingsService');
const MainService = require('./services/mainService');

class Container {
  constructor() {
    this.instances = new Map();
  }

  getConfig() {
    if (!this.instances.has('config')) {
      this.instances.set('config', new Config());
    }
    return this.instances.get('config');
  }

  getPluginManager() {
    if (!this.instances.has('pluginManager')) {
      // PluginManager is exported as a singleton instance
      this.instances.set('pluginManager', PluginManager);
    }
    return this.instances.get('pluginManager');
  }

  getPluginService() {
    if (!this.instances.has('pluginService')) {
      const pluginManager = this.getPluginManager();
      const config = this.getConfig();
      this.instances.set('pluginService', new PluginService(pluginManager, config));
    }
    return this.instances.get('pluginService');
  }

  getSettingsService() {
    if (!this.instances.has('settingsService')) {
      const config = this.getConfig();
      this.instances.set('settingsService', new SettingsService(config));
    }
    return this.instances.get('settingsService');
  }

  getMainService() {
    if (!this.instances.has('mainService')) {
      const config = this.getConfig();
      const pluginManager = this.getPluginManager();
      this.instances.set('mainService', new MainService(config, pluginManager));
    }
    return this.instances.get('mainService');
  }

  // Initialize all services
  async initialize() {
    const pluginManager = this.getPluginManager();
    await pluginManager.loadPlugins();
    console.log('All services initialized');
  }
}

module.exports = new Container();