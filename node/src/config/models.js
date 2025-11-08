class RefreshInfo {
  constructor(refreshType, pluginId, refreshTime, imageHash, playlist = null, pluginInstance = null) {
    this.refreshTime = refreshTime;
    this.imageHash = imageHash;
    this.refreshType = refreshType;
    this.pluginId = pluginId;
    this.playlist = playlist;
    this.pluginInstance = pluginInstance;
  }

  getRefreshDatetime() {
    if (!this.refreshTime) return null;
    return new Date(this.refreshTime);
  }

  toDict() {
    const refreshDict = {
      refresh_time: this.refreshTime,
      image_hash: this.imageHash,
      refresh_type: this.refreshType,
      plugin_id: this.pluginId,
    };
    
    if (this.playlist) {
      refreshDict.playlist = this.playlist;
    }
    if (this.pluginInstance) {
      refreshDict.plugin_instance = this.pluginInstance;
    }
    
    return refreshDict;
  }

  static fromDict(data) {
    return new RefreshInfo(
      data.refresh_time,
      data.image_hash,
      data.refresh_type,
      data.plugin_id,
      data.playlist || null,
      data.plugin_instance || null
    );
  }
}

class PlaylistManager {
  constructor(playlists = [], activePlaylist = null) {
    this.playlists = playlists;
    this.activePlaylist = activePlaylist;
  }

  static get DEFAULT_PLAYLIST_START() { return "00:00"; }
  static get DEFAULT_PLAYLIST_END() { return "24:00"; }

  getPlaylistNames() {
    return this.playlists.map(p => p.name);
  }

  addDefaultPlaylist() {
    this.playlists.push(
      new Playlist("Default", PlaylistManager.DEFAULT_PLAYLIST_START, PlaylistManager.DEFAULT_PLAYLIST_END, [])
    );
  }

  findPlugin(pluginId, instance) {
    for (const playlist of this.playlists) {
      const plugin = playlist.findPlugin(pluginId, instance);
      if (plugin) return plugin;
    }
    return null;
  }

  determineActivePlaylist(currentDatetime) {
    const currentTime = this.formatTime(currentDatetime);

    // Get active playlists that have plugins
    const activePlaylists = this.playlists.filter(p => p.isActive(currentTime));
    if (activePlaylists.length === 0) {
      return null;
    }

    // Sort playlists by priority
    activePlaylists.sort((a, b) => a.getPriority() - b.getPriority());
    return activePlaylists[0];
  }

  getPlaylist(playlistName) {
    return this.playlists.find(p => p.name === playlistName) || null;
  }

  addPluginToPlaylist(playlistName, pluginData) {
    const playlist = this.getPlaylist(playlistName);
    if (playlist) {
      return playlist.addPlugin(pluginData);
    } else {
      console.warn(`Playlist '${playlistName}' not found.`);
    }
    return false;
  }

  addPlaylist(name, startTime = null, endTime = null) {
    if (!startTime) startTime = PlaylistManager.DEFAULT_PLAYLIST_START;
    if (!endTime) endTime = PlaylistManager.DEFAULT_PLAYLIST_END;
    
    this.playlists.push(new Playlist(name, startTime, endTime));
    return true;
  }

  updatePlaylist(oldName, newName, startTime, endTime) {
    const playlist = this.getPlaylist(oldName);
    if (playlist) {
      playlist.name = newName;
      playlist.startTime = startTime;
      playlist.endTime = endTime;
      return true;
    }
    console.warn(`Playlist '${oldName}' not found.`);
    return false;
  }

  deletePlaylist(name) {
    this.playlists = this.playlists.filter(p => p.name !== name);
  }

  toDict() {
    return {
      playlists: this.playlists.map(p => p.toDict()),
      active_playlist: this.activePlaylist
    };
  }

  static fromDict(data) {
    return new PlaylistManager(
      (data.playlists || []).map(p => Playlist.fromDict(p)),
      data.active_playlist || null
    );
  }

  static shouldRefresh(latestRefresh, intervalSeconds, currentTime) {
    if (!latestRefresh) return true;
    return (currentTime - latestRefresh) >= (intervalSeconds * 1000);
  }

  formatTime(date) {
    return date.toTimeString().slice(0, 5); // HH:MM format
  }
}

class Playlist {
  constructor(name, startTime, endTime, plugins = null, currentPluginIndex = null) {
    this.name = name;
    this.startTime = startTime;
    this.endTime = endTime;
    this.plugins = plugins ? plugins.map(p => PluginInstance.fromDict(p)) : [];
    this.currentPluginIndex = currentPluginIndex;
  }

  isActive(currentTime) {
    if (this.startTime <= this.endTime) {
      // Non-wrapping window (EG: 09:00-15:00)
      return this.startTime <= currentTime && currentTime < this.endTime;
    } else {
      // Wrapping window across midnight (EG: 21:00-03:00)
      return currentTime >= this.startTime || currentTime < this.endTime;
    }
  }

