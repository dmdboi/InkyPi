/**
 * Test script for the Node.js plugin system
 */

const pluginManager = require('./src/plugins/pluginManager');

async function testImageAssetPlugin() {
  console.log('Testing Image Asset Plugin...');

  try {
    // Load plugins
    await pluginManager.loadPlugins();

    // Check if image_asset plugin is loaded
    const plugin = pluginManager.getPlugin('image_asset');
    if (!plugin) {
      console.error('Image asset plugin not found');
      return;
    }

    console.log('✓ Image asset plugin loaded successfully');

    // Test with a sample image (you would need to provide a real image path)
    const testSettings = {
      asset_path: '/path/to/test/image.png'  // Replace with actual image path for testing
    };

    const mockDeviceConfig = {
      display_resolution: [640, 400],
      orientation: 'horizontal',
      inverted_image: false,
      image_settings: {
        saturation: 1.0,
        contrast: 1.0,
        brightness: 1.0,
        sharpness: 1.0
      }
    };

    console.log('Testing image generation (this will fail without a real image)...');
    try {
      const imageBuffer = await plugin.generateImage(testSettings, mockDeviceConfig);
      console.log('✓ Image generated successfully, size:', imageBuffer.length, 'bytes');
    } catch (error) {
      console.log('⚠ Expected error (no test image):', error.message);
    }

  } catch (error) {
    console.error('Test failed:', error);
  }
}

// Run test if called directly
if (require.main === module) {
  testImageAssetPlugin();
}

module.exports = { testImageAssetPlugin };