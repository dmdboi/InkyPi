/**
 * InkyPi Node.js Plugin System
 * ============================
 *
 * This module provides a plugin system for Node.js that mirrors the Python
 * plugin architecture but uses modern JavaScript patterns.
 */

const fs = require('fs').promises;
const path = require('path');
const axios = require('axios');

class PluginManager {
    constructor() {
        this.plugins = new Map();
        this.displayServiceUrl = process.env.DISPLAY_SERVICE_URL || 'http://localhost:5000';
    }

    /**
     * Load all plugins from the plugins directory
     */
    async loadPlugins() {
        const pluginsDir = __dirname;

        try {
            const entries = await fs.readdir(pluginsDir, { withFileTypes: true });

            for (const entry of entries) {
                if (entry.isDirectory()) {
                    await this.loadPlugin(entry.name);
                }
            }

            console.log(`Loaded ${this.plugins.size} plugins`);
        } catch (error) {
            console.error('Error loading plugins:', error);
        }
    }

    /**
     * Load a single plugin by ID
     */
    async loadPlugin(pluginId) {
        const pluginDir = path.join(__dirname, pluginId);
        const pluginFile = path.join(pluginDir, `${pluginId}.js`);
        const infoFile = path.join(pluginDir, 'plugin-info.json');

        try {
            // Load plugin info
            const infoContent = await fs.readFile(infoFile, 'utf8');
            const info = JSON.parse(infoContent);

            // Load plugin class
            const PluginClass = require(pluginFile);

            // Create plugin instance
            const plugin = new PluginClass({
                id: pluginId,
                display_name: info.display_name,
                class: info.class
            });

            this.plugins.set(pluginId, plugin);
            console.log(`Loaded plugin: ${info.display_name} (${pluginId})`);

        } catch (error) {
            console.error(`Error loading plugin ${pluginId}:`, error);
        }
    }

    /**
     * Get a plugin instance by ID
     */
    getPlugin(pluginId) {
        return this.plugins.get(pluginId);
    }

    /**
     * Get all loaded plugins
     */
    getAllPlugins() {
        return Array.from(this.plugins.entries()).map(([id, plugin]) => ({
            id,
            display_name: plugin.config.display_name,
            class: plugin.config.class
        }));
    }

    /**
     * Generate an image for a plugin via the display service
     */
    async generateImage(pluginId, settings = {}, pluginConfig = {}) {
        const plugin = this.getPlugin(pluginId);
        if (!plugin) {
            throw new Error(`Plugin ${pluginId} not found`);
        }

        try {
            const response = await axios.post(`${this.displayServiceUrl}/plugins/${pluginId}/generate`, {
                settings,
                plugin_config: pluginConfig
            });

            return response.data;
        } catch (error) {
            console.error(`Error generating image for plugin ${pluginId}:`, error);
            throw error;
        }
    }

    /**
     * Display an image via the display service
     */
    async displayImage(imageData, imageSettings = []) {
        try {
            const response = await axios.post(`${this.displayServiceUrl}/display/image`, {
                image: imageData,
                image_settings: imageSettings
            });

            return response.data;
        } catch (error) {
            console.error('Error displaying image:', error);
            throw error;
        }
    }

    /**
     * Trigger a manual refresh
     */
    async manualRefresh(pluginId, settings = {}) {
        try {
            const response = await axios.post(`${this.displayServiceUrl}/refresh/manual`, {
                plugin_id: pluginId,
                settings
            });

            return response.data;
        } catch (error) {
            console.error('Error triggering manual refresh:', error);
            throw error;
        }
    }

    /**
     * Get refresh status
     */
    async getRefreshStatus() {
        try {
            const response = await axios.get(`${this.displayServiceUrl}/refresh/status`);
            return response.data;
        } catch (error) {
            console.error('Error getting refresh status:', error);
            throw error;
        }
    }
}

// Export singleton instance
module.exports = new PluginManager();