  addPlugin(pluginData) {
    if (this.findPlugin(pluginData.plugin_id, pluginData.name)) {
      console.warn(`Plugin '${pluginData.plugin_id}' with instance '${pluginData.name}' already exists.`);
      return false;
    }
    this.plugins.push(PluginInstance.fromDict(pluginData));
    return true;
  }

  updatePlugin(pluginId, instanceName, updatedData) {
    const plugin = this.findPlugin(pluginId, instanceName);
    if (plugin) {
      plugin.update(updatedData);
      return true;
    }
    console.warn(`Plugin '${pluginId}' with name '${instanceName}' not found.`);
    return false;
  }

  deletePlugin(pluginId, name) {
    const initialCount = this.plugins.length;
    this.plugins = this.plugins.filter(p => !(p.pluginId === pluginId && p.name === name));
    
    if (this.plugins.length === initialCount) {
      console.warn(`Plugin '${pluginId}' with instance '${name}' not found.`);
      return false;
    }
    return true;
  }

  findPlugin(pluginId, name) {
    return this.plugins.find(p => p.pluginId === pluginId && p.name === name) || null;
  }

  getNextPlugin() {
    if (this.currentPluginIndex === null) {
      this.currentPluginIndex = 0;
    } else {
      this.currentPluginIndex = (this.currentPluginIndex + 1) % this.plugins.length;
    }
    
    return this.plugins[this.currentPluginIndex];
  }

  getPriority() {
    return this.getTimeRangeMinutes();
  }

  getTimeRangeMinutes() {
    const start = this.parseTime(this.startTime);
    let end = this.parseTime(this.endTime);

    // Handle '24:00' by converting it to '00:00' of the next day
    if (this.endTime !== "24:00") {
      end = this.parseTime(this.endTime);
    } else {
      end = new Date();
      end.setHours(0, 0, 0, 0);
      end.setDate(end.getDate() + 1);
    }

    // If the window wraps past midnight (EG: 21:00 -> 03:00), treat end as next day
    if (end < start) {
      end.setDate(end.getDate() + 1);
    }
      
    return Math.floor((end - start) / (1000 * 60));
  }

  parseTime(timeStr) {
    const [hours, minutes] = timeStr.split(':').map(Number);
    const date = new Date();
    date.setHours(hours, minutes, 0, 0);
    return date;
  }

  toDict() {
    return {
      name: this.name,
      start_time: this.startTime,
      end_time: this.endTime,
      plugins: this.plugins.map(p => p.toDict()),
      current_plugin_index: this.currentPluginIndex
    };
  }

  static fromDict(data) {
    return new Playlist(
      data.name,
      data.start_time,
      data.end_time,
      data.plugins || [],
      data.current_plugin_index || null
    );
  }
}

class PluginInstance {
  constructor(pluginId, name, settings, refresh, latestRefreshTime = null) {
    this.pluginId = pluginId;
    this.name = name;
    this.settings = settings;
    this.refresh = refresh;
    this.latestRefreshTime = latestRefreshTime;
  }

  update(updatedData) {
    Object.assign(this, updatedData);
  }

  shouldRefresh(currentTime) {
    const latestRefreshDt = this.getLatestRefreshDt();
    if (!latestRefreshDt) return true;

    // Check for interval-based refresh
    if (this.refresh.interval) {
      const interval = this.refresh.interval;
      if (interval && (currentTime - latestRefreshDt) >= (interval * 1000)) {
        return true;
      }
    }

    // Check for scheduled refresh (HH:MM format)
    if (this.refresh.scheduled) {
      const scheduledTimeStr = this.refresh.scheduled;
      const scheduledTime = this.parseTime(scheduledTimeStr);
      
      const latestRefreshDate = latestRefreshDt.toDateString();
      const currentDate = currentTime.toDateString();

      // Determine if a refresh is needed based on scheduled time and last refresh
      if ((latestRefreshDate < currentDate && currentTime >= scheduledTime) ||
          (latestRefreshDate === currentDate && latestRefreshDt < scheduledTime && currentTime >= scheduledTime)) {
        return true;
      }
    }

    return false;
  }

  parseTime(timeStr) {
    const [hours, minutes] = timeStr.split(':').map(Number);
    const date = new Date();
    date.setHours(hours, minutes, 0, 0);
    return date;
  }

  getImagePath() {
    return `${this.pluginId}_${this.name.replace(/ /g, '_')}.png`;
  }

  getLatestRefreshDt() {
    if (!this.latestRefreshTime) return null;
    return new Date(this.latestRefreshTime);
  }

  toDict() {
    return {
      plugin_id: this.pluginId,
      name: this.name,
      plugin_settings: this.settings,
      refresh: this.refresh,
      latest_refresh_time: this.latestRefreshTime,
    };
  }

  static fromDict(data) {
    return new PluginInstance(
      data.plugin_id,
      data.name,
      data.plugin_settings,
      data.refresh,
      data.latest_refresh_time || null
    );
  }
}

module.exports = {
  RefreshInfo,
  PlaylistManager,
  Playlist,
  PluginInstance
};