const express = require('express');
const router = express.Router();

// GET /api/playlists - Get all playlists
router.get('/', (req, res) => {
  const config = req.config;
  const playlistManager = config.getPlaylistManager();

  try {
    const playlists = playlistManager.toDict();
    res.json({ success: true, data: playlists });
  } catch (error) {
    console.error('Error getting playlists:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/playlists/page - Get playlist management page
router.get('/page', (req, res) => {
  const config = req.config;
  const playlistManager = config.getPlaylistManager();
  const refreshInfo = config.getRefreshInfo();

  try {
    res.render('playlist', {
      title: 'Playlists',
      playlistConfig: playlistManager.toDict(),
      refreshInfo: refreshInfo.toDict(),
      layout: 'inky'
    });
  } catch (error) {
    console.error('Error rendering playlist page:', error);
    res.status(500).render('error', {
      title: 'Error',
      error: error.message,
      layout: 'inky'
    });
  }
});

// GET /api/playlists/:name - Get specific playlist
router.get('/:name', (req, res) => {
  const config = req.config;
  const playlistManager = config.getPlaylistManager();
  const { name } = req.params;

  try {
    const playlist = playlistManager.getPlaylist(name);
    if (!playlist) {
      return res.status(404).json({ success: false, error: `Playlist '${name}' not found` });
    }

    res.json({ success: true, data: playlist.toDict() });
  } catch (error) {
    console.error('Error getting playlist:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/playlists - Create new playlist
router.post('/', (req, res) => {
  const config = req.config;
  const playlistManager = config.getPlaylistManager();

  const { name, start_time, end_time } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ success: false, error: "Playlist name is required" });
  }
  if (!start_time || !end_time) {
    return res.status(400).json({ success: false, error: "Start time and End time are required" });
  }

  try {
    const existingPlaylist = playlistManager.getPlaylist(name);
    if (existingPlaylist) {
      return res.status(400).json({ success: false, error: `Playlist with name '${name}' already exists` });
    }

    const result = playlistManager.addPlaylist(name, start_time, end_time);
    if (!result) {
      return res.status(500).json({ success: false, error: "Failed to create playlist" });
    }

    config.writeConfig();
    res.status(201).json({ success: true, message: "Created new playlist!", data: { name, start_time, end_time } });
  } catch (error) {
    console.error('Error creating playlist:', error);
    res.status(500).json({ success: false, error: `An error occurred: ${error.message}` });
  }
});

// PUT /api/playlists/:name - Update playlist
router.put('/:name', (req, res) => {
  const config = req.config;
  const playlistManager = config.getPlaylistManager();
  const { name } = req.params;

  const { new_name, start_time, end_time } = req.body;
  
  if (!new_name || !start_time || !end_time) {
    return res.status(400).json({ success: false, error: "Missing required fields" });
  }
  
  try {
    const playlist = playlistManager.getPlaylist(name);
    if (!playlist) {
      return res.status(404).json({ success: false, error: `Playlist '${name}' does not exist` });
    }

    const result = playlistManager.updatePlaylist(name, new_name, start_time, end_time);
    if (!result) {
      return res.status(500).json({ success: false, error: "Failed to update playlist" });
    }
    
    config.writeConfig();

    res.json({ success: true, message: `Updated playlist '${new_name}'!` });
  } catch (error) {
    console.error('Error updating playlist:', error);
    res.status(500).json({ success: false, error: `An error occurred: ${error.message}` });
  }
});

// DELETE /api/playlists/:name - Delete playlist
router.delete('/:name', (req, res) => {
  const config = req.config;
  const playlistManager = config.getPlaylistManager();
  const { name } = req.params;

  try {
    const playlist = playlistManager.getPlaylist(name);
    if (!playlist) {
      return res.status(404).json({ success: false, error: `Playlist '${name}' does not exist` });
    }

    playlistManager.deletePlaylist(name);
    config.writeConfig();

    res.json({ success: true, message: `Deleted playlist '${name}'!` });
  } catch (error) {
    console.error('Error deleting playlist:', error);
    res.status(500).json({ success: false, error: `An error occurred: ${error.message}` });
  }
});

// GET /api/playlists/:name/plugins - Get plugins in specific playlist
router.get('/:name/plugins', (req, res) => {
  const config = req.config;
  const playlistManager = config.getPlaylistManager();
  const { name } = req.params;

  try {
    const playlist = playlistManager.getPlaylist(name);
    if (!playlist) {
      return res.status(404).json({ success: false, error: `Playlist '${name}' not found` });
    }

    const plugins = playlist.plugins.map(plugin => plugin.toDict());
    res.json({ success: true, data: plugins });
  } catch (error) {
    console.error('Error getting playlist plugins:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/playlists/:name/plugins - Add plugin to playlist
router.post('/:name/plugins', (req, res) => {
  const config = req.config;
  const playlistManager = config.getPlaylistManager();
  const { name } = req.params;

  try {
    const { plugin_id, instance_name, refresh_settings, plugin_settings } = req.body;

    // Validation
    if (!plugin_id) {
      return res.status(400).json({ success: false, error: "Plugin ID is required" });
    }
    if (!instance_name || !instance_name.trim()) {
      return res.status(400).json({ success: false, error: "Instance name is required" });
    }
    if (!/^[a-zA-Z0-9\s]+$/.test(instance_name)) {
      return res.status(400).json({ success: false, error: "Instance name can only contain alphanumeric characters and spaces" });
    }

    const existing = playlistManager.findPlugin(plugin_id, instance_name);
    if (existing) {
      return res.status(400).json({ success: false, error: `Plugin instance '${instance_name}' already exists` });
    }

    // Parse refresh settings
    let refreshConfig;
    const refreshSettings = typeof refresh_settings === 'string' ? JSON.parse(refresh_settings) : refresh_settings;
    const refreshType = refreshSettings.refreshType;

    if (!refreshType || !["interval", "scheduled"].includes(refreshType)) {
      return res.status(400).json({ success: false, error: "Refresh type is required" });
    }

    if (refreshType === "interval") {
      const unit = refreshSettings.unit;
      const interval = refreshSettings.interval;
      
      if (!unit || !["minute", "hour", "day"].includes(unit)) {
        return res.status(400).json({ success: false, error: "Refresh interval unit is required" });
      }
      if (!interval) {
        return res.status(400).json({ success: false, error: "Refresh interval is required" });
      }
      
      const refreshIntervalSeconds = calculateSeconds(parseInt(interval), unit);
      refreshConfig = { interval: refreshIntervalSeconds };
    } else {
      const refreshTime = refreshSettings.refreshTime;
      if (!refreshTime) {
        return res.status(400).json({ success: false, error: "Refresh time is required" });
      }
      refreshConfig = { scheduled: refreshTime };
    }

    const pluginDict = {
      plugin_id: plugin_id,
      refresh: refreshConfig,
      plugin_settings: plugin_settings || {},
      name: instance_name
    };

    const result = playlistManager.addPluginToPlaylist(name, pluginDict);
    if (!result) {
      return res.status(500).json({ success: false, error: "Failed to add to playlist" });
    }

    config.writeConfig();
    res.status(201).json({ success: true, message: "Plugin added to playlist successfully." });
  } catch (error) {
    console.error('Error adding plugin to playlist:', error);
    res.status(500).json({ success: false, error: `An error occurred: ${error.message}` });
  }
});

// DELETE /api/playlists/:name/plugins/:instance_name - Remove plugin from playlist
router.delete('/:name/plugins/:instance_name', (req, res) => {
  const config = req.config;
  const playlistManager = config.getPlaylistManager();
  const { name, instance_name } = req.params;
  const { plugin_id } = req.query;

  if (!plugin_id) {
    return res.status(400).json({ success: false, error: "Plugin ID is required" });
  }

  try {
    const playlist = playlistManager.getPlaylist(name);
    if (!playlist) {
      return res.status(404).json({ success: false, error: "Playlist not found" });
    }

    const result = playlist.deletePlugin(plugin_id, instance_name);
    if (!result) {
      return res.status(400).json({ success: false, error: "Plugin instance not found" });
    }

    config.writeConfig();
    res.json({ success: true, message: "Removed plugin from playlist." });
  } catch (error) {
    console.error('Error removing plugin from playlist:', error);
    res.status(500).json({ success: false, error: `An error occurred: ${error.message}` });
  }
});

// Helper function to calculate seconds from interval and unit
function calculateSeconds(interval, unit) {
  switch (unit) {
    case 'minute':
      return interval * 60;
    case 'hour':
      return interval * 3600;
    case 'day':
      return interval * 86400;
    default:
      return interval;
  }
}

module.exports = router;