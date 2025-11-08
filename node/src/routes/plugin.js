const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs-extra');
const ResponseUtil = require('../utils/response');

// GET /api/plugins - Get all plugins
router.get('/', async (req, res) => {
  try {
    const { services } = req;
    const plugins = services.plugin.getAllPlugins();
    ResponseUtil.success(res, plugins);
  } catch (error) {
    ResponseUtil.error(res, error);
  }
});

// GET /api/plugins/:id - Get specific plugin
router.get('/:id', (req, res) => {
  try {
    const { services } = req;
    const { id } = req.params;
    const plugin = services.plugin.getPlugin(id);
    ResponseUtil.success(res, plugin);
  } catch (error) {
    ResponseUtil.error(res, error);
  }
});

// GET /api/plugins/:id/page - Get plugin configuration page
router.get('/:id/page', (req, res) => {
  try {
    const { config, container } = req;
    const { id } = req.params;
    const playlistManager = config.getPlaylistManager();
    const pluginManager = container.getPluginManager();

    // Check if it's a Node.js plugin first
    const nodePlugin = pluginManager.getPlugin(id);
    let pluginConfig;

    if (nodePlugin) {
      // Node.js plugin
      pluginConfig = {
        id: nodePlugin.config.id,
        display_name: nodePlugin.config.display_name,
        name: nodePlugin.config.display_name
      };
    } else {
      // Python plugin
      pluginConfig = config.getPlugin(id);
      if (!pluginConfig) {
        return ResponseUtil.notFound(res, 'Plugin not found');
      }
    }

    const templateParams = {
      playlists: playlistManager.getPlaylistNames(),
      plugin_settings: {},
      plugin_instance: null,
      style_settings: true  // Enable style settings for Node.js plugins
    };

    // Check if updating existing plugin instance
    const pluginInstanceName = req.query.instance;
    if (pluginInstanceName) {
      const pluginInstance = playlistManager.findPlugin(id, pluginInstanceName);
      if (!pluginInstance) {
        return ResponseUtil.error(res, new Error(`Plugin instance: ${pluginInstanceName} does not exist`));
      }
      templateParams.plugin_settings = pluginInstance.settings;
      templateParams.plugin_instance = pluginInstanceName;
    }

    // Get settings template path
    let settingsTemplate = 'base_plugin/settings.html';
    if (nodePlugin) {
      const templateInfo = nodePlugin.getSettingsTemplate();
      settingsTemplate = templateInfo.settings_template;
    }

    res.render('plugin', {
      title: pluginConfig.display_name || pluginConfig.name || 'Plugin',
      plugin: pluginConfig,
      settings_template: settingsTemplate,
      ...templateParams,
      layout: 'inky'
    });
  } catch (error) {
    ResponseUtil.error(res, error);
  }
});

// POST /api/plugins - Create new plugin instance
router.post('/', (req, res) => {
  try {
    const { services } = req;
    const { playlist_name, plugin_id, instance_name, refresh_settings, plugin_settings } = req.body;

    const result = services.plugin.createPluginInstance(
      playlist_name,
      plugin_id,
      instance_name,
      refresh_settings,
      plugin_settings
    );

    ResponseUtil.success(res, null, result.message);
  } catch (error) {
    ResponseUtil.error(res, error);
  }
});

// PUT /api/plugins/:id/instances/:instance_name - Update plugin instance
router.put('/:id/instances/:instance_name', (req, res) => {
  try {
    const { services } = req;
    const { id, instance_name } = req.params;

    const result = services.plugin.updatePluginInstance(id, instance_name, req.body);
    ResponseUtil.success(res, null, result.message);
  } catch (error) {
    ResponseUtil.error(res, error);
  }
});

// DELETE /api/plugins/:id/instances/:instance_name - Delete plugin instance
router.delete('/:id/instances/:instance_name', (req, res) => {
  try {
    const { services } = req;
    const { id, instance_name } = req.params;
    const { playlist_name } = req.query;

    const result = services.plugin.deletePluginInstance(id, instance_name, playlist_name);
    ResponseUtil.success(res, null, result.message);
  } catch (error) {
    ResponseUtil.error(res, error);
  }
});

// POST /api/plugins/:id/refresh - Trigger manual refresh
router.post('/:id/refresh', async (req, res) => {
  try {
    const { services } = req;
    const { id } = req.params;
    const { settings = {} } = req.body;

    const result = await services.plugin.refreshPlugin(id, settings);
    ResponseUtil.success(res, result);
  } catch (error) {
    ResponseUtil.error(res, error);
  }
});

// POST /api/plugins/:id/display - Display plugin instance
router.post('/:id/display', (req, res) => {
  try {
    const { services } = req;
    const { id } = req.params;
    const { playlist_name, instance_name } = req.body;

    const result = services.plugin.displayPluginInstance(id, playlist_name, instance_name);
    ResponseUtil.success(res, null, result.message);
  } catch (error) {
    ResponseUtil.error(res, error);
  }
});

// GET /api/plugins/:id/images/:filename - Serve plugin images and static files
router.get('/:id/images/:filename', (req, res) => {
  try {
    const { id, filename } = req.params;
    const { FILE_PATHS } = require('../config/constants');

    let pluginDir;

    // Check if it's a Node.js plugin first
    const nodePluginDir = path.join(__dirname, FILE_PATHS.NODE_PLUGINS_DIR, id);
    if (fs.existsSync(nodePluginDir)) {
      pluginDir = nodePluginDir;
    } else {
      // Fall back to Python plugins
      pluginDir = path.join(__dirname, FILE_PATHS.PLUGIN_DIR, id);
    }

    // Security check to prevent directory traversal
    const safePath = path.resolve(path.join(pluginDir, filename));
    if (!safePath.startsWith(path.resolve(pluginDir))) {
      return ResponseUtil.error(res, new Error('Invalid path'), 403);
    }

    // Check if directory and file exist
    if (!fs.existsSync(pluginDir)) {
      return ResponseUtil.notFound(res, 'Plugin directory not found');
    }

    if (!fs.existsSync(safePath)) {
      return ResponseUtil.notFound(res, 'File not found');
    }

    // Serve file from plugin directory
    res.sendFile(safePath);
  } catch (error) {
    ResponseUtil.error(res, error);
  }
});

module.exports = router;