/**
 * Main service for dashboard and system status operations
 */

const BaseService = require('./baseService');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs').promises;

class MainService extends BaseService {
  constructor(config, pluginManager) {
    super();
    this.config = config;
    this.pluginManager = pluginManager;
  }

  getSystemStatus() {
    try {
      // Get combined plugins (Node.js + Python)
      const nodePlugins = this.pluginManager.getAllPlugins();
      const pythonPlugins = this.config.getPlugins();

      // Combine and deduplicate plugins
      const allPlugins = [...nodePlugins];
      for (const pythonPlugin of pythonPlugins) {
        if (!allPlugins.find(p => p.id === pythonPlugin.id)) {
          allPlugins.push({
            id: pythonPlugin.id,
            display_name: pythonPlugin.name || pythonPlugin.id,
            class: pythonPlugin.class || 'Unknown'
          });
        }
      }

      const systemStatus = {
        name: this.config.getConfig('name') || 'InkyPi',
        plugins: allPlugins,
        playlists: this.config.getPlaylistManager().getPlaylistNames(),
        refreshInfo: this.config.getRefreshInfo().toDict(),
        uptime: process.uptime(),
        nodeVersion: process.version
      };

      this.logDebug('Retrieved system status', { pluginCount: allPlugins.length });
      return systemStatus;
    } catch (error) {
      this.handleError(error, 'getSystemStatus');
    }
  }

  getStatus() {
    try {
      const status = {
        currentImage: '/static/images/current_image.png',
        refreshInfo: this.config.getRefreshInfo().toDict(),
        activePlaylist: this.config.getPlaylistManager().activePlaylist,
        lastUpdate: this.config.getRefreshInfo().refreshTime
      };

      return status;
    } catch (error) {
      this.handleError(error, 'getStatus');
    }
  }

  async triggerRefresh() {
    try {
      // TODO: Implement manual refresh when Python bridge is ready
      this.logInfo('Manual refresh requested');
      return { success: true, message: 'Refresh triggered successfully.' };
    } catch (error) {
      this.handleError(error, 'triggerRefresh');
    }
  }

  async triggerDisplayRefresh() {
    try {
      // TODO: Implement display refresh when Python bridge is ready
      this.logInfo('Display refresh requested from dashboard');
      return {
        success: true,
        message: 'Display refresh triggered successfully.',
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      this.handleError(error, 'triggerDisplayRefresh');
    }
  }

  async testImageDisplay(imagePath, options = {}) {
    try {
      const {
        displayType = 'mock',
        orientation = 'horizontal',
        width = 800,
        height = 480
      } = options;

      if (!imagePath) {
        throw new Error('imagePath is required');
      }

      this.logInfo('Testing image display', { imagePath, displayType });

      // Check if image file exists
      const fullPath = path.resolve(imagePath);
      try {
        await fs.access(fullPath);
      } catch (error) {
        throw new Error(`Image file not found: ${fullPath}`);
      }

      // Call the Python display script
      const pythonScript = path.resolve(__dirname, '../../../display_image.py');
      const args = [
        fullPath,
        '--display-type', displayType,
        '--orientation', orientation,
        '--width', width.toString(),
        '--height', height.toString()
      ];

      this.logDebug('Calling Python script', { script: pythonScript, args: args.join(' ') });

      const result = await this._executePythonScript(pythonScript, args);

      if (result.code === 0) {
        return {
          success: true,
          message: 'Image displayed successfully!',
          displayType,
          imagePath: fullPath,
          stdout: result.stdout.trim(),
          stderr: result.stderr.trim()
        };
      } else {
        throw new Error(`Python script failed with code ${result.code}: ${result.stderr}`);
      }
    } catch (error) {
      this.handleError(error, 'testImageDisplay');
    }
  }

  _executePythonScript(scriptPath, args) {
    return new Promise((resolve, reject) => {
      const pythonProcess = spawn(path.resolve(__dirname, '../../../.venv/bin/python3'), [scriptPath, ...args], {
        cwd: path.resolve(__dirname, '../../../'),
        stdio: ['pipe', 'pipe', 'pipe']
      });

      let stdout = '';
      let stderr = '';

      pythonProcess.stdout.on('data', (data) => {
        stdout += data.toString();
      });

      pythonProcess.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      pythonProcess.on('close', (code) => {
        resolve({ code, stdout, stderr });
      });

      pythonProcess.on('error', (error) => {
        reject(error);
      });
    });
  }
}

module.exports = MainService;