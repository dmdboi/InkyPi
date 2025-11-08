const BasePlugin = require('../BasePlugin');
const fs = require('fs').promises;
const path = require('path');

/**
 * Image Asset Plugin
 * ==================
 *
 * Loads and displays images from a specified asset file path.
 * This is a Node.js implementation that can load images from the filesystem.
 */
class ImageAsset extends BasePlugin {
    /**
     * Generate an image by loading it from the specified asset path
     * @param {Object} settings - Plugin settings
     * @param {Object} deviceConfig - Device configuration
     */
    async generateImage(settings, deviceConfig) {
        const assetPath = settings.asset_path;

        if (!assetPath) {
            throw new Error('Asset path is required');
        }

        // Resolve the asset path (could be relative or absolute)
        const resolvedPath = path.resolve(assetPath);

        // Check if file exists
        try {
            await fs.access(resolvedPath);
        } catch (error) {
            throw new Error(`Asset file not found: ${resolvedPath}`);
        }

        // Get device dimensions
        const dimensions = this.getDeviceDimensions(deviceConfig);

        // Load and process the image
        let image = await this.loadImageFile(resolvedPath);

        // Resize to fit device
        image = await this.resizeImage(image, dimensions);

        // Apply any image settings (orientation, etc.)
        image = await this.applyImageSettings(image, deviceConfig);

        // Convert to buffer
        return await this.toBuffer(image);
    }

    /**
     * Get device display dimensions
     */
    getDeviceDimensions(deviceConfig) {
        // Default dimensions (can be overridden by device config)
        let width = 640;
        let height = 400;

        if (deviceConfig && deviceConfig.display_resolution) {
            [width, height] = deviceConfig.display_resolution;
        }

        // Handle orientation
        if (deviceConfig && deviceConfig.orientation === 'vertical') {
            [width, height] = [height, width];
        }

        return { width, height };
    }

    /**
     * Apply image settings like orientation, inversion, etc.
     */
    async applyImageSettings(image, deviceConfig) {
        if (!deviceConfig) return image;

        let processedImage = image;

        // Handle orientation
        if (deviceConfig.orientation === 'vertical') {
            processedImage = processedImage.rotate(90);
        }

        // Handle image inversion
        if (deviceConfig.inverted_image) {
            processedImage = processedImage.negate();
        }

        // Apply image enhancements if specified
        if (deviceConfig.image_settings) {
            const enhancements = deviceConfig.image_settings;

            if (enhancements.saturation !== undefined && enhancements.saturation !== 1.0) {
                processedImage = processedImage.modulate({
                    saturation: enhancements.saturation
                });
            }

            if (enhancements.contrast !== undefined && enhancements.contrast !== 1.0) {
                processedImage = processedImage.linear(enhancements.contrast, 0);
            }

            if (enhancements.brightness !== undefined && enhancements.brightness !== 1.0) {
                processedImage = processedImage.modulate({
                    brightness: enhancements.brightness
                });
            }

            if (enhancements.sharpness !== undefined && enhancements.sharpness !== 1.0) {
                // Sharpness is more complex in Sharp, using unsharp for now
                if (enhancements.sharpness > 1.0) {
                    processedImage = processedImage.sharpen({
                        sigma: enhancements.sharpness - 1.0
                    });
                }
            }
        }

        return processedImage;
    }

    /**
     * Get settings template for the UI
     */
    getSettingsTemplate() {
        return {
            settings_template: 'image_asset/settings.html'
        };
    }
}

module.exports = ImageAsset;