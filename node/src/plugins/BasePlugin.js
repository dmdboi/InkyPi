/**
 * Base Plugin Class for Node.js InkyPi Plugins
 * ============================================
 *
 * This class provides the foundation for all Node.js plugins.
 * Plugins should extend this class and implement the generateImage method.
 */

const fs = require('fs').promises;
const path = require('path');
const axios = require('axios');
const sharp = require('sharp');

class BasePlugin {
    constructor(config) {
        this.config = config;
        this.pluginDir = path.join(__dirname, this.config.id);
    }

    /**
     * Get the plugin ID
     */
    getPluginId() {
        return this.config.id;
    }

    /**
     * Generate an image for this plugin
     * @param {Object} settings - Plugin-specific settings
     * @param {Object} deviceConfig - Device configuration
     * @returns {Promise<Buffer>} - Image buffer
     */
    async generateImage(settings, deviceConfig) {
        throw new Error('generateImage must be implemented by subclasses');
    }

    /**
     * Get plugin settings template parameters
     */
    getSettingsTemplate() {
        return {
            settings_template: 'base_plugin/settings.html'
        };
    }

    /**
     * Render an image from HTML/CSS (for complex plugins)
     * @param {Object} dimensions - Image dimensions {width, height}
     * @param {string} htmlFile - HTML template file
     * @param {string} cssFile - CSS file (optional)
     * @param {Object} templateParams - Template parameters
     */
    async renderImage(dimensions, htmlFile, cssFile = null, templateParams = {}) {
        // For Node.js, we'll use a different approach than Python's screenshot
        // This could use puppeteer or a similar headless browser solution
        // For now, return a placeholder
        throw new Error('renderImage not implemented in Node.js base plugin');
    }

    /**
     * Helper method to load an image file
     */
    async loadImageFile(filePath) {
        try {
            const buffer = await fs.readFile(filePath);
            return sharp(buffer);
        } catch (error) {
            throw new Error(`Failed to load image file ${filePath}: ${error.message}`);
        }
    }

    /**
     * Helper method to resize an image
     */
    async resizeImage(image, dimensions, options = {}) {
        const { width, height } = dimensions;
        return image.resize(width, height, {
            fit: 'cover',
            position: 'center',
            ...options
        });
    }

    /**
     * Helper method to convert image to buffer
     */
    async toBuffer(image, format = 'png') {
        return image.png().toBuffer();
    }
}

module.exports = BasePlugin;