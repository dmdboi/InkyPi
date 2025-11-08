const fs = require('fs-extra');
const path = require('path');
const { PlaylistManager, RefreshInfo } = require('./models');

class Config {
  constructor() {
    this.BASE_DIR = path.dirname(__dirname);
    this.configFile = path.join(this.BASE_DIR, '..', 'src', 'config', 'device.json');
    this.currentImageFile = path.join(this.BASE_DIR, '..', 'src', 'static', 'images', 'current_image.png');
    this.pluginImageDir = path.join(this.BASE_DIR, '..', 'src', 'static', 'images', 'plugins');
    
    this.config = this.readConfig();
    this.pluginsList = this.readPluginsList();
    this.playlistManager = this.loadPlaylistManager();
    this.refreshInfo = this.loadRefreshInfo();
  }

  readConfig() {
    try {
      const configData = fs.readJsonSync(this.configFile);
      console.debug('Loaded config:', JSON.stringify(configData, null, 3));
      return configData;
    } catch (error) {
      console.error('Error reading config:', error);
      throw error;
    }
  }

  readPluginsList() {
    const pluginsList = [];
    const pluginsDir = path.join(this.BASE_DIR, '..', 'src', 'plugins');
    
    try {
      const plugins = fs.readdirSync(pluginsDir).sort();
      
      for (const plugin of plugins) {
        const pluginPath = path.join(pluginsDir, plugin);
        
        if (fs.statSync(pluginPath).isDirectory() && plugin !== '__pycache__') {
          const pluginInfoFile = path.join(pluginPath, 'plugin-info.json');
          
          if (fs.existsSync(pluginInfoFile)) {
            console.debug(`Reading plugin info from ${pluginInfoFile}`);
            const pluginInfo = fs.readJsonSync(pluginInfoFile);
            pluginsList.push(pluginInfo);
          }
        }
      }
    } catch (error) {
      console.error('Error reading plugins list:', error);
    }
    
    return pluginsList;
  }

  writeConfig() {
    try {
      console.debug(`Writing device config to ${this.configFile}`);
      this.updateValue('playlist_config', this.playlistManager.toDict());
      this.updateValue('refresh_info', this.refreshInfo.toDict());
      fs.writeJsonSync(this.configFile, this.config, { spaces: 4 });
    } catch (error) {
      console.error('Error writing config:', error);
      throw error;
    }
  }

  getConfig(key = null, defaultValue = {}) {
    if (key !== null) {
      return this.config[key] || defaultValue;
    }
    return this.config;
  }

  getPlugins() {
    return this.pluginsList;
  }

  getPlugin(pluginId) {
    return this.pluginsList.find(plugin => plugin.id === pluginId) || null;
  }

  getResolution() {
    const resolution = this.getConfig('resolution');
    const [width, height] = resolution;
    return [parseInt(width), parseInt(height)];
  }

  updateConfig(config) {
    this.config = { ...this.config, ...config };
    this.writeConfig();
  }

  updateValue(key, value, write = false) {
    this.config[key] = value;
    if (write) {
      this.writeConfig();
    }
  }

  loadEnvKey(key) {
    return process.env[key];
  }

  loadPlaylistManager() {
    const playlistConfig = this.getConfig('playlist_config');
    const playlistManager = PlaylistManager.fromDict(playlistConfig);
    
    if (playlistManager.playlists.length === 0) {
      playlistManager.addDefaultPlaylist();
    }
    
    return playlistManager;
  }

  loadRefreshInfo() {
    const refreshInfo = this.getConfig('refresh_info');
    return RefreshInfo.fromDict(refreshInfo);
  }

  getPlaylistManager() {
    return this.playlistManager;
  }

  getRefreshInfo() {
    return this.refreshInfo;
  }
}

module.exports = Config;